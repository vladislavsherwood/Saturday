"""c30 круг 4: пересмотр рядов задним числом (версии из git, кэшей 22 и 23.12, архив Binance, перекачанный c29 23.12) и дыры в них. Запуск: python3 c30_src.py"""
import calendar, glob, json, os, subprocess, time, zipfile
import numpy as np, pandas as pd
SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/"; DC = SP + "c22/dcache/"; HERE = os.path.dirname(os.path.abspath(__file__))
dd = lambda t: pd.to_datetime(t, unit="D")  # noqa: E731
def ver(f, h): j = json.loads(subprocess.run(["git", "show", f"{h}:app/{f}"], capture_output=True, cwd=os.path.dirname(HERE)).stdout); return pd.DataFrame({k: v for k, v in j.items() if k != "t"}, index=dd(j["t"]), dtype=float)
def rd(p): j = json.load(open(p)); return pd.DataFrame({k: v for k, v in j.items() if k != "t"}, index=dd(j["t"]) if not isinstance(j["t"][0], str) else pd.to_datetime(j["t"]), dtype=float)
def diff(a, b, nm, eps=1e-6):
    for c in a.columns.intersection(b.columns):
        x, y = a[c].align(b[c], join="inner"); both = x.notna() & y.notna(); r = (y / x - 1).abs()[both & (x != 0)]; ch = r[r > eps]
        gone, came = int((x.notna() & y.isna()).sum()), int((x.isna() & y.notna()).sum())
        if len(ch) or gone or came: print(f"  {nm} {c}: общих дней {int(both.sum())}, изменилось {len(ch)}" + (f" (середина {ch.median()*100:.3f}%, макс {ch.max()*100:.2f}% {ch.idxmax():%Y-%m-%d}, последние {ch.index[-1]:%Y-%m-%d})" if len(ch) else "") + f", пропало {gone}, появилось {came}")
print("== версии liq_extra.json (git) и сборка c22 =="); H = subprocess.run(["git", "log", "--format=%h %as", "--", "app/found/liq_extra.json"], capture_output=True, text=True, cwd=os.path.dirname(HERE)).stdout.split("\n")[:-1][::-1]
V = [(h, ver("found/liq_extra.json", h.split()[0])) for h in H]; V.append(("c22 22.12", rd(DC + "liq_extra.json")))
for h, x in V: print(h, "| OI до", x["boic"].last_valid_index().date(), "| фандинг до", x["bfund"].last_valid_index().date())
for (h, a), (g, b) in zip(V, V[1:]): diff(a, b, f"{h} → {g}")
print("== market_extra (git 1-я → c22) =="); M = subprocess.run(["git", "log", "--format=%h", "--", "app/found/market_extra.json"], capture_output=True, text=True, cwd=os.path.dirname(HERE)).stdout.split(); diff(ver("found/market_extra.json", M[0]), rd(DC + "market_extra.json"), "посл. git → c22", 1e-3)
print("== доли рынка CMC, страх, MVRV: 22.12 → 23.12 =="); diff(rd(DC + "dominances_v3.json"), rd(HERE + "/cache/dominances_v3.json"), "доли")
for f in ("fng.json", "mvrv_hist.json"):
    a, b = (json.load(open(p + f)) for p in (DC, HERE + "/cache/")); a, b = (dict(zip(z["t"], z["v"])) for z in (a, b)); ch = [(k, a[k], b[k]) for k in a if k in b and a[k] != b[k]]; print(f"  {f}: общих {len(set(a) & set(b))}, изменилось {len(ch)}", ch[-3:])
g = json.load(open(SP + "fng/fng.json"))["data"]; t = np.array(sorted(int(r["timestamp"]) for r in g)); s = np.diff(t) / 86400; print("  страх: дней", len(t), "пропуски:", [(time.strftime("%Y-%m-%d", time.gmtime(t[i])), int(s[i])) for i in np.where(s > 1.5)[0]])
print("== архив OI Binance, перекачан 23.12 (c29), против c22 ==")
def met(s):
    R = []
    for p in sorted(glob.glob(f"{HERE}/cache/st5/raw/met/{s}-*.zip")):
        d = os.path.basename(p)[len(s) + 1:-4]
        if not os.path.getsize(p): R.append((d, 0, *[np.nan] * 4)); continue
        z = zipfile.ZipFile(p); L = [ln.split(",") for ln in z.read(z.namelist()[0]).decode().splitlines()[1:]]; f = lambda v: float(v.strip('"')) if v.strip('"') not in ("", "null") else np.nan  # noqa: E731
        L = [x for x in L if len(x) >= 8]; a = np.array([[f(v) for v in x[2:8]] for x in L]); q = any('""' in ",".join(x) for x in L); R.append((d, len(L), a[-1, 0], np.nanmean(a[:, 4]) if np.isfinite(a[:, 4]).any() else np.nan, float(q), L[-1][0]))
    return pd.DataFrame(R, columns=["d", "n", "oic", "ls", "quoted", "last"]).assign(d=lambda x: pd.to_datetime(x.d)).set_index("d")
for s, k in (("BTCUSDT", "b"), ("ETHUSDT", "e")):
    m = met(s); o = V[-1][1]; print(f" {s}: файлов {len(m)}, нет файла {int((m.n == 0).sum())}, строк < 280: {int(((m.n > 0) & (m.n < 280)).sum())}, с пустыми полями {int((m.quoted == 1).sum())}: " + (f"{m[m.quoted == 1].index[0]:%Y-%m-%d}…{m[m.quoted == 1].index[-1]:%Y-%m-%d}" if (m.quoted == 1).any() else "-")); diff(o[[k + "oic", k + "ls"]].rename(columns={k + "oic": "oic", k + "ls": "ls"}), m[["oic", "ls"]], "c22 → архив 23.12", 1e-4)
    x = o[k + "oic"].dropna(); full = pd.date_range("2020-09-01", "2026-12-20"); miss = full.difference(x.index); print("  в ряду стратегии нет OI за дней:", len(miss), "первые/последние:", [str(z.date()) for z in list(miss[:3]) + list(miss[-3:])], "| из них есть в архиве:", int(m.oic.reindex(miss).notna().sum()))
    m.to_pickle(SP + f"c30/met_{s}.pkl")
