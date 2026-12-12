# Per video: shots where a whole character is in frame (head to feet), cropped at native pixels, for outfit reading.
import json,glob,os
from PIL import Image, ImageDraw, ImageFont
S='/tmp/scratch'; OUT='./reference-catalog'
frame={e['shot']:e for p in glob.glob(S+'/frames/*.index.json') for e in json.load(open(p))}
font=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',18); W,H=576,1024
for p in sorted(glob.glob(OUT+'/data/rows/*.jsonl')):
    vid=os.path.basename(p)[:3]; cand=[]
    for l in open(p):
        if not l.strip(): continue
        r=json.loads(l)
        for f in r.get('faces') or []:
            try: x0,y0,x1,y1=[float(t) for t in f['box']]
            except Exception: continue
            hw=(x1-x0)*W; top=y0*H-0.5*hw; bot=y0*H+4.6*hw     # an R6 figure is about 4.3 head-widths tall
            if hw<52 or hw>150 or bot>H*0.99 or top<0: continue
            cand.append((hw,r['shot'],(max(0,(x0+x1)/2*W-1.7*hw),top,min(W,(x0+x1)/2*W+1.7*hw),bot),(f.get('who') or '')[:40]))
    cand.sort(reverse=True); seen=set(); who={}; pick=[]
    for hw,shot,box,name in cand:
        k=' '.join(name.lower().replace(',',' ').split()[:3])
        if shot in seen or who.get(k,0)>=3: continue
        seen.add(shot); who[k]=who.get(k,0)+1; pick.append((shot,box))
        if len(pick)==12: break
    if not pick: print(vid,0); continue
    CW,CH=360,560; sheet=Image.new('RGB',(4*CW,((len(pick)+3)//4)*CH),'#181818'); d=ImageDraw.Draw(sheet)
    for i,(shot,box) in enumerate(sorted(pick)):
        c=Image.open(frame[shot]['frame']).crop(tuple(int(v) for v in box))
        if c.width>CW or c.height>CH-26: c.thumbnail((CW,CH-26),Image.LANCZOS)
        X,Y=(i%4)*CW,(i//4)*CH; sheet.paste(c,(X+(CW-c.width)//2,Y+26)); d.text((X+4,Y+3),shot,fill='yellow',font=font)
    sheet.save(f'{OUT}/outfits/full-figure/{vid}.jpg',quality=92); print(vid,len(pick),end=' | ')
