#pragma once
#include "render.h"
const int blue = 0x154dcc, navy = 0x11264b, gold = 0xffa51e, cream = 0xfff4dc,
          ink = 0x161b23;
Paint wood(0xac5e2b, WOOD), oak(0xe1a45d, WOOD), steel(0x899098, METAL),
    brass(0xeb9d35, METAL);
void plant(V pos, float k) {
  Group g(tr(pos) * S(k));
  cyl({0, .19, 0}, .17, .38, 0xc75834, 36, .24);
  cyl({0, .36, 0}, .25, .065, 0xe4824c);
  cyl({0, .395, 0}, .218, .01, 0x342623);
  for (int i = 0; i < 19; i++) {
    Group leaf(Y(i * 2.4f) * tr({.03, .37, 0}) * Z(-i * .061f));
    float h = 1.4f - i * .038f;
    rod({0, 0, 0}, {0, h * .57f, 0}, .009, 0x475821, 7);
    surface(12, 6, i % 2 ? 0x296b42 : 0x628642, [&](int, int, U uv) {
      float a = uv.x, b = uv.y * 2 - 1;
      vertex({a * a * .32f,
              (.31f + a * .82f) * h - a * a * .22f - b * b * .045f,
              sin(a * PI) * b * .13f},
             V(1, -a * .7f, b * .7f), uv);
    });
  }
}
void art(V p, float s, int n) {
  Group g(tr(p) * S(s));
  box({0, 0, 0}, {1, 1.22, .07}, wood, .02);
  box({0, 0, .036}, {.93, 1.15, .01}, cream);
  box({0, 0, .045}, {.78, .97, .01}, n ? 0xf4b45c : 0xecc89c);
  ball({-.1, .14, .052}, {.23, .23, .004}, n ? cream : 0xe55225, 44);
  for (int i = 0; i < 3; i++) {
    float h = .27f - i * .08f;
    surface(40, 1,
            i == 0   ? 0xd66c40
            : i == 1 ? 0x1b7371
                     : 0x14345b,
            [&](int, int, U uv) {
              float x = uv.x - .5f;
              vertex(
                  {x * .78f,
                   -.485f + uv.y * (h * 1.46f + .094f * sin(6 * x + i * 2 + n)),
                   .059f + i * .004f},
                  {0, 0, 1}, uv);
            });
  }
}
void room(float t, float shrink, bool arrival) {
  Group g(tr({0, -.24f * shrink, 0}));
  for (int i = 0; i < 19; i++)
    box({0, -.074, i * .29 - 2.61}, {8.68, .148, .289},
        {i % 2 ? 0xeab780 : 0xeebf91, WOOD}, .005);
  Group walls(tr({0, -4.4f * shrink, 0}));
  int paint = arrival ? 0x669b90 : 0xf4d8b5;
  box({1.52, 1.84, -2.5}, {5.55, 3.7, .16}, paint, .025);
  box({-4.04, 1.84, -2.5}, {.55, 3.7, .16}, paint);
  box({-2.5, .34, -2.5}, {2.65, .67, .16}, paint);
  box({-2.5, 3.43, -2.5}, {2.65, .53, .16}, paint);
  box({-2.5, 1.92, -2.63}, {2.67, 2.52, .025}, {0xffe7bd, GLOW});
  for (int i = 0; i < 4; i++)
    box({-3.78 + i * .85, 1.91, -2.43}, {.058, 2.54, .09}, cream);
  for (float y : {.68f, 2.59f, 3.15f})
    box({-2.51, y, -2.41}, {2.63, .06, .1}, cream);
  for (int i = 0; i < 12; i++)
    box({3 + i * .105, 1.84, -2.37}, {.071, 3.66, .12}, wood, .01);
  for (int i = 0; i < 22; i++)
    cyl({-3.94 + i * .042, 1.75, -2.2 + .027 * sin(i * 1.6)}, .048, 3.45,
        {0xfff2db, LINEN}, 10);
  box({0, .095, -2.36}, {8.6, .19, .07}, cream, .012);
  box({-4.21, 1.84, -.81}, {.15, 3.7, 3.4}, paint, .02);
  currentPass = GOODS;
  plant({-3.87, 0, -1.94}, 1.43);
  plant({3.75, 0, 1.65}, .86);
  currentPass = SET;
  for (float x : {-1.42f, 1.64f}) {
    float y = 2.86f + x * .085f;
    cyl({x, (3.65 + y) / 2, -1.75}, .012, 3.65 - y, ink);
    cyl({x, y, -1.75}, .23, .23, brass, 32, .085);
    ball({x, y - .12, -1.75}, V(.1), {0xffd697, GLOW});
  }
  currentPass = GOODS;
  for (int i = 0; i < 4; i++)
    box({0, .007 + i * .003, .66}, {4.65 - i * .23, .012, 2.68 - i * .23},
        {i == 0   ? 0xb14320
         : i == 1 ? 0xffdf9a
         : i == 2 ? 0xbe4d25
                  : 0xeb8540,
         LINEN},
        .005);
}
struct Item {
  V place, packed, size, bay;
  float yaw;
};
Item items[] = {
    {{0, 0, -1.33}, {0, 0, -1.25}, {2.53, 1.11, 1.03}, {1, 0, .44}, 0},
    {{3.24, 0, -1.48}, {3.03, 0, -.95}, {.99, 2.04, 1}, {-1.97, 0, .42}, -.15},
    {{-2.86, 0, .12}, {-2.62, 0, .08}, {1.72, .62, .65}, {-1.13, 0, -.52}, .72},
    {{2.05, 0, .95}, {1.72, 0, 1.05}, {1.14, 1.06, 1.04}, {-.87, 0, .44}, -.7},
    {{-2.86, .56, .12},
     {-2.59, 0, -1.22},
     {1.65, 1.09, .28},
     {-1.13, .63, -.52},
     .72},
    {{0, 0, .67}, {.06, 0, .62}, {1.44, .59, .87}, {.99, 0, -.57}, 0},
    {{-1.63, 0, -1.56}, {1.85, 0, -1.11}, {.51, 1.95, .49}, {2.02, 0, -.53}, 0},
    {{.06, 1.71, -2.31},
     {-1.28, 0, 1.37},
     {1.29, 1.39, .24},
     {.99, .6, -.57},
     0},
    {{-.32, .51, .73},
     {-.57, 0, 1.82},
     {.58, .51, .52},
     {-.98, 1.07, .46},
     .14},
    {{.32, .51, .6}, {.5, 0, 1.85}, {.56, .77, .55}, {.33, 1.12, .4}, 0}};
void furniture(int i) {
  if (i == 0 || i == 3) {
    int n = i == 0 ? 3 : 1;
    float w = n * .7f + .36f;
    Paint fabric(i ? 0xcc6027 : 0x155399, LINEN);
    for (float a : {-1.f, 1.f})
      for (float b : {-.35f, .35f})
        cyl({a * (w / 2 - .14), .1, b}, .044, .2, wood, 12, .058);
    box({0, .264, 0}, {w, .24, .95}, fabric, .085);
    box({0, .6, -.39}, {w, .81, .21}, fabric, .089);
    for (float a : {-1.f, 1.f})
      box({a * (w * .5f - .1), .497, 0}, {.21, .55, .97}, fabric, .095);
    for (int j = 0; j < n; j++) {
      float x = (j - (n - 1) * .5f) * .69f;
      box({x, .461, .093}, {.69, .207, .78}, fabric, .077);
      Group g(tr({x, .79, -.18}) * X(-.15));
      box({0, 0, 0}, {.696, .58, .23}, fabric, .11);
      for (float a : {-.15f, .15f})
        ball({a, 0, .113}, V(.019), fabric);
    }
    for (int j = 0; j < (i ? 1 : 2); j++) {
      Group g(tr({(j ? 1 : -1) * (w / 2 - .446), .775, .075}) * X(-.25) *
              Z(j ? -.27 : .27));
      box({0, 0, 0}, {.447, .45, .19}, {j ? 0xf6ecce : 0xffb527, LINEN}, .094);
    }
  } else if (i == 1) {
    box({0, 1, 0}, {.9, 2, .81}, {0xb9c6c4, METAL}, .057);
    for (float a : {-.216f, .216f}) {
      box({a, 1, .411}, {.427, 1.94, .13}, {0xdbe3dd, PLASTIC}, .04);
      box({a * .34, 1.16, .51}, {.039, .63, .064}, steel, .017);
    }
    box({.247, 1.64, .48}, {.16, .057, .01}, ink);
  } else if (i == 2) {
    for (float x : {-.68f, .68f})
      for (float z : {-.19f, .19f})
        cyl({x, .1, z}, .038, .2, ink);
    box({0, .344, 0}, {1.64, .42, .586}, wood, .026);
    for (int j = -1; j <= 1; j++) {
      box({j * .536, .347, .292}, {.526, .38, .023}, oak, .009);
      ball({j * .536, .39, .32}, V(.026), brass);
    }
  } else if (i == 4) {
    box({0, .548, 0}, {1.56, .92, .069}, ink, .026);
    box({0, .55, .037}, {1.513, .872, .008}, {0x071428, GLASS});
    for (float x : {-.57f, .57f})
      for (float z : {-.122f, .122f})
        rod({x, .115, 0}, {x * 1.08, .008, z}, .017, ink);
  } else if (i == 5) {
    box({0, .47, 0}, {1.39, .08, .783}, oak, .039);
    for (float x : {-.51f, .51f})
      for (float z : {-.24f, .24f})
        rod({x, .47, z}, {x * 1.15, 0, z * 1.12}, .048, wood, 16, .032);
  } else if (i == 6) {
    cyl({0, .035, 0}, .245, .069, brass);
    cyl({0, .879, 0}, .023, 1.72, brass);
    cyl({0, 1.68, 0}, .25, .389, cream, 36, .19);
  } else if (i == 7)
    art({0, .62, 0}, 1, 0);
  else if (i == 8)
    for (int j = 0; j < 5; j++) {
      Group g(Y(.23f * sin(j * 4.f)));
      box({0, .025 + j * .05, 0}, {.39, .048, .26}, j % 2 ? navy : cream, .005);
      box({0, .025 + j * .05, .131}, {.32, .034, .005}, j % 2 ? gold : wood);
    }
  else {
    ball({0, .18, 0}, {.151, .184, .151}, 0x037579);
    cyl({0, .345, 0}, .058, .163, 0x037579);
    for (int j = 0; j < 9; j++) {
      V end(.16 * cos(j * 2.4), .59 + .083 * sin(j * 6.7), .15 * sin(j * 2.4));
      rod({0, .36, 0}, end, .004, 0x276734, 6);
      ball(end, V(.048), j % 2 ? gold : cream);
    }
  }
}
void pack(int i, V s, float cover, float close, float seal, float label) {
  float w = s.x, h = s.y, d = s.z;
  if (cover < 1) {
    Group g(S(1 - .096f * cover));
    furniture(i);
  }
  if (!cover)
    return;
  bool padded = i == 0 || i == 1 || i == 3;
  if (padded) {
    Paint quilt(i == 1 ? 0xe1cdb1 : 0x163978, LINEN);
    float height = h * cover;
    box({0, height / 2, 0}, {w, height, d}, quilt, .066);
    for (float x = -w * .5f + .1f; x < w * .5f - .05f; x += .158f)
      box({x, height / 2, d * .5 - .005}, {.009, height * .9, .014},
          i == 1 ? 0xb19671 : 0x27538c, .004);
    for (float x : {-.31f, .31f}) {
      float width = seal * .084f;
      box({x * w, h * .5, 0}, {width, h + .02, d + .018}, gold, .013);
      if (width > .03)
        box({x * w, h * .37, d / 2 + .014}, {.09, .075, .028}, ink, .01);
    }
    box({0, h * .7, 0}, {(w + .024) * seal, .064, d + .03}, gold, .012);
  } else {
    int kraft = i % 2 ? 0xd69554 : 0xe3ab6a;
    float y = h * cover;
    for (float a : {-1.f, 1.f}) {
      box({0, y / 2, a * d / 2}, {w, y, .015}, kraft, .005);
      box({a * w / 2, y / 2, 0}, {.015, y, d}, kraft, .005);
      Group hinge(tr({0, y, a * d / 2}) * X(-a * (1 - close) * 2.18f));
      box({0, 0, -a * d * .25}, {w, .016, d * .498 * cover}, kraft, .004);
    }
    box({0, h + .014, -d * (1 - seal) * .5},
        {min(.16f, w * .24f), .014, d * seal}, blue, .002);
    if (seal > .6f)
      box({0, h - .089, d * .5 + .012},
          {min(.16f, w * .24f), .181 * (seal - .6) * 2.5, .01}, blue);
  }
  if (label > 0) {
    float k = min(.4f, w * .58f) * label;
    decal({0, h * .415, d * .5 + .026 + .25 * (1 - label)}, k, k * .59f, i);
  }
}
void household(float t, float truckX, bool arrive) {
  float stage = arrive ? e(t, 8.5, 9.11) : 1 - e(t, 1.05, 2.14);
  if (stage > .001)
    room(t, 1 - stage, arrive);
  currentPass = GOODS;
  for (int i = 0; i < 10; i++) {
    auto &it = items[i];
    float phase = arrive ? mix(2.9f, 0.f, sat((t - 8.71f) / 1.18f)) : t;
    float at = .55f + (9 - i) * .085f;
    float lift = e(phase, at, at + .78f), a = sin(lift * PI);
    float load = e(t, 3.59 + i * .104, 4.12 + i * .104) -
                 e(t, 7.59 + (9 - i) * .086, 8.05 + (9 - i) * .086);
    V place = it.place;
    if (arrive)
      place.x *= -1;
    V p = mix(place, it.packed, lift);
    p.y += a * (i == 7 ? .32f : .67f);
    V dest = it.bay + V(truckX, .97, 0);
    // Carry the parcel along the open side of the van. Lift to shelf
    // height before sliding it inside, keeping tall cartons below the roof.
    p.y -= .21f * (1 - stage);
    if (load > 0) {
      const float up = e(load, 0, .56), in = e(load, .65, 1);
      p = {mix(p.x, dest.x, e(load, 0, .84)),
           mix(p.y, dest.y, up) + .14 * sin(PI * load),
           mix(mix(p.z, 2.12f, e(load, 0, .38)), dest.z, in)};
    }
    float yaw = it.yaw * (arrive ? -1 : 1) * (1 - lift) + a * .41f -
                .25f * sin(load * PI);
    Group g(tr(p) * Y(yaw) * Z(a * .093));
    pack(i, it.size, e(phase, at + .24, at + .898),
         e(phase, at + .823, at + 1.027),
         e(phase, 2.11 + i * .03, 2.3 + i * .03),
         e(phase, 2.28 + i * .039, 2.48 + i * .039));
  }
}
