# The 60 shots (>= 1 s, little shake) with the most subject motion: every frame saved, plus a 10 fps strip per shot.
import json,os,cv2,collections
from PIL import Image, ImageDraw, ImageFont
S='/tmp/scratch'; R='./reference-videos'
OUT='./reference-catalog/movement'
vids={v['id']:v['path'] for v in json.load(open(R+'/local-videos/videos.json'))['videos']}
shots=[json.loads(l) for l in open(R+'/analysis/shots.jsonl')]
c=[x for x in shots if x['duration']>=1.0 and x['jitter']<0.05]; c.sort(key=lambda x:-x['subject_motion'])
pick=[]; per=collections.Counter()
for x in c:
    if per[x['video']]>=5: continue
    per[x['video']]+=1; pick.append(x)
    if len(pick)==60: break
json.dump([{k:x[k] for k in ('shot_id','video','f0','f1','duration','move','subject_motion','tx','ty','zoom')} for x in pick],open(OUT+'/shots.json','w'),indent=1)
font=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',16)
by=collections.defaultdict(list)
for x in pick: by[x['video']].append(x)
for vid,xs in sorted(by.items()):
    want={}
    for x in xs:
        for n in range(x['f0'],min(x['f1'],x['f0']+75)): want[n]=x['shot_id']
    cap=cv2.VideoCapture(vids[vid]); n=0; last=max(want)
    while n<=last:
        ok,fr=cap.read()
        if not ok: break
        if n in want:
            d=f"{S}/motion/{want[n]}"; os.makedirs(d,exist_ok=True); cv2.imwrite(f"{d}/{n:05d}.jpg",fr,[cv2.IMWRITE_JPEG_QUALITY,88])
        n+=1
    cap.release()
    for x in xs:
        d=f"{S}/motion/{x['shot_id']}"; fs=sorted(os.listdir(d))[::3][:18]
        sheet=Image.new('RGB',(6*216,((len(fs)+5)//6)*384),'black'); dr=ImageDraw.Draw(sheet)
        for i,f in enumerate(fs):
            im=Image.open(f"{d}/{f}").resize((216,384)); X,Y=(i%6)*216,(i//6)*384; sheet.paste(im,(X,Y))
            dr.rectangle([X,Y,X+58,Y+20],fill='black'); dr.text((X+3,Y+1),f"+{(int(f[:5])-x['f0'])/30:.1f}s",fill='yellow',font=font)
        sheet.save(f"{OUT}/strips/{x['shot_id']}.jpg",quality=85)
    print(vid,len(xs),flush=True)
