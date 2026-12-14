#!/bin/sh
# One small sheet spans the entire trip. It can be drawn immediately while
# the browser is waiting for the requested high-resolution sheet or video.
set -eu
if [ "$#" -eq 0 ]; then set -- wide portrait square cinema; fi
for variant do
  case "$variant" in
    wide) size=384:240 ;;
    portrait) size=216:432 ;;
    cinema) size=440:198 ;;
    square) size=300:300 ;;
    *) exit 1 ;;
  esac
  ffmpeg -v error -y -nostdin -threads 2 -i "../assets/film/move-$variant.mp4" \
    -vf "select='eq(n,round(432*selected_n/35))',scale=$size:flags=lanczos,tile=6x6" \
    -frames:v 1 -c:v libwebp -quality 75 -compression_level 5 \
    "../assets/film/move-$variant-standby.webp"
done
