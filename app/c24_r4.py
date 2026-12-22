"""c24 круг 4 (отбор): по каждому покупающему правилу — признак и порог (перцентиль по прошлому 1/3, 1/2, 2/3; обе стороны), при котором покупка чаще всего НЕ даёт отскока до следующей продажи.
Подбор только: монеты отбора (вся история) + все монеты до 2021-07. Счёт — средний доход эпизодов (дни с разрывом ≤ 14) заблокированных покупок, хуже нуля во всех (кроме одного) эпизодах; плацебо — ряды, сдвинутые по времени."""
from c24_ev import *
P = Log("r4scan"); B = pd.DataFrame(json.load(open(W2 + "buys.json")), columns=["g", "nm", "q", "t", "w", "ret", "f90"]); B["d"] = pd.Timestamp("1970-01-01") + pd.to_timedelta(B.t, unit="D")
B = B[(B.w > .02) & (B.d >= "2014-06-01")]; U = B[(B.g == "sel") | (B.d < "2021-07-01")].drop_duplicates(["nm", "q", "t"]).copy()
Y = pctpanel(); RN = {0: "страх<10", 1: "обвал ликвидаций", 2: "вынос OI", 4: "паника+страх+вынос", 7: "паника+вынос", 13: "разворот BTC", 99: "фитили", 8: "паника", 3: "п+с+в+сильная", 6: "п+в+сильная"}
rg = np.random.default_rng(5); out = {}
def scan(Yv, cols, D, E, w, r, need=3):
    R = []
    for k in range(Yv.shape[1]):
        v = Yv[:, k]; ok = np.isfinite(v)
        for th in (1/3, .5, 2/3):
            for sd in (0, 1):
                bl = ok & ((v < th) if sd == 0 else (v > th))
                if bl.sum() < 5 or bl.sum() > .7 * len(v): continue
                e = pd.DataFrame({"e": E[bl], "x": (w * r)[bl], "w": w[bl]}).groupby("e").sum(); 
                if len(e) < need: continue
                m = (e.x / e.w).values; ww = np.sqrt(e.w.values); s = np.sort(m); keep = ~bl; mk = np.average(r[keep], weights=w[keep])
                loo = max(np.average(np.delete(m, i)) for i in range(len(m)))  # хуже всего без одного эпизода
                R.append((loo, cols[k], th, sd, len(e), m.mean(), np.mean(m < 0), mk))
    return sorted(R)
for q in (0, 1, 2, 3, 4, 6, 7, 8, 13, 99):
    D = U[U.q == q].sort_values("d"); 
    if len(D) < 10: continue
    ds = D.d.drop_duplicates().tolist(); ep = {}; 
    for i, x in enumerate(episodes(ds, 14)):
        for t in x: ep[t] = i
    E = D.d.map(ep).values; w, r = D.w.values, D.ret.clip(-1.5, 1.5).values; Yv = Y.reindex(D.d).values; R = scan(Yv, list(Y.columns), D, E, w, r)
    pl = []
    for _ in range(20):
        sh = int(rg.integers(400, 5000)); Z = np.roll(Y.values, sh, axis=0); Z = pd.DataFrame(Z, index=IDX).reindex(D.d).values; rr = scan(Z, list(Y.columns), D, E, w, r); pl.append(rr[0][0] if rr else 0)
    P(f"\n{q} {RN[q]}: покупок {len(D)}, эпизодов {E.max()+1}, средний доход {np.average(r, weights=w):+.3f}; лучший счёт {R[0][0]:+.3f}" if R else f"\n{q} {RN[q]}: мало эпизодов ({E.max()+1})", f"плацебо лучшего: медиана {np.median(pl):+.3f}, 5% {np.quantile(pl, .05):+.3f}")
    seen = set(); out[q] = []
    for x in R:
        if x[1] in seen: continue
        seen.add(x[1]); out[q].append([x[1], x[2], x[3]]); P(f"   {x[1]:24s} {'<' if x[3]==0 else '>'} {x[2]:.2f} эп {x[4]:2d} доход закрытых {x[5]:+.3f}, без лучшего эп {x[0]:+.3f}, эп < 0: {100*x[6]:.0f}% | остальные {x[7]:+.3f}")
        if len(seen) >= 12: break
json.dump(out, open(W2 + "r4cand.json", "w"))
cols = sorted({x[0] for v in out.values() for x in v} | {"days_since_ath", "btc_sma200w", "y2_d60", "btcd_rng180", "mvrv", "rv10_peak60", "fund30", "exch_btc30", "rsi_div", "vol_on_low", "ndx_since_low"}); t0 = int((IDX[0] - pd.Timestamp("1970-01-01")).days)
json.dump({"t0": t0, "p": {k: [None if v != v else round(v, 4) for v in Y[k].values] for k in Y.columns}, "x": {k: [None if v != v else float(f"{v:.5g}") for v in X[k].values.astype(float)] for k in X.columns}}, open(W2 + "pct.json", "w"))
