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
// The clipboard has its own camera. It can come forward while the main
// scene holds its perspective, hiding the change of set behind the paper.
float roadVisibility(float frame) { return pulse(frame, 181, 198, 250, 270); }
void story(float t, bool insert = false) {
  if (insert) {
    currentPass = LIST;
    manifest(t, t > 6);
    return;
  }
  if (t > 10.6f) {
    currentPass = ACTORS;
    handshake(t);
    cam = view({0, 1.305, 2}, {-.16, .11, 5.2}, 3.09, 0);
    return;
  }
  const float frame = t * 36;
  const bool arrive = t > 6.4f;
  const float truckX = 7.56f;
  const float onRoad = roadVisibility(frame);
  const float drive = e(frame, 176, 275) * 42;
  // One position for the room. The parcels and the walls supply the
  // movement. There is no separate focus pull as the packing begins.
  const Camera roomView = view({0, 1.34, 0}, {3.25, 4.75, 13.3}, 11.15, 0);
  cam = roomView;
  if (t > 3.1f) {
    Camera loading = view({4.3, 1.39, 0}, {-3.5, 5.8, 19}, 17.94, 0);
    Camera tracking = view({truckX + 1, 1.58, 0}, {4.65, 3.8, 15}, 11.55, 0);
    cam = blend(loading, tracking, pulse(frame, 151, 195, 253, 293));
    cam = blend(cam, roomView, e(frame, 301, 348));
  }
  if (onRoad > 0) {
    sky = V(.86, .91, 1);
    haze = .044f;
    currentPass = SET;
    Group rig(tr({truckX, -.21, 0}));
    road(drive);
  } else {
    currentPass = GROUND;
    box({0, -.26, 0}, {200, .1, 200}, 0xffeccb);
  }
  currentPass = SET;
  if (onRoad < 1 && (frame < 187 || frame > 263))
    household(t, truckX, arrive);
  if (t > 3.24f && t < 9.28f) {
    const float leave = 14 * e(frame, 314, 334);
    Group rig(tr({truckX + leave, -.21, 0}));
    currentPass = VAN;
    truck(1 - pulse(t, 3.26, 3.81, 4.99, 5.23) -
              pulse(t, 7.29, 7.64, 8.79, 9.2),
          drive + leave);
  }
}
