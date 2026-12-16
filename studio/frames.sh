#!/bin/sh
# Emergency scroll frames for a slow or unresponsive video decoder.
# Each WebP holds 12 poses, covering 0.8 seconds in either direction.
set -eu
if [ "$#" -eq 0 ]; then set -- wide portrait square cinema; fi
for variant do
  case "$variant" in
    wide) size=1440:900 ;;
    portrait) size=480:960 ;;
    cinema) size=1440:648 ;;
    square) size=664:664 ;;
    *) exit 1 ;;
  esac
  ffmpeg -v error -y -nostdin -threads 3 -i "../assets/film/move-$variant.mp4" \
    -vf "select='lt(n,430)*not(mod(n,2))+eq(n,432)',scale=$size:flags=lanczos,tile=3x4" \
    -frames:v 18 -fps_mode passthrough -c:v libwebp -quality 82 -compression_level 4 \
    -start_number 0 "../assets/film/move-$variant-%02d.webp"
done
