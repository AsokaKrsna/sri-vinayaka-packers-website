"""Build the read-only /dev/ pages from production without copying shared media."""
import argparse
from hashlib import sha256
from pathlib import Path
import re
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
PREVIEW = ROOT / "dev"


def asset(path):
    digest = sha256((PREVIEW / path).read_bytes()).hexdigest()[:8]
    return f"{path}?v={digest}"


def section(html, name, value):
    start, block = html.split(f"<!-- {name} -->", 1)
    _, end = block.split(f"<!-- End {name.lower()} -->", 1)
    return start + value.strip() + end


def vector_home(html):
    player = f'''<link rel="stylesheet" href="{asset('assets/css/story.css')}" />
    <script defer src="{asset('assets/js/gsap.min.js')}"></script>
    <script defer src="{asset('assets/js/story.js')}"></script>'''
    html = section(html, "Player assets", player)
    html = section(html, "Scroll story", (ROOT / "studio/story.html").read_text())
    return re.sub(r'<button class="skip-film" type="button">.*?</button>',
                  '<a class="inline" href="#after-move">Skip animation</a>', html)


def read_only(html):
    html = html.replace('index,follow,max-image-preview:large,max-video-preview:-1',
                        'noindex,nofollow,noarchive')
    html = re.sub(r'^ *data-analytics=".*?"\n', '', html, flags=re.M)
    html = re.sub(r'action="https://script.google.com/[^"]+"\s+method="post"',
                  'method="dialog" onsubmit="event.preventDefault()"', html)
    html = html.replace('type="submit"', 'type="button" disabled')
    html = re.sub(r'<p id="privacy">.*?</p>',
                  '<p id="privacy">Preview only. This form cannot send a review.</p>', html, flags=re.S)
    html = re.sub(r'<p class="full note">.*?</p>',
                  '<p class="full note">Preview only. This form cannot send a quote request.</p>', html, flags=re.S)
    if 'noindex' not in html or re.search(r'\baction=|data-analytics=|type="submit"', html):
        raise ValueError("Unsafe preview form or indexing settings")
    return html


def pages(standalone=False):
    for url in ElementTree.parse(ROOT / "sitemap.xml").iterfind(".//{*}loc"):
        page = url.text.rsplit("/", 1)[1] or "index.html"
        html = (ROOT / page).read_text()
        if not standalone:
            html = read_only(html).replace('="assets/', '="../assets/')
        if page == 'index.html':
            html = vector_home(html)
        yield page, html


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check', action='store_true', help="Fail on stale output")
    cli.add_argument('--standalone', type=Path, help="Write pages to a dev branch checkout with working forms")
    args = cli.parse_args()
    destination = args.standalone or PREVIEW
    if args.standalone and destination.resolve() in (ROOT, PREVIEW):
        cli.error("Standalone output needs a separate checkout")
    for page, html in pages(bool(args.standalone)):
        path = destination / page
        if args.check:
            if path.read_text() != html:
                raise SystemExit(f"Out of date: {path}")
        else:
            path.write_text(html)
        print(path.relative_to(destination))


if __name__ == "__main__":
    main()
