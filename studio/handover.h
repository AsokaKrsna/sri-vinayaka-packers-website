#pragma once
void manifest(float t, bool signing, float progress) {
  float q = signing ? t - 10 : t - 2.54f;
  V origin = signing ? V(0, 1.44, 3.03) : V(0, 1.56, 3.47);
  cam = blend(cam, view(origin, {.17, 1.27, 4.4}, 3.75, .073), progress);
  Group board(tr(origin + V(0, (q > .62 ? 1 : -1) * (1 - progress) * 6, 0)) *
              X(-.25f) * Z(.085 - .18 * q));
  box({0, 0, 0}, {1.39, 1.795, .084}, wood, .04);
  box({0, 0, .05}, {1.283, 1.69, .035}, cream, .01);
  decal({0, 0, .07}, 1.28, 1.69, 11);
  box({0, .829, .092}, {.56, .148, .063}, steel, .014);
  for (int i = 0; i < 10; i++) {
    float startTick = signing ? .19f : .125f;
    float k = e(q, startTick + i * .036f, startTick + .07f + i * .036f);
    V start(.37, .4 - i * .087, .078);
    if (k > 0)
      line({start, start + V(.026, -.024, 0) * min(1.f, k * 2),
            start + V(.026, -.024, 0) * min(1.f, k * 2) +
                V(.055, .067, 0) * max(0.f, k * 2 - 1)},
           .008, 0x137146);
  }
  // Leave the mark on the sheet from the moment the pad makes contact.
  constexpr float impact = .553f;
  if (q >= impact || signing) {
    Group stamp(tr({.29, -.518, .076}) * Z(.117));
    decal({0, 0, 0}, .524, .16, 12);
  }
  if (!signing) {
    float press = pulse(q, .342, impact, .59, .71);
    Group stamp(tr({.29 + (1 - press) * 2.7, -.518 + (1 - press) * .52,
                    .084 + (1 - press) * 1.68}) *
                Z(.117) * Y((1 - press) * 1.2));
    box({0, 0, .035}, {.56, .19, .064}, ink, .01);
    box({0, 0, .101}, {.58, .214, .074}, wood, .016);
    rod({0, 0, .14}, {0, 0, .35}, .084, 0x094830, 28, .048);
    ball({0, 0, .39}, V(.11), {0x0a794b, PLASTIC});
  } else {
    float signedBy = e(q, .5, .85), pen = pulse(q, .39, .53, .86, .995);
    V tip(-.27, -.672, .077);
    for (int i = 1; i <= signedBy * 92; i++) {
      float a = i / 92.f;
      V next(-.27 + .68 * a + .083 * sin(a * 32),
             -.662 + .079 * sin(a * 23) * (1 - a) + .027 * cos(51 * a), .077);
      rod(tip, next, .005, blue, 8);
      tip = next;
    }
    Group nib(tr(tip + V(2, 1, 1) * (1 - pen)) * Y(.928) * X(-.31));
    rod({0, 0, 0}, {0, 0, .14}, .004, brass, 16, .044);
    rod({0, 0, .14}, {0, 0, 1.17}, .046, navy);
    rod({0, 0, 1.17}, {0, 0, 1.22}, .048, brass);
    for (float a : {.18f, .21f, .78f})
      rod({0, 0, a}, {0, 0, a + .015}, .048, brass);
  }
}
// The hand points along local +Z, thumb up. Turning this same right hand
// around Y places the palms face to face without reflecting either hand.
const V wristOffset(-.034, .022, -.108);
void finger(V a, V b, V c, V d, float r, int skin) {
  // A smooth, tapered curve from the knuckle to the finger pad.
  auto curve = [&](float u) {
    V ab = mix(a, b, u), bc = mix(b, c, u), cd = mix(c, d, u);
    return mix(mix(ab, bc, u), mix(bc, cd, u), u);
  };
  for (int j = 0; j < 8; ++j) {
    float u = j / 8.f, v = (j + 1) / 8.f;
    float r0 = r * (1 - .24f * u), r1 = r * (1 - .24f * v);
    rod(curve(u), curve(v), r0, skin, 12, r1);
    ball(curve(v), V(r1), skin, 12);
  }
}

void rightHand(V wrist, M orientation, float closed, int skin) {
  Group hand(tr(wrist) * orientation * tr(-wristOffset));
  ball(wristOffset, V(.049), skin, 24);
  {
    Group palm(tr({-.026, .001, -.032}) * X(.39f));
    ball(V(0), {.032, .055, .093}, skin, 32);
    ball({-.001, -.002, -.039}, {.042, .051, .063}, skin, 24);
  }
  ball({-.012, .026, -.034}, {.029, .036, .054}, skin, 24);
  // Curve the fingertips under the grip as the palms touch. The knuckles
  // fan across the back of the hand, with a shorter, narrower little finger.
  for (int i = 0; i < 4; ++i) {
    float y = .031f - .022f * i, z = .025f - .01f * i;
    float len = i == 3 ? .76f : i == 2 ? .94f : 1.f;
    float curl = e(closed, .04f * i, .85f + .05f * i);
    V root(-.028, y, z - .017);
    V bend = mix(V(-.031, y - .01f, z + .029),
                 V(-.048, .042 - i * .022, .087 - .027 * i), curl);
    V pad = mix(V(-.028, y - .034f, z + .062 * len),
                V(-.055, -.044 - i * .012, .077 - .027 * i), curl);
    V tip = mix(V(-.023, y - .056f, z + .078 * len),
                V(-.007, -.074 * len, .048 - .026 * i), curl);
    finger(root, bend, pad, tip, .016f - .0008f * i, skin);
  }
  V joint = mix(V(-.012, .082, -.021), V(-.009, .066, -.013), closed);
  V pad = mix(V(.009, .096, .016), V(.048, .075, .004), closed);
  V tip = mix(V(-.005, .084, .042), V(.058, .035, .032), closed);
  finger({-.015, .036, -.052}, joint, pad, tip, .026, skin);
}

void characterHead(float t, bool mover, int skin, int hair) {
  ball({0, .027, 0}, {.162, .199, .165}, skin, 40);
  ball({0, -.031, .03}, {.146, .146, .152}, skin, 40);
  for (float a : {-1.f, 1.f}) {
    ball({a * .156, -.005, 0}, {.034, .051, .035}, skin);
    ball({a * .164, -.006, .012}, {.024, .032, .027}, 0x974627);
    float blink = 1 - .95f * pulse(t, 11.43, 11.49, 11.51, 11.58);
    ball({a * .065, .017, .153}, {.02, .021 * blink, .014}, hair);
    ball({a * .061, .023, .166}, {.005, .005 * blink, .004}, cream);
    line({{a * .035, .056, .151},
          {a * .067, .067, .143},
          {a * .096, .059, .126}},
         .009, hair);
  }
  ball({0, -.016, .18}, {.034, .03, .034}, skin);
  for (int i = -10; i < 11; i++) {
    float x = i * .0063f;
    ball({x, -.085 + 5 * x * x, .167 - 3 * x * x},
         {.008, .014 - 2 * x * x, .006}, 0x63221a, 10);
    ball({x, -.08 + 4.25 * x * x, .172 - 3 * x * x},
         {.006, .009 - 2 * x * x, .004}, cream, 10);
  }
  ball({0, .072, -.058}, {.173, .18, .158}, hair, 36);
  for (float a : {-1.f, 1.f})
    ball({a * .139, .087, 0}, {.033, .087, .087}, hair);
  if (mover) {
    ball({0, .155, -.012}, {.191, .127, .19}, blue, 32);
    ball({0, .117, .157}, {.192, .017, .156}, navy, 32);
    box({0, .18, .176}, {.089, .033, .01}, gold, .004);
  } else {
    for (int i = 0; i < 7; i++)
      ball({-.124 + .039 * i, .145 + .028 * sin(i * .61), .064},
           {.061, .092, .104}, hair, 24);
    for (float a : {-1.f, 1.f}) {
      Group moustache(tr({a * .035, -.047, .179}) * Z(-a * .21));
      ball({0, 0, 0}, {.041, .012, .011}, hair);
    }
  }
}
void person(float t, float side, V grip, V base) {
  bool mover = side < 0;
  Paint shirt(mover ? 0x1855cb : 0xfdf1d6, LINEN);
  int skin = mover ? 0xab5b35 : 0xc67a4e, hair = 0x20171a;
  float bow = pulse(t, 11.28, 11.58, 11.68, 12);
  float reach = e(t, 10.87, 11.385);
  float yaw = -side * (.71f + .41f * reach);
  V shoulder, relaxed;
  {
    Group body(tr(base) * Y(yaw));
    for (float a : {-1.f, 1.f}) {
      V hip(a * .116, .88, 0), foot(a * .158, .13, a * side * .078);
      float gait = e(t, 10.51, 11.46);
      float step = sin(PI * gait * 5) * a * sin(PI * gait);
      foot += V(.094 * step, .113 * max(0.f, step), .22 * step);
      rod(hip, foot, .121, navy, 20, .089);
      ball(foot + V(0, -.04, .054), {.112, .09, .193}, ink);
    }
    box({0, .917, 0}, {.456, .28, .297}, navy, .086);
    box({0, 1.232, 0}, {.5, .572, .331}, shirt, .148);
    box({0, 1.017, 0}, {.466, .129, .313}, shirt, .043);
    cyl({0, 1.51, 0}, .094, .171, skin);
    cyl({0, 1.478, 0}, .14, .064, shirt, 32, .106);
    for (int i = 0; i < 4; i++)
      ball({0, 1.391 - .083 * i, .167}, V(.011), mover ? cream : wood);
    if (mover)
      box({-.109, 1.32, .165}, {.118, .036, .006}, gold);
    else
      box({.107, 1.303, .161}, {.122, .116, .015}, 0xe5d5b9, .007);
    // Each character faces local +Z. Their own right is always local -X.
    // Only their position in the room and their yaw depend on screen side.
    shoulder = V(Group::model * vec4(-.222, 1.36, .012, 1));
    relaxed = V(Group::model * vec4(-.295, .824, .101, 1));
    V down(.251, 1.344, 0);
    V elbow = down + V(.051, -.266, -.043);
    V resting = down + V(.045, -.526, .093);
    ball(down, V(.098), shirt);
    rod(down, elbow, .097, shirt, 20, .079);
    ball(elbow, V(.073), skin);
    rod(elbow, resting, .072, skin, 18, .05);
    ball(resting, {.064, .109, .061}, skin);
    Group head(tr({0, 1.694 - .032 * bow, .025 + .048 * bow}) *
               Y(side * .12 * reach) * X(.15 * bow - .017));
    characterHead(t, mover, skin, hair);
  }
  // Lift both right wrists toward one grip, keeping the elbows bent down
  // and out of the chest. The upper arm and forearm have equal length.
  M facing = Y(-side * PI * .5f);
  M orientation = Y(mix(yaw, -side * PI * .5f, reach)) *
                  X(1.25f * (1 - reach));
  V wrist = mix(relaxed, grip + V(facing * vec4(wristOffset, 0)), reach);
  wrist.y += .052f * sin(reach * PI);
  V axis = normalize(wrist - shoulder);
  V pole = V(Y(yaw) * vec4(-.58, -1, -.38, 0));
  V bend = normalize(pole - axis * dot(pole, axis));
  float span = length(wrist - shoulder) * .5f;
  V elbow = mix(shoulder, wrist, .5f) +
            bend * sqrt(max(0.f, .327f * .327f - span * span));
  V cuff = mix(shoulder, elbow, .75f);
  ball(shoulder, V(.099), shirt);
  rod(shoulder, cuff, .1, shirt, 24, .082);
  rod(cuff, elbow, .075, skin, 24, .073);
  ball(elbow, V(.073), skin);
  rod(elbow, wrist, .073, skin, 24, .048);
  rightHand(wrist, orientation, e(t, 11.35, 11.555), skin);
}
void handshake(float t) {
  float join = e(t, 10.88, 11.46), shake = e(t, 11.43, 12);
  float pump = .061f * sin(shake * PI * 3) * (1 - .55f * shake);
  V grip(0, 1.135 + pump - .22 * (1 - join), 2.14);
  for (float a : {-1.f, 1.f}) {
    float enter = 1 - e(t, 10.51, 11.07);
    float distance = 1.94 * enter + (1 - join) * 1.04;
    person(t, a, grip + V(a * (distance - .108 * (1 - join)), -.064 * enter, 0),
           {a * (.557 + distance), .022 * abs(sin(PI * 5 * e(t, 10.51, 11.46))),
            1.81});
  }
  cam = blend(cam,
              view({0, 1.34, 2}, {.38 - .74 * shake, .09, 3.87},
                   2.96 - .21 * shake, .047),
              e(t, 10.92, 11.54));
}
