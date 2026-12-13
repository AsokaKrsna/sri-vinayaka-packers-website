#!/bin/sh
# Offline compositor. Run from studio/ after rendering the colour frames.
set -eu
mkdir -p /tmp/studio-mattes
g++ -O3 -ffast-math -march=native -fopenmp -std=c++17 matte.cpp -l:libembree4.so.4 -o /tmp/matte
/tmp/matte
for variant in wide portrait square cinema; do
  node motion.cjs "$variant"
  sh encode.sh "$variant"
done
