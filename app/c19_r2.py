"""c19 круг 2: когда случаются каскады (часы UTC/Израиль, дни недели, доля в часах биржи США) и что после сигнала (ловим ли нож)."""
import sys, numpy as np, pandas as pd
import c19_lib as L, c19_data as D
sys.stdout = open(L.LOG + "r2.txt", "w", buffering=1)
fng = D.FNG()
DET = {"OI60: OI −1%, цена −2% за 60 мин": dict(W=60, X=1, Y=2), "OI15: OI −1%, цена −1% за 15 мин": dict(W=15, X=1, Y=1),
       "PV60: цена −3% за 60 мин (без OI)": dict(W=60, Y=3, oi=False), "PV15: цена −2% за 15 мин, объём ≥3×": dict(W=15, Y=2, k=3, oi=False)}
WD = "пн вт ср чт пт сб вс".split()
for sym in ("BTCUSDT", "ETHUSDT", "SOLUSDT"):
    m = L.load(sym); d = L.daily(sym); d["fng"] = [fng.get(x, np.nan) for x in d.index]
    print(f"\n======== {sym} ========")
    for th in (10, 16, 21):
        fd = set(d.index[d.fng < th])
        # час минимума дня в дни страха
        lo = m[m.day.isin(fd)].loc[lambda x: x.groupby("day").l.idxmin().values]
        hl = np.bincount(pd.to_datetime(lo.t, unit="ms").dt.hour, minlength=24)
        print(f"\n-- страх < {th}: {len(fd)} дн. Час минимума дня (UTC), доли по 3 ч: " + " ".join(f"{h:02d}-{h+3:02d}:{hl[h:h+3].sum()/hl.sum():.0%}" for h in range(0, 24, 3))
              + f" | в часы биржи США {L.us_open(lo.t.values).mean():.0%}")
        for nm, g in DET.items():
            if sym != "BTCUSDT" and th != 16: continue
            ev = L.events(sym, days=fd, **g)
            if g.get("oi", True): ev = ev[np.isfinite(m.oi.values[ev])]
            if not len(ev): continue
            tt = m.t.values[ev]; hu = pd.to_datetime(tt, unit="ms").hour; hi = L.israel_hour(tt)
            bu = np.bincount(hu, minlength=24); bi = np.bincount(hi, minlength=24)
            wd = np.bincount(pd.to_datetime(tt, unit="ms").weekday, minlength=7)
            us = L.us_open(tt).mean()
            top = np.argsort(-bu)[:4]
            print(f"  {nm}: событий {len(ev)} в {len(set(m.day.values[ev]))} дн; часы UTC по 3 ч: " + " ".join(f"{h:02d}-{h+3:02d}:{bu[h:h+3].sum()/len(ev):.0%}" for h in range(0, 24, 3))
                  + f"\n     Израиль по 3 ч: " + " ".join(f"{h:02d}-{h+3:02d}:{bi[h:h+3].sum()/len(ev):.0%}" for h in range(0, 24, 3))
                  + f"\n     чаще всего UTC: {', '.join(f'{h:02d}ч {bu[h]}' for h in top)} | дни недели: " + " ".join(f"{WD[k]} {wd[k]}" for k in range(7)) + f" | в часы биржи США (9:30–16:00 NY, пн–пт): {us:.0%}")
# что после сигнала: BTC, страх ≤ 15 и < 10
print("\n======== BTC: что после сигнала (вход по следующему бару + 0,1%) против покупки по закрытию тех же дней ========")
m = L.load("BTCUSDT"); d = L.daily("BTCUSDT"); d["fng"] = [fng.get(x, np.nan) for x in d.index]
c = m.c.values; t = m.t.values
def fwd(i, bars):
    j = min(len(c) - 1, i + bars); return c[j]
def mn(i, bars):
    return m.l.values[i + 1:min(len(c), i + 1 + bars)].min()
H = {"1 ч": 12, "1 дн": 288, "7 дн": 2016, "30 дн": 8640, "90 дн": 25920}
for th in (10, 16):
    fd = set(d.index[d.fng < th])
    for nm, g in DET.items():
        ev = L.events("BTCUSDT", days=fd, **g)
        first = pd.Series(ev, index=m.day.values[ev]).groupby(level=0).first()
        rows = []
        for dd, i in first.items():
            px = m.o.values[i + 1] * 1.001; ic = d.at[dd, "i1"]; pc = c[ic]
            r = {"дн": dd}
            for k, b in H.items():
                if i + b < len(c): r["e" + k] = fwd(i, b) / px - 1; r["c" + k] = fwd(ic, b) / pc - 1
                if i + b < len(c): r["m" + k] = mn(i, b) / px - 1
            rows.append(r)
        R = pd.DataFrame(rows)
        print(f"\n-- страх < {th}, {nm}: {len(R)} дн. Медиана изменения цены от входа (сигнал | закрытие дня) и медиана худшего минимума после сигнала:")
        print("   " + " | ".join(f"{k}: {R['e'+k].median():+.1%} / {R['c'+k].median():+.1%} (мин {R['m'+k].median():+.1%}, дальше −10%: {(R['m'+k] < -0.1).mean():.0%})" for k in H if 'e' + k in R))
