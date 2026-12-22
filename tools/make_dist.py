"""Build the static website from Pages CMS content. Run python tools/make_dist.py."""
import hashlib
import json
import re
import unicodedata
import shutil
from html import escape
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
PAGES = ['index.html', 'works.html', 'project.html', 'about.html', 'pixel.html', 'stats.html']
ACCESS = ('public', 'unavailable', 'password')


def read(name):
    return json.loads((ROOT / (name + '.json')).read_text(encoding='utf8'))


def image(value):
    path = unquote(value.lstrip('/'))
    file = (ROOT / path).resolve()
    if not file.is_relative_to(ROOT / 'assets/img') or not file.is_file():
        raise ValueError(f'Missing image: {value}')
    return '/' + quote(path)


def lock(project):
    # Pages CMS "Truy cập". The plain password never reaches dist/: lock.js
    # compares sha256("<id>:<password>") with `lock`. Light lock only - the
    # repo is public, so the password and the case study images can be read there.
    access = project.get('access') or 'public'
    if access not in ACCESS:
        raise ValueError(f"Unknown access for {project['id']}: {access}")
    password = unicodedata.normalize('NFC', (project.pop('password', None) or '').strip())
    if access == 'password' and not password:
        print(f"Warning: {project['id']} has no password yet, so it shows as unavailable.")
        access = 'unavailable'
    project['access'] = access
    if access == 'password':
        project['lock'] = hashlib.sha256(f"{project['id']}:{password}".encode('utf8')).hexdigest()


def link(value):
    if not value:
        return ''
    parsed = urlsplit(value)
    if parsed.scheme not in ('http', 'https') or not parsed.hostname:
        raise ValueError(f'Invalid website: {value}')
    return quote(value, safe=':/?&=%+#@,;!')


def about_page(page, profile, resume):
    def role(job):
        tags = ''.join(f'<li class="ab-tag">{escape(t)}</li>' for t in job['roles'])
        return f'''<li class="ab-role"><span class="ab-rule"></span>
            <p class="ab-label" data-reveal="lines">{escape(job['dates'])}</p>
            <div class="ab-role__body">
              <p class="ab-big" data-reveal="lines">{escape(job['company'])}</p>
              <ul class="ab-tags">{tags}</ul>
            </div>
          </li>'''

    jobs = '\n          '.join(map(role, resume.get('experience') or []))
    certs = '\n          '.join(
        '<li class="ab-cert"><span class="ab-cert__dot"></span>'
        f'<span class="ab-big" data-reveal="lines">{escape(cert)}</span></li>'
        for cert in resume.get('certificates') or [])
    for tag, cls, items in [('ol', 'ab-roles', jobs), ('ul', 'ab-list', certs)]:
        opening = f'<{tag} class="{cls}">'
        page = re.sub(opening + '.*?</' + tag + '>', lambda m:
                      f'{opening}\n          {items}\n        </{tag}>', page, count=1, flags=re.S)
    for tag, data, fields in [('p', profile, ['bio', 'availability']),
                              ('dd', resume, ['product', 'ui', 'design', 'motion', 'code'])]:
        keys = iter(fields)
        page = re.sub(f'(<{tag} class="ab-big" data-reveal="lines">)[^<]+',
                      lambda m: m[1] + escape(data[next(keys)], quote=False) +
                      (' ' if m[0].endswith(' ') else ''), page, count=len(fields))
    return page


def public_links(source):
    # Rewrite template URLs only, before inserting any editor-supplied text.
    source = re.sub(r"""(["'`])assets/""", r'\1/assets/', source)
    source = source.replace('project.html?p=${', '/works/${')
    for old, new in [('index.html', '/'), ('works.html', '/works'),
                     ('about.html', '/about'), ('project.html', '/works')]:
        source = source.replace('href="' + old, 'href="' + new)
    return source.replace("'index.html?fx=pixel'", "'/?fx=pixel'")


def write_route(page, route):
    # GitHub Pages may add a slash when serving directory indexes. Keep the
    # same address for direct loads, old .html links and in-site navigation.
    head = f'''<link rel="canonical" href="https://dylantran.me{route}">
  <script>
    if (location.protocol.startsWith('http') && location.pathname !== '{route}')
      history.replaceState(history.state, '', '{route}' + location.search + location.hash);
  </script>'''
    page = page.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n  ' + head, 1)
    folder = DIST / route.lstrip('/')
    folder.mkdir(parents=True, exist_ok=True)
    (folder / 'index.html').write_text(page, encoding='utf8')
    if route in ('/works', '/about', '/pixel'):
        (DIST / (route[1:] + '.html')).write_text(page, encoding='utf8')


def build():
    profile, resume = read('profile'), read('resume')
    projects, others = read('projects')['projects'], read('other').get('others') or []
    ids = set()
    for p in projects:
        if not re.fullmatch('[a-z0-9-]+', p['id']) or p['id'] in ids:
            raise ValueError(f"Invalid or repeated project ID: {p['id']}")
        ids.add(p['id'])
        if not re.fullmatch('#[0-9a-fA-F]{6}', p['color']):
            raise ValueError(p['color'])
        p['gallery'] = [image(src) for src in p.get('gallery') or []]
        lock(p)
    for key in ['home', 'featured']:
        if not any(p.get(key, True) for p in projects):
            raise ValueError('Select at least one project for ' + key)
    for item in projects + others:
        item['image'] = image(item['image'])
    for item in others:
        item['url'] = link(item.get('url'))
    email = profile['email']
    if not re.fullmatch(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', email):
        raise ValueError('Invalid contact email')
    contact = {k: link(profile.get(k)) for k in ('linkedin', 'behance', 'dribbble')}
    contact['email'] = email
    vi = {' '.join(d[k[:-2]].split()): v for d in (profile, resume)
          for k, v in d.items() if k.endswith('Vi') and v}
    values = dict(PROJECTS=projects, OTHER_PROJECTS=others, CONTACT=contact, PROFILE_VI=vi)
    script = ''.join(f'window.{k} = {json.dumps(v, ensure_ascii=False)};\n'
                     for k, v in values.items())
    if DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(ROOT / 'assets', DIST / 'assets')
    for filename in ('home.js', 'works.js', 'connect.js', 'project.js', 'tuner.js', 'dashboard.js'):
        path = DIST / 'assets/js' / filename
        path.write_text(public_links(path.read_text(encoding='utf8')), encoding='utf8')
    (DIST / 'assets/js/data.js').write_text(script, encoding='utf8')
    for name in PAGES:
        page = public_links((ROOT / name).read_text(encoding='utf8')).replace('hello@dylantran.me', email)
        if name == 'index.html':
            page = page.replace('Hanoi, Vietnam', escape(profile['location']))
            page = re.sub('(<h1 [^>]*id="hero-title">)[^<]+',
                          lambda m: m[1] + escape(profile['headline'], quote=False), page)
        if name == 'about.html':
            page = about_page(page, profile, resume)
        if name != 'project.html':
            write_route(page, '/' if name == 'index.html' else '/' + Path(name).stem)
            continue
        lookup = "var id = new URLSearchParams(window.location.search).get('p');"
        if lookup not in page:
            raise ValueError('Project template is missing its ID lookup')
        for project in projects:
            slug = project['id']
            detail = page.replace(lookup, f"var id = '{slug}';")
            detail = detail.replace('<title>Project -', '<title>' + escape(project['title']) + ' -', 1)
            write_route(detail, '/works/' + slug)
        # Resolve the old query using the same project list and fallback.
        legacy = page.replace('window.__PROJECT = p;', """window.__PROJECT = p;
      if (p && location.protocol.startsWith('http')) {
        var url = new URL(location.href);
        url.pathname = '/works/' + p.id;
        url.searchParams.delete('p');
        history.replaceState(history.state, '', url);
      }""")
        (DIST / name).write_text(legacy, encoding='utf8')
    print(f'Built {len(projects)} project routes, {len(others)} other projects.')


if __name__ == '__main__':
    build()
