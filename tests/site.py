"""Run with python3 tests/site.py from the web root before publishing."""
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse
from xml.etree import ElementTree

BASE = 'https://' + Path('CNAME').read_text().strip() + '/'
BUSINESS = json.loads(Path('business.jsonld').read_text())
BUSINESS.pop('@context')
URLS = [node.text for node in ElementTree.parse('sitemap.xml').findall('.//{*}loc')]


class Page(HTMLParser):
    def __init__(self, url):
        super().__init__()
        self.ids = set()
        self.forms = {}
        self.links = []
        self.canonical = None
        self.headings = 0
        self.detail = None
        self.answers = set()
        self.url = url
        self.description = None
        self.questions = set()
        self.social = {}
        self.indexable = False
        raw = Path(urlparse(url).path[1:] or 'index.html').read_text()
        self.feed(raw)
        schema = json.loads(re.search(
            r'<script type="application/ld\+json">(.*?)</script>', raw, re.S)[1])
        graph = schema['@graph']
        # Keep each answer published for search engines identical to the
        # answer a customer sees when they expand the matching question.
        for node in graph:
            if node.get('@type') == 'FAQPage':
                for entry in node['mainEntity']:
                    self.questions.add(entry['name'])
                    pair = entry['name'] + ' ' + entry['acceptedAnswer']['text']
                    assert pair in self.answers, (url, entry['name'])
        assert self.headings == 1, url
        assert self.indexable, url
        assert self.social['og:url'] == url, url
        assert self.social['og:description'] == self.description, url
        assert self.social['og:image:alt'] and self.social['og:image'].startswith(BASE), url
        self.links.append(self.social['og:image'])
        assert not re.search(r'<video\b|data-film=|\.mp4|journey\.js|film\.css|assets/film/move-', raw), url
        assert 'Preview only' not in raw and 'data-analytics=' in raw, url
        assert all(node.get('name', '').strip() == node.get('name', '') for node in graph), url
        assert self.canonical == url, (url, self.canonical)
        assert BUSINESS in graph, url
        assert any(node.get('url') == url and
                   node.get('description') == self.description for node in graph), url
        assert 'tel:' + BUSINESS['telephone'] in self.links, url
        assert 'mailto:' + BUSINESS['email'] in self.links, url

    def handle_data(self, data):
        if self.detail is not None:
            self.detail.append(data)

    def handle_endtag(self, tag):
        if tag == 'details':
            self.answers.add(' '.join(''.join(self.detail).split()))
            self.detail = None

    def handle_starttag(self, tag, attrs):
        if tag == 'details':
            self.detail = []
        fields = dict(attrs)
        if 'id' in fields:
            assert fields['id'] not in self.ids, (self.url, fields['id'])
            self.ids.add(fields['id'])
        if fields.get('rel') == 'canonical':
            self.canonical = fields['href']
        if fields.get('name') == 'description':
            self.description = fields['content']
        if fields.get('name') == 'robots':
            rules = fields['content'].lower().split(',')
            assert 'noindex' not in rules and 'nofollow' not in rules, self.url
            self.indexable = 'index' in rules
        if fields.get('property', '').startswith('og:'):
            self.social[fields['property']] = fields['content']
        if tag == 'form':
            assert fields.get('method') == 'post', self.url
            action = fields.get('action', '')
            assert re.fullmatch(r'https://script\.google\.com/macros/s/[\w-]+/exec', action), self.url
            self.forms[fields['id']] = action
        if tag == 'h1':
            self.headings += 1
        for attr in ('href', 'src', 'poster', 'srcset', 'data-full', 'data-fallback', 'data-reviews'):
            if attr in fields:
                # On a GitHub Pages project site, root-relative links leave the project.
                assert not fields[attr].startswith('/'), (self.url, fields[attr])
                self.links.append(urljoin(self.url, fields[attr]))


assert BASE + 'sitemap.xml' in Path('robots.txt').read_text()
pages = {url: Page(url) for url in URLS}
assert len(pages) == len(URLS) == 8
contact = BUSINESS['contactPoint']
assert contact['telephone'] == BUSINESS['telephone'] and contact['email'] == BUSINESS['email']
assert contact['url'] in pages
guide = Path('llms.txt').read_text()
assert BUSINESS['email'] in guide and BUSINESS['telephone'] in guide.replace(' ', '')
for url in pages:
    assert url.startswith(BASE) and '/dev/' not in url
    assert '(' + url + ')' in guide, url
    name = urlparse(url).path[1:] or 'index.html'
    redirect = Path('dev', name).read_text()
    assert 'noindex' in redirect and f'rel="canonical" href="{url}"' in redirect
    assert f'content="0; url=../{urlparse(url).path[1:]}"' in redirect
    assert '<form' not in redirect and 'data-analytics' not in redirect
for link in re.findall(r'\]\((https://[^)]+)\)', guide):
    assert link.startswith(BASE)
    pages[BASE].links.append(link)

quote_url = pages[BASE + 'get-a-quote.html'].forms['estimate']
for path in ('', 'about.html'):
    assert pages[BASE + path].forms['feedback'] == quote_url, path
assert len({page.description for page in pages.values()}) == len(pages)
questions = [q for page in pages.values() for q in page.questions]
assert len(questions) == len(set(questions)), 'Duplicate FAQ markup'
for offer in BUSINESS['hasOfferCatalog']['itemListElement']:
    service = offer['itemOffered']
    assert service['provider']['@id'] == BUSINESS['@id']
    endpoint = urlparse(service['url'])
    target = BASE + endpoint.path[1:]
    assert target in pages and (not endpoint.fragment or endpoint.fragment in pages[target].ids)
for page in pages.values():
    for link in page.links:
        if not link.startswith(BASE):
            continue
        parts = urlparse(link)
        target = BASE + parts.path[1:]
        if parts.path.endswith(('.html', '/')):
            assert target in pages, (page.url, link)
            if parts.fragment:
                assert parts.fragment in pages[target].ids, (page.url, link)
        else:
            assert Path(parts.path[1:]).is_file(), (page.url, link)
print(f'{len(pages)} pages passed canonical, structured data, contact, form and link checks')
