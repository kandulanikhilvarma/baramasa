#!/usr/bin/env bash
# Renders every image the shop uses. About ten minutes on a laptop processor.
set -e
BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
cd "$(dirname "$0")"
"$BLENDER" -b -P jars.py -- --shelf --samples 64
"$BLENDER" -b -P jars.py -- --months "${1:-1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20}" --open-only --samples 64 --size 720
node ../scripts/images.mjs
