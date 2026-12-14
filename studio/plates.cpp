// One transparent, open-gate render per frame. Its RGB and coverage come
// from the very same ray. All four layouts use the same projected scene.
#include "story.h"

struct Gate {
  int width, height, density;
  float center;
};
Gate gate(int i, bool insert) {
  if (insert)
    return {2392, 1568, 2592, .5};
  if (i >= 384)
    return {2312, 2024, 2120, .41};
  if (i >= 181 && i <= 270)
    return {2656, 4032, 1920, .56};
  if (i >= 315 && i <= 334)
    return {5152, 1504, 1824, .5};
  return {2256, 1504, 1824, .5};
}
// Reconstruct coverage along shallow edges before compositing. At a
// jagged step, find both ends of the straight run of pixels. The end
// nearest the step determines the fraction covered by the next row.
// The colour mix uses premultiplied alpha to avoid a fringe on cutouts.
void smoothEdges(std::vector<unsigned char> &pixels, int w, int h) {
  const int count = w * h;
  std::vector<unsigned char> luma(count);
#pragma omp parallel for
  for (int i = 0; i < count; i++) {
    auto p = &pixels[i * 4];
    int gray = (p[0] * 3 + p[1] * 6 + p[2]) / 10;
    luma[i] = 249 + (gray - 249) * p[3] / 255;
  }
  auto result = pixels;
#pragma omp parallel for
  for (int i = w * 12; i < count - w * 12; i++) {
    if (i % w < 12 || i % w >= w - 12)
      continue;
    const auto p = luma.data() + i;
    int dx = abs(p[-1] - p[0]) + abs(p[1] - p[0]);
    int dy = abs(p[-w] - p[0]) + abs(p[w] - p[0]);
    if (dx + dy < 38)
      continue;
    int normal = dx > dy ? 1 : w;
    const int along = dx > dy ? w : 1;
    if (abs(p[-normal] - p[0]) > abs(p[normal] - p[0]))
      normal = -normal;
    const int contrast = p[normal] - p[0];
    if (abs(contrast) < 26)
      continue;
    auto end = [&](int step) {
      for (int j = 1; j <= 10; ++j) {
        int change = p[j * step] - p[0] + p[j * step + normal] - p[normal];
        if (2 * abs(change) > abs(contrast))
          return change * contrast > 0 ? j : -j;
      }
      return 11;
    };
    const int a = end(along), b = end(-along);
    if ((abs(a) < abs(b) ? a : b) < 0)
      continue;
    float weight = .5f - min(abs(a), abs(b)) / float(abs(a) + abs(b));
    if (weight < .025f)
      continue;
    auto src = &pixels[4 * i], next = &pixels[4 * (i + normal)],
         dst = &result[4 * i];
    float alpha = src[3] * (1 - weight) + next[3] * weight;
    if (alpha < .5f)
      continue;
    float blend = next[3] * weight / alpha;
    for (int j = 0; j < 3; j++)
      dst[j] = src[j] + blend * (next[j] - src[j]) + .5f;
    dst[3] = alpha + .5f;
  }
  pixels.swap(result);
}

void plate(int frame, bool insert, int samples, int divisor) {
  auto [width, height, density, horizon] = gate(frame, insert);
  const int W = width / divisor, H = height / divisor, N = W * H;
  const float road = insert ? 0 : roadVisibility(frame);
  V f = normalize(cam.target - cam.eye), x = normalize(cross(f, V(0, 1, 0))),
    y = cross(x, f);
  float unit = cam.width * divisor / density,
        focus = length(cam.target - cam.eye);
  std::vector<Hit> hits(N);
  std::vector<Light> lights(N);
  std::vector<unsigned char> out(N * 4);
  auto direction = [&](int i) {
    return normalize(f * focus + x * ((i % W - W * .5f + .5f) * unit) -
                     y * ((i / W - H * horizon + .5f) * unit));
  };
#pragma omp parallel for schedule(dynamic, 512)
  for (int i = 0; i < N; ++i) {
    Hit h = trace(cam.eye, direction(i));
    hits[i] = h;
    if (h.type == GLOW)
      lights[i] = {1, 1};
    else if (h.pass == GROUND && (abs(h.p.z) > 5 || h.p.x < -6 || h.p.x > 15))
      lights[i] = {1, 1};
    else
      lights[i] = lighting(h, i * 7, h.pass == GROUND ? 1 : samples);
  }
#pragma omp parallel for schedule(dynamic, 512)
  for (int i = 0; i < N; i++) {
    Hit h = hits[i];
    if (h.pass == SKY && !road)
      continue;
    float ao = 0, lit = 0, sum = 0;
    int radius = h.type == GLOW ? 0 : 3;
    for (int b = -radius; b <= radius; ++b)
      for (int a = -radius; a <= radius; ++a) {
        int j = i + a + b * W;
        if (j < 0 || j >= N)
          continue;
        const auto &g = hits[j];
        float z = dot(g.p - h.p, h.n) / unit;
        float wt = max(0.f, dot(g.n, h.n) - .65f) /
                   (1.f + z * z * 5 + (a * a + b * b) * .115f);
        ao += wt * lights[j].ao;
        lit += wt * lights[j].lit;
        sum += wt;
      }
    ao /= sum;
    lit /= sum;
    V c;
    float opacity = 1;
    if (h.pass == GROUND) {
      opacity = .42f * (1 - ao) + .16f * (1 - lit);
      c = V(.10, .044, .012);
    } else {
      c = shade(h, direction(i), ao, lit);
      if (road && (h.pass == SKY || h.pass == SET))
        opacity = road;
    }
    for (int k = 0; k < 3; k++) {
      float v = c[k];
      if (v > .68f)
        v = 1.f - .32f * exp(-3.125f * (v - .68f));
      out[4 * i + k] = 255 * sat(sqrt(max(v, 0.f))) + .5f;
    }
    out[4 * i + 3] = 255 * sat(opacity) + .5f;
  }
  smoothEdges(out, W, H);
  char path[100];
  sprintf(path, "/tmp/story/%s%04d.rgba", insert ? "list-" : "", frame);
  FILE *file = fopen(path, "wb");
  if (!file)
    abort();
  fprintf(file, "%d %d %d %.3f\n", W, H, density / divisor, horizon);
  if (fwrite(out.data(), 1, out.size(), file) != out.size())
    abort();
  fclose(file);
}
int main(int argc, char **argv) {
  if (argc < 5 ||
      (std::string(argv[1]) != "set" && std::string(argv[1]) != "list") ||
      atoi(argv[2]) < 1 || atoi(argv[3]) < 1 || atoi(argv[3]) > 8) {
    fprintf(stderr,
            "Usage: plates set|list samples divisor frame [frame ...]\n");
    return 1;
  }
  dev = rtcNewDevice("threads=4");
  omp_set_num_threads(4);
  for (int i = 0; i < 16; i++)
    load(i);
  bool insert = std::string(argv[1]) == "list";
  for (int j = 4; j < argc; j++) {
    int frame = atoi(argv[j]);
    double start = omp_get_wtime();
    points.clear();
    faces.clear();
    colors.clear();
    haze = 0;
    story(frame / 36.f, insert);
    build();
    plate(frame, insert, atoi(argv[2]), atoi(argv[3]));
    rtcReleaseScene(scene);
    fprintf(stderr, "%d %.2fs\n", frame, omp_get_wtime() - start);
  }
  rtcReleaseDevice(dev);
  return 0;
}
