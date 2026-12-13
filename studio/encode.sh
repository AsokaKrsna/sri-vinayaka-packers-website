#!/bin/sh
# Native video can only run backwards on a few browsers. Encode a mirrored
# second half so that either direction can use continuous hardware playback.
set -eu
if [ "$#" -eq 0 ]; then set -- wide portrait square cinema; fi
for variant do
  case "$variant" in
    wide) size=1440x900; delivery=1280:800; quality=22 ;;
    portrait) size=704x1408; delivery=640:1280; quality=22 ;;
    square) size=960x960; delivery=900:900; quality=22 ;;
    cinema) size=1440x648; delivery=1440:648; quality=22 ;;
    *) exit 1 ;;
  esac
  # A lightweight first frame fills the screen while the film buffers.
  convert -depth 8 -size "$size" "rgba:/tmp/$variant/0000.rgba" \
    -resize "${delivery%:*}" -quality 85 "../assets/film/move-$variant.webp"
  (
    cd "/tmp/$variant"
    for i in $(seq 0 432) $(seq 432 -1 0); do
      printf '%04d.rgba\n' "$i"
    done | xargs cat
  ) | ffmpeg -nostdin -loglevel error -y -f rawvideo -pixel_format rgba \
    -video_size "$size" -framerate 30 -i pipe:0 -vf "scale=$delivery:flags=lanczos:out_color_matrix=bt709" \
    -colorspace bt709 -color_primaries bt709 -color_trc bt709 -pix_fmt yuv420p \
    -c:v libx264 -threads 4 -preset medium -crf "$quality" -g 30 -movflags +faststart \
    "../assets/film/move-$variant.mp4"
done
