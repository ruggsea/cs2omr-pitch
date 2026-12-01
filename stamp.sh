#!/bin/sh
# writes version.txt (previous commit + UTC time) and commits everything
cd "$(dirname "$0")"; echo "v $(git rev-parse --short HEAD) $(date -u +%H:%MZ)" > version.txt
git add -A; git commit -qm "${1:-update}"; git pull -q --rebase; git push -q origin HEAD:main
