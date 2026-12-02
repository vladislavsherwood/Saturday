"""Короткие графики: 5-минутные свечи перпов Binance USDⓈ-M (data.binance.vision, открытый архив без ключа) + фандинг.
Сохраняет cache/st5/<SYM>.npz: t (мс открытия), o, h, l, c, v, qv (объём в USDT), tb (объём покупок тейкером, в монете), n (сделок);
cache/st5/<SYM>_fund.npz: t, r (ставка фандинга за период).
Запуск: python3 st5_data.py [SYM ...]   (без аргументов — весь список SYMS). Повторный запуск докачивает только недостающие месяцы."""
import io
import os
import sys
import time
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor
from datetime import date

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "cache", "st5")
RAW = os.path.join(OUT, "raw")
BASE = "https://data.binance.vision/data/futures/um/monthly"
SYMS = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "DOGEUSDT", "XRPUSDT", "BNBUSDT", "ADAUSDT", "LINKUSDT", "AVAXUSDT", "LTCUSDT", "DOTUSDT",
        "1000PEPEUSDT", "SUIUSDT", "WIFUSDT", "NEARUSDT", "ENAUSDT", "ZECUSDT", "HYPEUSDT", "PENGUUSDT", "FARTCOINUSDT", "TRXUSDT", "BCHUSDT"]


def months(a=(2020, 1)):
    y, m = a; t = date.today()
    while (y, m) < (t.year, t.month):
        yield y, m
        m += 1
        if m == 13: y, m = y + 1, 1


def get(url, path):
    if os.path.exists(path): return path if os.path.getsize(path) > 0 else None
    for k in range(4):
        try:
            with urllib.request.urlopen(url, timeout=60) as r: b = r.read()
            open(path, "wb").write(b); return path
        except urllib.error.HTTPError as e:
            if e.code == 404: open(path, "wb").close(); return None
            time.sleep(2 ** k)
        except Exception:  # noqa: BLE001
            time.sleep(2 ** k)
    return None


def rows(path):
    z = zipfile.ZipFile(path); txt = z.read(z.namelist()[0]).decode()
    out = []
    for ln in txt.splitlines():
        if not ln or not ln[0].isdigit(): continue
        out.append(ln.split(","))
    return out


def sym(s):
    os.makedirs(RAW, exist_ok=True)
    ms = list(months())
    jobs = [(f"{BASE}/klines/{s}/5m/{s}-5m-{y}-{m:02d}.zip", os.path.join(RAW, f"{s}-5m-{y}-{m:02d}.zip")) for y, m in ms]
    jobs += [(f"{BASE}/fundingRate/{s}/{s}-fundingRate-{y}-{m:02d}.zip", os.path.join(RAW, f"{s}-fund-{y}-{m:02d}.zip")) for y, m in ms]
    with ThreadPoolExecutor(8) as ex: res = list(ex.map(lambda j: get(*j), jobs))
    K = [p for p in res[:len(ms)] if p]; F = [p for p in res[len(ms):] if p]
    if not K: print(s, "нет данных"); return
    R = [r for p in K for r in rows(p)]
    a = np.array([[float(x) for x in (r[0], r[1], r[2], r[3], r[4], r[5], r[7], r[9], r[8])] for r in R])
    a = a[np.argsort(a[:, 0], kind="stable")]; a = a[np.r_[True, np.diff(a[:, 0]) > 0]]
    np.savez_compressed(os.path.join(OUT, f"{s}.npz"), t=a[:, 0].astype(np.int64), o=a[:, 1], h=a[:, 2], l=a[:, 3], c=a[:, 4], v=a[:, 5], qv=a[:, 6], tb=a[:, 7], n=a[:, 8])
    if F:
        FR = [r for p in F for r in rows(p)]
        f = np.array([[float(r[0]), float(r[2])] for r in FR]); f = f[np.argsort(f[:, 0])]
        np.savez_compressed(os.path.join(OUT, f"{s}_fund.npz"), t=f[:, 0].astype(np.int64), r=f[:, 1])
    t0 = time.strftime("%Y-%m-%d", time.gmtime(a[0, 0] / 1000)); t1 = time.strftime("%Y-%m-%d", time.gmtime(a[-1, 0] / 1000))
    print(f"{s}: {len(a)} свечей {t0}…{t1}, фандинг {len(F)} мес")


if __name__ == "__main__":
    for s in (sys.argv[1:] or SYMS): sym(s)
