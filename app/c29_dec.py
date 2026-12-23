"""c29: 1–21 декабря 2026 — 5-мин свечи (дневные архивы Binance Vision) и фандинг (API fapi недоступен → архив за месяц ещё не выложен, берётся последняя ставка).
Складывает cache/st5d/<SYM>.npz = cache/st5 + декабрь; метрики OI и план — жёсткие ссылки на cache/st5f. Старый кэш не меняется. Запуск: python3 c29_dec.py"""
import json, os, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor

import numpy as np

import st5_data as D

SRC, DST = os.path.join(D.HERE, "cache", "st5f"), os.path.join(D.HERE, "cache", "st5d"); RAW = os.path.join(DST, "raw"); os.makedirs(RAW, exist_ok=True)
DAYS = [f"2026-12-{k:02d}" for k in range(1, 22)]


def fund(s, t0, t1):
    for u in ("https://fapi.binance.com/fapi/v1/fundingRate",):
        try:
            r = json.loads(urllib.request.urlopen(f"{u}?symbol={s}&startTime={t0}&endTime={t1}&limit=1000", timeout=20).read())
            return np.array([[float(x["fundingTime"]), float(x["fundingRate"])] for x in r])
        except Exception:  # noqa: BLE001
            return None


for s in D.SYMS:
    jobs = [(f"https://data.binance.vision/data/futures/um/daily/klines/{s}/5m/{s}-5m-{x}.zip", os.path.join(RAW, f"{s}-{x}.zip")) for x in DAYS]
    with ThreadPoolExecutor(8) as ex: ps = [p for p in ex.map(lambda j: D.get(*j), jobs) if p]
    a = np.array([[float(x) for x in (r[0], r[1], r[2], r[3], r[4], r[5], r[7], r[9], r[8])] for p in ps for r in D.rows(p)])
    z = np.load(os.path.join(SRC, f"{s}.npz")); k = a[:, 0] > z["t"][-1]; a = a[k]; a = a[np.argsort(a[:, 0])]
    np.savez(os.path.join(DST, f"{s}.npz"), t=np.r_[z["t"], a[:, 0].astype(np.int64)], **{n: np.r_[z[n], a[:, i + 1]] for i, n in enumerate(("o", "h", "l", "c", "v", "qv", "tb", "n"))})
    f = np.load(os.path.join(SRC, f"{s}_fund.npz")); g = fund(s, 1796083200000, 1797897600000)
    t, r = f["t"], f["r"]
    if g is not None and len(g): q = g[:, 0] > t[-1]; t = np.r_[t, g[q, 0].astype(np.int64)]; r = np.r_[r, g[q, 1]]
    np.savez(os.path.join(DST, f"{s}_fund.npz"), t=t, r=r)
    for n in (f"{s}_met.npz", "plan7.json"):
        if os.path.exists(os.path.join(DST, n)): os.remove(os.path.join(DST, n))
        os.link(os.path.join(SRC, n), os.path.join(DST, n))
    print(s, "дней", len(ps), "свечей", len(a), "фандинг", None if g is None else len(g), flush=True)
