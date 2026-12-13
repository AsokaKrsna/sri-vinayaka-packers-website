#pragma once
#include "home.h"
void tyre(float spin) {
  rod({0, 0, -.18}, {0, 0, .18}, .505, 0x18191f, 48);
  for (int i = -2; i <= 2; i++)
    rod({0, 0, i * .07 - .027}, {0, 0, i * .07 + .027}, .519, 0x24252a, 48);
  rod({0, 0, .17}, {0, 0, .19}, .38, ink, 48);
  rod({0, 0, .19}, {0, 0, .207}, .309, steel, 48);
  rod({0, 0, .2}, {0, 0, .22}, .253, 0x394250, 48);
  rod({0, 0, .22}, {0, 0, .265}, .139, steel, 32);
  for (int j = 0; j < 8; j++) {
    Group wheel(Z(-spin + j * PI * .25));
    rod({.17, 0, .214}, {.17, 0, .238}, .028, cream, 6);
    rod({.277, 0, .2}, {.277, 0, .212}, .018, ink, 10);
  }
}
void truck(float closed, float distance) {
  Paint body(blue, PLASTIC), white(0xfff8e6, PLASTIC);
  box({.77, .78, 0}, {6.77, .35, 1.71}, ink, .05);
  box({0, 1.06, 0}, {5.23, .23, 2.24}, steel, .024);
  box({0, 1.14, 0}, {5.28, .08, 2.24}, wood, .013);
  box({0, 2.27, -1.091}, {5.23, 2.33, .074}, white);
  for (int i = 0; i < 17; i++)
    box({i * .311 - 2.49, 2.29, -1.04}, {.029, 2.24, .04}, steel);
  for (float a : {-1.f, 1.f}) {
    box({a * 2.59, 2.27, 0}, {.071, 2.33, 2.21}, white);
    box({a * 2.61, 2.27, 1.1}, {.08, 2.35, .11}, steel);
  }
  box({0, 3.47, 0}, {5.3, .107, 2.29}, steel, .026);
  box({0, 3.38, 1.12}, {5.29, .08, .07}, white, .02);
  if (closed > 0) {
    Group panel(tr({0, 3.37, 1.09}) * scale(M(1), V(1, closed, 1)));
    box({0, -1.1, 0}, {5.13, 2.2, .08}, white);
    for (int i = 0; i < 42; i++)
      box({i * .122 - 2.51, -1.1, .044}, {.03, 2.17, .013}, 0xf3eada, .005);

    float show = sat((2.2f * closed - .41f) / 1.42f);
    if (show > 0)
      surface(1, 1, {cream, MAT, 10}, [&](int, int, U uv) {
        float y = 1 - show + show * uv.y;
        vertex({4.51 * (uv.x - .5),
                (-.37 - 1.42 * y + 2.2 * (1 - closed)) / closed, .068},
               {0, 0, 1}, {uv.x, y});
      });
    box({0, -2.117, .05}, {5.08, .1, .028}, blue);
  }
  for (int i = 0; i < 12; i++)
    box({i * .44 - 2.42, 1.038, 1.126}, {.31, .064, .015},
        i % 2 ? gold : 0xce331d);
  // Rounded cab, beltline, glass, mirrors, signal lights and grille
  box({3.59, 1.83, 0}, {1.81, 2.17, 2.07}, body, .147);
  box({3.45, 2.96, 0}, {1.6, .26, 2.05}, body, .103);
  box({3.6, 2.38, 0}, {1.66, .87, 2.105}, {0x101d32, GLASS}, .09);
  box({4.44, 2.36, 0}, {.13, .88, 1.87}, {0x091429, GLASS}, .06);
  box({4.53, 1.5, 0}, {.055, .71, 1.51}, ink, .02);
  for (int i = 0; i < 6; i++)
    box({4.575, 1.24 + i * .095, 0}, {.05, .033, 1.48}, steel, .01);
  box({4.51, .79, 0}, {.25, .34, 2.19}, ink, .054);
  box({4.65, .78, 0}, {.025, .157, .57}, gold);
  for (float a : {-1.f, 1.f}) {
    Group side(a < 0 ? tr({7.2, 0, 0}) * Y(PI) : M(1));
    box({3.6, 1.77, 1.039}, {1.71, .075, .02}, gold);
    box({3.07, 2.38, 1.056}, {.058, .87, .03}, body);
    box({3.17, 1.64, 1.058}, {.232, .057, .049}, ink, .02);
    rod({4.28, 2.74, 1}, {4.34, 2.73, 1.34}, .023, ink);
    box({4.36, 2.53, 1.33}, {.135, .439, .177}, ink, .052);
  }
  for (float a : {-1.f, 1.f}) {
    box({4.51, 1.08, .834 * a}, {.11, .182, .342}, {0xffecbd, GLOW}, .031);
    box({4.51, 1.25, .91 * a}, {.09, .108, .167}, gold, .024);
    box({-2.61, .84, .87 * a}, {.1, .16, .32}, 0xed3012, .021);
  }
  for (float a : {-1.f, 1.f}) {
    box({.91, .596, .78 * a}, {2.42, .49, .54}, steel, .063);
    for (float x : {-.12f, 1.97f})
      box({x, .59, .798 * a}, {.11, .538, .58}, ink, .02);
    for (float x : {-1.55f, 3.73f}) {
      Group wheel(tr({x, .52, .984 * a}) * Y(a > 0 ? 0 : PI));
      tyre(a * distance / .52);
    }
  }
}
void signpost(V p, int id) {
  Group g(tr(p) * Y(-.55f));
  for (float x : {-.96f, .96f})
    cyl({x, 1.7, 0}, .054, 3.4, steel);
  box({0, 3.15, 0}, {3.53, .975, .085}, steel, .039);
  decal({0, 3.15, .049}, 3.48, .949, id);
}
void road(float t, float dist, float rise) {
  // Flyover over the river. All scenery moves in the truck's local frame.
  Group ground(tr({-dist, 0, 0}));
  {
    Group skyline(tr({0, -(1 - rise) * 32, 0}));
    box({52, -4, 0}, {440, .12, 310}, {0x4899ac, WATER});
    for (int i = -5; i < 30; i++) {
      float x = i * 5;
      ball({x, -6, -47 + 8 * sin(i * 3.1)}, {19, 10 + 8 * rand01(i), 16},
           0x507f78, 32);
      ball({x, -5, -28 + 1.6 * sin(i * 1.67)}, {9, 4 + 4 * rand01(i + 6), 9},
           0x668450, 20);
      if (i < 5 || i > 16) {
        for (int j = 0; j < 4; j++) {
          float h = 4 + rand01(i * 4 + j) * 12;
          V p(x + j * 3 - 4, h * .5 - 4, -21 + sin(j * 5 + i) * 5);
          box(p, {3.5, h, 3.3}, j % 2 ? 0xf4d1ac : 0xf8e4ca, .07);
          for (float a = 1; a < h; a += 1.15)
            box(p + V(0, a - h / 2, 1.62), {2.63, .55, .125}, 0x496679);
        }
      }
    }
  }
  box({55, -.51, 0}, {190, 1, 9},
      int(255 - 186 * rise) * 65536 + int(236 - 167 * rise) * 256 +
          int(203 - 120 * rise));
  for (int i = -5; i < 36; i++) {
    float x = i * 4;
    Group rail(tr({0, -(1 - rise) * 8, 0}));
    box({x, 0, -2.15}, {2.4, .016, .124}, cream);
    box({x, 0, 2.15}, {2.4, .016, .124}, cream);
    for (float a : {-1.f, 1.f}) {
      box({x, -2, 3 * a}, {.94, 3.48, .99}, 0xbdac9c, .053);
      box({x, .13, 4.28 * a}, {4, .27, .388}, cream, .02);
      box({x, .136, 4.28 * a}, {2, .28, .395}, ink);
      box({x, 0, 3.88 * a}, {4, .026, .078}, gold);
      if (a < 0) {
        box({x, .51, 4.28 * a}, {.115, .73, .114}, steel);
        box({x, .82, 4.28 * a}, {4, .166, .09}, steel);
      }
    }
    if (i % 4 == 0) {
      cyl({x, 3, -4.41}, .064, 6, steel);
      rod({x, 5.97, -4.41}, {x, 6.32, -2.58}, .053, steel);
      box({x, 6.29, -2.42}, {.48, .1, .71}, 0xfbca72, .045);
    }
  }
  Group towers(tr({0, -(1 - rise) * 14, 0}));
  for (int i : {36, 64}) {
    for (float a : {-1.f, 1.f}) {
      float z = a * 5.14;
      box({i, 4.61, z}, {.65, 11, .66}, cream, .05);
      for (int j = 1; j < 10; j++)
        for (int dir : {-1, 1})
          rod({i, 10 - j * .35, z}, {i + j * 1.34 * dir, 0, z}, .025, cream, 8);
    }
    box({i, 9.4, 0}, {.72, .57, 10}, cream, .06);
  }
  signpost({12, 0, -4.22}, 13);
  signpost({53, 0, -4.22}, 15);
  signpost({91, 0, -4.22}, 14);
}
