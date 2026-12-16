# Sri Vinayaka Packers & Movers

Static site for [srivinayakapackers.in](https://srivinayakapackers.in/). Serve the checkout at the web root with `python3 -m http.server 3000 --bind 127.0.0.1`. No package installation or build step is needed to use the site.

## Before publishing

- Run `python3 tests/site.py` from the root. It checks the sitemap, contact information, structured data, canonical URLs, links, fragments and local assets across all eight pages.
- Confirm the phone, directions, crew size and historical move counts with the business. Keep the public contact details, each page’s MovingCompany object, business.jsonld and llms.txt consistent. The figures and individual Justdial review excerpts come from the original site. They are not a current platform average.
- Check the booking workflow, destination inbox and privacy disclosures with the owner. Calendly handles scheduled calls. The event `quote_request_attempt` records a submit attempt. A matching receipt from Apps Script triggers the green confirmation and `quote_request_sent`. Neither event indicates a booking.
- Keep the apex domain in CNAME and serve over HTTPS. Redirect alternate hosts and /index.html to the canonical root where supported. Serve MP4 as video/mp4 with byte ranges and cache static assets. Update cached assets when replacing them.
- After release, submit sitemap.xml in Search Console and Bing Webmaster Tools. Inspect the homepage and three service guides, check the Google Business Profile against the public address, and link a verified review profile once identified. Track calls, qualified estimates and bookings separately. Review real customer questions when expanding the guides. No crawler file guarantees placement.
- The six historic HTML include fragments are excluded from indexing. They are not site entry points.

## Google Forms and customer ratings

The [quote and ratings integration](ratings/README.md) uses a regular Gmail account. The Apps Script setup creates a Google Form for quotes. The response editor is private. The app sends an alert to the owner after a website submission and uses a form submission trigger for direct entries. It retains the 200 most recent request IDs for retry protection. Run `CHROMIUM_PATH=/usr/bin/chromium node tests/google-quotes.cjs` with the local server running to exercise this flow offline.

Visitors enter a first name or nickname, select a star rating and can add an optional comment without logging in. Existing installations can [enable names in the current sheet](ratings/README.md#add-names-to-an-existing-ratings-sheet). Submissions start as Pending in the private **Website ratings** sheet. Only Approved website ratings count toward the public average. Existing testimonials, legacy comments and private feedback stay separate. Run `CHROMIUM_PATH=/usr/bin/chromium node tests/ratings.cjs` to test moderation and retries with an in-memory sheet. Both tests intercept requests to the configured Apps Script deployment.

## Film

The homepage follows native scrolling. The move takes about ten to eleven screen heights. Packing and handover have more scroll distance per frame than the drive. Catch-up playback stays at or below 1.3×, even on a fast swipe. The brand and call link stay in the upper corners while the room, truck and crew pass in front of the lettering. The service ribbon scrolls from right to left as it enters the viewport. The “Request a quote” link moves with the page as the handshake ends. With JavaScript disabled, the homepage shows an illustration and the same link. Motion runs even on short windows and devices with reduced motion or data saving enabled. The scenes and city route are illustrative.

The four cuts in `assets/film/` cover portrait, tablet, desktop and ultrawide windows. The homepage includes a small copy of the mascot and the header logo. The full-size mascot replaces its preview after decoding. The call and quote links work immediately. Regular visits start buffering the film in the background. Direct links and browsers with data saving enabled load it on approach.

Scrolling early keeps the film downloading. After half a second of buffering inside the journey, a single low-priority preview sheet can follow the scroll until the decoder takes over at the current position. “Proceed with limited motion” explicitly cancels playback and shows eight captioned scenes with a quote link. Failed script loads and stalled initial transfers also use this fallback.

Each film has 433 frames at 30 fps followed by the same frames in reverse. Playback begins as soon as Chrome can decode the current scene. The buffer markers used by the tests do not gate entry. On slower connections the player can use a smaller AV1 file with the same dimensions and timing. It retains the H.264 masters for fast connections, compatibility and retries. A reverse uses already buffered frames if the mirrored track is still downloading.

If playback is refused, the player seeks to the requested frame. A separate timer checks whether the browser is presenting new frames. During a stall the standby sheet can show 36 points along the journey while sharper frames load. The player keeps up to three adjacent detailed sheets and cancels stale requests. A stalled decoder gets another chance to resume at the current scroll position.

Images below the opening use native lazy loading. The reviews script loads near the reviews section and calls the feed as visitors approach. Analytics events queue until page load. When preparing a read-only preview, remove the `data-analytics` attribute and the form actions and disable submission.

Run `CHROMIUM_PATH=/usr/bin/chromium node tests/journey.cjs` with the local server running and Playwright available to Node. Adjust the Chromium path for your machine. This checks the ribbon, reduced motion, call link, presented frames, scrolling in both directions, navigation to the estimate form, full-screen coverage and video readiness on all four layouts. Run `tests/phone.cjs` for touch gestures and `tests/bandwidth.cjs` for 1 and 2 Mbps cold loads. The bandwidth test accepts a local URL with byte-range support as its first argument to simulate GitHub Pages. Run the same command with `tests/loading.cjs` to simulate interrupted requests, late responses, blocked playback, stalled seeks and unresponsive decoders. Run `tests/interactions.cjs` for the About us layout and image fallback, navigation, review rotation, forms and back-to-top button. It intercepts every external request and simulates Apps Script error and success responses. Pass the local preview URL ending in `/dev/` to check that sending is disabled there.

### Rebuilding the artwork

These tools are only needed when editing the 3D animation. On a Debian build machine, install a C++17 compiler with OpenMP, the Embree 4 and GLM development headers and libraries, Python with Pillow, DejaVu Sans, ImageMagick, FFmpeg with libx264, Node.js 18 or newer and npm. Allow at least 28 GB free under `/tmp`. Run from the repository root.

```sh
npm install --prefix /tmp/svpm-tools @napi-rs/canvas@0.1.100
export NODE_PATH=/tmp/svpm-tools/node_modules
cd studio
mkdir -p /tmp/render
python3 labels.py
sh build.sh
sh stage.sh
/tmp/film 1600 4 36 0 201
/tmp/film 1152 7 36 500 501 502 503
/tmp/film 2160 42 36 504
/tmp/film 2400 48 36 505
/tmp/film 2880 48 36 506
sh images.sh
```

After re-encoding the masters, run `sh studio/compact.sh` (requires SVT-AV1) and `sh studio/pictures.sh` from the project root. Run `node studio/brand.cjs` with ImageMagick 7 if the logo or mascot changes. Keep the preview HTML’s noindex rule and disabled forms when syncing the homepage.

The timeline in `studio/story.h` runs for 12 story units at 36 source frames per unit. The camera holds focus on the main action. The inventory sheet has a separate fixed camera. The renderer in `studio/plates.cpp` saves colour and coverage together so fine edges stay aligned. Its widest and tallest frames include extra scenery for different aspect ratios. The command `/tmp/plates set 4 1 150` renders frame 150 with four lighting samples at full resolution. Use `list` for an inventory shot.

The compositor in `studio/motion.cjs` positions these frames and the captions for each cut. After editing the captions, run `node motion.cjs wide && sh encode.sh wide && sh frames.sh wide && sh standby.sh wide` from the studio directory to rebuild just the desktop video, opening image and backup frames from the saved frames. Replace `wide` with `portrait`, `square` or `cinema` for the other layouts. Edit the inventory artwork in `labels.py`. Font licences are in `assets/fonts/`.

## SVG preview

The production homepage uses the film. The `/dev/` comparison uses a scroll-driven SVG illustration and a two-second mascot introduction. Scroll, tap or press a key to dismiss the introduction. Direct links to a section bypass it. GSAP 3.13.0 is vendored locally with its license header.

Edit the following files on the master branch.

- `studio/story.html` contains the captions, quote link and accessible fallback.
- `studio/vector/` contains the opening, palette, rooms, cargo, road, paperwork and handshake. The director uses a single reversible timeline. Each scene is measured in percent of scroll travel.
- `dev/assets/css/story.css` controls the illustration layout and opening. The production film styles live in `assets/css/film.css`.
- Shared layout, the mascot, navigation and the photo loading policy come from the root pages and assets.

Run `python3 studio/preview.py` to assemble the script and read-only preview pages. The generator removes form actions, disables analytics, sets noindex and links shared assets from the parent directory. Check for stale files with `python3 studio/preview.py --check`. The checked-in output runs directly on GitHub Pages without a runtime build service.

Serve the repository root and run `CHROMIUM_PATH=/usr/bin/chromium node tests/vector.cjs http://127.0.0.1:3000/dev/`. This checks the introduction, direct links, a blocked GSAP request, caption placement, forward and reverse scrolling, and the quote button. The test rejects video and frame downloads.

The separate dev branch is a standalone export with working forms. To refresh a checkout of that branch, run `python3 studio/preview.py --standalone /path/to/checkout` from master. The export updates the pages, code and test files in that checkout and expects the same photos and fonts. Use its root URL when running the vector test.
