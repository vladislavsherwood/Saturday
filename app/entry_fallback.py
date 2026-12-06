"""Лимитная лесенка для разовой суммы и что делать, если лимитки не исполнились (план Б). База — entry_now.py."""
import statistics as st, datetime
from entry_now import C, fng, run as run0, E, broad, D, last
def run(t0, lv, first, dl, fb, H=365):
    cs=[s for s in C if t0 in C[s] and (t0-200) in C[s]]
    w=1/len(cs); cash={s:w for s in cs}; u={s:0.0 for s in cs}; ref={s:C[s][t0][0] for s in cs}; lad=set(); filled=0; lefts=[]
    def buy(s,amt,px):
        amt=min(amt,cash[s])
        if amt>1e-12: u[s]+=amt*0.999/px; cash[s]-=amt
    rest={}
    for d in range(0,H+1):
        t=t0+d
        if any(t not in C[s] for s in cs): continue
        for s in cs:
            c,l=C[s][t]
            if d==0: buy(s,w*first,c); continue
            if d<=dl or fb=='wait':
                for k,f in lv:
                    if (s,k) in lad: continue
                    if l<=ref[s]*(1-k): buy(s,w*f,ref[s]*(1-k)); lad.add((s,k)); filled+=1
            if fb=='trail' and d%30==0 and d<dl:   # раз в 30 дн неисполненные уровни переставить от текущей цены
                ref[s]=min(ref[s],c) if False else c; lad={x for x in lad if x[0]!=s or True}
            if d==dl:
                lefts.append(cash[s]/w); rest[s]=cash[s]
                if fb=='market': buy(s,cash[s],c)
            if d>dl:
                n=d-dl
                if fb.startswith('dca'):
                    m=int(fb[3:]); 
                    if n%7==0 and n<=m*30: buy(s,rest[s]/ (m*30//7),c)
                    if n==m*30: buy(s,cash[s],c)
                if fb=='fear':   # как стратегия: 25% остатка в день страха < 15, иначе ждать; крайний срок 180 дн после дедлайна
                    if fng.get(t-1,50)<15: buy(s,cash[s]*0.25,c)
                    if n==180: buy(s,cash[s],c)
                if fb=='wait' and d==H: pass
    val=sum(u[s]*C[s][t0+H][0]+cash[s] for s in cs)
    avg=st.mean((w-cash[s])/u[s]/C[s][t0][0] for s in cs)-1
    return val, avg, st.mean(lefts) if lefts else 0
LAD={'F −10/−20/−30':([(0.10,2/9),(0.20,2/9),(0.30,2/9)],1/3),'G2 −15/−30/−45':([(0.15,1/4),(0.30,1/4),(0.45,1/4)],1/4)}
FB={'market':'по рынку в день срока','dca3':'по неделям 3 мес','dca6':'по неделям 6 мес','dca12':'по неделям 12 мес','fear':'на днях страха <15 (25%/день), до +180 дн','wait':'ждать до года (лимитки стоят)'}
for nm,sample in (('страх < 10',E),('шире: страх ≤ 15 и BTC −50% от макс.',broad)):
    print(f'\n== {nm}: {len(sample)} стартов ==')
    base={t:run0(t,'A')[0] for t in sample}
    for ln,(lv,first) in LAD.items():
        for dl in (30,60,120):
            for fk,fn in FB.items():
                r=[run(t,lv,first,dl,fk) for t in sample]; rel=[x[0]/base[t] for x,t in zip(r,sample)]
                print(f"{ln:16s} срок {dl:3d} | {fn:38s} | к «всё сразу» мед {st.median(rel)-1:+.1%} лучше {sum(x>1 for x in rel)}/{len(rel)} худш {min(rel)-1:+.0%} | средняя {st.median([x[1] for x in r]):+.0%} | не исполнилось к сроку {st.mean([x[2] for x in r]):.0%}")
