"""c30 круг 4г: порядок строк в дневных файлах OI Binance (daily/metrics BTCUSDT). liq_data.py берёт последнюю СТРОКУ файла как «OI на конец дня»; если строки перемешаны — это случайная минута дня.
Скачивает все файлы заново (scratchpad/c30/met), считает по-старому (последняя строка) и правильно (последнее время) → scratchpad/c30/order.json. Запуск: python3 c30_met.py"""
import datetime as dt, io, json, os, time, urllib.error, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np, pandas as pd
SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/"; O = SP + "c30/met/"; os.makedirs(O, exist_ok=True)
def get(d):
    p = O + d + ".zip"; q = p + ".lm"
    if os.path.exists(q): return d, open(p, "rb").read(), open(q).read()
    for k in range(5):
        try:
            r = urllib.request.urlopen(f"https://data.binance.vision/data/futures/um/daily/metrics/BTCUSDT/BTCUSDT-metrics-{d}.zip", timeout=60); b = r.read(); open(p, "wb").write(b); open(q, "w").write(r.headers["last-modified"]); return d, b, r.headers["last-modified"]
        except urllib.error.HTTPError as e:
            if e.code == 404: return d, b"", ""
        except Exception: pass  # noqa: BLE001
        time.sleep(2 ** k)
    raise RuntimeError(d)
days = [str(x.date()) for x in pd.date_range("2020-09-01", "2026-12-22")]
with ThreadPoolExecutor(12) as ex: R = list(ex.map(get, days))
rows = []
for d, b, lm in R:
    if not b: print("нет файла", d); continue
    z = zipfile.ZipFile(io.BytesIO(b)); L = [x.split(",") for x in z.read(z.namelist()[0]).decode().splitlines()[1:]]; t = [x[0].strip('"') for x in L]; v = [float(x[2].strip('"') or "nan") for x in L]; k = max(range(len(t)), key=lambda i: t[i])
    rows.append((d, len(L), t == sorted(t), t[-1][11:16], v[-1], t[k][11:16], v[k], pd.to_datetime(lm).strftime("%Y-%m-%d %H:%M")))
D = pd.DataFrame(rows, columns=["d", "n", "sorted", "t_row", "oi_row", "t_true", "oi_true", "lm"]).assign(d=lambda x: pd.to_datetime(x.d)).set_index("d"); D.to_pickle(SP + "c30/order.pkl")
u = D[~D.sorted]; print(f"файлов {len(D)}, строки перемешаны в {len(u)}: {u.index[0].date()}…{u.index[-1].date()}"); print("по месяцам:", u.groupby(u.index.strftime("%Y-%m")).size().to_dict())
print("когда файлы записаны (дата Last-Modified): перемешанные", u.lm.str[:7].value_counts().to_dict(), "| ровные", D[D.sorted].lm.str[:7].value_counts().to_dict())
j = json.load(open(SP + "c22/dcache/liq_extra.json")); c22 = pd.Series(j["boic"], index=pd.to_datetime(j["t"], unit="D"), dtype=float)
def dd(x):
    L = np.nan; o = []
    for v in x: L = L if (v > 0 and v < .7 * L) else (v if v > 0 else L); o.append(L)
    o = pd.Series(o, x.index); return (o / o.rolling(30, min_periods=1).max() - 1) * 100
T, W, C = dd(D.oi_true), dd(D.oi_row), dd(c22.reindex(D.index).where(lambda s: s.index <= c22.last_valid_index()))
for nm, X in (("ряд стратегии сейчас (c22)", C[: "2026-12-20"]), ("если перекачать всё сегодня старым кодом", W)):
    Y = T.reindex(X.index); m = X.notna() & Y.notna(); X, Y = X[m], Y[m]; e = X - Y; print(f"{nm}: ошибка выноса > 0,5 п.п. в {int((e.abs() > .5).sum())} дн, > 2 в {int((e.abs() > 2).sum())}, макс {e.abs().max():.1f} ({e.abs().idxmax().date()}); другой ответ на −8: {int(((X < -8) != (Y < -8)).sum())}, на −28: {int(((X < -28) != (Y < -28)).sum())}")
print("последние дни, правильный вынос:", T.tail(6).round(2).to_dict()); print("старым кодом:", W.tail(6).round(2).to_dict()); print("ряд c22:", C[: "2026-12-20"].tail(6).round(2).to_dict())
f = lambda s: [None if pd.isna(v) else round(float(v), 5) for v in s]; json.dump({"t": [int(x) for x in (D.index - pd.Timestamp("1970-01-01")).days], "true": f(T), "row": f(W)}, open(SP + "c30/order.json", "w"))
lm = pd.to_datetime(D.lm); r = D[lm - D.index < pd.Timedelta(days=5)]; h = (pd.to_datetime(r.lm) - r.index - pd.Timedelta(days=1)).dt.total_seconds() / 3600; print(f"файл дня D появляется через (ч после конца D): середина {h.median():.1f}, 90% {h.quantile(.9):.1f}, макс {h.max():.1f} (n {len(h)})")
