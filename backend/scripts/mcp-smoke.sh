#!/usr/bin/env bash
#
# Smoke test of a running ViewsMax MCP server, through the MCP Inspector CLI
# (the client Anthropic's connector docs say to test with).
#
#   VIEWSMAX_API_KEY=vmx_... backend/scripts/mcp-smoke.sh https://api.viewsmax.com/api/mcp
#
# Calls every read-only tool the server lists, on the account the key belongs
# to, and fails when a call
#   - comes back as an error (isError, or no result at all),
#   - returns more than MAX_CHARS characters (Claude Code refuses a result over
#     25,000 tokens; the server's own limit is 60,000 characters), or
#   - takes longer than MAX_SECONDS.
# Nothing is created, changed or deleted, so a read-only key is enough. Run it
# after a deploy; the more data the account has, the more it proves.
#
# Needs: node (npx) and jq.

set -uo pipefail

URL="${1:?Usage: VIEWSMAX_API_KEY=vmx_... $0 https://api.viewsmax.com/api/mcp}"
: "${VIEWSMAX_API_KEY:?Set VIEWSMAX_API_KEY to an MCP key (read-only is enough)}"
MAX_CHARS="${MAX_CHARS:-60000}"
MAX_SECONDS="${MAX_SECONDS:-30}"

command -v jq >/dev/null || { echo "jq is required" >&2; exit 2; }
command -v npx >/dev/null || { echo "node (npx) is required" >&2; exit 2; }

inspect() {
    npx -y @modelcontextprotocol/inspector --cli "$URL" --transport http \
        --header "Authorization: Bearer $VIEWSMAX_API_KEY" "$@" 2>&1
}

failures=0
called=""
RESULT="{}"

# call <tool> [key=value ...] — runs the tool, checks it, leaves its JSON in $RESULT.
call() {
    local tool="$1"; shift
    local started out seconds text chars problem=""
    started=$(date +%s)
    if [ $# -gt 0 ]; then
        out="$(inspect --method tools/call --tool-name "$tool" --tool-arg "$@")"
    else
        out="$(inspect --method tools/call --tool-name "$tool")"
    fi
    seconds=$(( $(date +%s) - started ))
    called="$called $tool"
    RESULT="{}"

    if ! jq -e '.content' >/dev/null 2>&1 <<<"$out"; then
        problem="no result: $(head -c 300 <<<"$out" | tr '\n' ' ')"
    elif [ "$(jq -r '.isError // false' <<<"$out")" = "true" ]; then
        problem="error: $(jq -r '.content[0].text' <<<"$out" | head -c 300)"
    else
        text="$(jq -r '.content[0].text' <<<"$out")"
        chars="$(jq -r '.content[0].text | length' <<<"$out")"
        RESULT="$text"
        if ! jq -e . >/dev/null 2>&1 <<<"$text"; then
            problem="result is not JSON"
        elif [ "$chars" -gt "$MAX_CHARS" ]; then
            problem="$chars characters (limit $MAX_CHARS)"
        elif [ "$seconds" -gt "$MAX_SECONDS" ]; then
            problem="${seconds}s (limit ${MAX_SECONDS}s)"
        fi
    fi

    if [ -n "$problem" ]; then
        failures=$((failures + 1))
        printf 'FAIL  %-28s %s\n' "$tool" "$problem"
    else
        printf 'ok    %-28s %6s chars  %2ss\n' "$tool" "$chars" "$seconds"
    fi
}

skip() {
    called="$called $1"
    printf 'skip  %-28s %s\n' "$1" "$2"
}

field() { jq -r "$1 // empty" <<<"$RESULT" 2>/dev/null; }

tools="$(inspect --method tools/list)"
if ! jq -e '.tools | length > 0' >/dev/null 2>&1 <<<"$tools"; then
    echo "FAIL  tools/list: $(head -c 300 <<<"$tools" | tr '\n' ' ')"
    exit 1
fi
echo "$URL lists $(jq '.tools | length' <<<"$tools") tools"

call list_connected_accounts
platform="$(field '.supported_platforms[0]')"
call list_brands

call list_posts
post="$(field '.posts[0].id')"
if [ -n "$post" ]; then call get_post "id=$post"; else skip get_post "the account has no posts"; fi

call list_offers
offer="$(field '.offers[0].id')"
if [ -n "$offer" ]; then call get_offer "id=$offer"; else skip get_offer "no offers to read (none yet, or the plan has no Monetization)"; fi
call get_offer_stats
call get_stats_timeseries

if [ -n "$platform" ]; then call get_connect_url "platform=$platform"; else skip get_connect_url "no platform is set up"; fi

call list_outliers
outlier_platform="$(field '.outliers[0].platform')"
outlier_video="$(field '.outliers[0].video_id')"
if [ -n "$outlier_video" ]; then
    call get_outlier "platform=$outlier_platform" "video_id=$outlier_video"
    call get_outlier_breakdown "platform=$outlier_platform" "video_id=$outlier_video"
else
    skip get_outlier "the outlier feed is empty"
    skip get_outlier_breakdown "the outlier feed is empty"
fi
call list_saved_outliers

# A read-only tool added to the server later has to be added here too.
for tool in $(jq -r '.tools[] | select(.annotations.readOnlyHint == true) | .name' <<<"$tools"); do
    case " $called " in
        *" $tool "*) ;;
        *) failures=$((failures + 1)); printf 'FAIL  %-28s %s\n' "$tool" "read-only tool this script does not call yet" ;;
    esac
done

if [ "$failures" -gt 0 ]; then
    echo "$failures problem(s)"
    exit 1
fi
echo "All read-only tools answered, within $MAX_CHARS characters and ${MAX_SECONDS}s."
