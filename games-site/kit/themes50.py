# Looks for the 50 drawn games. python3 kit/themes50.py  -> writes them into themes.json and fetches the fonts (all SIL Open Font License or Apache).
import json,os,subprocess,sys,glob,shutil,re
K=os.path.dirname(os.path.abspath(__file__)); F=K+'/fonts'
exec(open(K+'/looks50.py').read())
T=json.load(open(K+'/themes.json'))
def font(name,wt):
    out=f'{F}/{name}.woff2'
    if os.path.exists(out): return
    d='/tmp/fdl/'+name; shutil.rmtree(d,ignore_errors=True); os.makedirs(d); r=subprocess.run(['npm','pack','@fontsource/'+name],cwd=d,capture_output=True,text=True)
    tg=glob.glob(d+'/*.tgz')
    if not tg: sys.exit('no font '+name+r.stderr[-300:])
    subprocess.run(['tar','xzf',tg[0]],cwd=d,check=True); fs=[f for f in glob.glob(d+f'/package/files/{name}-latin-*-normal.woff2')]
    fs=[f for f in fs if re.search(r'latin-(\d+)-normal',f)]; ws=sorted(int(re.search(r'latin-(\d+)-normal',f)[1]) for f in fs); w=wt if wt in ws else ws[-1]; shutil.copy(f'{d}/package/files/{name}-latin-{w}-normal.woff2',out)
    for l in ('LICENSE','LICENSE.md'):
        if os.path.exists(d+'/package/'+l): shutil.copy(d+'/package/'+l,f'{F}/licences/{name}.txt')
def adj(name):
    from fontTools.ttLib import TTFont
    f=TTFont(f'{F}/{name}.woff2'); c=f.getBestCmap(); h=f['hmtx']; u=f['head'].unitsPerEm; s='Next level Shop coins 125 Play again'
    w=sum(h[c[ord(x)]][0] for x in s if ord(x) in c)/u/len(s); return round(max(58,min(135,100*.47/w)))
for slug,L in LOOKS.items():
    font(L['font'],L.get('wt',400)); m=L['menu']; a=L['acc']; g=L['go']
    T[slug]={'font':L['font'],'adj':L.get('adj') or adj(L['font']),'line':L['line'],'menu':m,'accent':[a,a,a],'go':[g,g,g],'goInk':L['gi'],'title':L['title'],'shape':'round','pattern':'dots','loot':L['loot'],'ui':L['ui']}
json.dump(T,open(K+'/themes.json','w'),ensure_ascii=False,indent=1); print(len(LOOKS),'looks')
