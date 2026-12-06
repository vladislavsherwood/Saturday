"""c19: внутридневные данные для «момента ликвидаций» (research/c19_journal.md).
Источник — открытый архив data.binance.vision (кэш app/cache/c19/, не коммитится).
  kl(sym, iv, market) → DataFrame 5m/1h свечей (UTC): t (начало бара, мс), o h l c v (объём базовой монеты), qv, n (сделок), tb (агрессивные покупки, база)
  oi(sym) → DataFrame 5m метрик фьючерса: t (мс, время среза), oi (контракты), oiv ($), tls, ls, taker
Запуск: python3 app/c19_data.py [SYM …] — скачать всё нужное."""
import io, os, sys, zipfile, datetime as dt
from concurrent.futures import ThreadPoolExecutor
import pandas as pd, numpy as np, requests

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, "cache", "c19"); os.makedirs(CACHE, exist_ok=True)
BV = os.path.join(HERE, "cache", "binance_vision")
ROOT = "https://data.binance.vision/data/"
S = requests.Session()
LAST = dt.date(2026, 12, 5)


def get(path, cache=CACHE):
    f = os.path.join(cache, path.replace("/", "_"))
    if os.path.exists(f):
        return open(f, "rb").read() or None
    for _ in range(4):
        try:
            r = S.get(ROOT + path, timeout=60)
            if r.status_code == 404:
                open(f, "wb").close(); return None
            r.raise_for_status(); open(f, "wb").write(r.content); return r.content
        except Exception:
            pass
    return None


def rd(b):
    if not b:
        return None
    z = zipfile.ZipFile(io.BytesIO(b)); t = z.read(z.namelist()[0]).decode()
    first = t.split("\n", 1)[0]
    return pd.read_csv(io.StringIO(t), header=0 if any(ch.isalpha() for ch in first) else None)


KC = ["t", "o", "h", "l", "c", "v", "ct", "qv", "n", "tb", "tq", "ig"]


def kl(sym, iv="5m", market="futures", start="2017-08-01", end=LAST):
    pre = "futures/um" if market == "futures" else "spot"
    months = pd.date_range(start, end, freq="MS")
    last_full = (pd.Timestamp(end) + pd.Timedelta(days=1)).to_period("M").start_time  # месяц, который ещё не закончился — подневно
    paths = [f"{pre}/monthly/klines/{sym}/{iv}/{sym}-{iv}-{m:%Y-%m}.zip" for m in months if m < pd.Timestamp(end).to_period("M").start_time]
    days = pd.date_range(pd.Timestamp(end).to_period("M").start_time, end)
    paths += [f"{pre}/daily/klines/{sym}/{iv}/{sym}-{iv}-{d:%Y-%m-%d}.zip" for d in days]
    with ThreadPoolExecutor(16) as ex:
        parts = list(ex.map(lambda p: rd(get(p)), paths))
    parts = [p for p in parts if p is not None and len(p)]
    if not parts:
        return None
    for p in parts:
        p.columns = KC[: len(p.columns)]
    d = pd.concat(parts, ignore_index=True)
    d = d[pd.to_numeric(d["t"], errors="coerce").notna()]
    for c in ["t", "o", "h", "l", "c", "v", "qv", "n", "tb"]:
        d[c] = pd.to_numeric(d[c])
    d.loc[d.t > 1e14, "t"] //= 1000  # спот с 2025 — микросекунды
    d = d[["t", "o", "h", "l", "c", "v", "qv", "n", "tb"]].drop_duplicates("t").sort_values("t").reset_index(drop=True)
    return d


def oi(sym, start="2020-09-01", end=LAST):
    days = pd.date_range(start, end)
    def one(d):
        p = f"futures/um/daily/metrics/{sym}/{sym}-metrics-{d:%Y-%m-%d}.zip"
        f = os.path.join(BV, "daily_metrics_" + sym + "_" + f"{sym}-metrics-{d:%Y-%m-%d}.zip")
        if os.path.exists(f) and os.path.getsize(f) > 0:
            return rd(open(f, "rb").read())
        return rd(get(p))
    with ThreadPoolExecutor(24) as ex:
        parts = [p for p in ex.map(one, days) if p is not None and len(p)]
    d = pd.concat(parts, ignore_index=True)
    out = pd.DataFrame({"t": (pd.to_datetime(d["create_time"]) - pd.Timestamp("1970-01-01")) // pd.Timedelta(milliseconds=1), "oi": d["sum_open_interest"], "oiv": d["sum_open_interest_value"],
                        "tls": d["sum_toptrader_long_short_ratio"], "ls": d["count_long_short_ratio"], "taker": d["sum_taker_long_short_vol_ratio"]})
    return out.drop_duplicates("t").sort_values("t").reset_index(drop=True)


def cached(name, fn):
    f = os.path.join(CACHE, name + ".pkl")
    if os.path.exists(f):
        return pd.read_pickle(f)
    d = fn(); d.to_pickle(f); return d


def K5(sym):  # 5-мин свечи: фьючерс, где есть, раньше — спот (склейка по времени)
    def mk():
        fu = kl(sym, "5m", "futures", "2019-09-01")
        sp = kl(sym, "5m", "spot", "2017-08-01", "2021-12-31")
        if fu is None:
            return sp.assign(fut=0)
        if sp is None:
            return fu.assign(fut=1)
        sp = sp[sp.t < fu.t.iloc[0]]
        return pd.concat([sp.assign(fut=0), fu.assign(fut=1)], ignore_index=True)
    return cached(f"k5_{sym}", mk)


def OI(sym):
    return cached(f"oi_{sym}", lambda: oi(sym))


def H1(sym):  # часовые спотовые свечи (для монет пользователя)
    return cached(f"h1_{sym}", lambda: kl(sym, "1h", "spot", "2017-08-01"))


def FNG():
    import json
    S_ = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/fng/fng.json"
    F = json.load(open(S_))["data"]
    return {int(x["timestamp"]) // 86400: int(x["value"]) for x in F}


if __name__ == "__main__":
    syms = sys.argv[1:] or ["BTCUSDT", "ETHUSDT", "SOLUSDT"]
    for s in syms:
        k = K5(s); print(s, "5m", len(k), pd.to_datetime(k.t.iloc[0], unit="ms"), "…", pd.to_datetime(k.t.iloc[-1], unit="ms"), "фьюч с", pd.to_datetime(k[k.fut == 1].t.iloc[0], unit="ms"))
        o = OI(s); print(s, "OI", len(o), pd.to_datetime(o.t.iloc[0], unit="ms"), "…", pd.to_datetime(o.t.iloc[-1], unit="ms"))
