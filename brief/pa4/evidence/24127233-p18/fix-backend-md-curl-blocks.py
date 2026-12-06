NL=chr(10); BS=chr(92)
p='BACKEND.md'
s=open(p,encoding='utf-8',newline='').read()
crlf=chr(13)+NL in s; s=s.replace(chr(13)+NL,NL)
def block(pos,typ):
    parts=['curl -i -X POST http://localhost:3001/api/applications',
     '  -H "Authorization: Bearer {{token:studentB}}"','  -F campaignId=sab-2026','  -F positionId='+pos,
     '  -F email=studentb@clubflow.test','  -F "phone=0901 234 511"','  -F "statement=I want to help the club."',
     "  -F 'windowIds=[\"w-0900\",\"w-0920\",\"w-0940\"]'",'  -F "cv=@{{file:cv.pdf:200KB}};type='+typ+';filename=../../index.js"']
    return (' '+BS+NL).join(parts)
out=[];n=0
for l in s.split(NL):
    if l.startswith('curl -i -X POST http://localhost:3001/api/applications') and l.rstrip().endswith('filename=../../index.js"'):
        out.append(block('p-content' if 'p-content' in l else 'p-comms','application/octet-stream' if 'octet-stream' in l else 'application/pdf')); n+=1
    else: out.append(l)
s=NL.join(out); print('replaced',n)
s=s.replace(' Rows marked TODO are still being written by their owner.','')
open(p,'w',encoding='utf-8',newline='').write(s.replace(NL,chr(13)+NL) if crlf else s)
