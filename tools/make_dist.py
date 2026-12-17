"""Build the static website from Pages CMS content. Run python tools/make_dist.py."""
import json
import re
import shutil
from html import escape
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
PAGES = ['index.html', 'works.html', 'project.html', 'about.html', 'pixel.html']


def read(name):
    return json.loads((ROOT / (name + '.json')).read_text(encoding='utf8'))


def image(value):
    path = unquote(value.lstrip('/'))
    file = (ROOT / path).resolve()
    if not file.is_relative_to(ROOT / 'assets/img') or not file.is_file():
        raise ValueError(f'Missing image: {value}')
    return quote(path)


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
    (DIST / 'assets/js/data.js').write_text(script, encoding='utf8')
    for name in PAGES:
        page = (ROOT / name).read_text(encoding='utf8').replace('hello@dylantran.me', email)
        if name == 'index.html':
            page = page.replace('Hanoi, Vietnam', escape(profile['location']))
            page = re.sub('(<h1 [^>]*id="hero-title">)[^<]+',
                          lambda m: m[1] + escape(profile['headline'], quote=False), page)
        if name == 'about.html':
            page = about_page(page, profile, resume)
        (DIST / name).write_text(page, encoding='utf8')
    print(f'Built {len(PAGES)} pages, {len(projects)} projects, {len(others)} other projects.')


if __name__ == '__main__':
    build()
