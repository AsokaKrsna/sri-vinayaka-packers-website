#pragma once
#include "home.h"
#include "truck.h"
Camera blend(Camera a, Camera b, float k) {
  return {mix(a.eye, b.eye, k), mix(a.target, b.target, k),
          mix(a.width, b.width, k), mix(a.aperture, b.aperture, k)};
}
Camera view(V c, V offset, float w, float lens = .095) {
  return {c + offset, c, w, lens};
}
#include "handover.h"
void story(float t) {
  currentPass = SET;
  float highway = pulse(t, 5.06, 5.55, 7.07, 7.55);
  float drive = e(t, 5.11, 7.49) * 102;
  float tx = 7.56f;
  bool arrive = t >= 6.4;
  float wide = pulse(t, 3.31, 3.94, 8.27, 9.03);
  float roll = pulse(t, 4.32, 5.16, 7.66, 8.38);
  float az = mix(.31f, -.47f, e(t, 0, 2.74));
  Camera roomcam =
      view({0, 1.51, 0},
           {10 * sin(az), 2.56 + e(t, .3, 2.8) * 2.86, 10 * cos(az)}, 10.96);
  Camera close = view({.04, 1.03, .61}, {-1.39, 1.15, 4.55}, 3.21, .115);
  roomcam = blend(roomcam, close, pulse(t, .08, .85, 1, 1.55));
  roomcam = blend(roomcam, view({-.47, .69, -.64}, {1.64, 1.58, 4.3}, 5.76),
                  pulse(t, 1.44, 2.15, 2.39, 2.98));
  if (arrive)
    roomcam =
        view({0, 1.46, 0},
             {-3.44 + e(t, 8.97, 10.25) * 6.53, 4.1 - e(t, 9, 10) * 1.64, 10},
             11.12);
  cam = blend(roomcam, view({4.3, 1.41, 0}, {-3.95, 6.25, 16}, 17.94), wide);
  cam = blend(cam, view({tx + .89, 1.76, 0}, {.82, 2.48, 11.47}, 9.93), roll);
  float turn = e(t, 5.43, 6.91);
  float aerial = pulse(t, 5.51, 6.12, 6.38, 6.95);
  Camera chase = view({tx + 1, 1.45, 0},
                      {mix(-7.f, 8.55f, turn), 1.23 + 12.8 * aerial, 10.79},
                      11.66 + 10.9 * aerial, .132);
  cam = blend(cam, chase, highway);
  sky = mix(sky, V(.87, .89, 1), highway);
  haze = .030f * highway;
  sun = normalize(mix(sun, V(.46, .52, -.49), highway));
  key = mix(key, V(1.89, 1.34, .79), highway);
  soft = .18f - .12f * highway;
  if (highway < 1) {
    box({0, -.26 - 4 * highway, 0}, {200, .1, 200}, 0xffeccb);
    if (highway == 0 || t < 5.26 || t > 7.28) {
      Group load(tr({0, .21 * highway, 0}));
      household(t, tx, arrive);
    }
  }
  if (t > 3.24 && t < 9.28) {
    Group rig(tr({tx, -.21 * (1 - highway), 0}));
    currentPass = SET;
    if (highway > 0)
      road(t, drive, highway);
    currentPass = VAN;
    truck(1 - pulse(t, 3.26, 3.81, 4.99, 5.23) -
              pulse(t, 7.29, 7.64, 8.79, 9.2),
          drive);
  }
  // Keep the imprint in focus as the stamp lifts away.
  float check = pulse(t, 2.47, 2.87, 3.43, 3.79);
  float sign = pulse(t, 9.96, 10.29, 10.88, 11.28);
  currentPass = ACTORS;
  if (t > 10.51)
    handshake(t);
  currentPass = LIST;
  if (check > 0 || sign > 0)
    manifest(t, arrive, check + sign);
}
