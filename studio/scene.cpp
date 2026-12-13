#include "portraits.h"
#include "render.h"
#include "story.h"
int main(int argc, char **argv) {
  dev = rtcNewDevice("threads=4");
  omp_set_num_threads(4);
  for (int i = 0; i < 16; i++)
    load(i);
  int W = atoi(argv[1]), samples = atoi(argv[2]), rate = atoi(argv[3]);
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
    sprintf(path, "/tmp/render/%04d.ppm", id);
    render(W, id >= 500 ? W : W * 9 / 16, samples, path);
    rtcReleaseScene(scene);
    fprintf(stderr, "%d %zu triangles %.2fs\n", id, faces.size(),
            omp_get_wtime() - start);
  }
  rtcReleaseDevice(dev);
}
