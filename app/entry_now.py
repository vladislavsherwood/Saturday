import json, datetime, statistics as st
S='/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/'
snap=json.load(open(S+'snap_now.json')); F=json.load(open(S+'fng/fng.json'))['data']
fng={int(x['timestamp'])//86400:int(x['value']) for x in F}
C={}
for s in ['BTC-USD','ETH-USD','SOL-USD']:
    h=snap['coins'][s]['h']; C[s]={t:(c,l) for t,c,l in zip(h['t'],h['c'],h.get('l') or h['c'])}
bt=sorted(C['BTC-USD']); ath={}; m=0
for t in bt: m=max(m,C['BTC-USD'][t][0]); ath[t]=C['BTC-USD'][t][0]/m-1
last=bt[-1]
def coins(t): return [s for s in C if t in C[s] and t-365 in C[s] or (s=='BTC-USD')]
def sma(s,t,w=30):
    v=[C[s][x][0] for x in range(t-w+1,t+1) if x in C[s]]; return sum(v)/len(v)
def run(t0,scheme,H=365):
    cs=[s for s in C if t0 in C[s] and (t0-200) in C[s]]
    w=1/len(cs); cash={s:w for s in cs}; u={s:0.0 for s in cs}; p0={s:C[s][t0][0] for s in cs}
    def buy(s,amt,px):
        amt=min(amt,cash[s]); 
        if amt>0: u[s]+=amt*0.999/px; cash[s]-=amt
    worst=0; lad={}
    for d in range(0,H+1):
        t=t0+d
        if any(t not in C[s] for s in cs): continue
        for s in cs:
            c,l=C[s][t]; base=w
            if scheme=='A' and d==0: buy(s,base,c)
            if scheme=='B':
                if d==0: buy(s,base/2,c)
                elif d%7==0 and d<=56: buy(s,base/16,c)
            if scheme=='C' and d in (0,30,60): buy(s,base/3,c)
            if scheme=='D' and d%7==0 and d<84: buy(s,base/12,c)
            if scheme in('E','F','G2'):
                lv={'E':[(0.15,1/3),(0.30,1/3)],'F':[(0.10,2/9),(0.20,2/9),(0.30,2/9)],'G2':[(0.15,1/4),(0.30,1/4),(0.45,1/4)]}[scheme]
                first={'E':1/3,'F':1/3,'G2':1/4}[scheme]; dl={'E':90,'F':60,'G2':120}[scheme]
                if d==0: buy(s,base*first,c)
                else:
                    for k,f in lv:
                        key=(s,k)
                        if key in lad: continue
                        if l<=p0[s]*(1-k): buy(s,base*f,p0[s]*(1-k)); lad[key]=1
                    if d==dl: buy(s,cash[s],c)
            if scheme=='G':  # стратегия: 25% остатка в день, пока страх < 10; иначе ждём; через 90 дн — остаток
                fv=fng.get(t-1,50)
                if d==0 or fv<10: buy(s,cash[s]*0.25 if d>0 else base*0.25,c)
                if d==90: buy(s,cash[s],c)
            if scheme=='T':  # 1/3 сразу, остальное — когда цена закроется выше SMA30 (подтверждение разворота), иначе через 120 дн
                if d==0: buy(s,base/3,c)
                elif cash[s]>0 and (c>sma(s,t)*1.0 and d>=7): buy(s,cash[s],c)
                if d==120: buy(s,cash[s],c)
        val=sum(u[s]*C[s][t][0]+cash[s] for s in cs if t in C[s]); inv=1-sum(cash.values())
        if inv>0.05: worst=min(worst,(val-sum(cash.values()))/inv-1)
        if d==180: v180=val
    val=sum(u[s]*C[s][t0+H][0]+cash[s] for s in cs if t0+H in C[s])
    avg=sum((w-cash[s])/u[s]/p0[s] for s in cs if u[s]>0)/len(cs)-1 if all(u[s]>0 for s in cs) else float('nan')
    return val, v180, worst, avg
ep=[t for t in sorted(fng) if fng[t]<10 and t in C['BTC-USD']]
E=[]
for t in ep:
    if not E or t-E[-1]>30: E.append(t)
E=[t+1 for t in E if t+366<=last]
broad=[t for t in bt if t in fng and fng[t]<=15 and ath[t]<-0.5 and t+366<=last][::10]
D=lambda t: datetime.date.fromordinal(719163+t).isoformat()
names={'A':'всё сразу','B':'половина сразу + 8 недель понемногу','C':'тремя частями: сейчас, +30, +60 дн','D':'12 недель равными частями','E':'1/3 сразу + лимитки −15% и −30% (остаток на 90-й день)',
       'F':'1/3 сразу + лимитки −10/−20/−30% (остаток на 60-й день)','G2':'1/4 сразу + лимитки −15/−30/−45% (остаток на 120-й день)','G':'как стратегия: 25% остатка в день, пока страх < 10 (остаток на 90-й)','T':'1/3 сразу, остальное при закрытии выше средней 30 дн'}
if __name__=='__main__':
  for nm,sample in (('эпизоды страх < 10',E),('шире: страх ≤ 15 и BTC ниже максимума > 50%, каждые 10 дн',broad)):
      print(f'\n== {nm}: {len(sample)} стартов ==', ' '.join(D(t)[:7] for t in sample) if len(sample)<15 else '')
      base={t:run(t,'A') for t in sample}
      for k in names:
          r=[run(t,k) for t in sample]
          rel=[x[0]/base[t][0] for x,t in zip(r,sample)]
          print(f"{names[k]:58s} год: ×{st.median([x[0] for x in r]):.2f} (худш ×{min(x[0] for x in r):.2f}) | к «всё сразу» мед {st.median(rel)-1:+.0%}, лучше в {sum(x>1 for x in rel)}/{len(rel)} | средняя цена к цене старта мед {st.median([x[3] for x in r]):+.0%} | худшая просадка вложенного мед {st.median([x[2] for x in r]):.0%}, худш {min(x[2] for x in r):.0%}")
