#!/bin/sh
# Extract the actual shots without the baked-in titles. Captions use HTML
# to stay legible on a phone, even if images are still arriving.
set -eu
cd "$(dirname "$0")/../assets/film"
mkdir -p pictures
shot() {
  ffmpeg -hide_banner -loglevel error -threads 2 -nostdin -y -i "move-$1.mp4" \
    -vf "select='eq(n,$2)',$3" -frames:v 1 -c:v libwebp -quality 87 \
    -compression_level 5 "pictures/$4.webp"
}
shot wide 26 'crop=1072:660:732:372' home
shot wide 80 'crop=1008:592:456:504' packed
shot wide 120 'crop=674:920:616:156' checked
shot wide 155 'crop=1460:550:230:556,scale=1100:-2:flags=lanczos' loading
shot wide 222 'scale=1440:900:flags=lanczos' road
shot wide 351 'crop=1000:680:40:310' unpacked
shot wide 389 'crop=882:864:914:162' signed
shot wide 432 'crop=1044:950:876:250' handshake
