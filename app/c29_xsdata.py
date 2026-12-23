"""c29, идея С: дневные свечи ВСЕХ USDT-перпов Binance из открытого архива, включая снятые с торгов → scratchpad/c29/xs.npz (syms, close[день, монета], qv, сетка дней с 2019-09-01 до 2026-12-21).
Месячные архивы 1d + дневные за декабрь 2026. Фандинг — отдельно, только для монет, попадавших в отбор (c29_xs.py fund). Запуск: python3 c29_xsdata.py"""
import datetime as dt
import io
import os
import re
import sys
import urllib.parse
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor

import numpy as np

SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c29/"; S3 = "https://s3-ap-northeast-1.amazonaws.com/data.binance.vision"; WEB = "https://data.binance.vision/"
D0, D1 = dt.date(2019, 9, 1), dt.date(2026, 12, 21); ND = (D1 - D0).days + 1


def fetch(u):
    u = urllib.parse.quote(u, safe=':/?&=%')
    for k in range(5):
        try: return urllib.request.urlopen(u, timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
        except Exception: pass  # noqa: BLE001
        __import__("time").sleep(2 ** k)
    raise RuntimeError(u)


def ls(prefix, delim=True):
    keys, pre, mk = [], [], ""
    while True:
        x = fetch(f"{S3}?prefix={prefix}" + ("&delimiter=/" if delim else "") + (f"&marker={mk}" if mk else "")).decode()
        k = re.findall(r"<Key>([^<]+)</Key>", x); p = re.findall(r"<CommonPrefixes><Prefix>([^<]+)</Prefix>", x); keys += k; pre += p
        if "<IsTruncated>true" not in x: return keys, pre
        m = re.search(r"<NextMarker>([^<]+)</NextMarker>", x); mk = m.group(1) if m else (k or p)[-1]


def rows(b):
    z = zipfile.ZipFile(io.BytesIO(b)); return [ln.split(",") for ln in z.read(z.namelist()[0]).decode().splitlines() if ln and ln[0].isdigit()]


def one(s):
    p = SP + 'xsd/' + s + '.npz'
    if os.path.exists(p): z = np.load(p); return s, z['c'], z['q']
    ks, _ = ls(f"data/futures/um/monthly/klines/{s}/1d/"); out = []
    for k in ks:
        if k.endswith(".zip"): b = fetch(WEB + k); out += rows(b) if b else []
    kd, _ = ls(f"data/futures/um/daily/klines/{s}/1d/{s}-1d-2026-12")
    for k in kd:
        if k.endswith(".zip"): b = fetch(WEB + k); out += rows(b) if b else []
    c = np.full(ND, np.nan, np.float64); q = np.zeros(ND)
    for r in out:
        i = int(float(r[0]) // 86400000) - (D0 - dt.date(1970, 1, 1)).days
        if 0 <= i < ND: c[i] = float(r[4]); q[i] = float(r[7])
    np.savez(p, c=c, q=q); return s, c, q


if __name__ == "__main__":
    os.makedirs(SP + "xsd", exist_ok=True); _, pre = ls("data/futures/um/monthly/klines/"); syms = sorted(p.split("/")[-2] for p in pre); syms = [s for s in syms if re.fullmatch(r"[^_]+USDT", s)]; print("перпов USDT", len(syms), flush=True)
    R = []
    with ThreadPoolExecutor(32) as ex:
        for i, r in enumerate(ex.map(one, syms)):
            R.append(r)
            if i % 50 == 0: print(i, r[0], int(np.isfinite(r[1]).sum()), flush=True)
    np.savez_compressed(SP + "xs.npz", syms=np.array([r[0] for r in R]), c=np.array([r[1] for r in R]).T, q=np.array([r[2] for r in R]).T); print("готово")
