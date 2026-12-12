# 使い捨てのPostgreSQL。共有DB(5432)には触らない。ポートは spec/ports.md の割り当て。
db_name() { echo "$1-verify-db"; }
db_start() { # app dbPort [log_statements]
  local name; name=$(db_name "$1")
  docker rm -f "$name" >/dev/null 2>&1
  local extra=(); [ "${3:-}" = "log" ] && extra=(-c log_statement=all -c log_min_messages=log)
  docker run -d --rm --name "$name" -e POSTGRES_USER=conduit -e POSTGRES_PASSWORD=conduit -e POSTGRES_DB=conduit -p "$2:5432" \
    -v "$ROOT/spec/schema.sql:/docker-entrypoint-initdb.d/01-schema.sql:ro" -v "$ROOT/spec/seed.sql:/docker-entrypoint-initdb.d/02-seed.sql:ro" \
    postgres:17 "${extra[@]}" >/dev/null || die "DB コンテナを起動できません(Docker は動いていますか)"
  local i; for i in $(seq 90); do
    [ "$(docker exec "$name" psql -h 127.0.0.1 -U conduit -d conduit -tAc 'select count(*) from articles' 2>/dev/null)" = "30" ] && return 0; sleep 1
  done
  die "DB の初期化がタイムアウトしました"
}
db_stop() { docker rm -f "$(db_name "$1")" >/dev/null 2>&1; }
# スキーマの形(列・索引・制約・全スキーマのテーブル)を文字列で出す。実装の前後で比べる。
db_schema_snapshot() {
  docker exec "$(db_name "$1")" psql -h 127.0.0.1 -U conduit -d conduit -tA -c "
    select 'col', table_schema, table_name, column_name, data_type, is_nullable, coalesce(character_maximum_length::text,'') from information_schema.columns where table_schema not in ('pg_catalog','information_schema')
    union all select 'idx', schemaname, tablename, indexname, indexdef, '', '' from pg_indexes where schemaname not in ('pg_catalog','information_schema')
    union all select 'con', n.nspname, c.conrelid::regclass::text, c.conname, pg_get_constraintdef(c.oid), '', '' from pg_constraint c join pg_namespace n on n.oid=c.connamespace where n.nspname not in ('pg_catalog','information_schema')
    order by 1,2,3,4"
}
