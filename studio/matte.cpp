// Separate the set, the shadow-catching floor and the sky. Extend the
// projection beyond both camera gates for off-centre title compositions.
#include "story.h"
int main() {
  dev = rtcNewDevice("threads=4");
  omp_set_num_threads(4);
  constexpr int W = 1536, H = 1536;
  std::vector<unsigned char> alpha(W * H);
  for (int id = 0; id <= 432; id++) {
    // The bridge and skyline fill the live frame throughout the drive.
    if (id > 182 && id < 272)
      continue;
    float t = id / 36.f;
    points.clear();
    faces.clear();
    colors.clear();
    story(t);
    build();
    V f = normalize(cam.target - cam.eye), x = normalize(cross(f, V(0, 1, 0))),
      y = cross(x, f);
    float unit = cam.width * 1.5f / W, focus = length(cam.target - cam.eye);
#pragma omp parallel for schedule(dynamic, 512)
    for (int i = 0; i < W * H; i++) {
      V d = normalize(f * focus + x * ((i % W - W * .5f + .5f) * unit) -
                      y * ((i / W - H * .5f + .5f) * unit));
      RTCRayHit h{};
      h.ray = ray(cam.eye, d, 500);
      h.hit.geomID = RTC_INVALID_GEOMETRY_ID;
      rtcIntersect1(scene, &h);
      alpha[i] = h.hit.geomID == RTC_INVALID_GEOMETRY_ID ? 0
                 : colors[h.hit.primID].pass == LIST      ? 192
                 : colors[h.hit.primID].col == 0xffeccb  ? 64
                                                         : 255;
    }
    char path[80];
    sprintf(path, "/tmp/studio-mattes/%04d.pgm", id);
    FILE *out = fopen(path, "wb");
    fprintf(out, "P5\n%d %d\n255\n", W, H);
    fwrite(alpha.data(), 1, alpha.size(), out);
    fclose(out);
    // A separate, supersampled holdout lets the brand colour move behind
    // the two people without crossing their faces or their joined hands.
    if (id >= 395) {
      constexpr int S = 2048;
      std::vector<unsigned char> people(S * S);
#pragma omp parallel for schedule(dynamic, 512)
      for (int i = 0; i < S * S; i++) {
        V d = normalize(f * focus +
                        x * ((i % S - S * .5f + .5f) * cam.width / S) -
                        y * ((i / S - S * .5f + .5f) * cam.width / S));
        RTCRayHit h{};
        h.ray = ray(cam.eye, d, 500);
        h.hit.geomID = RTC_INVALID_GEOMETRY_ID;
        rtcIntersect1(scene, &h);
        people[i] = h.hit.geomID != RTC_INVALID_GEOMETRY_ID &&
                            colors[h.hit.primID].pass == ACTORS
                        ? 255
                        : 0;
      }
      sprintf(path, "/tmp/studio-mattes/people-%04d.pgm", id);
      out = fopen(path, "wb");
      fprintf(out, "P5\n%d %d\n255\n", S, S);
      fwrite(people.data(), 1, people.size(), out);
      fclose(out);
    }
    rtcReleaseScene(scene);
  }
  rtcReleaseDevice(dev);
}
