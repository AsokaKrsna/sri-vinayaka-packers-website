#pragma once
void manifest(float t, bool signing) {
  float q = signing ? t - 10 : t - 2.54f;
  V origin = signing ? V(0, 1.44, 3.03) : V(0, 1.56, 3.47);
  cam = view(origin, {.17, 1.27, 4.4}, 3.75, 0);
  Group board(tr(origin) * X(-.25f) * Z(.085 - .18 * q));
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
    float press = pulse(q, .286, impact, .604, .815);
    if (press <= 0)
      return;
    Group stamp(tr({.29 + (1 - press) * .59, -.518 + (1 - press) * .16,
                    .084 + (1 - press) * .46}) *
                Z(.117) * Y((1 - press) * .61) * S(e(press, 0, .54)));
    box({0, 0, .035}, {.56, .19, .064}, ink, .01);
    box({0, 0, .101}, {.58, .214, .074}, wood, .016);
    rod({0, 0, .14}, {0, 0, .35}, .084, 0x094830, 28, .048);
    ball({0, 0, .39}, V(.11), {0x0a794b, PLASTIC});
  } else {
    float signedBy = e(q, .5, .85), pen = pulse(q, .29, .5, .85, 1.07);
    V tip(-.27, -.672, .077);
    for (int i = 1; i <= signedBy * 92; i++) {
      float a = i / 92.f;
      V next(-.27 + .68 * a + .083 * sin(a * 32),
             -.662 + .079 * sin(a * 23) * (1 - a) + .027 * cos(51 * a), .077);
      rod(tip, next, .005, blue, 8);
      tip = next;
    }
    if (pen <= 0)
      return;
    Group nib(tr(tip + V(.23, .18, .42) * (1 - pen)) * Y(.72) * X(-.54) *
              S(.91f * e(pen, 0, .72)));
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

// Model the fingers together, from a broad palm to a softly rounded edge.
// A few shallow folds suggest knuckles without thin, separate fingertips.
// Coordinates run from the wrist to the tip, with the thumb at the top.
void rightHand(V elbow, V wrist, M orientation, float closed, int skin) {
  Group hand(tr(wrist) * orientation * tr(-wristOffset));
  struct Section {
    V upper, lower;
    float radius;
  };
  // Opposite edges of the same hand. During contact the thumb side
  // travels farther around the other palm than the little finger does.
  Section sections[] = {
      {{-.034, .068, -.104}, {-.034, -.024, -.104}, .047},
      {{-.030, .063, -.066}, {-.030, -.038, -.068}, .041},
      {{-.026, .054, -.024}, {-.026, -.052, -.039}, .034},
      {mix(V(-.027, .045, .016), V(-.028, .048, .021), closed),
       mix(V(-.025, -.062, -.005), V(-.028, -.058, -.015), closed), .031},
      {mix(V(-.027, .037, .054), V(-.033, .028, .056), closed),
       mix(V(-.024, -.069, .029), V(-.030, -.064, -.003), closed), .026},
      {mix(V(-.025, .025, .080), V(-.036, -.004, .070), closed),
       mix(V(-.021, -.068, .051), V(-.028, -.072, .003), closed), .021},
      {mix(V(-.022, .004, .093), V(-.032, -.043, .069), closed),
       mix(V(-.020, -.056, .071), V(-.021, -.077, .015), closed), .017},
      {mix(V(-.021, -.022, .096), V(-.014, -.066, .054), closed),
       mix(V(-.021, -.023, .096), V(-.014, -.067, .053), closed), .001},
  };
  // Blend the last part of the forearm into the wrist on the same surface.
  V arm = transpose(mat3(orientation)) * (elbow - wrist);
  V across = normalize(cross(arm, V(0, 1, 0)));
  V up = normalize(cross(across, arm));
  auto point = [&](float u, float t) {
    float pos = 9 * sat(t) - 1;
    int i = min(7, int(floor(pos)));
    // Smoothly blend consecutive elliptical sections.
    auto sample = [&](int j) {
      if (j <= 0) {
        float along = j < 0 ? 1.f : .14f;
        return wristOffset + along * arm +
               mix(.047f, .073f, along) *
                   (across * cos(u * 2 * PI) + up * sin(u * 2 * PI));
      }
      auto part = sections[min(j - 1, 7)];
      float side = sin(u * 2 * PI);
      float profile =
          1 - .132f * e(t, .51, .77) * pow(abs(cos(PI * 2 * side)), 8.f);
      return mix(part.lower, part.upper, .5f + .5f * side) +
             V(part.radius * profile * cos(u * 2 * PI), 0, 0);
    };
    V a = sample(i - 1), b = sample(i), c = sample(i + 1), d = sample(i + 2);
    float f = pos - i;
    if (i < 0)
      return mix(b, c, f);
    if (i == 0)
      a = b + (b - c);
    return b + .5f * f *
                   ((c - a) + f * ((2.f * a - 5.f * b + 4.f * c - d) +
                                   f * (3.f * (b - c) + d - a)));
  };
  surface(80, 54, skin, [&](int, int, U uv) {
    V du = point(uv.x + .001f, uv.y) - point(uv.x - .001f, uv.y);
    V dv = point(uv.x, uv.y + .001f) - point(uv.x, uv.y - .001f);
    vertex(point(uv.x, uv.y), cross(du, dv), uv);
  });
  // Keep the thumb close to the pad even before the hands meet.
  finger({-.021, .034, -.063}, {-.008, .062, -.043},
         mix(V(.003, .079, -.014), V(.036, .070, -.004), closed),
         mix(V(.006, .074, .010), V(.052, .034, .020), closed), .027, skin);
}

// Loft a smooth profile through horizontal rings. Each row gives the
// height, the two radii and the forward offset of the centre.
void loft(std::initializer_list<vec4> rows, Paint finish) {
  int last = rows.size() - 1;
  auto at = [&](int i) { return rows.begin()[clamp(i, 0, last)]; };
  surface(64, last * 5, finish, [&](int, int j, U uv) {
    int i = min(j / 5, last - 1);
    float s = (j - i * 5) * .2f;
    vec4 a = at(i), b = at(i + 1), t = (b - at(i - 1)) * .5f,
         u = (at(i + 2) - a) * .5f;
    vec4 c = 3.f * (b - a) - 2.f * t - u, d = t + u - 2.f * (b - a);
    vec4 p = a + s * (t + s * (c + s * d)),
         dp = t + s * (2.f * c + 3.f * s * d);
    float x = sin(2 * PI * uv.x), z = cos(2 * PI * uv.x);
    V around(p.y * z, 0, -p.z * x), up(dp.y * x, dp.x, dp.w + dp.z * z);
    vertex({p.y * x, p.x, p.w + p.z * z}, cross(around, up), uv);
  });
}
void characterHead(float t, bool mover, int skin, int hair, float gaze = .008f) {
  loft({{-.174, .004, .005, .066},
        {-.168, .052, .055, .066},
        {-.14, .093, .11, .037},
        {-.085, .134, .153, .012},
        {-.026, .152, .169, .001},
        {.047, .156, .164, -.004},
        {.129, .139, .14, -.011},
        {.19, .089, .077, -.014},
        {.207, .005, .005, -.014}},
       skin);
  ball({0, .066, -.061}, {.167, .168, .134}, hair, 48);
  const float blink = 1 - .96f * (mover ? pulse(t, 11.18, 11.24, 11.25, 11.32)
                                        : pulse(t, 11.53, 11.59, 11.61, 11.67));
  for (float a : {-1.f, 1.f}) {
    ball({a * .15, -.008, -.006}, {.032, .046, .029}, skin, 28);
    ball({a * .158, -.007, .013}, {.017, .027, .011},
         mover ? 0x90422a : 0xaa5738, 28);
    ball({a * .138, .071, .01}, {.027, .079, .06}, hair, 36);
    // A short upper lid and a catchlight keep the gaze readable in profile.
    Group eye(tr({a * .059, .012, .145}) * Y(a * .39));
    ball(V(0), {.026, .020 * blink, .010}, 0xfff5dc, 36);
    const float look = (mover ? 1 : -1) * gaze - a * .0045;
    ball({look, 0, .005}, {.016, .019 * blink, .009}, 0x44221b, 32);
    ball({look, 0, .010}, {.011, .014 * blink, .006}, 0x160f17, 24);
    ball({look - .004, .006 * blink, .016}, {.004, .004 * blink, .002},
         {cream, GLOW}, 20);
    for (int i = 0; i < 16; i++) {
      auto lid = [&](float x) {
        return V(a * x * .027, (1 - x * x) * .018 * blink, .004 - .003 * x * x);
      };
      auto brow = [&](float x) {
        return V(a * x * .033, .042 + .009 * (1 - x * x) - .003 * x,
                 -.002 - .006 * x * x);
      };
      float x = i * .125f - 1;
      rod(lid(x), lid(x + .125f), .0028, hair, 12);
      rod(brow(x), brow(x + .125f), .0085 - .003 * x, hair, 14,
          .0085 - .003 * (x + .125f));
    }
  }
  ball({0, -.011, .163}, {.021, .043, .021}, skin, 32);
  ball({0, -.025, .18}, {.027, .022, .026}, skin, 32);
  for (float a : {-1.f, 1.f})
    ball({a * .019, -.034, .172}, {.014, .011, .015}, skin, 24);
  // Follow the curvature of the jaw with two continuous smile contours.
  for (int i = 0; i < 2; ++i)
    surface(48, 6, i ? 0xfff8e6 : 0x68211e, [&](int, int, U uv) {
      float u = 2 * uv.x - 1, arc = 1 - u * u;
      float x = u * (i ? .056 : .065);
      float y =
          -.064f - arc * (i ? .008f + .015f * uv.y : .004f + .032f * uv.y);
      float z = .17f - 4.3f * x * x + .16f * (y + .083f) + (i ? .003f : 0.f);
      vertex({x, y, z}, {8.6 * x, -.16, 1}, uv);
    });
  if (mover) {
    Paint cap(0x174cc7, LINEN);
    ball({0, .145, -.012}, {.182, .121, .186}, cap, 64);
    ball({0, .109, .152}, {.171, .012, .141}, navy, 64);
    ball({0, .114, .149}, {.172, .011, .14}, cap, 64);
    for (float yaw : {-.86f, .86f, -2.f, 2.f}) {
      auto seam = [&](float u) {
        return V(.182 * sin(yaw) * cos(u), .145 + .121 * sin(u),
                 -.012 + .186 * cos(yaw) * cos(u));
      };
      for (int j = 0; j < 20; j++)
        rod(seam(.08 * j - .12), seam(.08 * j - .04), .0016, 0x123b98, 10);
    }
    ball({0, .266, -.012}, {.016, .008, .016}, navy);
    Group badge(tr({0, .175, .168}) * X(-.31));
    box(V(0), {.096, .046, .008}, gold, .004);
    line({{-.031, .01, .005}, {-.018, -.01, .005}, {-.005, .01, .005}}, .0035,
         navy);
    box({.016, 0, .005}, {.026, .008, .004}, navy);
  } else {
    // Side part, a swept forelock and a tapered moustache.
    ball({0, .15, -.005}, {.168, .104, .161}, hair, 48);
    for (int i = 0; i < 6; i++) {
      Group curl(tr({-.093 + .031 * i, .132 + .03 * sin(i * .6), .081}) *
                 Z(.7) * Y(-.29));
      ball(V(0), {.063, .095, .093}, i % 2 ? 0x291c1d : hair, 32);
    }
    for (float a : {-1.f, 1.f}) {
      auto taper = [&](float u) {
        return V(a * .065 * u, -.053 - .011 * u * u, .175 - .017 * u * u);
      };
      for (int j = 0; j < 16; j++) {
        float k = j / 16.f;
        rod(taper(k), taper(k + .0625), .012 - .009 * k, hair, 18,
            .012 - .009 * (k + .0625));
      }
    }
  }
}

void uniform(bool mover, Paint shirt, int skin) {
  loft({{.933, .224, .151, 0},
        {.953, .245, .173, 0},
        {.991, .237, .164, 0},
        {1.07, .225, .161, .005},
        {1.24, .229, .166, .004},
        {1.36, .245, .157, 0},
        {1.423, .229, .133, 0},
        {1.468, .151, .105, 0},
        {1.492, .082, .081, 0}},
       shirt);
  cyl({0, 1.523, 0}, .086, .192, skin, 40);
  const int trim = mover ? 0x123b99 : 0xe4cba7;
  cyl({0, 1.47, 0}, .127, .073, trim, 48, .103);
  for (float a : {-1.f, 1.f}) {
    surface(12, 16, trim, [&](int, int, U uv) {
      V inner = mix(V(.099, 1.502, .05), V(.007, 1.389, .161), uv.y);
      V outer = mix(V(.148, 1.464, .045), V(.092, 1.351, .153), uv.y);
      V p = mix(inner, outer, uv.x);
      p.x *= a;
      p.z += .029 * sin(PI * uv.y);
      vertex(p, {a * .34, .55, 1}, uv);
    });
  }
  box({0, 1.276, .166}, {.03, .217, .01}, trim, .004);
  for (int i = 0; i < 3; i++)
    ball({0, 1.361 - i * .083, .174}, {.008, .008, .004}, mover ? cream : wood,
         24);
  // Chest details sit tangent to the fabric on each side.
  Group badge(tr({mover ? -.108 : .108, 1.308, .148}) *
              Y(mover ? -.396 : .396));
  if (mover) {
    box(V(0), {.09, .031, .008}, gold, .004);
    box({0, 0, .005}, {.062, .007, .004}, navy);
  } else {
    box(V(0), {.104, .097, .009}, 0xf3e0bf, .004);
    box({0, .045, .007}, {.104, .012, .006}, trim, .003);
  }
}
void sleeve(V shoulder, V elbow, Paint shirt, bool mover) {
  V cuff = mix(shoulder, elbow, .75f);
  ball(shoulder, V(.096), shirt, 36);
  rod(shoulder, cuff, .097, shirt, 40, .083);
  rod(mix(shoulder, cuff, .915f), cuff, .085, mover ? 0x133d9e : 0xe7cfaa, 40,
      .084);
  if (mover)
    rod(mix(shoulder, cuff, .944f), mix(shoulder, cuff, .978f), .0855, gold,
        40);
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
      rod(hip, foot, .114, navy, 36, .089);
      ball(foot + V(0, -.04, .054), {.112, .09, .193}, ink);
    }
    loft({{.8, .163, .118, 0},
          {.839, .22, .143, 0},
          {.906, .231, .153, 0},
          {.963, .214, .14, 0}},
         navy);
    uniform(mover, shirt, skin);
    // Each character faces local +Z. Their own right is always local -X.
    // Only their position in the room and their yaw depend on screen side.
    shoulder = V(Group::model * vec4(-.222, 1.36, .012, 1));
    relaxed = V(Group::model * vec4(-.295, .824, .101, 1));
    V down(.251, 1.344, 0);
    V elbow = down + V(.051, -.266, -.043);
    V resting = down + V(.045, -.526, .093);
    sleeve(down, elbow, shirt, mover);
    rod(mix(down, elbow, .74f), elbow, .074, skin, 28);
    ball(elbow, V(.073), skin, 28);
    rod(elbow, resting, .073, skin, 28, .046);
    if (!mover) {
      rod(mix(elbow, resting, .76f), mix(elbow, resting, .88f), .057, navy, 32);
      rod(resting + V(.047, .043, -.02), resting + V(.061, .043, -.02), .031,
          steel, 32);
      rod(resting + V(.061, .043, -.02), resting + V(.063, .043, -.02), .026,
          ink, 32);
    }
    // Rest the free hand against the leg, fingers together.
    {
      Group freeHand(tr(resting) * X(-.18f));
      ball({0, -.049, .004}, {.045, .098, .056}, skin, 36);
      finger({-.007, -.008, .028}, {-.011, -.027, .058}, {-.021, -.055, .066},
             {-.025, -.080, .059}, .023, skin);
    }
    Group head(tr({0, 1.711 - .02 * bow, .025 + .027 * bow}) *
               Y(side * .24 * reach) * X(.087 * bow - .017));
    characterHead(t, mover, skin, hair);
  }
  // Lift both right wrists toward one grip, keeping the elbows bent down
  // and out of the chest. The upper arm and forearm have equal length.
  M facing = Y(-side * PI * .5f);
  M orientation = Y(mix(yaw, -side * PI * .5f, reach)) * X(1.25f * (1 - reach));
  V wrist = mix(relaxed, grip + V(facing * vec4(wristOffset, 0)), reach);
  wrist.y += .052f * sin(reach * PI);
  V axis = normalize(wrist - shoulder);
  V pole = V(Y(yaw) * vec4(-.58, -1, -.38, 0));
  V bend = normalize(pole - axis * dot(pole, axis));
  float span = length(wrist - shoulder) * .5f;
  V elbow = mix(shoulder, wrist, .5f) +
            bend * sqrt(max(0.f, .327f * .327f - span * span));
  V cuff = mix(shoulder, elbow, .75f);
  sleeve(shoulder, elbow, shirt, mover);
  rod(cuff, elbow, .075, skin, 24, .073);
  ball(elbow, V(.073), skin);
  rightHand(elbow, wrist, orientation, e(t, 11.285, 11.495), skin);
}
void handshake(float t) {
  float join = e(t, 10.88, 11.46), shake = e(t, 11.43, 12);
  float pump = .046f * sin(shake * PI * 3) * (1 - .55f * shake);
  V grip(0, 1.135 + pump - .22 * (1 - join), 2.14);
  for (float a : {-1.f, 1.f}) {
    float enter = 1 - e(t, 10.51, 11.07);
    float distance = .43 * enter + (1 - join) * .44;
    person(t, a, grip + V(a * (distance - .108 * (1 - join)), -.064 * enter, 0),
           {a * (.557 + distance), .013 * abs(sin(PI * 3 * e(t, 10.51, 11.46))),
            1.81});
  }
}
