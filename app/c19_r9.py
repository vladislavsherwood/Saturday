"""c19 круг 9: часы суток для выбранных детекторов (BTC, страх < 10 / ≤ 15 / ≤ 20), частота срабатываний. Лог r9.txt"""
import sys, numpy as np, pandas as pd
import c19_lib as L, c19_data as D
sys.stdout = open(L.LOG + "r9.txt", "w", buffering=1)
fng = D.FNG(); m = L.load("BTCUSDT")
for nm, g in (("PV60y4 (−4% за 60 мин)", dict(W=60, Y=4, oi=False)), ("PV30y3k3 (−3% за 30 мин, объём ≥3×)", dict(W=30, Y=3, k=3, oi=False)), ("PV15y2k3 (−2% за 15 мин, объём ≥3×)", dict(W=15, Y=2, k=3, oi=False))):
    for th in (10, 16, 21):
        fd = {d for d in set(m.day.values) if fng.get(d, 99) < th}
        ev = L.events("BTCUSDT", days=fd, **g); tt = m.t.values[ev] + L.MS5
        hu = pd.to_datetime(tt, unit="ms").hour; hi = L.israel_hour(tt); us = L.us_open(tt)
        bu = np.bincount(hu, minlength=24) / len(ev); bi = np.bincount(hi, minlength=24) / len(ev)
        nd = len(set(m.day.values[ev]))
        print(f"{nm}, страх < {th}: {len(ev)} событий в {nd} из {len(fd)} дн страха ({nd/len(fd):.0%}); в часы США {us.mean():.0%}")
        print("   UTC  по 4 ч: " + " ".join(f"{h:02d}–{h+4:02d} {bu[h:h+4].sum():.0%}" for h in range(0, 24, 4)))
        print("   Изр. по 4 ч: " + " ".join(f"{h:02d}–{h+4:02d} {bi[h:h+4].sum():.0%}" for h in range(0, 24, 4)))
