"""Review-only Shamarli marker extraction. Requires pymupdf, opencv-python, numpy.
Run from repository root: python tools/rattil_extract.py PATH_TO_PDF shamarly-page-map.json --start 497 --end 493 --out review
Does not publish or modify live highlight rectangles.
"""
import argparse, hashlib, json
from pathlib import Path
import fitz
import cv2
import numpy as np

SOURCE = 'e917d15242a0cbc0e462c5885509e861d0c202691a7266f3d3992d714716d080'

def detect(image):
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    contours, hierarchy = cv2.findContours((gray < 100).astype('uint8') * 255, cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)
    boxes = []
    if hierarchy is None:
        return boxes
    for i, c in enumerate(contours):
        x,y,w,h = cv2.boundingRect(c)
        if 20 <= w <= 27 and 20 <= h <= 28 and hierarchy[0,i,2] >= 0 and 330 < cv2.contourArea(c) < 480 and 75 < x < 520 and 75 < y < 750:
            boxes.append([x,y,w,h])
    lines=[]
    for box in sorted(boxes,key=lambda b:b[1]+b[3]/2):
        center=box[1]+box[3]/2
        if not lines or abs(center-lines[-1][0])>14:
            lines.append([center,[box]])
        else:
            lines[-1][1].append(box)
    return [b for _,line in lines for b in sorted(line,key=lambda b:-b[0])]

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('pdf',type=Path); ap.add_argument('page_map',type=Path)
    ap.add_argument('--start',type=int,required=True); ap.add_argument('--end',type=int,required=True); ap.add_argument('--out',type=Path,required=True)
    args=ap.parse_args()
    with args.pdf.open('rb') as f: digest=hashlib.file_digest(f,'sha256').hexdigest()
    if digest!=SOURCE: raise SystemExit('Wrong PDF edition')
    data=json.loads(args.page_map.read_text()); counts=data['countsByPage']
    if data['firstDatabasePage']!=2 or len(counts)!=521 or sum(counts)!=6236 or sum(n*(i+2) for i,n in enumerate(counts))!=1895333 or sum(n*(i+2)**2 for i,n in enumerate(counts))!=712701995: raise SystemExit('Invalid page map')
    if not 2<=args.end<=args.start<=522: raise SystemExit('Invalid page interval')
    args.out.mkdir(parents=True,exist_ok=True)
    records=[]
    with fitz.open(args.pdf) as doc:
        if len(doc)!=523: raise SystemExit('Wrong page count')
        for page in range(args.start,args.end-1,-1):
            pix=doc[page-1].get_pixmap(matrix=fitz.Matrix(1,1),alpha=False)
            image=cv2.cvtColor(np.frombuffer(pix.samples,dtype=np.uint8).reshape(pix.height,pix.width,3),cv2.COLOR_RGB2BGR)
            boxes=detect(image); expected=counts[page-2]
            preview=image.copy()
            for x,y,w,h in boxes: cv2.rectangle(preview,(x,y),(x+w,y+h),(0,150,0),1)
            cv2.imwrite(str(args.out/f'page-{page}.png'),preview)
            records.append({'page':page,'expected':expected,'detected':len(boxes),'count_matches':len(boxes)==expected,'status':'pending_visual_review','marker_boxes_xywh':boxes})
    (args.out/'candidates.json').write_text(json.dumps({'source_sha256':digest,'status':'unapproved','pages':records},indent=2))
    for row in records: print(row['page'],row['detected'],row['expected'],row['count_matches'])
if __name__=='__main__': main()
