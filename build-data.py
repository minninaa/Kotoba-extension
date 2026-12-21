# Genera extension/data/{dict.tsv,kanji.tsv} a partir de JMdict (vía @langle/ja), listas JLPT y KANJIDIC2.
import json,glob,csv,re,os
R='raw/';P=R+'p/_langle_ja/package/';O='./extension/data/';os.makedirs(O,exist_ok=True)
E={};S={};G={}
for f in sorted(glob.glob(P+'entries/*')): E.update(json.load(open(f)))
for f in sorted(glob.glob(P+'spellings/*')): S.update(json.load(open(f)))
for f in sorted(glob.glob(R+'p/_langle_ja-en/package/dict-*')): G.update(json.load(open(f)))
rank={w:i+1 for i,w in enumerate(json.load(open(P+'freq.json')))}
kata=lambda s:''.join(chr(ord(c)-96) if 'ァ'<=c<='ヶ' else c for c in s)
strip=lambda k:re.sub('（.*?）','',k)
def forms(k): return [strip(k)]+E[k][0]
def find(w,rd=None):
    c=([w] if w in E else [])+[k for k in S.get(w,[]) if k in E]
    if rd: c=[k for k in c if kata(rd) in map(kata,E[k][2])] 
    return c
jl={}
for n in range(1,6):
    for r in csv.DictReader(open(R+f'n{n}.csv')):
        rds=[re.sub('[～~]','',x).strip() for x in re.split('[;・]',r['reading'])]
        for x in re.split('[;・]',r['expression']):
            x=re.sub(r'[～~〜]|\(.*?\)','',x).strip()
            for rd in rds:
                hits=find(x,rd)
                exact=[k for k in hits if x in forms(k)] or hits
                for k in exact[:1]: jl[k]=max(jl.get(k,0),n)
es={};bad=[];extra=[]
for l in open('./data-src/es.txt'):
    w,g=l.rstrip('\n').split('=',1); c=find(w)
    if c: es.setdefault(c[0],g)
    else: extra.append((w,g))
print('sin entrada en JMdict (se agregan):',[w for w,_ in extra])
RD={'ごめん':'ごめん','止まれ':'とまれ','徐行':'じょこう','既読':'きどく','準備中':'じゅんびちゅう','のりば':'のりば'}
out=[]
for k,e in E.items():
    alt=e[0]; nk=e[1]; rds=e[2]
    g='; '.join(x[1] for x in G.get(k,[])[:4])
    out.append('\t'.join([k,'|'.join(alt),'|'.join(rds),'|'.join(e[3]),str(jl.get(k,'')),str(rank.get(k,'')),es.get(k,''),g.replace('\t',' ')]))
for w,g in extra: out.append('\t'.join([w,'',RD.get(w,w),'exp','','',g,'']))
open(O+'dict.tsv','w').write('\n'.join(out))
kes=dict(x.split(' ',1) for x in open('./data-src/kanji-es.txt').read().strip().split('|'))
K=json.load(open(R+'kanji.json'));o=[]
for c,v in K.items():
    if not(v['jlpt_new'] or v['grade'] or v['freq']): continue
    o.append('\t'.join([c,str(v['strokes']),str(v['jlpt_new'] or ''),str(v['freq'] or ''),'、'.join(v['readings_on'][:4]),'、'.join(v['readings_kun'][:5]),kes.get(c,''),', '.join(m for m in v['meanings'] if 'Radical' not in m)[:120]]))
open(O+'kanji.tsv','w').write('\n'.join(o))
from collections import Counter
print(len(out),len(o),'jlpt',Counter(jl.values()),'es',len(es),[ (n, sum(1 for k in jl if jl[k]==n and k in es)) for n in (5,4)])
