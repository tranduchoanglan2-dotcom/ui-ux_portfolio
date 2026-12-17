"""Copy the files the site serves into dist/.

GitHub Pages runs this on every push to main (.github/workflows/pages.yml) and publishes
dist/ at https://dylantran.me. Manual Netlify deploy (backup): drag dist/ onto
https://app.netlify.com/projects/dylan-tran-portfolio/deploys

Leaves out docs/, tools/, CLAUDE.md, README.md and .claude/ (notes, not site).
For a manual deploy, run it again after every change, then drag the new dist/.

Usage:  python tools/make_dist.py
"""
import pathlib
import shutil

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
PAGES = ['index.html', 'works.html', 'project.html', 'about.html', 'pixel.html']

if DIST.exists():
    shutil.rmtree(DIST)
DIST.mkdir()
for page in PAGES:
    shutil.copy2(ROOT / page, DIST / page)
shutil.copytree(ROOT / 'assets', DIST / 'assets')

files = [p for p in DIST.rglob('*') if p.is_file()]
size = sum(p.stat().st_size for p in files) / 1048576
print(f'dist/: {len(files)} files, {size:.1f} MB')
