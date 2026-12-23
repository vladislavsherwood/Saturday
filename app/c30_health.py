"""c30 круг 6: проверки здоровья данных стратегии. Только читает. Пороги круглые, записаны до прогона на подстановках; после первого прогона добавлены только проверка «сдвиг» и исключение ставки 0,03 (обычная дневная ставка фандинга) из «застыл».
  python3 c30_health.py [день] [--dir каталог с dominances_v3.json, fng.json, mvrv_hist.json, ohlcv_BTC_USD.json, liq_extra.json] — отчёт по рядам на день решения (по умолчанию вчера UTC)
  python3 c30_health.py --test — подстановка поломок в настоящие ряды (доля пойманных) и ложные тревоги на чистых днях с 2021 г.
check(S, D, prev) → [(код, 'стоп' | 'внимание', текст)]; file_check(текст csv, день) — проверка одного дневного файла Binance metrics до разбора (порядок строк, заголовок, число строк, пустые поля)."""
import csv, datetime as dt, glob, io, json, os, sys, zipfile
import numpy as np, pandas as pd
SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/"; HERE = os.path.dirname(os.path.abspath(__file__)); DAY = pd.Timedelta(days=1)
HEAD = "create_time,symbol,sum_open_interest,sum_open_interest_value,count_toptrader_long_short_ratio,sum_toptrader_long_short_ratio,count_long_short_ratio,sum_taker_long_short_vol_ratio".split(",")
# ряд: (имя, опоздание в днях, которое терпим; застыл — столько одинаковых дней подряд; наибольший шаг за день: ('отн' | 'абс', сколько); допустимый промежуток значений)
R = {"usdt": ("доля USDT", 0, 2, ("отн", .40), (.5, 25)), "btc": ("доля BTC", 0, 2, ("абс", 6), (25, 80)), "eth": ("доля ETH", 0, 2, ("абс", 3), (4, 30)), "fng": ("страх", 0, 6, ("абс", 45), (0, 100)), "px": ("цена BTC", 0, 2, ("отн", .50), (1e3, 1e7)),
     "oi": ("OI BTC", 0, 2, ("отн", .25), (1e4, 1e6)), "ls": ("лонг/шорт", 0, 2, ("отн", .60), (.3, 6)), "fund": ("фандинг BTC", 0, 5, ("абс", .5), (-1.5, 1.5)), "mvrv": ("MVRV", 1, 2, ("отн", .40), (.3, 8))}


def check(S, D, prev=None, back=40):
    A = []; D = pd.Timestamp(D); add = lambda k, lvl, t: A.append((k, lvl, t))  # noqa: E731
    for k, (nm, lag, frz, (how, step), (lo, hi)) in R.items():
        s = S.get(k)
        if s is None or not len(s[:D].dropna()): add(k + ":нет", "стоп", f"{nm}: ряда нет"); continue
        s = s[:D]; g = s.dropna(); old = (D - g.index[-1]).days
        if old > lag: add(k + ":старый", "стоп" if old > lag + 1 else "внимание", f"{nm}: последнее значение за {g.index[-1]:%d.%m} — на {old} дн. старше дня решения")
        w = pd.date_range(max(D - back * DAY, s.index[0]), g.index[-1]); miss = w.difference(g.index)
        if len(miss): add(k + ":дыра", "внимание", f"{nm}: за {back} дней нет {len(miss)} дн. (последний {miss[-1]:%d.%m})")
        t = g.iloc[-frz:] if len(g) >= frz else None
        if t is not None and len(t) == frz and t.nunique() == 1 and not (k == "fund" and abs(t.iloc[-1] - .03) < 1e-6): add(k + ":застыл", "внимание", f"{nm}: {frz} дня подряд одно и то же ({t.iloc[-1]:g})")
        if len(g) > 1:
            a, b = g.iloc[-2], g.iloc[-1]; d = abs(b / a - 1) if how == "отн" and a else abs(b - a)
            if d > step: add(k + ":скачок", "стоп", f"{nm}: скачок за день {a:g} → {b:g}")
        if not lo <= g.iloc[-1] <= hi: add(k + ":предел", "стоп", f"{nm}: {g.iloc[-1]:g} вне обычных {lo:g}…{hi:g}")
        if prev is not None and k in prev and k != "fund":
            c = pd.concat({"a": prev[k], "b": s}, axis=1); c = c[c.a.notna()]; c = c[c.index <= prev[k].dropna().index[-1]]; lost = int(c.b.isna().sum()); ch = ((c.b / c.a - 1).abs() > (.005 if k in ("oi", "ls") else .002)).sum()
            if lost: add(k + ":пропали", "стоп", f"{nm}: в новой версии нет {lost} старых дней")
            if ch > 3: add(k + ":переписан", "внимание", f"{nm}: {int(ch)} старых дней изменились задним числом")
    for k in ("usdt", "mvrv"):  # сдвиг дат: доля USDT и MVRV ходят за ценой BTC в тот же день
        if k in S and "px" in S:
            x = S[k][:D].dropna(); x = np.log(x[x > 0]).diff(); p = np.log(S["px"][:D].dropna()).diff(); c = [abs(x.corr(p.shift(q, freq="D")[-60:])) if len(x) > 60 else 0 for q in (-1, 0, 1)]
            if max(c[0], c[2]) > c[1] + .2: add(k + ":сдвиг", "стоп", f"{R[k][0]}: связь с ценой BTC сильнее на день раньше или позже ({c[0]:.2f} / {c[1]:.2f} / {c[2]:.2f}) — даты ряда сдвинуты")
    o = [S[k][:D].dropna() if k in S else pd.Series(dtype=float) for k in ("usdt", "btc", "eth")]
    if all(len(x) for x in o):
        al = (100 - o[0] - o[1] - o[2]).dropna()
        if len(al) > 1 and abs(al.iloc[-1] - al.iloc[-2]) > 5: add("альты:скачок", "стоп", f"доля альтов за день {al.iloc[-2]:.1f} → {al.iloc[-1]:.1f}: похоже, у источника выпала одна монета")
        for k, x in zip(("USDT", "BTC", "ETH"), o):
            if x.iloc[-1] <= 0: add("ноль:" + k, "стоп", f"доля {k} = 0: источник её не отдал, альты завышены")
    return A


def file_check(txt, day):
    A = []; L = list(csv.reader(io.StringIO(txt)))
    if not L or [c.strip() for c in L[0]] != HEAD: return [("файл:заголовок", "стоп", f"столбцы изменились: {','.join(L[0])[:80] if L else 'пусто'}")]
    L = [r for r in L[1:] if r]; t = [r[0] for r in L]
    if len(L) < 280: A.append(("файл:мало строк", "внимание", f"{len(L)} строк из 288"))
    if t and (t[-1] != max(t) or t != sorted(t)): A.append(("файл:порядок", "внимание", f"строки не по времени: последняя строка — {t[-1][11:16]}, брать надо {max(t)[11:16]}"))
    if t and (max(t)[:10] != day or max(t)[11:16] < "23:30"): A.append(("файл:не весь день", "внимание", f"последнее время {max(t)}"))
    e = [HEAD[i] for i in range(2, 8) if sum(len(r) <= i or r[i] in ("", "null", "0") for r in L) > .1 * max(1, len(L))]
    if e: A.append(("файл:пустые поля", "внимание", "пусто или 0 чаще 10%: " + ", ".join(e)))
    return A


def load(d, liq=None):
    J = lambda f: json.load(open(os.path.join(d, f)))  # noqa: E731
    m = J("dominances_v3.json"); ix = pd.to_datetime(m["t"]); S = {k: pd.Series(m[k], ix, dtype=float) for k in ("usdt", "btc", "eth")}; f = J("fng.json"); S["fng"] = pd.Series(f["v"], pd.to_datetime(f["t"], unit="s").normalize(), dtype=float).sort_index(); v = J("mvrv_hist.json"); S["mvrv"] = pd.Series(v["v"], pd.to_datetime(v["t"]), dtype=float).sort_index()
    p = J("ohlcv_BTC_USD.json"); S["px"] = pd.Series(p["c"], pd.to_datetime(p["t"], unit="s").normalize(), dtype=float); q = json.load(open(liq or os.path.join(d, "liq_extra.json"))); iq = pd.to_datetime(q["t"], unit="D")
    for a, b in (("oi", "boic"), ("ls", "bls"), ("fund", "bfund")): S[a] = pd.Series(q[b], iq, dtype=float)
    return {k: s[~s.index.duplicated(keep="last")] for k, s in S.items()}


def test():
    S = load(SP + "c22/dcache/"); S["oi"] = pd.read_pickle(SP + "c30/order.pkl").oi_true.astype(float); S["oi"] = S["oi"].where(S["oi"] > 0); days = pd.date_range("2021-02-01", "2026-12-20"); S = {k: s[:"2026-12-20"] for k, s in S.items()}
    from collections import Counter
    n = 0; C = Counter(); ex = {}; stop = 0
    for D in days:
        a = check(S, D)
        if a: n += 1; stop += any(x[1] == "стоп" for x in a)
        for x in a: C[x[0]] += 1; ex.setdefault(x[0], []).append(str(D.date()))
    real = {"дыра", "старый"}; f = {k: v for k, v in ex.items() if k.split(":")[1] not in real}; fd = set().union(*f.values()) if f else set(); print(f"ложные (данные верны, а проверка ругается): {len(fd)} дн. = {len(fd)/len(days)*100:.2f}%:", {k: len(v) for k, v in f.items()})
    print(f"чистые ряды: дней {len(days)}, с любым замечанием {n} ({n/len(days)*100:.1f}%), со «стоп» {stop} ({stop/len(days)*100:.1f}%)"); [print("  ", k, v, ex[k][0], "…", ex[k][-1]) for k, v in C.most_common()]
    r = np.random.default_rng(30); T = [d for d in r.choice(days, 120, replace=False)]; new = lambda b, D, prev=None: len({x[0] for x in check(b, D, prev)} - {x[0] for x in check(S, D)}) > 0  # noqa: E731
    cut = lambda s, D, k: s[: pd.Timestamp(D) - k * DAY]  # noqa: E731
    def sub(k, f): return lambda D: {**S, k: f(S[k].copy(), pd.Timestamp(D))}
    def setv(v): return lambda s, D: s.where(s.index != D, (v(s, D) if D in s.index else np.nan) if callable(v) else v)
    def ff(s, D, k): s[D - (k - 1) * DAY: D] = s[: D - k * DAY].dropna().iloc[-1]; return s
    I = {}
    for k, x in R.items():
        I[f"{x[0]}: молчит 1 день сверх нормы"] = sub(k, lambda s, D, L=x[1]: cut(s, D, L + 1)); I[f"{x[0]}: молчит 3 дня"] = sub(k, lambda s, D, L=x[1]: cut(s, D, L + 3)); I[f"{x[0]}: вчерашний день пропал (404 запомнен)"] = sub(k, setv(np.nan)) if x[1] == 0 else sub(k, lambda s, D: s.where(s.index != D - 5 * DAY)); I[f"{x[0]}: застыл на неделю"] = sub(k, lambda s, D: ff(s, D, 7)); I[f"{x[0]}: сдвинут на день вперёд"] = sub(k, lambda s, D: s.shift(1, freq="D"))
    for k, nm in (("usdt", "USDT"), ("btc", "BTC"), ("eth", "ETH")): I[f"источник не отдал {nm} (доля 0)"] = sub(k, setv(0.0))
    I["OI в долларах вместо монет"] = sub("oi", setv(lambda s, D: s[D] * 40000)); I["OI вдвое меньше (другая единица)"] = sub("oi", setv(lambda s, D: s[D] / 2)); I["лонг/шорт перепутан с долей (0…1)"] = sub("ls", setv(lambda s, D: .25)); I["фандинг не в процентах (÷100)"] = sub("fund", lambda s, D: s.where(s.index <= D - 5 * DAY, s / 100)); I["фандинг обрезан на 21-м дне месяца"] = sub("fund", lambda s, D: s[: D.replace(day=1) + 20 * DAY] if D.day > 21 else s[:D]); I["страх: другой масштаб (0…1)"] = sub("fng", setv(lambda s, D: s[D] / 100)); I["OI: случайная минута дня (перемешанный файл) — только по ряду"] = sub("oi", setv(lambda s, D: s[D] * (1 + r.normal(0, .02))))
    tot = [0, 0]
    for nm, f in I.items():
        X = [D for D in T if not (nm.startswith("фандинг обрезан") and pd.Timestamp(D).day <= 21)]; h = sum(new(f(D), D) for D in X); tot[0] += h; tot[1] += len(X); print(f"  {nm}: поймано {h/len(X)*100:.0f}%")
    print(f"всего по одному снимку: {tot[0]/tot[1]*100:.1f}% ({tot[1]} подстановок)"); P = {k: s[: "2026-11-30"] for k, s in S.items()}
    for nm, f in {"пропали 294 дня 2022 г. (пустые поля)": lambda: {**S, "oi": S["oi"].drop(S["oi"]["2022-02-01":"2022-11-21"].index)}, "история OI переписана (последняя строка перемешанных файлов)": lambda: {**S, "oi": pd.read_pickle(SP + "c30/order.pkl").oi_row.astype(float)[:"2026-12-20"]}, "доли рынка пересмотрены на 1%": lambda: {**S, "usdt": S["usdt"] * 1.01}, "ряд сдвинут на день": lambda: {**S, "usdt": S["usdt"].shift(1, freq="D")}}.items(): a = [x for x in check(f(), "2026-12-20", P) if "пропали" in x[0] or "переписан" in x[0]]; print("  против прошлой версии —", nm, "→", a[0][2] if a else "НЕ ПОЙМАНО")
    # файлы
    F = sorted(glob.glob(SP + "c30/met/2*.zip")); C = Counter(); bad = 0; ya = Counter()
    for p in F:
        d = os.path.basename(p)[:10]; z = zipfile.ZipFile(p); a = file_check(z.read(z.namelist()[0]).decode(), d); bad += bool(a); [C.update([x[0]]) for x in a]; [ya.update([(x[0], d[:4])]) for x in a]
    print(f"файлы Binance OI: {len(F)}, с замечанием {bad}:", dict(C), "| без порядка строк:", {str(k): v for k, v in sorted(ya.items()) if k[0] != "файл:порядок"})


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    if "--test" in sys.argv: test(); sys.exit()
    d = sys.argv[sys.argv.index("--dir") + 1] if "--dir" in sys.argv else SP + "c22/dcache/"; a = [x for x in a if x != d]; D = a[0] if a else str(dt.datetime.now(dt.timezone.utc).date() - dt.timedelta(days=1)); liq = d + "/liq_extra.json" if os.path.exists(d + "/liq_extra.json") else HERE + "/found/liq_extra.json"
    r = check(load(d, liq), D); print(f"день решения {D}, {d}:", "всё в порядке" if not r else ""); [print(f"  [{x[1]}] {x[2]}") for x in r]
