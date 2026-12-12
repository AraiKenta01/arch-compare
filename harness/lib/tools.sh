# 実行環境の道具を探す。見つからなければ、入れ方を添えて終了する。
find_java25() {
  local c
  for c in "${JAVA25:-}" "${JAVA_HOME:-/nonexistent}/bin/java" $(ls -d "$HOME"/.gradle/jdks/*25*/bin/java 2>/dev/null) "$(command -v java 2>/dev/null)"; do
    [ -x "$c" ] || continue
    if "$c" -version 2>&1 | grep -qE 'version "(2[5-9]|[3-9][0-9])'; then echo "$c"; return 0; fi
  done
  return 1
}
find_node26() {
  local c
  for c in "${HARNESS_NODE26:-}" $(ls -d "$HOME"/.local/opt/node-v26*/bin/node 2>/dev/null) "$(command -v node 2>/dev/null)"; do
    [ -x "$c" ] || continue
    if [ "$("$c" -p 'process.versions.node.split(".")[0]')" -ge 26 ]; then echo "$c"; return 0; fi
  done
  return 1
}
find_dotnet() {
  local c
  for c in "${DOTNET:-}" "$HOME/.dotnet/dotnet" "$(command -v dotnet 2>/dev/null)"; do
    [ -x "$c" ] && { echo "$c"; return 0; }
  done
  return 1
}
# 引数: アプリ名の runtime 欄(java25 / node26 / dotnet / 空)。必要な環境変数(PATH 等)を export する。
setup_runtime() {
  case "$1" in
    java25) JAVA25=$(find_java25) || die "JDK 25 以上が見つかりません。Gradle の自動取得(./gradlew を一度実行)か JAVA25 を指定してください"; export JAVA25 ;;
    node26) n=$(find_node26) || die "Node.js 26 以上が見つかりません。~/.local/opt/node-v26.14.0 に展開するか HARNESS_NODE26 を指定してください(harness/README.md)"; export PATH="$(dirname "$n"):$PATH" ;;
    dotnet) d=$(find_dotnet) || die ".NET SDK 11 が見つかりません。~/.dotnet に導入するか DOTNET を指定してください(harness/README.md)"; export DOTNET_ROOT="$(dirname "$d")" PATH="$(dirname "$d"):$PATH" ;;
  esac
}
