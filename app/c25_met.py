"""c25: суточные сводки 5-минутных метрик Binance USDT-M (data.binance.vision daily/metrics) по монетам. Архивы не хранятся.
Вход scratchpad/c25/syms.json [тикер, ...] с датами; выход met/<ТИКЕР>.json {день: [строк, OI первый, посл., мин, макс (в монетах), OI$ посл., крупные-счета ср., крупные-позиции ср., все-счета ср./посл., тейкеры ср., худшее падение OI за 1 ч, за 4 ч, рост OI за 4 ч, цена посл.]}.
Повторный запуск докачивает только недостающие дни. Запуск: python3 -I c25_met.py <файл тикеров> [потоков]"""
import io, json, os, sys, time, urllib.request, urllib.error, zipfile
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
import numpy as np
D = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c25/"
def f(x):
    try: return float(x)
    except ValueError: return np.nan
def rnd(x): return None if x is None or not np.isfinite(x) else float(f"{x:.6g}")
def one(s, d):
    u = f"https://data.binance.vision/data/futures/um/daily/metrics/{s}/{s}-metrics-{d}.zip"
    for k in range(5):
        try:
            with urllib.request.urlopen(u, timeout=60) as r: b = r.read()
            break
        except urllib.error.HTTPError as e:
            if e.code in (403, 404): return 0
        except Exception: pass
        time.sleep(1.5 ** k)
    else: return None
    try:
        z = zipfile.ZipFile(io.BytesIO(b)); L = z.read(z.namelist()[0]).decode().splitlines()[1:]
        a = [ln.replace('"', "").split(",") for ln in L]; a = sorted((x for x in a if len(x) >= 8), key=lambda x: x[0])
        v = np.array([[f(q) for q in x[2:8]] for x in a]); T = [x[0] for x in a]
        m = np.array([int(t[11:13]) * 60 + int(t[14:16]) for t in T])
        same = np.array([t[:10] == d for t in T]); v, m = v[same], m[same]
        oi = v[:, 0]; ok = np.isfinite(oi) & (oi > 0); 
        if ok.sum() < 5: return 0
        o, mm, val = oi[ok], m[ok], v[ok, 1]
        g = np.full(288, np.nan); g[np.minimum(mm // 5, 287)] = o
        idx = np.where(np.isfinite(g), np.arange(288), 0); np.maximum.accumulate(idx, out=idx); g = g[idx]
        def ch(w): q = g[w:] / g[:-w] - 1; q = q[np.isfinite(q)]; return (q.min(), q.max()) if len(q) else (np.nan, np.nan)
        c1, c4 = ch(12), ch(48); nm = lambda x: np.nanmean(x) if np.isfinite(x).any() else np.nan
        lst = v[:, 4][np.isfinite(v[:, 4])]
        return [int(ok.sum())] + [rnd(x) for x in (o[0], o[-1], o.min(), o.max(), val[-1], nm(v[:, 2]), nm(v[:, 3]), nm(v[:, 4]), lst[-1] if len(lst) else np.nan, nm(v[:, 5]), c1[0], c4[0], c4[1], val[-1] / o[-1])]
    except Exception as e: return 0
def sym(s, a, b, ex):
    p = f"{D}met/{s}.json"; J = json.load(open(p)) if os.path.exists(p) else {}
    d0, d1 = date.fromisoformat(a), date.fromisoformat(b); days = [str(d0 + timedelta(days=k)) for k in range((d1 - d0).days + 1)]; todo = [d for d in days if d not in J]
    res = list(ex.map(lambda d: one(s, d), todo)); bad = 0
    for d, r in zip(todo, res):
        if r is None: bad += 1
        else: J[d] = r
    json.dump(dict(sorted(J.items())), open(p, "w"), separators=(",", ":")); print(s, a, b, "дней", sum(1 for x in J.values() if x), "нет", sum(1 for x in J.values() if not x), "сбоев", bad, flush=True)
if __name__ == "__main__":
    S = json.load(open(sys.argv[1])); t = time.time()
    with ThreadPoolExecutor(int(sys.argv[2]) if len(sys.argv) > 2 else 24) as ex:
        for s, a, b in S: sym(s, a, b, ex); 
    print("готово", round(time.time() - t), "с", flush=True)
