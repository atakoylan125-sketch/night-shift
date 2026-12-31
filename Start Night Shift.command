#!/bin/zsh
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:$HOME/.devin/bin"
if ! command -v node >/dev/null && [[ -s "$HOME/.nvm/nvm.sh" ]]; then
 source "$HOME/.nvm/nvm.sh"
fi
if ! command -v node >/dev/null || ! node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>22||a===22&&b>=13?0:1)'; then
 echo "Install Node.js 22.13 or later from https://nodejs.org/en/download and open Night Shift again."
 read "?Press Return to close."
 exit 1
fi
node worker/companion.mjs
if [[ $? -ne 0 ]]; then read "?Press Return to close."; exit 1; fi
