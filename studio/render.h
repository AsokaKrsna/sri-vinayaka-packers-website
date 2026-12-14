#pragma once
// Small offline renderer. Units are metres, Y up. All moving joints use
// absolute time so shots can be checked and rendered independently.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <embree4/rtcore.h>
#include <glm/glm.hpp>
#include <glm/gtc/matrix_transform.hpp>
#include <map>
#include <omp.h>
#include <string>
#include <vector>
using namespace glm;
using V = vec3;
using M = mat4;
using U = vec2;
const float PI = 3.14159265f;
float sat(float t) { return clamp(t, 0.f, 1.f); }
float e(float t, float a, float b) {
  float k = sat((t - a) / (b - a));
  return k * k * (3 - 2 * k);
}
float pulse(float t, float a, float b, float c, float d) {
  return e(t, a, b) - e(t, c, d);
}
V rgb(int c) {
  V x = V((c >> 16) & 255, (c >> 8) & 255, c & 255) / 255.f;
  return x * x;
}
M tr(V p) { return translate(M(1), p); }
M X(float a) { return rotate(M(1), a, V(1, 0, 0)); }
M Y(float a) { return rotate(M(1), a, V(0, 1, 0)); }
M Z(float a) { return rotate(M(1), a, V(0, 0, 1)); }
M S(float s) { return scale(M(1), V(s)); }
struct Group {
  M old;
  static inline M model = M(1);
  Group(M m) : old(model) { model = model * m; }
  ~Group() { model = old; }
};
enum Finish { MAT, PLASTIC, METAL, GLASS, WOOD, LINEN, GLOW, WATER };
// Object passes for the scroll composition. Keep these independent of colour.
enum Pass { SET, GOODS, VAN, ACTORS, LIST, GROUND, SKY };
inline Pass currentPass = SET;
struct Paint {
  Pass pass = SET;
  int col;
  int type;
  int label;
  Paint(int c, int f = MAT, int l = -1) : col(c), type(f), label(l) {}
};
struct Vertex {
  V p, n;
  U uv;
};
std::vector<Vertex> points;
std::vector<uvec3> faces;
std::vector<Paint> colors;
void vertex(V p, V n, U uv) {
  auto &m = Group::model;
  points.push_back({V(m * vec4(p, 1)), normalize(mat3(m) * n), uv});
}
template <class Fn> void surface(int w, int h, Paint color, Fn fn) {
  int start = points.size();
  for (int j = 0; j <= h; j++)
    for (int i = 0; i <= w; i++) {
      fn(i, j, U(i / float(w), j / float(h)));
      if (!i || !j)
        continue;
      int a = start + j * (w + 1) + i;
      faces.push_back({a - w - 2, a - w - 1, a});
      faces.push_back({a - w - 2, a, a - 1});
      color.pass = currentPass; colors.push_back(color);
      colors.push_back(color);
    }
}
void box(V pos, V size, Paint color, float r = 0) {
  V q = size * .5f;
  if (min(q.x, min(q.y, q.z)) < .00001f)
    return;
  r = min(r, min(q.x, min(q.y, q.z)) * .999f);
  int steps = r > .032f ? 4 : r ? 2 : 0;
  int k = 2 * steps + 1;
  auto coord = [&](float a, int i) {
    return !steps       ? (i ? a : -a)
           : i <= steps ? -a + r * i / steps
                        : a - r * (k - i) / steps;
  };
  for (int axis = 0; axis < 3; axis++)
    for (int dir : {-1, 1}) {
      int u = (axis + 1) % 3, v = (axis + 2) % 3;
      surface(k, k, color, [&](int i, int j, U uv) {
        V p(0), n(0);
        p[axis] = dir * q[axis];
        p[u] = coord(q[u], i);
        p[v] = coord(q[v], j);
        n[axis] = dir;
        if (r) {
          V b = clamp(p, r - q, q - r);
          n = normalize(p - b);
          p = b + n * r;
        }
        vertex(pos + p, n, uv);
      });
    }
}
void decal(V pos, float w, float h, int id) {
  surface(1, 1, Paint(0xffffff, MAT, id), [&](int, int, U uv) {
    vertex(pos + V((uv.x - .5f) * w, (.5f - uv.y) * h, 0), V(0, 0, 1), uv);
  });
}
void ball(V p, V size, Paint c, int n = 16) {
  surface(n, n / 2, c, [&](int, int, U uv) {
    float a = uv.x * 2 * PI, b = (uv.y - .5f) * PI;
    V d(cos(a) * cos(b), sin(b), sin(a) * cos(b));
    vertex(p + d * size, d / size, uv);
  });
}
void rod(V a, V b, float r, Paint c, int n = 16, float end = -1) {
  if (end < 0)
    end = r;
  V d = b - a;
  if (length(d) < .0001)
    return;
  V z = normalize(d),
    x = normalize(cross(z, abs(z.x) > .9f ? V(0, 1, 0) : V(1, 0, 0))),
    y = cross(z, x);
  surface(n, 5, c, [&](int, int j, U uv) {
    V dir = x * cos(uv.x * 2 * PI) + y * sin(uv.x * 2 * PI);
    V p = j < 3 ? a : b;
    vertex(p + (j == 0 || j == 5 ? V(0) : dir * (j < 3 ? r : end)),
           j <= 1   ? -z
           : j >= 4 ? z
                    : normalize(dir + z * ((r - end) / length(d))),
           uv);
  });
}
void cyl(V p, float r, float h, Paint c, int n = 24, float end = -1) {
  rod(p - V(0, h * .5f, 0), p + V(0, h * .5f, 0), r, c, n, end);
}
void line(std::initializer_list<V> l, float r, Paint c) {
  auto a = *l.begin();
  for (auto b : l) {
    rod(a, b, r, c, 10);
    ball(b, V(r), c, 10);
    a = b;
  }
}
RTCDevice dev;
RTCScene scene;
void build() {
  scene = rtcNewScene(dev);
  RTCGeometry g = rtcNewGeometry(dev, RTC_GEOMETRY_TYPE_TRIANGLE);
  rtcSetSharedGeometryBuffer(g, RTC_BUFFER_TYPE_VERTEX, 0, RTC_FORMAT_FLOAT3,
                             points.data(), 0, sizeof(Vertex), points.size());
  rtcSetSharedGeometryBuffer(g, RTC_BUFFER_TYPE_INDEX, 0, RTC_FORMAT_UINT3,
                             faces.data(), 0, sizeof(uvec3), faces.size());
  rtcCommitGeometry(g);
  rtcAttachGeometry(scene, g);
  rtcReleaseGeometry(g);
  rtcCommitScene(scene);
}
struct Pic {
  int w, h;
  std::vector<unsigned char> buf;
  V sample(U uv) const {
    auto p = &buf[(int(clamp(uv.y, 0.f, .99999f) * h) * w +
                   int(clamp(uv.x, 0.f, .99999f) * w)) *
                  3];
    V c = V(*p, p[1], p[2]) / 255.f;
    return c * c;
  }
};
std::map<int, Pic> pics;
void load(int id) {
  Pic &p = pics[id];
  FILE *f = fopen(("labels/" + std::to_string(id) + ".ppm").c_str(), "rb");
  if (!f)
    abort();
  fscanf(f, "P6 %d %d 255", &p.w, &p.h);
  fgetc(f);
  p.buf.resize(p.w * p.h * 3);
  fread(p.buf.data(), 1, p.buf.size(), f);
  fclose(f);
}
struct Camera {
  V eye, target;
  float width;
  float aperture = .09f;
};
Camera cam;
V sun = normalize(V(-.65f, 1, .4f)), sky(.86, .9, 1), key(1.18, 1, .76),
  ambient(.63, .64, .7);
float haze = 0, soft = .18;
unsigned hash32(unsigned v) {
  v ^= v >> 16;
  v *= 0x7feb352d;
  v ^= v >> 15;
  v *= 0x846ca68b;
  return v ^ (v >> 16);
}
float rand01(unsigned seed) { return (hash32(seed) >> 8) * .000000059604645f; }
float noise(V p) {
  V f = fract(p);
  f = f * f * (3.f - 2.f * f);
  ivec3 g = floor(p);
  unsigned id = unsigned(g.x) * 17 + unsigned(g.y) * 53 + unsigned(g.z) * 191;
  auto layer = [&](unsigned k) {
    return mix(mix(rand01(k), rand01(k + 17), f.x),
               mix(rand01(k + 53), rand01(k + 70), f.x), f.y);
  };
  return mix(layer(id), layer(id + 191), f.z);
}
RTCRay ray(V p, V v, float far) {
  return {p.x, p.y, p.z, .00012f, v.x, v.y, v.z, 0, far, ~0u, 0, 0};
}
struct Hit {
  V p, n, base;
  int type;
  float depth;
  Pass pass;
};
Hit trace(V o, V d) {
  RTCRayHit h{};
  h.ray = ray(o, d, 500);
  h.hit.geomID = RTC_INVALID_GEOMETRY_ID;
  rtcIntersect1(scene, &h);
  if (h.hit.geomID == RTC_INVALID_GEOMETRY_ID)
    return {o + d * 500.f, -d, sky * mix(1.3f, .65f, sat(d.y)), GLOW, 500, SKY};
  auto id = h.hit.primID;
  auto f = faces[id];
  auto &a = points[f.x], &b = points[f.y], &c = points[f.z];
  float u = h.hit.u, v = h.hit.v, w = 1 - u - v;
  V n = normalize(a.n * w + b.n * u + c.n * v);
  if (dot(n, d) > 0)
    n = -n;
  V p = o + d * h.ray.tfar;
  Paint col = colors[id];
  V albedo = col.label < 0
                 ? rgb(col.col)
                 : pics.at(col.label).sample(a.uv * w + b.uv * u + c.uv * v);
  if (col.type == WOOD)
    albedo *= .78f + .42f * noise(p * V(3, 68, 56) + noise(p * 4.f) * 1.4f);
  if (col.type == LINEN)
    albedo *= .955f + .07f * noise(p * 150.f);
  if (col.type == WATER)
    n = normalize(n + V(noise(p * V(.9, 1, 6)) - .5f, 0, noise(p * 3.f) - .5f) *
                          .22f);
  return {p, n, albedo, col.type, h.ray.tfar, col.pass};
}
// Stratified ambient and direct light samples. Filter irradiance separately
// from albedo to preserve print, textile grain and small details.
struct Light {
  float ao, lit;
};
Light lighting(Hit h, unsigned seed, int count) {
  V n = h.n, p = h.p + n * .00045f;
  V u = normalize(cross(n, abs(n.x) > .95f ? V(0, 1, 0) : V(1, 0, 0))),
    v = cross(n, u);
  float a = rand01(seed), b = rand01(seed + 1), vis = 0, ao = 0;
  for (int i = 0; i < count; i++) {
    float r = (i + a) / count, angle = (b + i * .618034f) * 2 * PI;
    float x = cos(angle) * sqrt(r), y = sin(angle) * sqrt(r);
    V l = sun + soft * V(x, y * .38f, y);
    RTCRay s = ray(p, l, 100);
    if (dot(l, n) > 0) {
      rtcOccluded1(scene, &s);
      vis += s.tfar > 0 ? 1 : 0;
    }
    RTCRay t = ray(p, x * u + y * v + n * sqrt(1 - r), .06f + 1.48f * r * r);
    rtcOccluded1(scene, &t);
    ao += t.tfar > 0 ? 1 : 0;
  }
  return {ao / count, vis / count};
}
V shade(Hit h, V d, float ao, float lit) {
  V n = h.n, c = h.base;
  if (h.type == GLOW)
    return c * 1.35f;
  float k = max(dot(n, sun), 0.f);
  V env = ambient * (.77f + .23f * n.y);
  V col = c * (env * (.14f + .86f * ao) * (.7f + .3f * ao) + key * (k * lit));
  int f = h.type;
  V ref = reflect(d, n);
  float fs = pow(1.f - sat(-dot(d, n)), 4.f);
  if (f == METAL || f == GLASS || f == WATER || f == PLASTIC) {
    float spec = f == METAL   ? .56f
                 : f == GLASS ? .25f
                 : f == WATER ? .24f
                              : .045f;
    V r = mix(V(.14, .1, .08), sky, e(ref.y, -.2f, .3f));
    r += V(1.8) * e(ref.y, .4f, .42f) * (1.f - e(ref.y, .62f, .65f));
    col = mix(col, r * ao, spec + fs * .36f);
  }
  col += key *
         pow(max(0.f, dot(ref, sun)), f == MAT || f == LINEN ? 14.f : 65.f) *
         lit *
         (f == GLASS || f == METAL ? .9f
          : f == PLASTIC           ? .36f
                                   : .042f);
  col += sky * (.07f * fs * ao);
  return mix(col, sky,
             1.f -
                 exp(-haze * max(0.f, h.depth - length(cam.eye - cam.target))));
}
void render(int W, int H, int samples, const char *name, float horizon = .5f, bool cutout = false) {
  int N = W * H;
  V f = normalize(cam.target - cam.eye), x = normalize(cross(f, V(0, 1, 0))),
    y = cross(x, f);
  float unit = cam.width / W, focus = length(cam.target - cam.eye);
  std::vector<Hit> hits(N);
  std::vector<Light> lights(N);
  std::vector<V> pixels(N), dirs(N);
#pragma omp parallel for schedule(dynamic, 256)
  for (int i = 0; i < N; i++) {
    V d = normalize(f * focus + x * ((i % W - W * .5f + .5f) * unit) -
                    y * ((i / W - H * horizon + .5f) * unit));
    dirs[i] = d;
    auto h = hits[i] = trace(cam.eye, d);
    lights[i] = h.type == GLOW ? Light{1, 1} : lighting(h, i * 7, samples);
  }
#pragma omp parallel for schedule(dynamic, 512)
  for (int i = 0; i < N; i++) {
    auto h = hits[i];
    float ao = 0, lit = 0, sum = 0;
    for (int a = -3; a <= 3; a++)
      for (int b = -3; b <= 3; b++) {
        int j = i + a + b * W;
        if (j < 0 || j >= N)
          continue;
        auto &g = hits[j];
        float z = abs(dot(g.p - h.p, h.n)) / unit;
        float weight = max(0.f, dot(g.n, h.n) - .65f) /
                       (1.f + z * z * 5 + (a * a + b * b) * .19f);
        ao += weight * lights[j].ao;
        lit += weight * lights[j].lit;
        sum += weight;
      }
    pixels[i] = shade(h, dirs[i], ao / sum, lit / sum);
  }
  std::vector<unsigned char> out(N * 3);
#pragma omp parallel for
  for (int i = 0; i < N; i++) {
    float depth = dot(f, hits[i].p - cam.eye),
          blur = min(18.f, cam.aperture * abs(1.f - focus / depth) / unit);
    V color = pixels[i];
    float total = 1;
    if (blur > .55f)
      for (int k = 0; k < 32; k++) {
        float r = blur * sqrt((k + .5f) / 32), angle = k * 2.39996f;
        int j = i + int(round(cos(angle) * r)) + W * int(round(sin(angle) * r));
        if (j < 0 || j >= N || hits[j].depth < hits[i].depth * .84f)
          continue;
        color += pixels[j];
        total++;
      }
    V c = color / total;
    float vignette = 1.f - .24f * (pow(float(i % W) / W - .5f, 2.f) +
                                   pow(float(i / W) / H - .5f, 2.f));
    c *= vignette;
    for (int k = 0; k < 3; k++) {
      // Chroma key for the empty area beyond the studio plinth.
      if (cutout && hits[i].depth >= 500) {
        out[i * 3 + k] = k == 1 ? 0 : 255;
        continue;
      }
      float a = c[k];
      if (a > .68f)
        a = .68f + .32f * (1.f - exp(-3.125f * (a - .68f)));
      out[i * 3 + k] = 255 * sat(sqrt(max(0.f, a)) + (rand01(i) - .5f) * .012f);
    }
  }
  FILE *file = fopen(name, "wb");
  fprintf(file, "P6\n%d %d\n255\n", W, H);
  fwrite(out.data(), 1, out.size(), file);
  fclose(file);
}
