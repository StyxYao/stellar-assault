#!/bin/zsh
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then
  echo "请先安装 Node.js 24 LTS，再重新打开。https://nodejs.org/"
  read -r "?回车退出"
  exit 1
fi
node lan.mjs --open
