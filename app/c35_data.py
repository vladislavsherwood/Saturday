"""c35: данные Binance (открытый архив, перпы USDT-M, включая снятые с торгов) → scratchpad/c35/.
  day   — дневные o/h/l/c/объём всех 935 перпов → day.npz
  fund  — фандинг ВСЕХ перпов (c29 качал только попадавших в первые 50 по пятницам) + число выплат → fund.npz
  prem  — индекс премии 1d за ноябрь (сверка) и декабрь 2026 → prem.npz: фандинг декабря в архиве ещё не выложен
  hour  — часовые h/l/c монет, бывавших в первых N по обороту → hour/<SYM>.npz
Сырые файлы на диск не пишутся. Запуск: python3 c35_data.py day|fund|prem|hour"""
import datetime as dt
import os
import re
import sys
import threading
import time
import urllib.parse
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import requests

import c29_xsdata as XD

SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c35/"; D0, ND = XD.D0, XD.ND; E0 = (D0 - dt.date(1970, 1, 1)).days; NT = 16


_loc = threading.local()


def fetch(u):
    """то же, что в c29_xsdata, но соединение не пересоздаётся на каждый файл"""
    if not hasattr(_loc, "s"): _loc.s = requests.Session()
    u = urllib.parse.quote(u, safe=':/?&=%')
    for k in range(6):
        try:
            r = _loc.s.get(u, timeout=60)
            if r.status_code == 404: return None
            if r.ok: return r.content
        except requests.RequestException: pass
        time.sleep(2 ** k)
    raise RuntimeError(u)


XD.fetch = fetch


def syms(): return [str(s) for s in np.load(XD.SP + "xs.npz")["syms"]]


def files(kind, s, iv, dec=True):
    ks = [k for k in XD.ls(f"data/futures/um/monthly/{kind}/{s}/" + (f"{iv}/" if iv else ""))[0] if k.endswith(".zip")]
    if dec: ks += [k for k in XD.ls(f"data/futures/um/daily/{kind}/{s}/{iv}/{s}-{iv}-2026-12")[0] if k.endswith(".zip")]
    return ks


def day1(s):
    a = np.full((ND, 5), np.nan)
    for k in files("klines", s, "1d"):
        b = XD.fetch(XD.WEB + k)
        for r in (XD.rows(b) if b else []):
            i = int(float(r[0]) // 86400000) - E0
            if 0 <= i < ND: a[i] = [float(r[1]), float(r[2]), float(r[3]), float(r[4]), float(r[7])]
    return a


def fund1(s):
    v = np.zeros(ND); n = np.zeros(ND, np.int16); e = []
    for k in files("fundingRate", s, "", False):
        b = XD.fetch(XD.WEB + k)
        for r in (XD.rows(b) if b else []):
            i = int((float(r[0]) - 60000) // 86400000) - E0                                   # ставка в 00:00 — за вчерашний день
            if 0 <= i < ND: v[i] += float(r[2]); n[i] += 1; e.append((round(float(r[0]) / 3600000), float(r[2])))
    return v, n, np.array(e, float).reshape(-1, 2)


def prem1(s):
    a = np.full(ND, np.nan)
    ks = [k for k in XD.ls(f"data/futures/um/monthly/premiumIndexKlines/{s}/1h/{s}-1h-2026-1")[0] if k.endswith(".zip")] + [k for k in XD.ls(f"data/futures/um/daily/premiumIndexKlines/{s}/1h/{s}-1h-2026-12")[0] if k.endswith(".zip")]
    h = {}
    for k in ks:
        b = XD.fetch(XD.WEB + k)
        for r in (XD.rows(b) if b else []): h.setdefault(int(float(r[0]) // 86400000) - E0, []).append((float(r[1]) + float(r[2]) + float(r[3]) + float(r[4])) / 4)
    for i, x in h.items():
        if 0 <= i < ND: p = np.array(x); a[i] = 3 * np.mean(p + np.clip(1e-4 - p, -5e-4, 5e-4))   # формула Binance: премия + clamp(0,01% − премия, ±0,05%), сутки = 3 восьмичасовки
    return a


def hour1(s):
    p = SP + f"hour/{s}.npz"
    if os.path.exists(p): return
    T = []; A = []
    for k in files("klines", s, "1h"):
        b = XD.fetch(XD.WEB + k)
        for r in (XD.rows(b) if b else []): T.append(int(float(r[0]) // 3600000)); A.append([float(r[2]), float(r[3]), float(r[4])])
    np.savez(p, t=np.array(T, np.int32), a=np.array(A, np.float32).reshape(-1, 3))


def pool(f, S, every=100):
    out = []
    with ThreadPoolExecutor(NT) as ex:
        for i, r in enumerate(ex.map(f, S)):
            out.append(r)
            if i % every == 0: print(i, S[i], flush=True)
    return out


if __name__ == "__main__":
    os.makedirs(SP + "hour", exist_ok=True); S = syms(); m = sys.argv[1]
    if m == "day": np.savez_compressed(SP + "day.npz", syms=np.array(S), a=np.array(pool(day1, S)).transpose(1, 0, 2))
    if m == "fund": R = pool(fund1, S); np.savez_compressed(SP + "fund.npz", syms=np.array(S), f=np.array([r[0] for r in R]).T, n=np.array([r[1] for r in R]).T, ej=np.repeat(np.arange(len(S)), [len(r[2]) for r in R]).astype(np.int16), et=np.concatenate([r[2][:, 0] for r in R]).astype(np.int32), er=np.concatenate([r[2][:, 1] for r in R]))
    if m == "prem": np.savez_compressed(SP + "prem.npz", syms=np.array(S), p=np.array(pool(prem1, S)).T)
    if m == "hour": pool(hour1, open(SP + "hour_syms.txt").read().split())
    print("готово")
