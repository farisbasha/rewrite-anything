# The eleventh search's recheck.sh, the same patterns, in Python (macOS bash 3 has no mapfile).
import os, re, sys
C=os.path.expanduser('~/rwa-local/expogate7/s13/clones')
P={'dlg':r'overlay|popup|aria-modal|showModal|fixed inset-0|position: ?.fixed|Drawer|Sheet|Dialog|modal',
   'be':r'fetch\(|axios|VITE_API|API_URL|baseURL|supabase|firebase|graphql|apollo|trpc','ls':r'localStorage'}
for n in [l.strip() for l in open(sys.argv[1]) if l.strip()]:
    d=os.path.join(C,n.replace('/','__')); src=[]; rfiles=0
    for r,ds,fs in os.walk(d):
        ds[:]=[x for x in ds if x!='node_modules']
        for f in fs:
            p=os.path.join(r,f)
            if ('/routes/' in p and f.endswith('.tsx')) or ('/app/' in p and f.startswith('page.')): rfiles+=1
            if re.search(r'\.(jsx|tsx|js|ts)$',f) and not re.search(r'\.d\.ts|config\.|/public/|\.test\.',p): src.append(p)
    txt={p:open(p,errors='ignore').read() for p in src}
    cnt={k:sum(1 for t in txt.values() if re.search(v,t,re.I if k=='dlg' else 0)) for k,v in P.items()}
    rt=sum(len(re.findall(r"""path=|path: *['"]|createFileRoute|<Route """,t)) for t in txt.values())
    lang=''
    try: m=re.search(r'lang="[a-zA-Z-]+"',open(os.path.join(d,'index.html')).read()); lang=m.group(0) if m else ''
    except Exception: pass
    print(f"{n} dlg={cnt['dlg']} routes={rt} routefiles={rfiles} backendfiles={cnt['be']} lsfiles={cnt['ls']} {lang}")
