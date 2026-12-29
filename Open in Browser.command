#!/bin/zsh
# Starts Moontide quietly in the menu bar and opens it in your browser.
cd "${0:A:h}"
[[ -d Moontide.app ]] || ./build.sh
open -a "$PWD/Moontide.app" "moontide://browser"
