#!/bin/sh
# Native video can only run backwards on a few browsers. Encode a mirrored
# second half so that either direction can use continuous hardware playback.
set -eu
for variant in wide portrait; do
  case "$variant" in
    wide) size=1440x900; delivery=1280:800; quality=22 ;;
    portrait) size=768x1440; delivery=640:1200; quality=22 ;;
  esac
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
