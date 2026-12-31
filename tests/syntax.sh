#!/bin/sh
# Every script of the page has to load: the other tests skip the ones that need a browser.
cd "$(dirname "$0")/.." || exit 1
bad=0
for f in public/*.js; do
  said=$(/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -e "try { checkSyntax('$f'); } catch (e) { print(e); }")
  [ -z "$said" ] || { echo "FAIL $f $said"; bad=1; }
done
# A text written twice silently replaces the first one.
twice=$(grep -oE "(^|[,{] *)[A-Za-z_0-9]+: \['" public/text.js | sed -E "s/^[,{ ]*//" | sort | uniq -d)
[ -z "$twice" ] || { echo "FAIL repeated texts: $twice"; bad=1; }
[ $bad = 0 ] && echo "ALL PASSED" || { echo "FAILED"; exit 1; }
