"""c19: детектор «момента ликвидаций» внутри дня и цены входа (research/c19_journal.md).
Бар 5 мин [t, t+5м); OI фьючерса — срез в момент t+5м (конец бара). Сигнал известен в конце бара i; вход — открытие бара i+d (d ≥ 1) × (1 + slip).
День — сутки UTC (как дневные свечи стенда/combo8)."""
import numpy as np, pandas as pd
import c19_data as D

MS5 = 300_000
TUNE_END = pd.Timestamp("2022-07-01")
LOG = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c19/"

_M = {}


def load(sym="BTCUSDT"):
    if sym in _M:
        return _M[sym]
    k = D.K5(sym).copy()
    o = D.OI(sym)
    o = o[o.oi > 0]
    # OI в конце бара: срез с t = открытие + 5 мин (допуск ±1 мин)
    k["te"] = k.t + MS5
    m = pd.merge_asof(k.sort_values("te"), o[["t", "oi", "oiv", "taker"]].rename(columns={"t": "to"}).sort_values("to"), left_on="te", right_on="to", direction="backward", tolerance=60_000)
    m = m.sort_values("t").reset_index(drop=True)
    m["day"] = (m.t // 86_400_000).astype(int)
    m["vmed"] = m.v.rolling(2016, min_periods=500).median().shift(1)  # медиана 5-мин объёма за прошлые 7 дней
    _M[sym] = m
    return m


def feats(m, w):
    """признаки окна из w баров, известные в конце бара i"""
    c = m.c.values; oi = m.oi.values; v = m.v.values; tb = m.tb.values; l = m.l.values
    dp = c / np.r_[np.full(w, np.nan), c[:-w]] - 1
    doi = oi / np.r_[np.full(w, np.nan), oi[:-w]] - 1
    vs = pd.Series(v).rolling(w).sum().values; ts = pd.Series(tb).rolling(w).sum().values
    vr = vs / (w * m.vmed.values)
    tsr = ts / vs  # доля агрессивных покупок (< 0,5 — перевес продаж)
    return dict(dp=dp, doi=doi, vr=vr, tsr=tsr)


_F = {}


def F(m, sym, w):
    key = (sym, w)
    if key not in _F:
        _F[key] = feats(m, w)
    return _F[key]


def events(sym, W=15, X=1.0, Y=1.0, k=0.0, s=1.0, cool=12, oi=True, days=None):
    """индексы баров-сигналов: OI за W мин ≤ −X%, цена ≤ −Y%, объём ≥ k × медианы, доля агр. покупок ≤ s; не чаще раза в cool баров.
    oi=False — без OI (только цена/объём/продажи; для истории до 2020-09). days — множество дней (UTC), в которые ищем."""
    m = load(sym); w = max(1, W // 5); f = F(m, sym, w)
    ok = f["dp"] <= -Y / 100
    if oi:
        ok &= f["doi"] <= -X / 100
    if k > 0:
        ok &= f["vr"] >= k
    if s < 1:
        ok &= f["tsr"] <= s
    ok &= np.isfinite(f["dp"])
    if days is not None:
        ok &= np.isin(m.day.values, np.fromiter(days, int))
    idx = np.flatnonzero(ok)
    out = []; last = -10**9
    for i in idx:
        if i - last >= cool:
            out.append(i)
        last = i if i - last >= cool else last
    return np.array(out, dtype=int)


def daily(sym):
    """дневная таблица UTC: open, close, high, low, vwap, средняя часовых закрытий, первый/последний бар дня"""
    m = load(sym)
    g = m.groupby("day")
    d = pd.DataFrame({"o": g.o.first(), "c": g.c.last(), "h": g.h.max(), "l": g.l.min(), "qv": g.qv.sum(), "v": g.v.sum(), "i0": g.apply(lambda x: x.index[0]), "i1": g.apply(lambda x: x.index[-1]),
                      "nb": g.size()})
    d["vwap"] = d.qv / d.v
    hc = m[(m.t // MS5) % 12 == 11].groupby("day").c.mean()  # закрытия часов (бар 55-й минуты)
    d["hr"] = hc
    d["pc"] = d.c.shift(1)
    return d


def entry(m, i, delay=1, slip=0.001):
    j = i + delay
    if j >= len(m):
        return np.nan, j
    return m.o.values[j] * (1 + slip), j


def israel_hour(ts_ms):
    t = pd.to_datetime(ts_ms, unit="ms", utc=True).tz_convert("Asia/Jerusalem")
    return t.hour


def us_open(ts_ms):
    """биржа США открыта: пн–пт 9:30–16:00 Нью-Йорка (летнее время учтено; праздники не учтены)"""
    t = pd.to_datetime(ts_ms, unit="ms", utc=True).tz_convert("America/New_York")
    mins = t.hour * 60 + t.minute
    return (t.weekday < 5) & (mins >= 570) & (mins < 960)
