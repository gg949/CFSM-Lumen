#!/bin/sh
set -e
cd "$(dirname "$0")/.."
rm -rf dist && mkdir -p dist/assets
cp src/index.html dist/index.html
cp src/assets/style.css src/assets/app.js dist/assets/
node --check dist/assets/app.js
echo "dist:"; find dist -type f | sort
gzip -c dist/assets/app.js | wc -c | xargs echo "app.js gzip bytes:"
gzip -c dist/assets/style.css | wc -c | xargs echo "style.css gzip bytes:"
