#!/bin/sh
# Run from studio/ after labels.py and build.sh. Frame endpoints are
# inclusive. The checklist fills two intervals so the set can change.
set -eu
mkdir -p /tmp/story
/tmp/plates set 4 1 $(seq 0 103) $(seq 121 181) $(seq 270 372)
/tmp/plates list 4 1 $(seq 88 136) $(seq 358 401)
/tmp/plates set 3 1 $(seq 182 269)
/tmp/plates set 12 1 $(seq 390 432)
for variant in wide portrait square cinema; do
  node motion.cjs "$variant"
  sh encode.sh "$variant"
  sh frames.sh "$variant"
  sh standby.sh "$variant"
done
