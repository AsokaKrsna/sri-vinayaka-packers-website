// Project the same 3D camera without lighting. The offline compositor uses
// the coverage mask to pass the moving objects in front of the lettering.
#include "story.h"
int main() {
  dev = rtcNewDevice("threads=4");
  omp_set_num_threads(4);
  constexpr int W = 960, H = 540;
  std::vector<unsigned char> alpha(W * H);
  for (int id = 0; id <= 432; id++) {
    float t = id / 36.f;
    points.clear();
    faces.clear();
    colors.clear();
    story(t);
    build();
    V f = normalize(cam.target - cam.eye), x = normalize(cross(f, V(0, 1, 0))),
      y = cross(x, f);
    float unit = cam.width / W, focus = length(cam.target - cam.eye);
    float goods = 1 - pulse(t, 2.49, 2.84, 3.45, 3.75) - e(t, 9.98, 10.3);
    float truck = pulse(t, 3.41, 3.71, 8.78, 9.03);
    float visibility[] = {0, goods, truck, 1, 1};
#pragma omp parallel for schedule(dynamic, 512)
    for (int i = 0; i < W * H; i++) {
      V d = normalize(f * focus + x * ((i % W - W * .5f + .5f) * unit) -
                      y * ((i / W - H * .5f + .5f) * unit));
      RTCRayHit h{};
      h.ray = ray(cam.eye, d, 500);
      h.hit.geomID = RTC_INVALID_GEOMETRY_ID;
      rtcIntersect1(scene, &h);
      float value = 0;
      if (h.hit.geomID != RTC_INVALID_GEOMETRY_ID) {
        auto paint = colors[h.hit.primID];
        value = visibility[paint.pass];
        if (paint.col == 0xffeccb)
          value = .32f * goods;
      }
      alpha[i] = 255 * sat(value);
    }
    char path[80];
    sprintf(path, "/tmp/mattes/%04d.pgm", id);
    FILE *out = fopen(path, "wb");
    fprintf(out, "P5\n%d %d\n255\n", W, H);
    fwrite(alpha.data(), 1, alpha.size(), out);
    fclose(out);
    rtcReleaseScene(scene);
  }
  rtcReleaseDevice(dev);
}
