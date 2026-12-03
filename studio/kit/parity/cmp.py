import json,sys
A=json.load(open('out_orig/soulmate-hand.blockfilm')); B=json.load(open('out_kit/soulmate-hand.blockfilm'))
print('kit vs orig identical:', A==B)
C=json.load(open('/Users/waraichmac/Documents/Youtube-Roblox-Skill/studio/public/episodes/soulmate-hand/soulmate-hand.blockfilm'))
print('orig vs committed identical:', A==C)
if A!=C:
    for k in A:
        if A[k]!=C.get(k): print(' differs:',k, (len(A[k]),len(C[k])) if hasattr(A[k],'__len__') else (A[k],C[k]))
    print(' extra keys in committed:', set(C)-set(A))
