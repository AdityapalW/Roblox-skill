# Per video: the largest clear character crops (head + torso, native pixels, never upscaled) on one labelled sheet.
import json,glob,os,collections
from PIL import Image, ImageDraw, ImageFont
S='/tmp/scratch'
OUT='./reference-catalog'
frame={e['shot']:e for p in glob.glob(S+'/frames/*.index.json') for e in json.load(open(p))}
font=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',18)
CW,CH,COLS,N=288,384,5,20
for p in sorted(glob.glob(OUT+'/data/rows/*.jsonl')):
    vid=os.path.basename(p)[:3]; cand=[]
    for l in open(p):
        if not l.strip(): continue
        r=json.loads(l)
        for f in r.get('faces') or []:
            try: x0,y0,x1,y1=[float(t) for t in f['box']]
            except Exception: continue
            if (f.get('clear') or 0)<2 or x1-x0<0.12: continue
            cand.append((x1-x0,r['shot'],(x0,y0,x1,y1),(f.get('who') or '').lower()))
    cand.sort(reverse=True); seen=set(); who=collections.Counter(); pick=[]
    for w,shot,box,name in cand:
        key=' '.join(name.replace(',',' ').split()[:3])
        if shot in seen or who[key]>=4: continue
        seen.add(shot); who[key]+=1; pick.append((shot,box))
        if len(pick)==N: break
    pick.sort()
    rows=(len(pick)+COLS-1)//COLS; sheet=Image.new('RGB',(COLS*CW,rows*CH),'#181818'); d=ImageDraw.Draw(sheet)
    for i,(shot,(x0,y0,x1,y1)) in enumerate(pick):
        im=Image.open(frame[shot]['frame']); W,H=im.size
        hw=(x1-x0)*W; cx=(x0+x1)/2*W; top=y0*H-0.7*hw; bot=y1*H+1.9*hw; half=1.6*hw
        c=im.crop((int(max(0,cx-half)),int(max(0,top)),int(min(W,cx+half)),int(min(H,bot))))
        if c.width>CW or c.height>CH-24: c.thumbnail((CW,CH-24),Image.LANCZOS)
        x,y=(i%COLS)*CW,(i//COLS)*CH; sheet.paste(c,(x+(CW-c.width)//2,y+24+(CH-24-c.height)//2))
        d.text((x+4,y+2),shot,fill='yellow',font=font)
    sheet.save(f'{OUT}/cast/lineups/{vid}.jpg',quality=90); print(vid,len(pick),sheet.size)
