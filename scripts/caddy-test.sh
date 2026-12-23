#!/usr/bin/env bash
# What deploy/Caddyfile does to a real build, asserted over HTTP: redirects,
# card content types, misses, the CSP, cache headers. `next build` and
# `caddy validate` see none of it.
#
#   bash scripts/caddy-test.sh
#       serves ./out through scripts/serve-prod.sh and tests that.
#   BASE_URL=https://hrabovskyi.online [EXPECT_REV=<commit>] bash scripts/caddy-test.sh
#       tests a live site. With EXPECT_REV it first waits up to 60 s for
#       X-Site-Rev to name that commit, i.e. for Caddy to load the new Caddyfile.
#       Exact Cache-Control values are asserted locally only: Cloudflare may
#       rewrite them, and the local run already proved this file sets them.
#
# Every request carries its own cache-busting query, so a live run reads the
# origin, not an edge copy, even for a URL it asks for twice. Caddy's path
# matchers ignore the query. A failure prints what was expected and what came
# back, and the exit status is non-zero if anything failed.
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1

if [ -n "${BASE_URL:-}" ]; then
  base=${BASE_URL%/}
  live=1
else
  bash scripts/serve-prod.sh || exit 1
  base=http://127.0.0.1:${SITE_PORT:-8080}
  live=
fi
run="$(date +%s)$$"
n=0
failed=0
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# GET $1. Leaves the status in $code, the resolved Location in $loc, headers in
# $tmp/h and the body in $tmp/b.
get() {
  local w
  n=$((n + 1))
  w=$(curl -sS --connect-timeout 10 --max-time 30 -o "$tmp/b" -D "$tmp/h" \
    -w '%{http_code} %{redirect_url}' "$base$1?cb=$run-$n" 2>"$tmp/err") || w="000 $(tr '\n' ' ' <"$tmp/err")"
  code=${w%% *}
  loc=${w#* }
}
# Every value of response header $1, one per line.
hdr() { grep -i "^$1:" "$tmp/h" | cut -d: -f2- | sed 's/^ *//; s/\r$//'; }

ok() { printf 'ok    %s\n' "$1"; }
fail() {
  printf 'FAIL  %s\n      expected: %s\n      got:      %s\n' "$1" "$2" "$3"
  failed=$((failed + 1))
}
same() { if [ "$2" = "$3" ]; then ok "$1"; else fail "$1" "$2" "$3"; fi; }

echo "caddy-test: $base"

# Which revision is answering. A deploy stamps its commit into the Caddyfile;
# until X-Site-Rev names it, Caddy is still running the previous file.
get /
rev=$(hdr x-site-rev)
if [ -n "${EXPECT_REV:-}" ]; then
  deadline=$((SECONDS + 60))
  while [ "$rev" != "$EXPECT_REV" ] && [ "$SECONDS" -lt "$deadline" ]; do
    sleep 2
    get /
    rev=$(hdr x-site-rev)
  done
  same "X-Site-Rev names the deployed commit" "$EXPECT_REV" "${rev:-(no header, $code)}"
elif [ -n "$live" ]; then
  if [[ $rev =~ ^[0-9a-f]{40}$ ]]; then
    ok "X-Site-Rev names a commit ($rev)"
  else
    fail "X-Site-Rev names a commit" "a 40-hex commit id" "${rev:-(no header, $code)}"
  fi
elif [ -n "$rev" ]; then
  ok "X-Site-Rev is set ($rev)"
else
  fail "X-Site-Rev is set" "the header" "(no header, $code)"
fi

# Next writes the build id into every page's RSC payload, so this proves / is
# the build in ./out — on a live run, that the deploy is what is serving.
if [ -f .next/BUILD_ID ]; then
  id=$(cat .next/BUILD_ID)
  get /
  if grep -qF -- "$id" "$tmp/b"; then
    ok "/ is this build ($id)"
  else
    fail "/ is this build" "build id $id in the HTML" "$code, another build"
  fi
fi

for path in / /writing/ /notes/ /projects/ /about/ /journey/ /shipped/ /radar/ /writing/silent-deploys/ /feed.xml; do
  get "$path"
  same "$path answers" 200 "$code"
done

# A static export cannot redirect, so old addresses live here or they 404.
# The /posts/ ones are in feed readers.
moved() {
  get "$1"
  same "$1 redirects to $2" "301 $base$2" "$code $loc"
}
moved /blog/ /writing/
moved /posts/silent-deploys/ /writing/silent-deploys/
moved /posts/silent-deploys/opengraph-image /writing/silent-deploys/opengraph-image
moved /tags/debugging/ /topics/debugging/
moved /resume/ /journey/
moved /cv/ /journey/
moved /cv /journey/
moved /uses/ /about/
moved /things /projects/
moved /things/ /projects/
moved /things/chronicle/ /projects/chronicle/
moved /field-notes /notes/
moved /field-notes/ /notes/
moved /stories /writing/
moved /stories/ /writing/
moved /stories/silent-deploys/ /writing/silent-deploys/
moved /links/ /about/
moved /now/ /shipped/
moved /changelog/ /shipped/
moved /lab/ /shipped/
moved /writing/chargehand-0-8-0/ /projects/chargehand/docs/support-and-signing/
get /cv.pdf
if [ "$code" = 200 ] && hdr content-type | grep -qi '^application/pdf'; then
  ok "/cv.pdf answers as a PDF"
else
  fail "/cv.pdf answers as a PDF" "200 application/pdf" "$code $(hdr content-type)"
fi
get /writing/charts-diagrams-and-captioned-images-in-posts-adr-0010/
same "the retired charts post redirects to ADR 0010" \
  "301 https://github.com/Egoushka/personal-website/blob/main/docs/adr/0010-posts-may-carry-interactive-figures.md" "$code $loc"

# next/og writes cards without an extension; only the Caddyfile makes them PNGs.
for path in /opengraph-image /writing/silent-deploys/opengraph-image /projects/attest/opengraph-image; do
  get "$path"
  same "$path is a PNG" "200 image/png" "$code $(hdr content-type)"
done

# A miss stays a miss: a 404 that is neither typed as a card, cached as
# immutable, nor kept by the edge (a page requested just before its deploy
# would otherwise stay "not found" until the copy expires).
miss() {
  get "$1"
  if [ "$code" = 404 ] && ! grep -qi '^content-type: *image/png' "$tmp/h" &&
    ! grep -qi '^cache-control:.*\(immutable\|s-maxage\|stale-while-revalidate\)' "$tmp/h"; then
    ok "$1 is a plain 404"
  else
    fail "$1 is a plain 404" "404, not image/png, not immutable, not edge-cacheable" \
      "$code, $(hdr content-type | head -1), $(hdr cache-control | head -1)"
  fi
}
miss /writing/no-such-post/opengraph-image
miss /_next/static/chunks/no-such-chunk.js
miss /no-such-page/
miss /no-such-page/index.txt

# The owner's opt-out from Waymark: a redirect that leaves the cookie the
# tracker reads, and nothing the edge may cache.
get /waymark-off/
same "/waymark-off/ redirects home" "302 $base/" "$code $loc"
same "/waymark-off/ sets the cookie the tracker reads" \
  "waymark-off=1; Max-Age=34560000; Path=/; Secure; SameSite=Lax" "$(hdr set-cookie)"
same "/waymark-off/ is not cached" "no-store" "$(hdr cache-control)"
get /
same "no other page sets a cookie" "" "$(hdr set-cookie)"

# One CSP header, exactly as deploy/Caddyfile writes it, and the properties it
# must keep whatever else changes in it.
want=$(sed -n 's/^[[:space:]]*header @notpack Content-Security-Policy "\(.*\)"$/\1/p' deploy/Caddyfile)
get /
csp=$(hdr content-security-policy)
if [ -z "$want" ]; then
  fail "the CSP is readable from deploy/Caddyfile" 'Content-Security-Policy "…" on one line' "no such line"
else
  same "one CSP header, as deploy/Caddyfile writes it" "$want" "${csp:-(none)}"
fi
case $csp in
  *"frame-ancestors 'none'") ok "no page may frame the site" ;;
  *) fail "no page may frame the site" "frame-ancestors 'none'" "${csp:-(none)}" ;;
esac
case $csp in
  *upgrade-insecure-requests*) fail "the CSP leaves http alone" "no upgrade-insecure-requests" "$csp" ;;
  *) ok "the CSP leaves http alone" ;;
esac
case $csp in
  *"'unsafe-eval'"*) fail "the CSP forbids eval" "no 'unsafe-eval' ('wasm-unsafe-eval' is fine)" "$csp" ;;
  *) ok "the CSP forbids eval" ;;
esac

# Paddle's origins are allowed on the pack page and nowhere else (ADR 0012).
get /mira/pack/
case $(hdr content-security-policy) in
  *"script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.paddle.com"*"frame-src 'self' https://buy.paddle.com https://sandbox-buy.paddle.com"*) ok "the pack page may load Paddle.js and its checkout frame" ;;
  *) fail "the pack page may load Paddle.js and its checkout frame" "paddle origins in script-src and frame-src" "$(hdr content-security-policy)" ;;
esac
same "the pack page lets Paddle's frame use the Payment Request API" "yes" "$(hdr permissions-policy | grep -q 'payment=(self' && echo yes || echo no)"
get /mira/
case $(hdr content-security-policy) in
  *paddle*) fail "other pages name no Paddle origin" "no paddle in the CSP of /mira/" "$(hdr content-security-policy)" ;;
  *) ok "other pages name no Paddle origin" ;;
esac

if [ -z "$live" ]; then
  html="public, max-age=0, s-maxage=600, stale-while-revalidate=86400"
  get /
  same "HTML caches at the edge, revalidates in browsers" "$html" "$(hdr cache-control)"
  asset=$(grep -o '/_next/static/[^"]*\.js' "$tmp/b" | head -1)
  if [ -z "$asset" ]; then
    fail "a hashed asset is immutable" "a /_next/static/ script in /" "none"
  else
    get "$asset"
    same "a hashed asset is immutable ($asset)" "200 public, max-age=31536000, immutable" "$code $(hdr cache-control)"
  fi
  get /no-such-page/
  same "a 404 is not cached" "404 no-store" "$code $(hdr cache-control)"
  get /index.txt
  same "an RSC payload caches like HTML" "200 $html" "$code $(hdr cache-control)"
  # derive: the @feeds header in deploy/Caddyfile
  feeds="public, max-age=0, s-maxage=3600, stale-while-revalidate=86400"
  for feed in /robots.txt /changelog.xml /radar.json /radar.xml; do
    get "$feed"
    same "$feed caches like the feeds" "200 $feeds" "$code $(hdr cache-control)"
  done
fi

# robots.txt must not shut crawlers out. Cloudflare prepends a managed block
# that disallows / for named AI crawlers, so only a group that applies to
# User-agent: * counts.
get /robots.txt
blocked=$(tr -d '\r' <"$tmp/b" | awk '
  { sub(/#.*/, "") }
  !index($0, ":") { next }
  {
    key = tolower($0); sub(/[ \t]*:.*/, "", key); sub(/^[ \t]+/, "", key)
    val = $0; sub(/^[^:]*:[ \t]*/, "", val); sub(/[ \t]+$/, "", val)
  }
  key == "user-agent" { if (rules) { star = 0; rules = 0 }; if (val == "*") star = 1; next }
  { rules = 1 }
  key == "disallow" && val == "/" && star { print "Disallow: / under User-agent: *"; exit }')
if [ "$code" = 200 ] && [ -z "$blocked" ]; then
  ok "robots.txt lets crawlers in"
else
  fail "robots.txt lets crawlers in" "200, no Disallow: / under User-agent: *" "$code ${blocked:-}"
fi

# ── Markdown for agents (scripts/agent-files.mjs, the `Markdown for agents` block) ──
for path in /llms.txt /llms-full.txt /projects/chargehand/docs/quickstart.md /projects/chargehand/docs/index.md /projects/chargehand/docs/llms-full.txt /projects/chargehand.md; do
  get "$path"
  same "$path answers" 200 "$code"
done
get /projects/chargehand/docs/quickstart.md
case "$(hdr content-type)" in
  text/markdown*) ok "a docs page's .md file is text/markdown" ;;
  *) fail "a docs page's .md file is text/markdown" "text/markdown" "$(hdr content-type)" ;;
esac
if hdr link | grep -q 'rel="canonical"'; then
  ok "a .md file names its HTML page as canonical"
else
  fail "a .md file names its HTML page as canonical" "Link: <...>; rel=\"canonical\"" "$(hdr link)"
fi
get /projects/chargehand.md
if hdr link | grep -q '/projects/chargehand/>; rel="canonical"'; then
  ok "a dossier's .md file names the dossier as canonical"
else
  fail "a dossier's .md file names the dossier as canonical" "Link: <.../projects/chargehand/>; rel=\"canonical\"" "$(hdr link)"
fi
get /llms.txt
if grep -q '^# ' "$tmp/b" && grep -q 'docs/quickstart.md' "$tmp/b"; then
  ok "/llms.txt is an index that lists docs pages as Markdown"
else
  fail "/llms.txt is an index that lists docs pages as Markdown" "an H1 and .md links" "$(head -c 80 "$tmp/b")"
fi
# Content negotiation: the HTML URL, asking for Markdown, answers with the file and is not cacheable.
negotiate() {
  n=$((n + 1))
  curl -sS --max-time 30 -o "$tmp/b" -D "$tmp/h" -H 'Accept: text/markdown' "$base$1?cb=$run-$n" >/dev/null 2>&1
  code=$(head -1 "$tmp/h" | cut -d' ' -f2)
}
for path in /projects/chargehand/docs/quickstart/ /projects/chargehand/docs/ /projects/chargehand/ /writing/silent-deploys/; do
  negotiate "$path"
  case "$(hdr content-type)" in
    text/markdown*) ok "$path with Accept: text/markdown answers Markdown" ;;
    *) fail "$path with Accept: text/markdown answers Markdown" "text/markdown" "$code $(hdr content-type)" ;;
  esac
  case "$(hdr cache-control)" in
    *no-store*) ok "$path as Markdown is not cacheable" ;;
    *) fail "$path as Markdown is not cacheable" "no-store" "$(hdr cache-control)" ;;
  esac
done
# A private project has a page and no Markdown: no file, and the page itself when Markdown is asked for.
get /projects/synapse.md
if [ "$code" = 404 ]; then ok "a private dossier has no .md file"; else fail "a private dossier has no .md file" 404 "$code"; fi
negotiate /projects/synapse/
case "$code $(hdr content-type)" in
  "200 text/html"*) ok "a private dossier asked for Markdown answers its page" ;;
  *) fail "a private dossier asked for Markdown answers its page" "200 text/html" "$code $(hdr content-type)" ;;
esac
get /projects/chargehand/docs/quickstart/
case "$(hdr content-type)" in
  text/html*) ok "the same URL without the header is still HTML" ;;
  *) fail "the same URL without the header is still HTML" "text/html" "$(hdr content-type)" ;;
esac

echo
if [ "$failed" -gt 0 ]; then
  echo "caddy-test: $failed check(s) failed against $base"
  exit 1
fi
echo "caddy-test: all checks passed against $base"
