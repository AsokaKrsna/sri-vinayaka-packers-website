#!/bin/sh
# Smaller streams for limited bandwidth, with the same frames, resolution,
# colour and mirrored timeline as the AVC masters. Requires FFmpeg and SVT-AV1.
set -eu
cd "$(dirname "$0")/../assets/film"
if [ "$#" -eq 0 ]; then set -- wide portrait cinema square; fi
for cut do
  ffmpeg -hide_banner -loglevel error -nostdin -y -threads 2 -i "move-$cut.mp4" \
    -an -c:v libsvtav1 -preset 8 -crf 36 -g 60 -svtav1-params "lp=3:film-grain=0" \
    -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
    -movflags +faststart "move-$cut-av1.mp4"
done
