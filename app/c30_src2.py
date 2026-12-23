"""c30 круг 4б: ряд OI / лонг-шорт стратегии (c22) против архива Binance, перекачанного c29 23.12 после его переписывания; что даёт вчерашний и сегодняшний архив для выноса OI 21–22.12. Запуск: python3 c30_src2.py"""
import json, os, urllib.request, zipfile, io
import numpy as np, pandas as pd
SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/"; HERE = os.path.dirname(os.path.abspath(__file__)); j = json.load(open(SP + "c22/dcache/liq_extra.json")); f = lambda k: pd.Series(j[k], index=pd.to_datetime(j["t"], unit="D"), dtype=float)  # noqa: E731
FR = pd.date_range("2020-09-01", "2026-12-20")
for s, k in (("BTCUSDT", "b"), ("ETHUSDT", "e")):
    z = np.load(f"{HERE}/cache/st5f/{s}_met.npz"); d = pd.DataFrame({"oi": z["oi"], "ls": z["ls_acc"], "tt": z["tt_acc"], "tk": z["taker"]}, index=pd.to_datetime(z["t"], unit="ms")); g = d.groupby(d.index.normalize())
    old = np.load(f"{HERE}/cache/st5/{s}_met.npz"); od = pd.to_datetime(old["t"], unit="ms").normalize()
    print(f"== {s}: дней в архиве {len(g)}, строк в дне: < 280 — {int((g.size() < 280).sum())}; в файле без исправления (cache/st5) дней {od.nunique()}")
    for nm, col, how in (("OI", "oic", g.oi.last()), ("лонг/шорт", "ls", g.ls.mean()), ("топ лонг/шорт", "tls", g.tt.mean()), ("тейкеры", "taker", g.tk.mean())):
        a = f(k + col); c = pd.DataFrame({"a": a, "b": how}).dropna(); r = (c.b / c.a - 1).abs(); x = r[r > 1e-3]; ms = FR.difference(a.dropna().index); mb = FR.difference(how.dropna().index)
        print(f"  {nm}: общих {len(c)}, отличаются > 0,1%: {len(x)}" + (f" (середина {x.median()*100:.2f}%, макс {x.max()*100:.1f}%, {x.index[0].date()}…{x.index[-1].date()})" if len(x) else "") + f"; нет в ряду стратегии {len(ms)}" + (f" ({ms[0].date()}…{ms[-1].date()})" if len(ms) else "") + f", нет в архиве {len(mb)}; появилось бы новых {len(ms.difference(mb))}")
    q = g.oi.last(); q0 = f(k + "oic")
    def fix(x):
        L = np.nan; o = []
        for v in x: L = L if (v > 0 and v < .7 * L) else (v if v > 0 else L); o.append(L)
        return pd.Series(o, x.index)
    dd = lambda x: (fix(x) / fix(x).rolling(30, min_periods=1).max() - 1) * 100  # noqa: E731
    A, Bb = dd(q0.reindex(FR)), dd(q.reindex(FR)); e = (A - Bb).dropna().abs(); print(f"  вынос OI: разница > 0,1 п.п. в {int((e > .1).sum())} дн, макс {e.max():.1f}; другой ответ на −28: {int(((A < -28) != (Bb < -28))[A.notna() & Bb.notna()].sum())} дн, на −8: {int(((A < -8) != (Bb < -8))[A.notna() & Bb.notna()].sum())} дн")
    # внутри дня: насколько вынос зависит от минуты снятия
    if k == "b":
        h = d.oi[d.oi > 0].resample("h").last().ffill(); mx = fix(q0.reindex(FR)).rolling(30, min_periods=1).max(); L = []
        for hh in (20, 21, 22, 23): v = h[h.index.hour == hh]; v.index = v.index.normalize(); L.append((hh, ((v / mx - 1) * 100 - A).dropna().abs().quantile([.5, .9]).round(2).tolist()))
        print("  снять OI раньше (час UTC, |сдвиг выноса| середина / 90%):", L)
N = {}
for day in ("2026-12-19", "2026-12-20", "2026-12-21", "2026-12-22"):
    b = urllib.request.urlopen(f"https://data.binance.vision/data/futures/um/daily/metrics/BTCUSDT/BTCUSDT-metrics-{day}.zip", timeout=60).read(); z = zipfile.ZipFile(io.BytesIO(b)); L = [x.split(",") for x in z.read(z.namelist()[0]).decode().splitlines()[1:]]; N[pd.Timestamp(day)] = float(L[-1][2])
x = pd.concat([f("boic").dropna()[:"2026-12-18"], pd.Series(N)]); print("вынос OI по свежему архиву:", ((x / x.rolling(30).max() - 1) * 100).tail(5).round(2).to_dict())
