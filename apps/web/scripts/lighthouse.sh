#!/bin/sh
# Lab Lighthouse runs against a running web server (default http://127.0.0.1:3100). Output: one JSON line per run,
# then one "median" JSON line per route and preset (median of $RUNS runs, default 5; redesign spec section 16).
# Usage: CHROME_PATH=<chrome binary> RUNS=5 sh scripts/lighthouse.sh   (writes raw reports to $OUT, default /tmp/lh)
BASE=${BASE:-http://127.0.0.1:3100}; OUT=${OUT:-/tmp/lh}; RUNS=${RUNS:-5}; mkdir -p "$OUT"
for preset in mobile desktop; do
  for path in / /docs /docs/getting-started /demo; do
    name=$(echo "$preset$path" | tr '/' '_')
    if [ "$preset" = desktop ]; then PRESET="--preset=desktop"; else PRESET=""; fi
    i=1
    while [ "$i" -le "$RUNS" ]; do
      pnpm dlx lighthouse@12.8.2 "$BASE$path" $PRESET --only-categories=performance --chrome-flags="--headless=new --no-sandbox" --output=json --output-path="$OUT/$name.$i.json" --quiet >/dev/null 2>&1
      i=$((i + 1))
    done
    node -e '
      const [dir, name, preset, path, runs] = process.argv.slice(1);
      const rows = [];
      for (let i = 1; i <= +runs; i++) {
        const r = require(`${dir}/${name}.${i}.json`), a = r.audits;
        const row = {preset, path, run: i, score: Math.round(r.categories.performance.score * 100), lcp_ms: Math.round(a["largest-contentful-paint"].numericValue),
          cls: +a["cumulative-layout-shift"].numericValue.toFixed(3), tbt_ms: Math.round(a["total-blocking-time"].numericValue),
          fcp_ms: Math.round(a["first-contentful-paint"].numericValue), si_ms: Math.round(a["speed-index"].numericValue),
          ua: r.environment.networkUserAgent.slice(0, 90), throttling: r.configSettings.throttlingMethod, lh: r.lighthouseVersion, formFactor: r.configSettings.formFactor};
        rows.push(row); console.log(JSON.stringify(row));
      }
      const med = (k) => { const v = rows.map((r) => r[k]).sort((x, y) => x - y); return v[Math.floor(v.length / 2)]; };
      console.log(JSON.stringify({median: true, preset, path, runs: rows.length, score: med("score"), lcp_ms: med("lcp_ms"), cls: med("cls"), tbt_ms: med("tbt_ms"), fcp_ms: med("fcp_ms"), si_ms: med("si_ms")}));
    ' "$OUT" "$name" "$preset" "$path" "$RUNS"
  done
done
