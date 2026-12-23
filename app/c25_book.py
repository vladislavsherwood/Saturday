"""c25: суточная сводка глубины стакана Binance USDT-M (data.binance.vision bookDepth, с 2023-01). Архивы не хранятся. → scratchpad/c25/book/<ТИКЕР>.json {день: [снимков, медианы notional на −5…−1, +1…+5 %, минимум дня покупателей на −1 и −5 %]}"""
import io, json, os, sys, time, urllib.request, urllib.error, zipfile
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
import numpy as np
D = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c25/book/"; os.makedirs(D, exist_ok=True); LV = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]
def one(s, d):
    u = f"https://data.binance.vision/data/futures/um/daily/bookDepth/{s}/{s}-bookDepth-{d}.zip"
    for k in range(5):
        try:
            with urllib.request.urlopen(u, timeout=90) as r: b = r.read()
            break
        except urllib.error.HTTPError as e:
            if e.code in (403, 404): return 0
        except Exception: pass
        time.sleep(1.5 ** k)
    else: return None
    try:
        z = zipfile.ZipFile(io.BytesIO(b)); t = z.read(z.namelist()[0]).decode().splitlines()[1:]; q = {}
        for ln in t:
            x = ln.split(","); v = float(x[1]); q.setdefault(int(v), []).append(float(x[3])) if v == int(v) else None
        n = len(q.get(-1, [])); return [n] + [float(f"{np.median(q[l]):.5g}") if q.get(l) else None for l in LV] + [float(f"{np.quantile(q[l], .02):.5g}") if q.get(l) else None for l in (-1, -5)]
    except Exception: return 0
if __name__ == "__main__":
    ds = [str(date(2023, 1, 1) + timedelta(days=k)) for k in range((date(2026, 12, 22) - date(2023, 1, 1)).days + 1)]
    with ThreadPoolExecutor(12) as ex:
        for s in sys.argv[1:]:
            p = D + s + ".json"; J = json.load(open(p)) if os.path.exists(p) else {}; todo = [d for d in ds if d not in J]; r = list(ex.map(lambda d: one(s, d), todo)); J.update({d: x for d, x in zip(todo, r) if x is not None}); json.dump(dict(sorted(J.items())), open(p, "w")); print(s, "дней", sum(1 for x in J.values() if x), "нет", sum(1 for x in J.values() if not x), "сбоев", sum(x is None for x in r), flush=True)
