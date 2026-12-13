#!/bin/sh
set -eu
g++ -O3 -ffast-math -march=native -fopenmp -std=c++17 scene.cpp -l:libembree4.so.4 -o /tmp/film
