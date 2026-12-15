#!/bin/bash
cd "$(dirname "$0")"
if [ -f "dist/index.html" ]; then
  open "dist/index.html"
else
  open "index.html"
fi
