"""c19: разовая сумма (как entry_now.py / found/entry-plan.json) на дневках Binance UTC + схемы «докупка на каскадах ликвидаций».
run(t0, scheme, H) → dict(val — итог к 1, avg — средняя цена к цене старта, dd — худшая просадка вложенного, used — доля вложенного к дню H)."""
import numpy as np, pandas as pd
import c19_lib as L, c19_data as D
SYMS = ["BTCUSDT", "ETHUSDT", "SOLUSDT"]
fng = D.FNG()
DY = {}
for s in SYMS:
    d = L.daily(s); m = L.load(s)
    DY[s] = d
T = {s: L.load(s).t.values for s in SYMS}
LAST = min(DY[s].index[-1] for s in SYMS)
bt = DY["BTCUSDT"]; ath = (bt.c / bt.c.cummax() - 1)
def coins(t0):
    return [s for s in SYMS if t0 in DY[s].index and (t0 - 150) in DY[s].index]
_EV = {}
def evp(sym_sig, sym_px, g):
    """события детектора на sym_sig → (день, цена входа в sym_px: открытие следующего 5-мин бара × 1,001)"""
    key = (sym_sig, sym_px, tuple(sorted(g.items())))
    if key in _EV: return _EV[key]
    g = dict(g); us = g.pop("us", False); dl = g.pop("delay", 1)
    ev = L.events(sym_sig, **g); ms = L.load(sym_sig); mp = L.load(sym_px)
    te = ms.t.values[ev] + L.MS5 * dl  # открытие бара через dl баров после сигнала (1 — следующий)
    if us: te = te[L.us_open(te)]  # только часы биржи США (ETF)
    j = np.searchsorted(mp.t.values, te)
    ok = (j < len(mp)) & (mp.t.values[np.minimum(j, len(mp) - 1)] - te < 30 * 60_000)
    out = pd.DataFrame({"day": (te[ok] // 86_400_000).astype(int), "px": mp.o.values[j[ok]] * 1.001, "t": te[ok]})
    _EV[key] = out
    return out
LAD = {"E": (1/3, [(0.15, 1/3), (0.30, 1/3)], 90), "F": (1/3, [(0.10, 2/9), (0.20, 2/9), (0.30, 2/9)], 60), "G2": (1/4, [(0.15, 1/4), (0.30, 1/4), (0.45, 1/4)], 120)}
def run(t0, sc, H=365, sig=None):
    """sc: 'A' | 'E' | 'F' | 'G2' | dict(f0, n, gap, k, dl, first, own, g, rel) — каскадная схема:
       f0 — доля сразу (по закрытию t0; first=N — ждать первого каскада N дней, иначе по закрытию дня N);
       остаток n равными частями на следующих каскадах (не чаще раза в gap дней), если цена ≤ (база) × (1 − k·номер) (k=0 — любой каскад; rel='p0' база — цена старта, 'last' — последняя покупка);
       через dl дней остаток — по закрытию. own — сигнал своей монеты, иначе BTC. g — параметры детектора."""
    cs = coins(t0); w = 1 / len(cs); cash = {s: w for s in cs}; u = {s: 0.0 for s in cs}
    p0 = {s: DY[s].at[t0, "c"] for s in cs}
    def buy(s, amt, px):
        amt = min(amt, cash[s])
        if amt > 1e-12: u[s] += amt * 0.999 / px; cash[s] -= amt
    worst = 0.0; lad = set(); nb = {s: 0 for s in cs}; lastd = {s: -10**9 for s in cs}; lastp = dict(p0)
    cas = isinstance(sc, dict)
    if cas:
        E = {s: evp(s if sc.get("own") else "BTCUSDT", s, sc["g"]) for s in cs}
        E = {s: e[(e.day >= t0) & (e.day <= t0 + sc["dl"])] for s, e in E.items()}
        Eg = {s: e.groupby("day") for s, e in E.items()}
        Ed = {s: {dd: x.px.values for dd, x in Eg[s]} for s in cs}
        first_done = {s: not sc.get("first") for s in cs}
    for dd in range(0, H + 1):
        t = t0 + dd
        if any(t not in DY[s].index for s in cs): continue
        for s in cs:
            c, l = DY[s].at[t, "c"], DY[s].at[t, "l"]
            if not cas and sc == "A":
                if dd == 0: buy(s, w, c)
            elif not cas and sc in LAD:
                f0, lv, dl = LAD[sc]
                if dd == 0: buy(s, w * f0, c)
                else:
                    for k, f in lv:
                        if (s, k) in lad: continue
                        if l <= p0[s] * (1 - k): buy(s, w * f, p0[s] * (1 - k)); lad.add((s, k))
                    if dd == dl: buy(s, cash[s], c)
            elif cas:
                f0, n, gap, k, dl = sc["f0"], sc["n"], sc.get("gap", 1), sc.get("k", 0), sc["dl"]
                if not first_done[s]:
                    if t in Ed[s]:
                        buy(s, w * f0, Ed[s][t][0]); first_done[s] = True; lastd[s] = t; lastp[s] = Ed[s][t][0]
                        if sc.get("re0"): p0[s] = Ed[s][t][0]
                        continue
                    if dd >= sc["first"]: buy(s, w * f0, c); first_done[s] = True; lastd[s] = t; lastp[s] = c
                    continue
                if dd == 0 and not sc.get("first"): buy(s, w * f0, c); lastd[s] = t; continue
                if t in Ed[s] and nb[s] < n and t - lastd[s] >= gap:
                    for px in Ed[s][t]:
                        base = p0[s] if sc.get("rel", "p0") == "p0" else lastp[s]
                        lvl = k * (nb[s] + 1) if sc.get("rel", "p0") == "p0" else k
                        if px <= base * (1 - lvl):
                            buy(s, w * (1 - f0) / n, px); nb[s] += 1; lastd[s] = t; lastp[s] = px; break
                if dd == dl: buy(s, cash[s], c)
        val = sum(u[s] * DY[s].at[t, "c"] + cash[s] for s in cs); inv = 1 - sum(cash.values())
        if inv > 0.05: worst = min(worst, (val - sum(cash.values())) / inv - 1)
    tH = min(t0 + H, LAST)
    while any(tH not in DY[s].index for s in cs): tH -= 1
    val = sum(u[s] * DY[s].at[tH, "c"] + cash[s] for s in cs)
    avg = np.mean([(w - cash[s]) / u[s] / p0[s] - 1 if u[s] > 0 else np.nan for s in cs]) if not (cas and sc.get("re0")) else np.mean([(w - cash[s]) / u[s] / DY[s].at[t0, "c"] - 1 for s in cs])
    return dict(val=val, avg=avg, dd=worst, used=1 - sum(cash.values()))
def starts():
    ep = [t for t in sorted(fng) if fng[t] < 10 and t in bt.index]
    E = []
    for t in ep:
        if not E or t - E[-1] > 30: E.append(t)
    E = [t + 1 for t in E if t + 1 + 60 <= LAST]
    broad = [t for t in bt.index if t in fng and fng[t] <= 15 and ath[t] < -0.5 and t + 181 <= LAST][::10]
    return E, broad
