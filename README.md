# Sri Vinayaka Packers & Movers

Static site for [srivinayakapackers.in](https://srivinayakapackers.in/). Serve the checkout at the web root with `python3 -m http.server 3000 --bind 127.0.0.1`. No package installation or build step is needed to use the site.

## Before publishing

- Run `python3 tests/site.py` from the root. It checks the sitemap, contact information, structured data, canonical URLs, links, fragments and local assets across all eight pages.
- Confirm the phone, directions, crew size and historical move counts with the business. Keep the public contact details, each page’s MovingCompany object, business.jsonld and llms.txt consistent. The figures and individual Justdial review excerpts come from the original site. They are not a current platform average.
- Check the booking workflow, destination inbox and privacy disclosures with the owner. Calendly handles scheduled calls. The event `quote_request_attempt` records a submit attempt. A matching receipt from Apps Script triggers the green confirmation and `quote_request_sent`. Neither event indicates a booking.
- Keep the apex domain in CNAME and serve over HTTPS. Redirect alternate hosts and /index.html to the canonical root where supported. GitHub Pages publishes from the root of master. The client’s fork serves the public domain.
- After release, submit sitemap.xml in Search Console and Bing Webmaster Tools. Inspect the homepage and three service guides, check the Google Business Profile against the public address, and link a verified review profile once identified. Track calls, qualified estimates and bookings separately. Review real customer questions when expanding the guides. No crawler file guarantees placement.
- The six historic HTML include fragments are excluded from indexing. They are not site entry points.

## Google Forms and customer ratings

The [quote and ratings integration](ratings/README.md) uses a regular Gmail account. The Apps Script setup creates a Google Form for quotes. The response editor is private. The app sends an alert to the owner after a website submission and uses a form submission trigger for direct entries. It retains the 200 most recent request IDs for retry protection. Run `CHROMIUM_PATH=/usr/bin/chromium node tests/google-quotes.cjs` with the local server running to exercise this flow offline.

Visitors enter a first name or nickname, select a star rating and can add an optional comment without logging in. Existing installations can [enable names in the current sheet](ratings/README.md#add-names-to-an-existing-ratings-sheet). Submissions start as Pending in the private **Website ratings** sheet. Only Approved website ratings count toward the public average. Existing testimonials, legacy comments and private feedback stay separate. Run `CHROMIUM_PATH=/usr/bin/chromium node tests/ratings.cjs` to test moderation and retries with an in-memory sheet. Both tests intercept requests to the configured Apps Script deployment.

## Approved SVG release

The homepage uses the local GSAP library and a reversible SVG timeline. The two-second welcome can be dismissed with a tap, scroll or key. Direct links bypass it. The captions and quote link stay in the HTML and remain available if scripts fail. The former `/dev/` routes lead to the corresponding public pages.

The production assets are committed. Hosting needs only static files. For development, run `python3 studio/preview.py` after changes to the sources below and commit the regenerated output.

- `studio/vector/` supplies the artwork, timeline and welcome. `studio/story.html` contains the customer-facing captions.
- `assets/css/story.css` controls the layout. Edit shared behaviour in `assets/js/main.js` and reviews in `assets/js/reviews.js`.
- `business.jsonld` supplies the MovingCompany details on every page. Keep the visible text, FAQs and `llms.txt` consistent. The generator updates the business details and CSS and JavaScript cache keys in the pages listed in `sitemap.xml`.

Run the following from the repository root while serving the site locally on port 3000. The browser checks use Playwright with Chromium and intercept external requests.

```sh
python3 studio/preview.py --check
python3 tests/site.py
export CHROMIUM_PATH=/usr/bin/chromium
for suite in vector bandwidth release interactions google-quotes ratings; do
  node "tests/$suite.cjs" || exit 1
done
```

These checks cover scroll and touch input, direct links, delayed or failed scripts, simulated 1 and 2 Mbps connections, image loading, former preview links, navigation, reviews and quote receipts.

The release tag `v1.0.0` identifies the approved SVG edition. The previous video homepage stays available in Git at `4569982`. Its renderer and [historical checks](studio/video-tests/README.md) are retained for reference.
