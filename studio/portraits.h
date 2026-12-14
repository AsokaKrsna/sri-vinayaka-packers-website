#pragma once
#include "story.h"
// Square studio compositions for the move guides and contact pages.
void portrait(int id) {
  if (id == 504) {
    // Services masthead. The same labelled cartons and truck as the film,
    // assembled on a gold plinth with a transparent surround.
    cam = view({.1, 1.64, 0}, {8, 5.92, 12.46}, 10.82, 0);
    cyl({.08, -.135, 0}, 4.99, .27, gold, 192);
    truck(1, 0);
    plant({-3.47, 0, .39}, 1.63);
    {
      Group stack(tr({-1.81, 0, 1.96}) * Y(.26));
      pack(0, {2.18, 1.18, 1.29}, 1, 1, 1, 1);
      Group parcel(tr({-.15, 1.18, .14}) * Y(-.47));
      pack(4, {1.29, .78, .85}, 1, 1, 1, 1);
    }
    {
      Group cartons(tr({.02, 0, 2.61}) * Y(-.13));
      pack(8, {1.04, .91, 1.08}, 1, 1, 1, 1);
    }
    return;
  }
  cam = view({0, .83, 0}, {2.54, 3.94, 7.16}, 4.3, .047);
  box({0, -.11, 0}, {100, .22, 100},
      id == 501   ? 0x99d1e0
      : id == 502 ? 0xffb725
      : id == 503 ? 0xf8c177
                  : 0xffdea3);
  if (id == 501) {
    Group office(Y(.23));
    box({-.26, .774, -.31}, {2.44, .096, 1.17}, oak, .04);
    for (float x : {-1.34f, .83f})
      for (float z : {-.766f, .139f})
        box({x, .37, z}, {.073, .736, .073}, navy, .016);
    for (int i = 0; i < 2; i++) {
      Group monitor(tr({-.91 + .92 * i, .82, -.49}) * Y(i ? -.17 : .17));
      box({0, .05, 0}, {.33, .06, .22}, steel, .024);
      box({0, .18, 0}, {.06, .26, .06}, steel, .009);
      box({0, .4, 0}, {.86, .54, .06}, ink, .03);
      box({0, .412, .032}, {.812, .472, .014}, {0x10356f, GLASS}, .007);
      box({0, .021, .416}, {.54, .031, .187}, cream, .014);
      for (int j = 0; j < 5; j++)
        box({0, .038, .35 + .034 * j}, {.51, .013, .026}, 0x879392);
    }
    plant({.699, .821, -.44}, .435);
    {
      Group chair(tr({-.82, 0, .74}) * Y(-.68));
      cyl({0, .263, 0}, .054, .46, steel);
      for (int j = 0; j < 5; j++) {
        Group wheel(Y(j * 1.2566f));
        rod({0, .147, 0}, {0, .105, .397}, .032, navy);
        ball({0, .066, .397}, V(.065), ink);
      }
      box({0, .51, 0}, {.64, .13, .573}, {blue, LINEN}, .063);
      box({0, .936, .267}, {.61, .831, .148}, {blue, LINEN}, .074);
    }
    {
      Group cartons(tr({.65, 0, .97}) * Y(.073));
      pack(8, {.74, .65, .78}, 1, 1, 1, 1);
      Group top(tr({0, .65, 0}) * Y(-.32));
      pack(9, {.68, .6, .67}, 1, 1, 1, 1);
    }
  } else if (id == 502) {
    cam = view({.9, 1.68, 0}, {8, 6.6, 10.46}, 9.34);
    truck(1, 0);
  } else if (id == 503) {
    cam = view({0, .789, 0}, {-3.6, 3.9, 7.2}, 3.82);
    {
      Group group(tr({-.38, 0, -.4}));
      pack(0, {1.96, 1.03, 1.03}, 1, 1, 1, 1);
    }
    {
      Group group(tr({-.22, 1.052, -.37}));
      pack(4, {1.39, .82, .56}, 1, 1, 1, 1);
    }
    {
      Group group(tr({.29, 0, .76}) * Y(.54));
      pack(8, {.74, .65, .78}, 1, 1, 1, 1);
    }
    plant({1.05, 0, -.018}, 1);
  } else {
    {
      Group g(tr({-.21, 0, -.34}) * Y(.27));
      furniture(0);
    }
    plant({1.14, 0, -.81}, 1.18);
    {
      Group g(tr({-.05, 0, .93}) * Y(.21));
      furniture(5);
      Group vase(tr({.164, .51, 0}));
      furniture(9);
    }
    {
      Group g(tr({-1.21, 0, .89}) * Y(-.28));
      pack(8, {.68, .63, .61}, 1, 1, 1, 1);
    }
  }
}
