# Per video: 12 wide or empty frames, one per distinct location label, plus the list of location labels with shot counts.
import json,glob,os,re,collections
from PIL import Image, ImageDraw, ImageFont
S='/tmp/scratch'; OUT='./reference-catalog'
frame={e['shot']:e for p in glob.glob(S+'/frames/*.index.json') for e in json.load(open(p))}
font=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',17)
norm=lambda s: re.sub(r'\s+',' ',re.sub(r',?\s*(day|night|dusk|dawn|sunset|evening|dim|dark|indoors|outdoors|blue tint|warm)\b.*$','',str(s).lower())).strip(' ,')
for p in sorted(glob.glob(OUT+'/data/rows/*.jsonl')):
    vid=os.path.basename(p)[:3]; loc=collections.Counter(); cand=collections.defaultdict(list)
    for l in open(p):
        if not l.strip(): continue
        r=json.loads(l); k=norm(r.get('set','')); 
        if not k: continue
        loc[k]+=1; hw=max([f['box'][2]-f['box'][0] for f in r.get('faces') or [] if isinstance(f.get('box'),list) and len(f['box'])==4 and all(isinstance(x,(int,float)) for x in f['box'])]+[0])
        cand[k].append((hw,r['shot'],str(r.get('set',''))))
    pick=[]
    for k,_ in loc.most_common():
        c=sorted(cand[k])[0]
        if c[0]<0.2: pick.append((c[1],c[2],loc[k]))
        if len(pick)==12: break
    sheet=Image.new('RGB',(4*360,((len(pick)+3)//4)*664),'#181818'); d=ImageDraw.Draw(sheet)
    for i,(shot,label,n) in enumerate(pick):
        X,Y=(i%4)*360,(i//4)*664; sheet.paste(Image.open(frame[shot]['frame']).resize((360,640),Image.LANCZOS),(X,Y+24)); d.text((X+4,Y+3),f"{shot}  {label[:26]}  x{n}",fill='yellow',font=font)
    sheet.save(f'{OUT}/sets/wides/{vid}.jpg',quality=90)
    json.dump({'video':vid,'shots':sum(loc.values()),'location_labels':loc.most_common(40)},open(f'{OUT}/sets/wides/{vid}.json','w'),indent=1)
    print(vid,len(pick),len(loc),end=' | ')
