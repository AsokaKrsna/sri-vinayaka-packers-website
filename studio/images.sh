#!/bin/sh
set -eu
for asset in 500-home 501-office 502-intercity 503-quote; do
  convert "/tmp/render/0${asset%-*}.ppm" -resize 900 -quality 87 "../assets/film/${asset#*-}.webp"
done
convert /tmp/render/0000.ppm -resize 1104 -quality 84 ../assets/film/opening.webp
convert /tmp/render/0201.ppm -resize '1200x630^' -gravity center -extent 1200x630 -quality 89 ../assets/film/share.jpg
# Transparent illustrations for Services, Contact and About us.
convert /tmp/render/0504.ppm -transparent magenta -trim +repage -resize 1200 -quality 93 ../assets/film/fleet.webp
convert /tmp/render/0505.ppm -transparent magenta -trim +repage -resize 1200 -quality 93 ../assets/film/contact.webp
convert /tmp/render/0506.ppm -transparent magenta -trim +repage -resize 1200 -quality 93 ../assets/film/team.webp
