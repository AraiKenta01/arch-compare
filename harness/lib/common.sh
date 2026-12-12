log()  { printf '\033[36m[harness]\033[0m %s\n' "$*" >&2; }
warn() { printf '\033[33m[harness] %s\033[0m\n' "$*" >&2; }
die()  { printf '\033[31m[harness] %s\033[0m\n' "$*" >&2; exit 2; }
# apps.json の値を読む: cfg <app> <key>(無ければ空文字)
cfg() { node -e 'const c=require("fs").readFileSync(process.argv[1],"utf8");const a=JSON.parse(c)[process.argv[2]];const v=a&&a[process.argv[3]];if(v===undefined)process.exit(0);console.log(typeof v==="object"?JSON.stringify(v):v)' "$HERE/apps.json" "$1" "$2"; }
port_free() { ! ss -ltn 2>/dev/null | awk '{print $4}' | grep -qE "[:.]$1\$"; }
