#pragma once
#include "story.h"
// The film's mover at the Poranki desk, framed for the contact page.
void contactDesk() {
  cam = view({0, .65, 0}, {1.32, 1.77, 4.9}, 2.77, 0);
  cyl({0, -.033, 0}, 1.23, .066, gold, 192);
  // A low counter conceals the chair and supports the open laptop.
  box({.015, .248, .12}, {1.29, .494, .47}, navy, .055);
  box({.015, .52, .12}, {1.5, .075, .63}, oak, .035);
  box({.070, .274, .367}, {1.02, .35, .032}, 0xfffdf6, .016);
  decal({.07, .274, .384}, .91, .284, 10);
  box({0, .699, -.491}, {.618, .68, .128}, navy, .063);
  const int skin = 0xab5b35;
  Paint shirt(0x1855cb, LINEN);
  {
    Group staff(tr({0, -.54, -.258}));
    box({0, 1.232, 0}, {.5, .572, .331}, shirt, .148);
    cyl({0, 1.51, 0}, .094, .171, skin);
    cyl({0, 1.478, 0}, .14, .064, shirt, 32, .106);
    box({-.109, 1.32, .165}, {.118, .036, .006}, gold);
    for (int i = 0; i < 4; i++)
      ball({0, 1.391 - .083 * i, .167}, V(.011), cream);
    for (float a : {-1.f, 1.f}) {
      V shoulder(a * .226, 1.36, .012), elbow(a * .328, 1.185, .171),
          wrist(a * .182, 1.16, .358);
      ball(shoulder, V(.099), shirt);
      rod(shoulder, elbow, .097, shirt, 24, .077);
      ball(elbow, V(.075), skin);
      rod(elbow, wrist, .075, skin, 24, .047);
      ball(wrist + V(-a * .032, -.005, .04), {.067, .037, .081}, skin);
    }
    Group head(tr({0, 1.70, .025}) * Y(-.11f) * X(-.1f) * Z(.03f) * S(1.08));
    characterHead(12, true, skin, 0x20171a);
    // Padded headband, swivels and the articulated microphone.
    V last;
    for (int i = 0; i <= 32; ++i) {
      float a = i * PI / 32.f;
      V point(.215 * cos(a), .106 + .199 * sin(a), -.02);
      if (i) rod(last, point, .019, ink, 16);
      ball(point, V(.019), ink);
      last = point;
    }
    for (float a : {-1.f, 1.f}) {
      box({a * .214, .062, -.021}, {.032, .128, .044}, ink, .012);
      ball({a * .19, .004, 0}, {.054, .097, .083}, ink, 32);
      ball({a * .222, .004, 0}, {.042, .078, .068}, gold, 32);
      ball({a * .246, .004, 0}, {.022, .054, .05}, navy, 32);
    }
    line({{.247, -.034, .009}, {.221, -.074, .103},
          {.166, -.092, .181}, {.106, -.091, .211}}, .009, ink);
    ball({.098, -.091, .213}, {.036, .019, .021}, ink, 24);
  }
  // Laptop and a pair of taped, numbered cartons ready for collection.
  {
    Group workstation(tr({-.052, .573, .132}) * Y(-.18));
    box({0, 0, 0}, {.541, .024, .315}, steel, .01);
    Group lid(tr({0, 0, .152}) * X(.23));
    box({0, .167, 0}, {.541, .34, .025}, steel, .012);
    // Print the ribbon motif directly on the lid without raised geometry.
    for (int i = 0; i < 4; ++i) {
      Group spoke(tr({0, .17, .01251}) * Z(PI * .25f * i));
      surface(1, 1, 0xf4f2ec, [](int, int, U uv) {
        vertex({.079 * (uv.x - .5), .013 * (uv.y - .5), 0}, {0, 0, 1}, uv);
      });
    }
  }
  {
    Group cartons(tr({-.733, 0, .524}) * Y(-.23) * S(.56));
    pack(4, {.966, .702, .77}, 1, 1, 1, 1);
    Group upper(tr({.038, .744, .018}) * Y(.389));
    pack(8, {.714, .56, .64}, 1, 1, 1, 1);
  }
  plant({.949, 0, .202}, .389);
}

// Two crew members carry the same padded trunk. The hands are placed
// relative to its bottom corners, independently of the shoulder turns.
void carrier(float side) {
  const bool cap = side < 0;
  const int skin = cap ? 0xb66941 : 0xc68154;
  Paint polo(0x1754ca, LINEN);
  const float yaw = -side * 1.08;
  V at(side * .895, 0, .02);
  M facing = tr(at) * Y(yaw);
  {
    Group body(facing);
    for (float a : {-1.f, 1.f}) {
      V hip(.112 * a, .878, 0), foot(.169 * a, .134, side * a * .138);
      V knee = mix(foot, hip, .49f) + V(0, 0, .056);
      rod(hip, knee, .116, navy, 36, .097);
      ball(knee, V(.097), navy, 28);
      rod(knee, foot, .097, navy, 36, .082);
      Group shoe(tr(foot) * Y(a * .15));
      box({0, -.021, .043}, {.211, .146, .376}, ink, .065);
      ball({0, .023, -.016}, {.104, .092, .123}, ink, 32);
      box({0, -.108, .043}, {.216, .051, .376}, 0x252940, .024);
    }
    loft({{.795, .166, .113, 0},
          {.833, .224, .149, 0},
          {.91, .233, .151, 0},
          {.973, .218, .14, 0}},
         navy);
    uniform(true, polo, skin);
    Group head(tr({0, 1.724, .016}) * Y(-yaw - side * .22 + .095) * X(-.136) *
               Z(-side * .042) * S(1.10));
    characterHead(12, cap, skin, 0x20171a, 0);
  }
  for (float a : {-1.f, 1.f}) {
    V shoulder = V(facing * vec4(a * .232, 1.358, .011, 1));
    float z = side * a;
    V elbow(side * .856, 1.075, z * .358 + .059);
    V wrist(side * .634, .835, z * .219 + .089);
    sleeve(shoulder, elbow, polo, true);
    rod(mix(shoulder, elbow, .735f), elbow, .074, skin, 28);
    ball(elbow, V(.074), skin, 32);
    rod(elbow, wrist, .074, skin, 32, .046);
    ball(wrist, V(.047), skin, 28);
    ball({side * .581, .813, wrist.z}, {.078, .04, .058}, skin, 28);
    for (int i = 0; i < 4; i++) {
      V root(side * .548, .811, wrist.z + z * (.036 - .024 * i));
      finger(root, root + V(-side * .039, -.004, 0),
             root + V(-side * .075, .002, 0), root + V(-side * .093, .018, 0),
             .016, skin);
    }
    finger(wrist, wrist + V(.009 * side, .049, .021 * z),
           wrist + V(-.04 * side, .086, .016 * z),
           wrist + V(-.069 * side, .103, .012 * z), .023, skin);
  }
}
void teamPortrait() {
  cam = view({0, .94, 0}, {.68, 1.82, 6.8}, 3.42, 0);
  cyl({0, -.045, 0}, 1.55, .09, gold, 192);
  carrier(-1);
  carrier(1);
  {
    Group trunk(tr({0, .833, .089}));
    pack(0, {1.162, .61, .61}, 1, 1, 1, 0);
    box({0, .241, .324}, {.618, .22, .02}, cream, .009);
    decal({0, .241, .335}, .60, .189, 10);
  }
  plant({-1.23, 0, -.46}, .855);
  Group stack(tr({1.084, 0, -.627}) * Y(-.37) * S(.565));
  pack(4, {.99, .84, .81}, 1, 1, 1, 1);
  Group upper(tr({-.035, .866, -.012}) * Y(.57));
  pack(8, {.686, .60, .6}, 1, 1, 1, 1);
}

// Square studio compositions for the move guides and contact pages.
void portrait(int id) {
  if (id == 506)
    return teamPortrait();
  if (id == 505)
    return contactDesk();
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
