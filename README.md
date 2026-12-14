# Sri Vinayaka Packers & Movers

Static site for [srivinayakapackers.in](https://srivinayakapackers.in/). Serve the checkout at the web root with `python3 -m http.server 3000 --bind 127.0.0.1`. No package installation or build step is needed to use the site.

## Before publishing

- Run `python3 tests/site.py` from the root. It checks the sitemap, contact information, structured data, canonical URLs, links, fragments and local assets across all eight pages.
- Confirm the phone, directions, crew size and historical move counts with the business. Keep the public contact details, each page’s MovingCompany object, business.jsonld and llms.txt consistent. The figures and individual Justdial review excerpts come from the original site. They are not a current platform average.
- Check the real booking workflow with the owner. Until the Google setup is connected, Pageclip handles estimates and private reviews through the same form. Filter by `request_type = Private customer review` for feedback. Only a rating is required. Comments are optional. If Pageclip is unavailable the customer can open their email app with the review filled in. Reviews are never published automatically. Calendly handles scheduled calls. Verify the destination inbox and privacy disclosures. The event `quote_request_attempt` records a submit attempt. Only a successful Pageclip callback or matching Google Forms receipt triggers the green confirmation and `quote_request_sent`. Neither event indicates a booking.
- Keep the apex domain in CNAME and serve over HTTPS. Redirect alternate hosts and /index.html to the canonical root where supported. Serve MP4 as video/mp4 with byte ranges and cache static assets. Update cached assets when replacing them.
- After release, submit sitemap.xml in Search Console and Bing Webmaster Tools. Inspect the homepage and three service guides, check the Google Business Profile against the public address, and link a verified review profile once identified. Track calls, qualified estimates and bookings separately. Review real customer questions when expanding the guides. No crawler file guarantees placement.
- The six historic HTML include fragments are excluded from indexing. They are not site entry points.

## Google Forms and customer ratings

[Connect quotes, email alerts and customer ratings](ratings/README.md) with a regular Gmail account. The Apps Script setup creates a Google Form for quotes. The response editor is private. The app sends an alert to the owner after a website submission and uses a form submission trigger for direct entries. It retains the 200 most recent request IDs for retry protection. Run `CHROMIUM_PATH=/usr/bin/chromium node tests/google-quotes.cjs` with the local server running to exercise this flow offline.

The private ratings sheet collects new ratings for publication without using the Pageclip quota. Until the owner connects the script, reviews are private and there is no website average. The selected testimonials and any legacy comments are separate. Run `CHROMIUM_PATH=/usr/bin/chromium node tests/ratings.cjs` to test the public mode against an in-memory sheet without contacting Google. Run `tests/interactions.cjs` with the default empty ratings URL to exercise the private form and quote callbacks.

## Film

The homepage follows native scrolling. The move takes about ten to eleven screen heights. Packing and handover have more scroll distance per frame than the drive. Catch-up playback stays at or below 1.8×, even on a fast swipe. The brand and call link stay in the upper corners while the room, truck and crew pass in front of the lettering. The service ribbon scrolls from right to left as it enters the viewport. The “Request a quote” link moves with the page as the handshake ends. With JavaScript disabled or a permanent media error, the homepage shows an illustration and the same link. Motion runs even on short windows and devices with reduced motion or data saving enabled. If the browser rejects playback, the scroll position selects the frame directly. The scenes and city route are illustrative.

The four ready-to-serve cuts in `assets/film/` cover portrait, tablet, desktop and ultrawide windows. An HTML picture selects the opening frame. Its matching video starts loading at page initialization. The sticky layout reserves the full scroll distance while the first frame loads. The mascot loader waits for that frame, the key images and the fonts for up to four seconds. Input dismisses it sooner. If an image request fails, the page retries once. The logo and mascot also have PNG backups. The selected film fills the visible viewport. Each cut has 433 frames at 30 fps followed by the same frames in reverse. In `assets/js/journey.js`, scrolling sets a destination. Native video playback covers the distance, with a single seek to the matching frame when direction changes. This works in browsers that cannot play video at a negative rate. The browser can stream the selected file from hosts with byte-range support.

Run `CHROMIUM_PATH=/usr/bin/chromium node tests/journey.cjs` with the local server running and Playwright available to Node. Adjust the Chromium path for your machine. This checks the ribbon, reduced motion, call link, presented frames, scrolling in both directions, navigation to the estimate form, full-screen coverage and early video loading on all four layouts. Run the same command with `tests/loading.cjs` to simulate interrupted requests, late responses and blocked playback. Run `tests/interactions.cjs` for the navigation, review rotation, private form and back-to-top button. It intercepts every external request and simulates Pageclip error and success responses. Pass the local preview URL ending in `/dev/` to check that sending is disabled there.

### Rebuilding the artwork

These tools are only needed when editing the 3D animation. On a Debian build machine, install a C++17 compiler with OpenMP, the Embree 4 and GLM development headers and libraries, Python with Pillow, DejaVu Sans, ImageMagick, FFmpeg with libx264, Node.js 18 or newer and npm. Allow at least 15 GB free under `/tmp`. Run from the repository root.

```sh
npm install --prefix /tmp/svpm-tools @napi-rs/canvas@0.1.100
export NODE_PATH=/tmp/svpm-tools/node_modules
cd studio
mkdir -p /tmp/render /tmp/upright /tmp/cinema
python3 labels.py
sh build.sh
/tmp/film 1600 4 36 $(seq 0 432)
/tmp/film upright 3 36 $(seq 0 432)
/tmp/film cinema 3 36 $(seq 0 432)
sh stage.sh
/tmp/film 1152 7 36 500 501 502 503
/tmp/film 2160 42 36 504
/tmp/film 2400 48 36 505
sh images.sh
```

The camera in `studio/story.h` moves through 12 story units at 36 source frames per unit. `stage.sh` runs the matching foreground and actor passes, composites the type behind the subjects in `motion.cjs` and calls `encode.sh` to create the four videos and matching opening frames. The upright camera captures the sky and floor. The cinema camera extends the horizontal view. Both align with the central high-resolution render. Edit the title cues in `motion.cjs` and the inventory artwork in `labels.py`. Font licences are in `assets/fonts/`.
