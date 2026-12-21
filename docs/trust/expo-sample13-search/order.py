import os
# The fixed ordering (eighth search): no alert/confirm, no chart library, no third-party web font, then |lines - 2800|.
# Mechanical rejections from the stage 3 counts: lines outside 1,500-9,000 (5), fewer than 6 routes or no dialog file (4, re-checked by
# hand when ranked before the one taken), more than one fetch (3), rtl (8), photo hosts (6), no licence file (1), the shell (10b).
import re
chart=set(l.strip() for l in open(os.path.expanduser('~/rwa-local/expogate7/s13/chart.txt')) if l.strip())
rows=[]
for l in open(os.path.expanduser('~/rwa-local/expogate7/s13/stage3.txt')):
    parts=l.strip().split('|'); n=parts[0]
    if len(parts)<3: print('X', n, parts[1:]); continue
    f={k:v.strip() for k,v in (p.split('=',1) for p in parts[1:])}
    num=lambda k: int(f.get(k) or 0)
    why=[]
    if not 1500<=num('lines')<=9000: why.append('5')
    if num('routes')<6 or num('dialogfiles')<1: why.append('4?')
    if num('fetch')>1: why.append('3?')
    if num('rtl')>0: why.append('8')
    if num('photohosts')>0: why.append('6')
    if not f.get('license'): why.append('1')
    if num('shell')>=4: why.append('10b')
    rows.append(((num('alert')>0, n in chart, num('font')>0, abs(num('lines')-2800)), n, num('lines'), num('routes'), ','.join(why) or 'hand check'))
for k,n,lines,routes,why in sorted(rows):
    print(('alert' if k[0] else '-'), ('chart' if k[1] else '-'), ('font' if k[2] else '-'), n, lines, routes, why)
