"""c19 круг 3: разовая сумма — 1/3 сразу + докупки на каскадах против A/E/F/G2 (те же старты, дневки Binance UTC)."""
import sys, itertools, datetime, statistics as st, numpy as np
import c19_lib as L
import c19_ls as S
sys.stdout = open(L.LOG + "r3.txt", "w", buffering=1)
E, broad = S.starts(); TE = (L.TUNE_END - L.pd.Timestamp("1970-01-01")).days
Dt = lambda t: datetime.date.fromordinal(719163 + t).isoformat()
tune = [t for t in E if t < TE]; chk = [t for t in E if t >= TE]
print("старты страх<10:", " ".join(Dt(t) for t in E), "| подбор", len(tune), "проверка", len(chk), "(горизонт 180 дн / 365 для подбора); broad", len(broad))
def summ(sample, sc, H, base):
    r = [S.run(t, sc, H) for t in sample]; rel = [x["val"] / base[t]["val"] for x, t in zip(r, sample)]
    return dict(med=st.median([x["val"] for x in r]), worst=min(x["val"] for x in r), rel=st.median(rel) - 1, mean_rel=np.mean(np.log(rel)), beats=sum(x > 1 for x in rel), n=len(rel),
                avg=st.median([x["avg"] for x in r]), dd=st.median([x["dd"] for x in r]), ddw=min(x["dd"] for x in r))
def line(nm, s): return f"{nm:58s} ×{s['med']:.2f} (худш ×{s['worst']:.2f}) | к A мед {s['rel']:+.1%} ср.лог {s['mean_rel']:+.3f} лучше {s['beats']}/{s['n']} | средняя {s['avg']:+.0%} | просадка мед {s['dd']:.0%} худш {s['ddw']:.0%}"
G = {"PV60y3": dict(W=60, Y=3, oi=False), "PV15y2k3": dict(W=15, Y=2, k=3, oi=False), "PV60y4": dict(W=60, Y=4, oi=False), "PV30y3k3": dict(W=30, Y=3, k=3, oi=False)}
cands = {}
for gn, g in G.items():
    for own, f0, n, k, gap, dl in itertools.product((False, True), (1/3, 1/4), (2, 3), (0, 0.05, 0.10), (1, 7), (60, 120)):
        cands[f"{gn} {'свой' if own else 'BTC'} f0={f0:.2f} n={n} k={k} gap={gap} dl={dl}"] = dict(g=g, own=own, f0=f0, n=n, k=k, gap=gap, dl=dl)
print("вариантов каскадных схем:", len(cands))
res = {}
for H, nmH in ((365, "год"), (180, "180 дн")):
    for lab, smp in (("подбор", tune), ("проверка", chk), ("broad", broad)):
        if H == 365 and lab != "подбор": continue
        smp = [t for t in smp if t + 30 <= S.LAST]
        base = {t: S.run(t, "A", H) for t in smp}
        print(f"\n== {lab}, горизонт {nmH}: {len(smp)} стартов ==")
        for k in ("A", "F", "E", "G2"): print(line(k, summ(smp, k, H, base)))
        R = {nm: summ(smp, sc, H, base) for nm, sc in cands.items()}
        res[(lab, H)] = R
        if lab == "подбор" and H == 365:
            top = sorted(R, key=lambda x: -R[x]["mean_rel"])
            print("  все каскадные: ср.лог к A мед", f"{np.median([R[x]['mean_rel'] for x in R]):+.3f}", "p90", f"{np.percentile([R[x]['mean_rel'] for x in R], 90):+.3f}")
            for x in top[:15]: print(line(x, R[x]))
            sel = top[:15]
        else:
            print("  все каскадные: ср.лог к A мед", f"{np.median([R[x]['mean_rel'] for x in R]):+.3f}", "p90", f"{np.percentile([R[x]['mean_rel'] for x in R], 90):+.3f}")
            for x in sel: print(line(x, R[x]))
# сводка по семьям (подбор год): средняя ср.лог по параметру
R = res[("подбор", 365)]; Rc = res[("проверка", 180)]
print("\n== плато: среднее ср.лог к A по значению параметра (подбор год | проверка 180) ==")
for p in ("own", "f0", "n", "k", "gap", "dl"):
    vals = sorted(set(str(c[p]) for c in cands.values()))
    print(p, " ".join(f"{v}: {np.mean([R[x]['mean_rel'] for x in R if str(cands[x][p]) == v]):+.3f}|{np.mean([Rc[x]['mean_rel'] for x in Rc if str(cands[x][p]) == v]):+.3f}" for v in vals))
print("детектор", " ".join(f"{gn}: {np.mean([R[x]['mean_rel'] for x in R if x.startswith(gn+' ')]):+.3f}|{np.mean([Rc[x]['mean_rel'] for x in Rc if x.startswith(gn+' ')]):+.3f}" for gn in G))
