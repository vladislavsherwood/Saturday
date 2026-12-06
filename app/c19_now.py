"""c19: каскады ликвидаций 15.11–05.12.2026 (BTC/ETH/SOL): время UTC и Израиля, цена, падение, OI, объём; выигрыш к закрытию дня. Лог scratchpad/c19/now.txt"""
import sys, numpy as np, pandas as pd
import c19_lib as L, c19_data as D
sys.stdout = open(L.LOG + "now.txt", "w", buffering=1)
fng = D.FNG()
G = {"PV30y3k3 (−3% за 30 мин, объём ≥3×)": dict(W=30, Y=3, k=3, oi=False), "PV60y4 (−4% за 60 мин)": dict(W=60, Y=4, oi=False), "PV60y3 (−3% за 60 мин)": dict(W=60, Y=3, oi=False),
     "PV15y2k3 (−2% за 15 мин, объём ≥3×)": dict(W=15, Y=2, k=3, oi=False), "OI60 (OI −1%, цена −2% за 60 мин)": dict(W=60, X=1, Y=2), "OI15 (OI −1%, цена −1% за 15 мин)": dict(W=15, X=1, Y=1)}
d0 = (pd.Timestamp("2026-11-15") - pd.Timestamp("1970-01-01")).days
for sym in ("BTCUSDT", "ETHUSDT", "SOLUSDT"):
    m = L.load(sym); d = L.daily(sym)
    print(f"\n===== {sym} =====\nдни: " + " | ".join(f"{pd.to_datetime(x, unit='D'):%d.%m} страх {fng.get(x,'?')} о {d.at[x,'o']:.4g} мин {d.at[x,'l']:.4g} закр {d.at[x,'c']:.4g}" for x in d.index if x >= d0))
    for gn, g in G.items():
        ev = L.events(sym, **g); ev = ev[m.day.values[ev] >= d0]
        if not len(ev): print(f"  {gn}: нет"); continue
        w = max(1, g["W"] // 5); f = L.F(m, sym, w)
        rows = []
        for i in ev:
            t = pd.to_datetime(m.t.values[i] + L.MS5, unit="ms", utc=True); dd = m.day.values[i]
            px = m.o.values[i + 1] * 1.001 if i + 1 < len(m) else np.nan
            rows.append(f"{t:%d.%m %H:%M} UTC ({t.tz_convert('Asia/Jerusalem'):%H:%M} Изр{', США' if L.us_open(np.array([m.t.values[i] + L.MS5]))[0] else ''}) цена {px:.5g}, {f['dp'][i]:+.1%}"
                        + (f", OI {f['doi'][i]:+.1%}" if np.isfinite(f['doi'][i]) else "") + f", объём ×{f['vr'][i]:.1f}; к закрытию дня {np.log(d.at[dd,'c']/px):+.1%}, к минимуму дня {px/d.at[dd,'l']-1:+.1%}")
        print(f"  {gn}: {len(ev)}\n    " + "\n    ".join(rows))
