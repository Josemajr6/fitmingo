#!/bin/sh
# Every script of the page has to load: the other tests skip the ones that need a browser.
cd "$(dirname "$0")/.." || exit 1
bad=0
for f in public/*.js; do
  said=$(/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -e "try { checkSyntax('$f'); } catch (e) { print(e); }")
  [ -z "$said" ] || { echo "FAIL $f $said"; bad=1; }
done
[ $bad = 0 ] && echo "ALL PASSED" || { echo "FAILED"; exit 1; }
