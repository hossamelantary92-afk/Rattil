#!/usr/bin/env bash
set -euo pipefail
mkdir -p public
cp index.html sw.js manifest.json icon.svg shamarly-page-map.json final-review.html public/
cp rattil-highlight-combined.json rattil-continuations-experimental.json rattil-first-fragments.txt rattil-nine-fragments.txt public/
python3 - <<'PY'
import json, pathlib
p=pathlib.Path('public/rattil-highlight-combined.json')
assert p.stat().st_size==251769
d=json.loads(p.read_text()); assert len(d['pages'])==514 and sum(map(len,d['pages'].values()))==6047
c=json.loads(pathlib.Path('public/rattil-continuations-experimental.json').read_text()); assert len(c['continuations'])==91 and c['sourceSha256']==d['sourceSha256']=='e917d15242a0cbc0e462c5885509e861d0c202691a7266f3d3992d714716d080'
PY
touch public/.nojekyll

curl --fail --location --retry 3 --connect-timeout 30 --max-time 300 'https://download.alquranweb.com/printed-quran/masahif-mutanaweyah/shamarli.pdf' -o public/shamarli.pdf
echo 'e917d15242a0cbc0e462c5885509e861d0c202691a7266f3d3992d714716d080  public/shamarli.pdf' | sha256sum --check

python3 -m venv /tmp/rattil-render
/tmp/rattil-render/bin/pip install 'PyMuPDF==1.26.5' 'Pillow==11.3.0'
/tmp/rattil-render/bin/python - <<'PY'
import pymupdf, pathlib, json, hashlib
from PIL import Image
doc=pymupdf.open('public/shamarli.pdf')
assert len(doc)==523
out=pathlib.Path('public/mushaf-pages')
out.mkdir(exist_ok=True)
pages=[]
for i,p in enumerate(doc,1):
    pix=p.get_pixmap(matrix=pymupdf.Matrix(2.5,2.5),colorspace=pymupdf.csRGB,alpha=False)
    img=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
    path=out/f'{i:03}.webp'
    img.save(path,format='WEBP',lossless=True,method=4)
    with Image.open(path) as restored:
        assert restored.size==img.size and restored.convert('RGB').tobytes()==img.tobytes()
    pages.append({'page':i,'width':pix.width,'height':pix.height,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
assert len(pages)==523
outline=[{'title':title,'page':page} for _,title,page in doc.get_toc() if 1<=page<=523]
(out/'manifest.json').write_text(json.dumps({'source':'e917d15242a0cbc0e462c5885509e861d0c202691a7266f3d3992d714716d080','pages':pages,'outline':outline},ensure_ascii=False),encoding='utf-8')
PY

curl --fail --location --retry 3 --connect-timeout 30 --max-time 120 'https://raw.githubusercontent.com/Mr-DDDAlKilanny/Shamarly/master/shamerly.db' -o /tmp/shamerly.db
echo 'c051b3314bf056ea2524943364c9e7bf10e1547900e0edef5d7419ea9147a40a  /tmp/shamerly.db' | sha256sum --check
python3 - <<'PY'
import sqlite3,json
c=sqlite3.connect('/tmp/shamerly.db')
pages={}
for p,s,a,x,y in c.execute('SELECT page,sura,ayah,x,y FROM mushaf WHERE ayah>0 ORDER BY sura,ayah'):
    pages.setdefault(p,[]).append([s,a,x,y])
assert set(pages)==set(range(2,523))
assert sum(map(len,pages.values()))==6236
with open('public/shamarly-ayah-coordinates.json','w') as f:
    json.dump({'pages':pages},f,separators=(',',':'))
PY

mkdir -p public/pdfjs
curl --fail --location --retry 3 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/pdf.min.mjs' -o public/pdfjs/pdf.min.mjs
curl --fail --location --retry 3 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/pdf.worker.min.mjs' -o public/pdfjs/pdf.worker.min.mjs
test -s public/pdfjs/pdf.min.mjs
test -s public/pdfjs/pdf.worker.min.mjs
