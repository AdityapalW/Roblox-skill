import json, subprocess, sys, os, collections
from PIL import Image, ImageDraw, ImageFont
S='/tmp/scratch'
R='./reference-videos'
vids={v['id']:v['path'] for v in json.load(open(R+'/local-videos/videos.json'))['videos']}
shots=collections.defaultdict(list)
for l in open(R+'/analysis/shots.jsonl'):
    s=json.loads(l); shots[s['video']].append(s)
font=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',22)
for vid in sorted(vids):
    ss=shots[vid]; d=f'{S}/frames/{vid}'; os.makedirs(d,exist_ok=True)
    mids=[(s['f0']+s['f1'])//2 for s in ss]
    want=sorted(set(mids))
    if len(os.listdir(d))<len(want):
        import cv2
        cap=cv2.VideoCapture(vids[vid]); n=0; k=0; ws=set(want)
        while True:
            ok,fr=cap.read()
            if not ok: break
            if n in ws:
                k+=1; cv2.imwrite(f'{d}/t{k:04d}.jpg',fr,[cv2.IMWRITE_JPEG_QUALITY,90])
            n+=1
        cap.release()
    files=sorted(os.listdir(d)); order=sorted(set(mids)); fmap={m:f for m,f in zip(order,files)}
    idx=[]
    for i in range(0,len(ss),12):
        sheet=Image.new('RGB',(4*288,3*512),'black'); dr=ImageDraw.Draw(sheet)
        for j,s in enumerate(ss[i:i+12]):
            m=(s['f0']+s['f1'])//2; im=Image.open(f'{d}/{fmap[m]}').resize((288,512))
            x,y=(j%4)*288,(j//4)*512; sheet.paste(im,(x,y))
            lab=s['shot_id'].split('-')[1]; dr.rectangle([x,y,x+64,y+26],fill='black'); dr.text((x+3,y+1),lab,fill='yellow',font=font)
            idx.append({'shot':s['shot_id'],'frame':f'{d}/{fmap[m]}','t':round(m/30,2),'sheet':i//12+1})
        sheet.save(f'{S}/sheets/{vid}_{i//12+1:02d}.jpg',quality=82)
    json.dump(idx,open(f'{S}/frames/{vid}.index.json','w'))
    print(vid,len(ss),len(files),flush=True)
