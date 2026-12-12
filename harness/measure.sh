#!/usr/bin/env bash
# 使い方: harness/measure.sh <app>   計測(合否なし)。結果は harness/out/<app>/measure.json
exec "$(cd "$(dirname "$0")" && pwd)/run.sh" "${1:?使い方: measure.sh <app>}" --stages measure --db-log
