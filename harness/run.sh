#!/usr/bin/env bash
# 使い方: harness/run.sh <app> [--stages static,visual,acceptance] [--skip-build] [--keep] [--update-baseline]
#   app: spring | vite-react | next | astro | blazor
# 使い捨てDB → ビルド → 起動 → 試験 → 停止 までを行う。共有DB(5432)と他のプロセスには触らない。
# 終了コード: 0=全部PASS / 1=FAILあり / 2=環境の問題(道具がない、ポートが埋まっている等)
set -uo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/.." && pwd)
. "$HERE/lib/common.sh"; . "$HERE/lib/tools.sh"; . "$HERE/lib/db.sh"

app=${1:-}; [ -n "$app" ] && shift
stages="static,visual,acceptance"; skip_build=0; keep=0; update_baseline=0; db_log=""
while [ $# -gt 0 ]; do case $1 in
  --stages) stages=$2; shift ;; --skip-build) skip_build=1 ;; --keep) keep=1 ;;
  --update-baseline) update_baseline=1 ;; --db-log) db_log=log ;;
  *) die "不明な引数: $1" ;; esac; shift; done
[ -n "$(cfg "$app" port)" ] || die "使い方: run.sh <spring|vite-react|next|astro|blazor> [--stages ...] [--skip-build] [--keep] [--update-baseline]"
[ -d "$ROOT/apps/$app" ] && [ -n "$(ls -A "$ROOT/apps/$app" 2>/dev/null)" ] || die "apps/$app がありません(このチェックアウトに実装が入っていません)"

# ---- 同時実行の禁止(マシン全体で1本)。2つのハーネスが同じポート・同じDBを使うと、試験が混線するため ----
LOCK=${HARNESS_LOCK:-/tmp/arch-compare-harness.lock}
exec 9>"$LOCK"
if ! flock -n 9; then
  warn "ほかのハーネスが実行中です。終わるまで待ちます(最長30分)"
  flock -w 1800 9 || die "待ちきれませんでした。実行中のハーネスを確認してください($LOCK)"
fi
port=$(cfg "$app" port); dbPort=$(cfg "$app" dbPort); needs=$(cfg "$app" needs)
export HARNESS_OUT="$HERE/out/$app"; rm -rf "$HARNESS_OUT"; mkdir -p "$HARNESS_OUT"

# ---- 後始末(自分が起動したものだけ止める) ----
PGIDS=()
cleanup() {
  local g; for g in "${PGIDS[@]:-}"; do [ -n "$g" ] && kill -TERM -- "-$g" 2>/dev/null; done
  sleep 1; for g in "${PGIDS[@]:-}"; do [ -n "$g" ] && kill -KILL -- "-$g" 2>/dev/null; done
  [ "$keep" = 1 ] || db_stop "$app"
}
trap cleanup EXIT INT TERM

# ---- 前提の確認 ----
command -v docker >/dev/null && docker info >/dev/null 2>&1 || die "Docker が動いていません"
for p in $port ${needs:+$(cfg "$needs" port)}; do port_free "$p" || die "ポート $p がすでに使われています(自分が起動していない実装を止めずに終了します)"; done
port_free "$dbPort" || die "検証用DBのポート $dbPort がすでに使われています(docker rm -f $(db_name "$app") を確認してください)"
if [ ! -d "$HERE/node_modules" ]; then log "harness の依存を入れます"; (cd "$HERE" && npm ci --no-audit --no-fund >/dev/null) || die "npm ci に失敗しました"; fi
(cd "$HERE" && node -e 'const {chromium}=require("playwright");process.exit(require("fs").existsSync(chromium.executablePath())?0:1)' 2>/dev/null) \
  || { log "Chromium を入れます"; (cd "$HERE" && npx playwright install chromium >/dev/null) || die "Chromium の導入に失敗しました"; }

# ---- DB ----
log "検証用DBを起動します(${dbPort})"; db_start "$app" "$dbPort" "$db_log"
db_schema_snapshot "$app" > "$HARNESS_OUT/schema-before.txt"

# ---- ビルドと起動 ----
declare -A STARTUP
build_target() { # target
  local t=$1 dir="$ROOT/apps/$1" c
  [ -d "$dir" ] && [ -n "$(ls -A "$dir")" ] || die "apps/$t がありません"
  ( setup_runtime "$(cfg "$t" runtime)"
    cd "$dir" || exit 2
    while IFS= read -r c; do
      [ -z "$c" ] && continue
      log "[$t] $c"; eval "$c" >>"$HARNESS_OUT/build-$t.log" 2>&1 || { tail -15 "$HARNESS_OUT/build-$t.log" >&2; exit 3; }
    done < <(node -e 'for (const c of JSON.parse(process.argv[1]||"[]")) console.log(c)' "$(cfg "$t" build)") ) \
    || die "[$t] ビルドに失敗しました(ログ: $HARNESS_OUT/build-$t.log)"
}
start_target() { # target
  local t=$1 dir="$ROOT/apps/$1" sdir tport ready i
  tport=$(cfg "$t" port); ready=$(cfg "$t" ready); local t0=$SECONDS
  sdir=$(cfg "$t" startDir); [ -n "$sdir" ] && sdir=$(eval echo "$sdir") || sdir="$dir"
  ( setup_runtime "$(cfg "$t" runtime)"
    eval "$(node "$HERE/lib/envlines.mjs" "$HERE/apps.json" "$t" "$dbPort")"
    cd "$sdir" || exit 2
    echo $$ > "$HARNESS_OUT/$t.pid"
    exec setsid bash -c "echo \$\$ > '$HARNESS_OUT/$t.pgid'; $(cfg "$t" start)" >"$HARNESS_OUT/server-$t.log" 2>&1 ) &
  for i in $(seq 240); do
    [ -s "$HARNESS_OUT/$t.pgid" ] && break; sleep 0.1; done
  PGIDS+=("$(cat "$HARNESS_OUT/$t.pgid" 2>/dev/null)")
  for i in $(seq 240); do
    # 起動したプロセス自身が落ちた(ポート衝突など)なら、他人のサーバーの応答を成功と取り違えずに失敗にする
    if ! ps -eo pgid= | awk -v g="${PGIDS[-1]}" '$1==g {f=1} END {exit !f}'; then
      tail -20 "$HARNESS_OUT/server-$t.log" >&2; die "[$t] 起動したプロセスが終了しました(ポート $tport の衝突など。ログ: $HARNESS_OUT/server-$t.log)"
    fi
    if curl -sf -o /dev/null "http://localhost:$tport$ready"; then
      # そのポートを持っているのが、自分が起動したプロセスグループであることを確かめる
      local owner; owner=$(ss -ltnp "sport = :$tport" 2>/dev/null | grep -o 'pid=[0-9]*' | head -1 | cut -d= -f2)
      [ -n "$owner" ] && [ "$(ps -o pgid= -p "$owner" 2>/dev/null | tr -d ' ')" = "${PGIDS[-1]}" ] || die "[$t] ポート $tport を持っているのは、ハーネスが起動したプロセスではありません(他の実行と衝突した可能性)"
      STARTUP[$t]=$((SECONDS - t0)); log "[$t] 起動しました(:$tport、${STARTUP[$t]}秒)"; return 0
    fi
    sleep 0.5
  done
  tail -20 "$HARNESS_OUT/server-$t.log" >&2; die "[$t] 起動がタイムアウトしました(ログ: $HARNESS_OUT/server-$t.log)"
}
[ -n "$needs" ] && { [ "$skip_build" = 1 ] || build_target "$needs"; start_target "$needs"; }
[ "$skip_build" = 1 ] || build_target "$app"
start_target "$app"

# ---- 計測(合否なし) ----
rss_group() { ps -eo pgid=,rss= | awk -v g="$1" '$1==g {s+=$2} END {printf "%.0f", s/1024}'; }
measure_stage() {
  local g; g=${PGIDS[-1]}; sleep 2
  local rss_idle; rss_idle=$(rss_group "$g")
  local spring_idle=null; [ -n "$needs" ] && spring_idle=$(rss_group "${PGIDS[0]}")
  node measure/measure.mjs "${common[@]}" || return 1
  local rss_browser; rss_browser=$(rss_group "$g")
  local l1 l2 l3=null
  l1=$(node measure/load.mjs "$base/" 3000 16); l2=$(node measure/load.mjs "$base/article/sample-article-30" 3000 16)
  [ -n "$needs" ] && l3=$(node measure/load.mjs "http://localhost:$(cfg "$needs" port)/api/articles?limit=10&offset=0" 3000 16)
  # 1リクエストあたりのCPU時間(逐次1000件。コア数に左右されない指標)
  local c0 c1 c2 cpu_list cpu_detail
  node measure/load.mjs "$base/" 300 1 >/dev/null; c0=$(node lib/cpu.mjs "$g" | cut -d' ' -f1); node measure/load.mjs "$base/" 1000 1 >/dev/null; c1=$(node lib/cpu.mjs "$g" | cut -d' ' -f1)
  cpu_list=$(node -e 'console.log(((+process.argv[2]-+process.argv[1])).toFixed(1))' "$c0" "$c1")
  node measure/load.mjs "$base/article/sample-article-30" 300 1 >/dev/null; c0=$(node lib/cpu.mjs "$g" | cut -d' ' -f1); node measure/load.mjs "$base/article/sample-article-30" 1000 1 >/dev/null; c2=$(node lib/cpu.mjs "$g" | cut -d' ' -f1)
  cpu_detail=$(node -e 'console.log(((+process.argv[2]-+process.argv[1])).toFixed(1))' "$c0" "$c2")
  local rss_load; rss_load=$(rss_group "$g")
  node -e '
    const fs=require("fs"); const [out,app,st,ri,rb,rl,rs,l1,l2,l3,cl,cd]=process.argv.slice(1);
    const b=JSON.parse(fs.readFileSync(out+"/measure-browser.json","utf8"));
    const r={app,startup_s:+st,cpu:{list_ms:+cl,detail_ms:+cd},rss_mb:{idle:+ri,after_browser:+rb,after_load:+rl,spring_idle:rs==="null"?null:+rs},load:{list:JSON.parse(l1),detail:JSON.parse(l2),api:JSON.parse(l3)},...b};
    fs.writeFileSync(out+"/measure.json",JSON.stringify(r,null,1)); console.log("計測結果: "+out+"/measure.json");
  ' "$HARNESS_OUT" "$app" "${STARTUP[$app]}" "$rss_idle" "$rss_browser" "$rss_load" "$spring_idle" "$l1" "$l2" "$l3" "$cpu_list" "$cpu_detail"
  node measure/report.mjs "$HARNESS_OUT/measure.json"
}

# ---- 試験 ----
rc=0; base="http://localhost:$port"
common=(--app "$app" --base "$base" --out "$HARNESS_OUT" --apps-json "$HERE/apps.json")
cd "$HERE"
[ "$stages" = measure ] && { measure_stage; rc=$?; exit $rc; }
for s in ${stages//,/ }; do
  case $s in
    visual)
      if [ "$update_baseline" = 1 ]; then node visual/shots.mjs "${common[@]}" --shots "$HERE/baseline/$app" || rc=1; log "基準画像を更新しました: baseline/$app/"
      else node visual/shots.mjs "${common[@]}" --shots "$HARNESS_OUT/shots" && node visual/compare.mjs "${common[@]}" --shots "$HARNESS_OUT/shots" --baseline "$HERE/baseline/spring" || rc=1; fi ;;
    acceptance) node tests/acceptance.mjs "${common[@]}" || rc=1 ;;
    measure) measure_stage || rc=1 ;;
    favorite) node materials/favorite.mjs "${common[@]}" || rc=1 ;;
    static)
      ;; # static は後段(スキーマの前後比較のため、試験のあとに実行する)
    *) die "不明なステージ: $s" ;;
  esac
done
if [[ ",$stages," == *",static,"* ]]; then
  db_schema_snapshot "$app" > "$HARNESS_OUT/schema-after.txt"
  node tests/static.mjs "${common[@]}" --root "$ROOT" || rc=1
fi
node lib/summary.mjs "$HARNESS_OUT" "$app" || rc=1
exit $rc
