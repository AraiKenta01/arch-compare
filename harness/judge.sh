#!/usr/bin/env bash
# 管理役用: 作業役のブランチを一時 worktree に取り出し、「そのブランチの apps/<name>」+「main の harness/ と spec/」で判定する。
# 作業役のチェックアウトには触らない。使い方: harness/judge.sh <name> [ref(既定: AraiKenta01/<name>)] [run.sh の追加引数...]
set -uo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/.." && pwd)
name=${1:?使い方: judge.sh <name> [ref]}; ref=${2:-AraiKenta01/$name}; [ $# -ge 2 ] && shift 2 || shift
J=$(mktemp -d "${TMPDIR:-/tmp}/judge-$name-XXXX"); rmdir "$J"
git -C "$ROOT" worktree add -q --detach "$J" "$ref" || exit 2
cleanup() { git -C "$ROOT" worktree remove --force "$J" 2>/dev/null; }
trap cleanup EXIT
git -C "$J" checkout -q main -- harness spec CLAUDE.md || exit 2     # 判定の物差しは main のものを使う
cp -r "$ROOT/harness/node_modules" "$J/harness/" 2>/dev/null
cd "$J" && harness/run.sh "$name" "$@"
