#!/bin/sh
set -eu
compile() {
  g++ -O3 -ffast-math -march=native -fopenmp -std=c++17 "$1.cpp" -l:libembree4.so.4 -o "/tmp/$2"
}
compile scene film
compile plates plates
