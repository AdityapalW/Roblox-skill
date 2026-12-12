# One folder of head crops per hairstyle family (crops are shown at 2x for reading; source heads are 80-170 px wide),
# plus sampled hair colours from daytime shots.
import json,glob,os,re,collections
import numpy as np
from PIL import Image, ImageDraw, ImageFont
S='/tmp/scratch'; OUT='./reference-catalog'
frame={e['shot']:e for p in glob.glob(S+'/frames/*.index.json') for e in json.load(open(p))}
rows={}
for p in glob.glob(OUT+'/data/rows/*.jsonl'):
    for l in open(p):
        if l.strip(): r=json.loads(l); rows[r['shot']]=r
chars={c['id']:c for p in glob.glob(OUT+'/cast/lineups/R*.json') for c in json.load(open(p))['characters']}
FAM={
'H01-spiky-tufts-blond':'R03-C R04-A R05-B R06-B R07-A R08-B R12-G R13-A R14-A R17-B R19-B R20-E R24-B R21-B R21-I',
'H01-spiky-tufts-other-colours':'R01-B R09-A R09-G R09-E R10-G R10-O R16-A R20-D R15-A R11-E R18-D',
'H02-wild-spiky':'R02-A R22-A R22-C R18-C R20-B R16-D',
'H03-fluffy-cloud':'R01-A R21-C R14-E R24-D R07-H R16-B',
'H04-curly-mass':'R01-C R01-D R09-F R09-H R21-D R25-C R25-E R15-F',
'H05-long-straight':'R02-B R04-F R06-E R06-I R14-C R19-C R18-F R23-E R23-F R10-M R23-B',
'H06-long-wavy':'R03-F R05-D R06-H R09-C R23-A R19-D R13-D',
'H07-short-flat-cap':'R06-A R06-C R07-G R21-F R04-D R08-C R13-C R24-E R24-F R03-E',
'H08-bowl-and-bob':'R04-C R11-C R04-G R06-F R07-I R09-D',
'H09-messy-short-fringe':'R08-A R13-B R23-C R23-G R11-B R14-D R15-B R20-F R18-A R11-A',
'H10-bun-braid-ponytail':'R03-G R10-A R17-H R24-H R25-B R23-D R22-B',
'H11-swept-back-pompadour':'R10-B R15-C R25-A R11-D',
'W01-headwear':'R05-E R06-D R08-D R14-B R04-H R07-C R12-F R15-F R21-A R11-G R12-A R12-B R16-C R16-B R13-E R19-A R19-F R15-G R10-L R20-A',
}
font=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',18)
def headbox(shot):
    best=None
    for f in rows[shot].get('faces') or []:
        try: b=[float(t) for t in f['box']]
        except Exception: continue
        if best is None or b[2]-b[0]>best[2]-best[0]: best=b
    return best
colours={}
for fam,ids in FAM.items():
    tiles=[]; cols=[]
    for cid in ids.split():
        c=chars.get(cid)
        if not c: print('no',cid); continue
        shots=[c.get('best_hair_shot')]+[s for s in c.get('shots',[]) if s!=c.get('best_hair_shot')]
        k=0
        for shot in shots:
            if shot not in rows or k>=(4 if fam.startswith(('H01-spiky-tufts-blond','H02','H03')) else 2): continue
            b=headbox(shot)
            if not b: continue
            im=Image.open(frame[shot]['frame']).convert('RGB'); W,H=im.size; x0,y0,x1,y1=b; hw=(x1-x0)*W; cx=(x0+x1)/2*W
            box=(int(max(0,cx-1.25*hw)),int(max(0,y0*H-0.9*hw)),int(min(W,cx+1.25*hw)),int(min(H,y1*H+0.5*hw)))
            cr=im.crop(box); cr=cr.resize((cr.width*2,cr.height*2),Image.BICUBIC); tiles.append((f'{cid} {shot}',cr)); k+=1
            if re.search(r'\bday\b',str(rows[shot].get('set','')).lower()):
                a=np.array(im)[int(max(0,y0*H-0.2*hw)):int(y0*H+0.08*hw),int(cx-0.25*hw):int(cx+0.25*hw)].reshape(-1,3)
                if len(a): cols.append(np.median(a,axis=0))
    if cols:
        m=np.median(np.array(cols),axis=0).astype(int); colours[fam]={'hex':'#%02x%02x%02x'%tuple(m),'samples':len(cols)}
    d=f'{OUT}/cast/hair/{fam}'; os.makedirs(d,exist_ok=True)
    for f in glob.glob(d+'/*.jpg'): os.remove(f)
    CW,CH,C=420,420,3
    for k in range(0,len(tiles),9):
        part=tiles[k:k+9]; sheet=Image.new('RGB',(C*CW,((len(part)+C-1)//C)*CH),'#181818'); dr=ImageDraw.Draw(sheet)
        for i,(lab,cr) in enumerate(part):
            cr=cr.copy(); cr.thumbnail((CW,CH-26),Image.LANCZOS); X,Y=(i%C)*CW,(i//C)*CH
            sheet.paste(cr,(X+(CW-cr.width)//2,Y+26)); dr.text((X+4,Y+3),lab,fill='yellow',font=font)
        sheet.save(f'{d}/sheet-{k//9+1}.jpg',quality=92)
    print(fam,len(tiles),'crops',colours.get(fam))
json.dump(colours,open(OUT+'/cast/hair/colours.json','w'),indent=1)
# extra views of the recurring spiky blond hair: shots where it is named but no face was read (back, top, far side)
ex=[s for s,r in rows.items() if re.search(r'spiky blond|blond spiky|spiky yellow',' '.join(map(str,r.get('wear') or [])).lower()) and not (r.get('faces') or [])]
ex+= [s for s,r in rows.items() for f in (r.get('faces') or []) if re.search(r'blond|yellow hair',(f.get('who') or '').lower()) and re.search(r'back|away|behind|profile|side view|from above|top',(f.get('who') or '')+(f.get('expr') or ''),re.I)]
ex=sorted(set(ex)); d=f'{OUT}/cast/hair/H01-spiky-tufts-blond/other-views'; os.makedirs(d,exist_ok=True)
import random; random.seed(3); random.shuffle(ex)
for s in ex[:24]: Image.open(frame[s]['frame']).save(f'{d}/{s}.jpg',quality=92)
print('other views',len(ex),'saved',min(24,len(ex)))
