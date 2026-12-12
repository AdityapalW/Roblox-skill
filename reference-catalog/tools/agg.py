import json,collections,glob,re,os,sys
from PIL import Image, ImageDraw, ImageFont
S='/tmp/scratch'
OUT='./reference-catalog'
os.makedirs(OUT+'/faces',exist_ok=True)
frame={}
for p in glob.glob(S+'/frames/*.index.json'):
    for e in json.load(open(p)): frame[e['shot']]=e
rows=[]
for p in sorted(glob.glob(S+'/rows/*.jsonl')):
    for l in open(p):
        l=l.strip()
        if l:
            r=json.loads(l)
            if r['shot'] in frame: rows.append(r)
NEW=[('unreadable',r'hidden|turned away|hard to read|not clear|not visible|side view|profile|off-frame|back of|too small|unclear|cropped'),
 ('mask',r'mask|oval opening|oval face|dark oval|no face|hood'),
 ('creature',r'glowing|beak|monster|teeth|fangs|cat face|skull|stone|yellow eyes|red eye|animal|creature'),
 ('asleep',r'asleep|sleep|eyes closed|eyes shut|closed eyes|shut'),
 ('wink',r'wink'),
 ('side-eye',r'sideways|side-eye|to the side|glanc|looking (left|right|away|at)'),
 ('unimpressed',r'half|unimpress|tired|bored|deadpan|narrow|slack|droop|lidded|annoy|skeptic|suspicious'),
 ('puffed',r'puff|blow|pout'),
 ('tongue',r'tongue'),
 ('wide-stare',r'wide|big round|large black|large round|stare|blank eyes'),
 ('neutral',r'neutral|flat|blank|plain|no expression|calm|mouth closed|small mouth|straight|thin|dot eyes')]
def bucket(f):
    n=f.get('nearest') or 'new'
    if n!='new': return n
    e=(f.get('expr') or '').lower()
    for name,rx in NEW:
        if re.search(rx,e): return 'NEW '+name
    return 'NEW other'
faces=collections.defaultdict(list); extras=collections.Counter(); exv=collections.defaultdict(set)
cnt={k:collections.Counter() for k in ('props','set','fx','gfx','wear')}; vids={k:collections.defaultdict(set) for k in cnt}
def norm(s): return re.sub(r'\s+',' ',re.sub(r'\(.*?\)|maybe|possibly|likely','',str(s).lower())).strip(' ,.')
for r in rows:
    v=r['shot'][:3]
    for f in r.get('faces') or []:
        b=bucket(f); faces[b].append((r['shot'],f))
        for e in f.get('extras') or []: extras[norm(e)]+=1; exv[norm(e)].add(v)
    for k in cnt:
        x=r.get(k) or []
        if isinstance(x,str): x=[x]
        for i in x:
            n=norm(i)
            if n: cnt[k][n]+=1; vids[k][n].add(v)
json.dump({'faces':{b:{'shots':len(v),'videos':len({s[:3] for s,_ in v})} for b,v in faces.items()},
  'extras':{e:[c,len(exv[e])] for e,c in extras.most_common()},
  **{k:[[n,c,len(vids[k][n])] for n,c in cnt[k].most_common()] for k in cnt}},open(OUT+'/tally.json','w'),indent=1)
font=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',15); big=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',24)
C=176; N=10
def crop(shot,f):
    im=Image.open(frame[shot]['frame']); W,H=im.size
    try: x0,y0,x1,y1=[float(t) for t in f['box']]
    except Exception: return None
    cx,cy=(x0+x1)/2*W,(y0+y1)/2*H; s=max((x1-x0)*W,(y1-y0)*H)*1.5
    if s<70: return None
    return im.crop((int(cx-s/2),int(cy-s/2),int(cx+s/2),int(cy+s/2))).resize((C,C),Image.LANCZOS)
order=sorted(faces,key=lambda b:(b.startswith('NEW'),-len(faces[b])))
picks={}
for b in order:
    c=sorted(faces[b],key=lambda t:-(t[1].get('clear') or 0)); seen=collections.Counter(); out=[]
    for shot,f in c:
        if (f.get('clear') or 0)<2 or seen[shot[:3]]>=2: continue
        im=crop(shot,f)
        if im is None: continue
        seen[shot[:3]]+=1; out.append((shot,f,im))
        if len(out)==N: break
    picks[b]=out
for part,bs in (('have',[b for b in order if not b.startswith('NEW')]),('new',[b for b in order if b.startswith('NEW') and b!='NEW unreadable'])):
    sheet=Image.new('RGB',(170+N*C,len(bs)*(C+22)),'#202020'); d=ImageDraw.Draw(sheet)
    for i,b in enumerate(bs):
        y=i*(C+22); d.text((8,y+50),b.replace('NEW ','new: '),fill='yellow',font=big)
        d.text((8,y+84),f"{len(faces[b])} shots\n{len({s[:3] for s,_ in faces[b]})} videos",fill='white',font=font)
        for j,(shot,f,im) in enumerate(picks[b]):
            sheet.paste(im,(170+j*C,y)); d.text((172+j*C,y+C+2),shot,fill='#bbbbbb',font=font)
    sheet.save(f'{OUT}/faces/faces-{part}.jpg',quality=88)
json.dump({b:[{'shot':s,'t':frame[s]['t'],'expr':f.get('expr'),'who':f.get('who'),'extras':f.get('extras')} for s,f,_ in v] for b,v in picks.items()},open(OUT+'/faces/picks.json','w'),indent=1)
print(len(rows),'rows',len({r['shot'][:3] for r in rows}),'videos')
for b in order: print(f"{b:20s} {len(faces[b]):4d} shots {len({s[:3] for s,_ in faces[b]}):2d} videos")
print(extras.most_common(25))
for k in cnt: print('\n##',k,len(cnt[k])); print('; '.join(f"{n} ({c}/{len(vids[k][n])}v)" for n,c in cnt[k].most_common(90 if k in('props','wear') else 50)))

# ---- verified sheet: only crops a second reader confirmed (source bucket in brackets when it was relabelled)
V={'sad':'R04-S070 R03-S031 R03-S036 R06-S005 worried:R03-S093 determined:R08-S067 angry:R12-S089',
'smile':'R01-S016 R05-S063 R02-S056 R02-S051 happy:R01-S104 NEW other:R07-S021',
'grin':'R09-S055 R04-S040 R09-S050','worried':'R02-S079 R02-S085 R07-S001 R01-S061',
'happy':'R02-S042 R02-S043 R03-S122 R04-S014 R05-S015 R05-S104 R07-S011 worried:R08-S036 smile:R08-S031',
'determined':'R07-S063 R09-S065 R12-S101 R16-S043','o':'R03-S004 R07-S061 R12-S086 R10-S076 worried:R07-S073',
'angry':'R09-S008 R18-S080 R09-S011 R16-S122',
'shock':'R03-S057 R03-S096 R04-S083 R06-S033 R06-S082 R07-S121 R09-S062 R09-S094 worried:R06-S021',
'cry':'R01-S047 R03-S064 R03-S066 R04-S089 R04-S090 R05-S056 R06-S112',
'yell':'R05-S084 R05-S097 R06-S067 R07-S077','smug':'R01-S005 R01-S097 R10-S065 R11-S010 R16-S128',
'pain':'R01-S087 R16-S081 R16-S098 R01-S039 R15-S074 R09-S146 R11-S022','talk':'R16-S102',
'NEW neutral':'R06-S105 smile:R06-S103 NEW other:R08-S026 NEW other:R24-S111',
'NEW eyes closed, calm':'NEW asleep:R10-S048 NEW asleep:R02-S070 NEW asleep:R05-S058 smile:R09-S103',
'NEW half-lid, bored':'NEW unimpressed:R23-S005 NEW unimpressed:R23-S020 NEW neutral:R07-S006',
'NEW side-eye':'R23-S062 R23-S022 R20-S115 smug:R16-S124','NEW wide stare':'NEW wide-stare:R11-S079 NEW wide-stare:R11-S095',
'NEW tongue out':'NEW tongue:R13-S036','NEW wink':'determined:R16-S033','NEW closed-eye frown':'NEW other:R24-S052',
'NEW mask':'R08-S019 R07-S106 R07-S101','NEW creature':'R12-S024 R12-S025 R14-S020 grin:R08-S001 grin:R07-S053'}
look={(b,s):im for b,v in picks.items() for s,f,im in v}
rowsV=[]
for lab,spec in V.items():
    ims=[]
    for src,shot in re.findall(r'(?:((?:NEW )?[a-z\-]+):)?(R\d\d-S\d+)',spec):
        src=src or lab
        im=look.get((src,shot))
        if im: ims.append((shot,im))
        else: print('missing',lab,src,shot)
    rowsV.append((lab,ims))
sheet=Image.new('RGB',(230+N*C,len(rowsV)*(C+22)),'#202020'); d=ImageDraw.Draw(sheet)
for i,(lab,ims) in enumerate(rowsV):
    y=i*(C+22); new=lab.startswith('NEW')
    d.text((8,y+40),'NEW' if new else 'have',fill='#ff7a59' if new else '#7bd88f',font=font)
    d.text((8,y+60),lab.replace('NEW ','').replace(', ','\n'),fill='yellow',font=big)
    for j,(shot,im) in enumerate(ims): sheet.paste(im,(230+j*C,y)); d.text((232+j*C,y+C+2),shot,fill='#bbbbbb',font=font)
sheet.save(OUT+'/faces/faces-verified.jpg',quality=88); print('verified',sheet.size)
h=C+22
for k,i in enumerate(range(0,len(rowsV),6)): sheet.crop((0,i*h,sheet.width,min(len(rowsV),i+6)*h)).save(f'{OUT}/faces/faces-verified-{k+1}.jpg',quality=88)
