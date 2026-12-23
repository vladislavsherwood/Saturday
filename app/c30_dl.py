"""c30: часовые свечи Binance (открытый архив data.binance.vision, месяц + дни декабря 2026) для 14 монет пользователя: спот, а где нет — перп → scratchpad/c30/h1/<монета>.npz (t — мс открытия, o, h, l, c, qv, src 0 спот / 1 перп).
Проверяет себя сам: печатает дырки и даты. Запуск: python3 c30_dl.py"""
import io, os, time, urllib.error, urllib.request, zipfile, datetime as dt
from concurrent.futures import ThreadPoolExecutor
import numpy as np
SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c30/h1/"; os.makedirs(SP + "raw", exist_ok=True)
B = "https://data.binance.vision/data/"; S = {k: (k + "USDT", k + "USDT") for k in "BTC ETH SOL DOGE ENA ZEC PENGU HYPE PUMP XMR FARTCOIN USELESS LIT".split()}; S["PEPE"] = ("PEPEUSDT", "1000PEPEUSDT")


def get(u):
    p = SP + "raw/" + u.replace("/", "_")
    if os.path.exists(p): return open(p, "rb").read()
    for k in range(5):
        try:
            b = urllib.request.urlopen(B + u, timeout=60).read(); open(p, "wb").write(b); return b
        except urllib.error.HTTPError as e:
            if e.code == 404: return b""
        except Exception: pass  # noqa: BLE001
        time.sleep(2 ** k)
    raise RuntimeError("не скачалось: " + u)


def one(kind, s):
    pre = "spot" if kind == 0 else "futures/um"; ms = [(y, m) for y in range(2017, 2027) for m in range(1, 13) if (y, m) >= (2017, 8) and (y, m) < (2026, 12)]
    us = [f"{pre}/monthly/klines/{s}/1h/{s}-1h-{y}-{m:02d}.zip" for y, m in ms] + [f"{pre}/daily/klines/{s}/1h/{s}-1h-2026-12-{d:02d}.zip" for d in range(1, 23)]
    with ThreadPoolExecutor(8) as ex: R = list(ex.map(get, us))
    out = []
    for b in R:
        if not b: continue
        z = zipfile.ZipFile(io.BytesIO(b))
        for ln in z.read(z.namelist()[0]).decode().splitlines():
            if ln and ln[0].isdigit(): x = ln.split(","); t = int(x[0]); out.append([t // 1000 if t > 1e14 else t] + [float(x[i]) for i in (1, 2, 3, 4, 7)])
    return np.array(sorted(out)) if out else np.zeros((0, 6))


for k, (sp, pf) in S.items():
    a, b = one(0, sp), one(1, pf); m = 1000 if k == "PEPE" else 1
    if len(b): b[:, 1:5] /= m
    d = {int(r[0]): np.r_[r, 1] for r in b}; d.update({int(r[0]): np.r_[r, 0] for r in a})
    if not d: print(k, "нет данных"); continue
    x = np.array([d[t] for t in sorted(d)]); g = np.diff(x[:, 0]) / 36e5; f = lambda t: dt.datetime.fromtimestamp(t / 1000, dt.timezone.utc).strftime("%Y-%m-%d")
    np.savez(SP + k + ".npz", t=x[:, 0].astype(np.int64), o=x[:, 1], h=x[:, 2], l=x[:, 3], c=x[:, 4], qv=x[:, 5], src=x[:, 6])
    print(f"{k}: {len(x)} ч, {f(x[0, 0])}…{f(x[-1, 0])}, спот {len(a)} (…{f(a[-1, 0]) if len(a) else '-'}), перп {len(b)}, дырок > 1 ч: {(g > 1.5).sum()}, часов в дырках {int((g - 1).sum())}", flush=True)
