#!/usr/bin/env bash
# Clean-install check for the site repo. A stranger's "install" here is visiting the published site, so this acts as a
# stranger on a bare machine (fresh HOME, an empty working directory, a bare PATH, nothing from this checkout) and
# checks with curl alone that the site answers: the home page returns 200, the agent files the README's build step
# produces (llms.txt, llms-full.txt) and the feeds, sitemap and docs index it names exist, and every page that
# llms.txt lists returns 200. The site address is the repository's homepage field on GitHub. Exit 0 only when every
# step worked; a page that does not answer is a failure, never a skip.
# Optional: GH_TOKEN raises the GitHub API rate limit; it is never required.
set -euo pipefail

REPO=Egoushka/personal-website

fail() { echo "OUTSIDER-FAIL: $*" >&2; exit 1; }

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
export HOME="$work/home"
mkdir -p "$HOME" "$work/empty"
cd "$work/empty"
export PATH=/usr/local/bin:/usr/bin:/bin
unset XDG_CONFIG_HOME XDG_DATA_HOME XDG_CACHE_HOME

command -v curl >/dev/null || fail "curl is required on the machine"

auth=()
[ -z "${GH_TOKEN:-}" ] || auth=(-H "Authorization: Bearer $GH_TOKEN")

echo "== the site address, from the repository homepage"
code=$(curl -sS -o "$work/repo.json" -w '%{http_code}' ${auth[@]+"${auth[@]}"} \
  -H 'Accept: application/vnd.github+json' "https://api.github.com/repos/$REPO") \
  || fail "could not reach the GitHub API"
case "$code" in
  200) ;;
  403 | 429) fail "GitHub API rate limit (HTTP $code); set GH_TOKEN and retry" ;;
  *) fail "GitHub API answered HTTP $code for $REPO" ;;
esac
site=$(sed -n 's/.*"homepage": *"\([^"]*\)".*/\1/p' "$work/repo.json" | head -n 1)
site=${site%/}
[ -n "$site" ] || fail "$REPO has no homepage set, so a stranger cannot find the site"
echo "site: $site"

status() { curl -sS -L -o /dev/null -w '%{http_code}' -A 'outsider-check' "$1" || echo 000; }
need() {
  local code
  code=$(status "$site$1")
  [ "$code" = 200 ] || fail "$site$1 answered HTTP $code"
  echo "ok   $site$1"
}

echo "== the home page and the pages the README names"
need /
need /docs/
need /sitemap.xml
need /feed.xml
need /atom.xml
need /feed.json

echo "== llms.txt and llms-full.txt"
curl -fsSL -A 'outsider-check' "$site/llms.txt" -o "$work/llms.txt" || fail "$site/llms.txt does not answer"
grep -q '^# ' "$work/llms.txt" || fail "llms.txt has no H1 title"
grep -q '^> ' "$work/llms.txt" || fail "llms.txt has no summary line"
need /llms-full.txt

echo "== every page llms.txt lists returns 200"
grep -oE 'https://[A-Za-z0-9._~:/?#@!$&*+,;=%-]*' "$work/llms.txt" | sed 's/[.,;:)]*$//' \
  | grep -F "$site" | sort -u > "$work/listed"
n=$(wc -l < "$work/listed")
[ "$n" -gt 0 ] || fail "llms.txt lists no page of $site"
bad=0
while IFS= read -r url; do
  code=$(status "$url")
  if [ "$code" = 200 ]; then echo "ok   $url"; else echo "FAIL $url (HTTP $code)" >&2; bad=$((bad + 1)); fi
done < "$work/listed"
[ "$bad" -eq 0 ] || fail "$bad of $n listed pages do not answer 200"
echo "all $n listed pages answer 200"
