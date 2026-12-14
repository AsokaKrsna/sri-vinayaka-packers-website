#include "portraits.h"
#include "render.h"
#include "story.h"
int main(int argc, char **argv) {
  dev = rtcNewDevice("threads=4");
  omp_set_num_threads(4);
  for (int i = 0; i < 16; i++)
    load(i);
  // A taller film gate captures the floor and sky beyond the landscape
  // camera. Its optical axis sits below centre to make room for titles.
  bool upright = std::string(argv[1]) == "upright";
  bool cinema = std::string(argv[1]) == "cinema";
  int W = upright ? 704 : cinema ? 1344 : atoi(argv[1]);
  int samples = atoi(argv[2]), rate = atoi(argv[3]);
  for (int j = 4; j < argc; j++) {
    int id = atoi(argv[j]);
    double start = omp_get_wtime();
    points.clear();
    faces.clear();
    colors.clear();
    sun = normalize(V(-.65f, 1, .4f));
    sky = V(.86, .9, 1);
    key = V(1.18, 1, .76);
    ambient = V(.63, .64, .7);
    haze = 0;
    soft = .18;
    if (id >= 500)
      portrait(id);
    else
      story(float(id) / rate);
    build();
    char path[80];
    if (upright) {
      sprintf(path, "/tmp/upright/%04d.ppm", id);
      render(W, W * 2, samples, path, .58f);
    } else if (cinema) {
      // The additional side coverage keeps the checklist and handshake
      // inside the frame on wide monitors and phones held sideways.
      cam.width *= 1.5f;
      sprintf(path, "/tmp/cinema/%04d.ppm", id);
      render(W, 736, samples, path);
    } else {
      sprintf(path, "/tmp/render/%04d.ppm", id);
      render(W, id >= 500 ? W : W * 9 / 16, samples, path, .5f, id == 504 || id == 505);
    }
    rtcReleaseScene(scene);
    fprintf(stderr, "%d %zu triangles %.2fs\n", id, faces.size(),
            omp_get_wtime() - start);
  }
  rtcReleaseDevice(dev);
}
