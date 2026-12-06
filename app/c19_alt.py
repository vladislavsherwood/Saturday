"""c19: цены монет стенда в момент каскада BTC (для combo8). Для каждой монеты и дня-сигнала (страх ≤ 25) — 5-мин свечи дня с data.binance.vision
(спот {N}USDT, иначе фьючерс {N}USDT / 1000{N}USDT); поправка покупки = цена входа (открытие 5-мин бара после сигнала BTC + 0,1%) / закрытие дня того же источника.
Проверка, что это та же монета: медиана |закрытие Binance / закрытие стенда − медиана| < 3% на днях сигналов, иначе монета без поправки.
Выход: cache/c19/ratios.json = {вариант: {монета: {день: поправка}}}; запуск python3 app/c19_alt.py"""
import json, os, sys, numpy as np, pandas as pd
from concurrent.futures import ThreadPoolExecutor
import c19_lib as L, c19_data as D
fng = D.FNG()
SC = json.load(open(os.path.join(D.CACHE, "stand_closes.json")))
G = {"PV60y3": dict(W=60, Y=3, oi=False), "PV15y2k3": dict(W=15, Y=2, k=3, oi=False), "PV60y4": dict(W=60, Y=4, oi=False), "PV30y3k3": dict(W=30, Y=3, k=3, oi=False),
     "OI60x1y2": dict(W=60, X=1, Y=2), "OI15x1y1": dict(W=15, X=1, Y=1), "OI30x0.5y2": dict(W=30, X=0.5, Y=2)}
m = L.load("BTCUSDT")
EV = {}
for gn, g in G.items():
    ev = L.events("BTCUSDT", **g)
    te = m.t.values[ev] + L.MS5
    EV[gn] = pd.DataFrame({"day": te // 86_400_000, "te": te, "us": L.us_open(te)})
DAYS = sorted(set(int(x) for e in EV.values() for x in e.day if fng.get(int(x), 99) <= 25))
print("дней-сигналов (страх ≤ 25):", len(DAYS), file=sys.stderr)
def fetch(nm, day):
    ds = pd.to_datetime(day, unit="D").strftime("%Y-%m-%d")
    for pre, sym in (("spot", nm + "USDT"), ("futures/um", nm + "USDT"), ("futures/um", "1000" + nm + "USDT")):
        b = D.get(f"{pre}/daily/klines/{sym}/5m/{sym}-5m-{ds}.zip")
        if b:
            k = D.rd(b); k.columns = D.KC[: len(k.columns)]
            k = k[pd.to_numeric(k.t, errors="coerce").notna()].astype({"t": "int64", "o": float, "c": float})
            k.loc[k.t > 1e14, "t"] //= 1000
            return k[["t", "o", "c"]]
    return None
jobs = []
for nm, s in SC.items():
    if nm == "LIT": continue  # собранный ряд, на Binance LIT — другая монета
    t0, t1 = s["t"][0], s["t"][-1]
    jobs += [(nm, d) for d in DAYS if t0 <= d <= t1 and d >= 17390]  # Binance spot с 2017-08
print("запросов:", len(jobs), file=sys.stderr)
with ThreadPoolExecutor(48) as ex:
    K = dict(zip(jobs, ex.map(lambda j: fetch(*j), jobs)))
out = {}; bad = []
VAR = [(gn, us, dl) for gn in G for us in (False, True) for dl in (1, 12)]
for nm, s in SC.items():
    st = dict(zip(s["t"], s["c"]))
    dd = [(d, k) for (n, d), k in K.items() if n == nm and k is not None and len(k) > 200]
    if not dd: continue
    rr = np.array([k.c.values[-1] / st[d] for d, k in dd if d in st and st[d] > 0])
    med = np.median(rr); dev = np.median(np.abs(rr / med - 1))
    if dev > 0.03 or len(rr) < 3: bad.append((nm, round(float(med), 4), round(float(dev), 3), len(rr))); continue
    for gn, us, dl in VAR:
        e = EV[gn]; e = e[e.us] if us else e
        first = e.groupby("day").te.first()
        key = f"{gn}{'_us' if us else ''}{'' if dl == 1 else '_d' + str(dl)}"
        o = out.setdefault(key, {}).setdefault(nm, {})
        for d, k in dd:
            if d not in first.index: continue
            te = first[d] + (dl - 1) * L.MS5
            j = np.searchsorted(k.t.values, te)
            if j >= len(k) or k.t.values[j] - te > 15 * 60_000: continue
            o[str(d)] = round(float(k.o.values[j] * 1.001 / k.c.values[-1]), 5)
print("монет с поправкой:", len(out[next(iter(out))]), "| отброшены (не та монета/мало дней):", bad, file=sys.stderr)
json.dump(out, open(os.path.join(D.CACHE, "ratios.json"), "w"))
