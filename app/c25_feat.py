"""c25: признаки плеча и ликвидаций по монетам (день t — данные до конца дня t; решение на них, исполнение — закрытие t+1). → scratchpad/c25/feat.json {имя признака: {монета: {t0, v}}}
OI — metrics Binance (с 2021-12), раньше — Coinalyze (с 2020), всё в монетах; контракты с чужой ценой вырезаны (c25_chk.py). p_… — место в своих прошлых 365 днях (≥ 90 дней), 0…1."""
import json, os, sys, numpy as np, pandas as pd, warnings; warnings.filterwarnings("ignore")
D = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c25/"; day = lambda s: int((pd.Timestamp(s) - pd.Timestamp("1970-01-01")).days)
px = json.load(open(D + "px.json")); P = {}
for k, v in px.items(): P.setdefault(k.split("/")[1], {}).update(dict(zip(v["t"], v["c"])))
OK, OL = json.load(open(D + "okdays.json")), json.load(open(D + "okliq.json")); LQ, OI, VL = (json.load(open(D + f"liq/{k}_A.json")) for k in ("liq", "oi", "vol")); T0, T1 = 18262, day("2026-12-22")
IX = np.arange(T0, T1 + 1); pct = lambda s, w=365, m=90: s.rolling(w, min_periods=m).rank(pct=True)
def series(n):
    p = pd.Series({t: c for t, c in P[n].items()}).reindex(IX); o = {}
    mt = pd.DataFrame(index=IX, columns=["oi", "tt", "tp", "ls", "tk", "d1", "d4"], dtype=float); w = {}
    for k, v in OK.items():
        a, tk = k.split("|")
        if a != n: continue
        J = {day(d): x for d, x in json.load(open(D + f"met/{tk}USDT.json")).items() if x}; g = [t for t in v["t"] if t in J]
        for t in g:
            x = J[t]; q = (x[2] or 0) * v["k"]
            if q > w.get(t, 0): mt.loc[t, ["tt", "tp", "ls", "tk", "d1", "d4"]] = [np.nan if y is None else y for y in (x[6], x[7], x[8], x[10], x[11], x[12])]
            w[t] = w.get(t, 0) + q
    for t, q in w.items(): mt.loc[t, "oi"] = q if q > 0 else np.nan
    HOLE = np.zeros(len(IX), bool); co, ll, ss, vo = (pd.Series(np.nan, IX) for _ in range(4))
    for k, v in OL.items():
        if k.split("|")[0] != n: continue
        good = set(v["t"]); m = v["k"]
        def add(tgt, t, x):
            s = pd.Series(np.array(x, float) * m, t); s = s[[i in good and T0 <= i <= T1 for i in s.index]]; tgt.loc[s.index] = tgt.loc[s.index].fillna(0) + s
        add(co, OI[k]["t"], OI[k]["c"]); add(ll, LQ[k]["t"], LQ[k]["l"]); add(ss, LQ[k]["t"], LQ[k]["s"]); add(vo, VL[k]["t"], VL[k]["v"])
    # Coinalyze отдаёт только дни с ликвидациями: внутри ряда пусто = 0
    if ll.notna().any(): i0, i1 = ll.first_valid_index(), ll.last_valid_index(); z = (IX >= i0) & (IX <= i1) & vo.notna().values; ll[z] = ll[z].fillna(0); ss[z] = ss[z].fillna(0)
    r = (mt.oi / co).replace([np.inf, 0], np.nan).dropna(); o["_ratio"] = float(r.median()) if len(r) else None; sc = r.iloc[:60].median() if len(r) else 1.0
    f0 = mt.oi.first_valid_index(); oi = mt.oi.copy(); early = co[(IX < (f0 if f0 is not None else T1 + 1))] * sc; oi.loc[early.index] = early; oi = oi.where(oi > 0).ffill(limit=3)
    lr = np.log(p).diff(); ret = lambda k: p / p.shift(k) - 1; ou = oi * p; F = {}
    F["odd30"] = (oi / oi.rolling(30, min_periods=20).max() - 1) * 100; F["odu30"] = (ou / ou.rolling(30, min_periods=20).max() - 1) * 100; F["odd90"] = (oi / oi.rolling(90, min_periods=45).max() - 1) * 100
    F["oc7"], F["oc14"], F["oc30"] = [(oi / oi.shift(k) - 1) * 100 for k in (7, 14, 30)]; F["ocu30"] = (ou / ou.shift(30) - 1) * 100; F["olev"] = oi / oi.rolling(180, min_periods=60).mean(); F["oivol"] = oi / vo.rolling(30, min_periods=20).mean()
    F["d1_3"] = mt.d1.rolling(3, min_periods=1).min() * 100; F["d4_7"] = mt.d4.rolling(7, min_periods=3).min() * 100; F["acc14"] = F["oc14"].where(ret(14) < -.1, 0).where(F["oc14"].notna()); F["acc30"] = F["oc30"].where(ret(30) < -.15, 0).where(F["oc30"].notna())
    ls, tp, tt = np.log(mt.ls), np.log(mt.tp), np.log(mt.tt); F["ls7"] = ls.rolling(7, min_periods=4).mean(); F["tp7"] = tp.rolling(7, min_periods=4).mean(); F["dv7"] = (tp - ls).rolling(7, min_periods=4).mean(); F["lsc14"] = F["ls7"] - F["ls7"].shift(14); F["tpc14"] = F["tp7"] - F["tp7"].shift(14); F["tk7"] = np.log(mt.tk).rolling(7, min_periods=4).mean()
    # скачки уровня потока ликвидаций Binance (27.04.2021 урезан ~×1/3…1/7, 14.04.2026 расширен ~×2…3, c25_brk2.py): прошлое до скачка умножено на свой множитель монеты, 14 дней после — пусто (множитель ещё не известен)
    for b in (day("2021-04-27"), day("2026-04-14")):
        q = ((ll + ss) / vo).replace(0, np.nan); a, c = q[(IX >= b - 60) & (IX < b)].median(), q[(IX >= b) & (IX < b + 14)].median()
        if np.isfinite(a) and np.isfinite(c) and a > 0: ll[IX < b] *= c / a; ss[IX < b] *= c / a; hole = (IX >= b) & (IX < b + 14); HOLE = HOLE | hole
    L, S = ll / vo.rolling(30, min_periods=15).mean(), ss / vo.rolling(30, min_periods=15).mean()
    for k in (1, 3, 7): F[f"L{k}"] = L.rolling(k, min_periods=1).sum() * 1e4; F[f"S{k}"] = S.rolling(k, min_periods=1).sum() * 1e4
    F["L30"] = L.rolling(30, min_periods=20).sum() * 1e4; F["S30"] = S.rolling(30, min_periods=20).sum() * 1e4; F["im7"] = ((ll - ss).rolling(7, min_periods=4).sum() / (ll + ss).rolling(7, min_periods=4).sum()); F["im30"] = ((ll - ss).rolling(30, min_periods=20).sum() / (ll + ss).rolling(30, min_periods=20).sum()); F["Lq"] = L.rolling(7).mean() / L.rolling(60, min_periods=30).max()
    for k in F:
        if k[0] in "LS" or k.startswith("im"): F[k] = F[k].where(~HOLE)
    for k in list(F): F["p_" + k] = pct(F[k])
    return {k: v.replace([np.inf, -np.inf], np.nan) for k, v in F.items()}, o["_ratio"], (mt.oi.notna().sum(), int(co.notna().sum()), int(ll.notna().sum()), f0, co.first_valid_index(), ll.first_valid_index())
if __name__ == "__main__":
    names = sorted({k.split("|")[0] for k in list(OK) + list(OL)} - {"SN51"}); OUT = {}; ds = lambda t: "-" if t is None else str((pd.Timestamp("1970-01-01") + pd.Timedelta(days=int(t))).date())
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(4) as ex: R = list(ex.map(series, names))
    rs = lambda v: [None if not np.isfinite(x) else float(f"{x:.5g}") for x in v]
    for n, (F, ra, c) in zip(names, R):
        if "-v" in sys.argv: print(f"{n:10s} metrics {c[0]} дн с {ds(c[3])}; OI Coinalyze {c[1]} с {ds(c[4])}; ликв. {c[2]} с {ds(c[5])}; OI metrics/Coinalyze {ra if ra is None else round(ra, 3)}")
        for k, v in F.items(): OUT.setdefault(k, {})[n] = rs(v.values)
    json.dump({"t0": T0, "f": OUT}, open(D + "feat.json", "w"), separators=(",", ":")); print("монет", len(names), "признаков", len(OUT))
