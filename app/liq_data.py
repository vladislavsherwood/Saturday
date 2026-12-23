"""Рынок деривативов для правил входа: открытый интерес, соотношение лонгов и шортов, перевес агрессивных покупок/продаж (Binance, с 2020-09),
фандинг (Binance с 2019-09) по BTCUSDT и ETHUSDT. Источник — открытый архив data.binance.vision (API Binance отсюда закрыт).
Прямой истории ликвидаций в открытом доступе нет; их следы — резкий сброс открытого интереса.
Запуск: python3 app/liq_data.py  → app/found/liq_extra.json"""
import io, json, os, re, time, zipfile, datetime as dt
from concurrent.futures import ThreadPoolExecutor
import pandas as pd, requests

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, "cache", "binance_vision"); os.makedirs(CACHE, exist_ok=True)
BASE = "https://data.binance.vision/data/futures/um/"
S = requests.Session()
# DCA_NEXT=1 — исправленный сбор (c30, 23.12.2026). Без переменной всё считается как раньше.
#   1) «конец дня» — строка с самым поздним create_time (Binance перемешала строки архива), а не последняя строка файла;
#   2) OI берётся по вчерашний день (было: по позавчерашний), и ответ 404 «ещё не выложено» не запоминается навсегда;
#   3) фандинг текущего месяца с Hyperliquid — страницами (за раз отдаёт не больше 500 часов);
#   4) проверка свежести и дыр (health), файл пишется целиком или не пишется.
NEXT = os.environ.get("DCA_NEXT") == "1"
EARLY = 10   # дней: 404 раньше этого срока после даты файла — «ещё не выложено», спрашиваем снова


def too_early(path, asked):
    """Файл просили, когда архив мог его ещё не выложить? asked — время запроса (unix)."""
    d = re.search(r"(\d{4})-(\d{2})(?:-(\d{2}))?\.zip$", path)
    if not d: return False
    y, m, dd = int(d[1]), int(d[2]), d[3]
    end = dt.date(y, m, int(dd)) if dd else (dt.date(y + m // 12, m % 12 + 1, 1) - dt.timedelta(days=1))
    return dt.datetime.fromtimestamp(asked, dt.timezone.utc).date() <= end + dt.timedelta(days=EARLY)


def get(path):
    f = os.path.join(CACHE, path.replace("/", "_"))
    if os.path.exists(f):
        b = open(f, "rb").read()
        if b or not (NEXT and too_early(path, os.path.getmtime(f))):
            return b or None
    for _ in range(4):
        try:
            r = S.get(BASE + path, timeout=30)
            if r.status_code == 404:
                if not (NEXT and too_early(path, time.time())): open(f, "wb").close()
                return None
            r.raise_for_status(); open(f, "wb").write(r.content); return r.content
        except Exception:
            pass
    return None


def csv(b):
    if not b:
        return None
    z = zipfile.ZipFile(io.BytesIO(b)); t = z.read(z.namelist()[0]).decode()
    first = t.split("\n", 1)[0]
    return pd.read_csv(io.StringIO(t), header=0 if any(ch.isalpha() for ch in first) else None)


def metrics(sym):
    today = dt.datetime.now(dt.timezone.utc).date() if NEXT else dt.date.today()
    days = pd.date_range("2020-09-01", today - dt.timedelta(days=1 if NEXT else 2))
    with ThreadPoolExecutor(24) as ex:
        parts = list(ex.map(lambda d: csv(get(f"daily/metrics/{sym}/{sym}-metrics-{d:%Y-%m-%d}.zip")), days))
    rows = []
    for d, p in zip(days, parts):
        if p is None or not len(p):
            continue
        if NEXT:
            p = p.sort_values("create_time", kind="stable"); p = p[pd.to_numeric(p["sum_open_interest"], errors="coerce") > 0]
            if not len(p): continue
        rows.append({"d": d, "oi": p["sum_open_interest_value"].iloc[-1], "oic": p["sum_open_interest"].iloc[-1], "tls": p["sum_toptrader_long_short_ratio"].mean(),
                     "ls": p["count_long_short_ratio"].mean(), "taker": p["sum_taker_long_short_vol_ratio"].mean(),
                     "oimin": p["sum_open_interest_value"].min(), "oimax": p["sum_open_interest_value"].max()})
    return pd.DataFrame(rows).set_index("d")


def hl_funding(coin, start):
    """Почасовой фандинг Hyperliquid с момента start (мс) — всеми страницами."""
    out = []
    for _ in range(40):
        q = requests.post("https://api.hyperliquid.xyz/info", json={"type": "fundingHistory", "coin": coin, "startTime": start}, timeout=30); q.raise_for_status(); r = q.json()
        out += r
        if len(r) < 500: break
        start = r[-1]["time"] + 1
    return out


def health(D, today):
    """Список замечаний к рядам: отстали, дыры за последние 40 дней, странные скачки. Пустой список — всё в порядке."""
    bad = []; last = pd.Timestamp(today) - pd.Timedelta(days=1)
    for c, name, lag in (("boi", "OI BTC", 1), ("eoi", "OI ETH", 1), ("bls", "лонг/шорт BTC", 1), ("bfund", "фандинг BTC", 1), ("efund", "фандинг ETH", 1)):
        s = D[c].dropna() if c in D else pd.Series(dtype=float)
        if not len(s): bad.append(f"{name}: нет данных"); continue
        late = (last - s.index[-1]).days
        if late > lag: bad.append(f"{name}: данные только по {s.index[-1]:%d.%m.%Y}, отстают на {late} дн.")
        w = pd.date_range(s.index[-1] - pd.Timedelta(days=39), s.index[-1]); gap = int(s.reindex(w).isna().sum())
        if gap: bad.append(f"{name}: пропущено дней за последние 40 — {gap}")
        if c in ("boi", "eoi"):
            x = s.reindex(w).pct_change(fill_method=None).abs().max()
            if x > 0.5: bad.append(f"{name}: скачок {x * 100:.0f}% за день — проверить источник")
    return bad


def funding(sym):
    months = pd.date_range("2019-09-01", dt.date.today(), freq="MS")
    with ThreadPoolExecutor(12) as ex:
        parts = list(ex.map(lambda m: csv(get(f"monthly/fundingRate/{sym}/{sym}-fundingRate-{m:%Y-%m}.zip")), months))
    p = pd.concat([x for x in parts if x is not None])
    p.columns = ["t", "interval", "rate"][: len(p.columns)] if p.columns[0] != "calc_time" else p.columns
    tcol = p.columns[0]; rcol = p.columns[-1]
    s = pd.Series(pd.to_numeric(p[rcol], errors="coerce").values, index=pd.to_datetime(pd.to_numeric(p[tcol]), unit="ms"))
    s = s.resample("D").sum(min_count=1) * 100           # % за день
    # архив выкладывает фандинг помесячно: дни текущего месяца добираем с Hyperliquid (там ставка почасовая, за день сумма сопоставима)
    coin = sym.replace("USDT", "")
    start = int((s.dropna().index[-1] + pd.Timedelta(days=1)).timestamp() * 1000)
    try:
        r = hl_funding(coin, start) if NEXT else requests.post("https://api.hyperliquid.xyz/info", json={"type": "fundingHistory", "coin": coin, "startTime": start}, timeout=30).json()
        h = pd.Series([float(x["fundingRate"]) for x in r], index=pd.to_datetime([x["time"] for x in r], unit="ms")).resample("D").sum(min_count=20) * 100
        h = h[h.index > s.dropna().index[-1]].dropna()
        if NEXT: h = h[h.index < pd.Timestamp(dt.datetime.now(dt.timezone.utc).date())]   # незакрытый день не берём
        s = pd.concat([s.dropna(), h])
        print(f"  {sym}: фандинг Hyperliquid за {len(h)} дн. дописан")
    except Exception as e:  # noqa: BLE001
        print("  Hyperliquid недоступен:", e)
    return s


if __name__ == "__main__":
    out = {}
    for sym, k in [("BTCUSDT", "b"), ("ETHUSDT", "e")]:
        m = metrics(sym); f = funding(sym)
        print(sym, "metrics", m.index[0].date(), "…", m.index[-1].date(), len(m), "| funding", f.index[0].date(), "…", f.index[-1].date())
        for col in m:
            out[k + col] = m[col]
        out[k + "fund"] = f
    D = pd.DataFrame(out).sort_index()
    D.index = pd.to_datetime(D.index).normalize()
    D = D[~D.index.duplicated()]
    t = [(d - pd.Timestamp("1970-01-01")).days for d in D.index]
    js = {"t": t, **{c: [None if pd.isna(v) else round(float(v), 6) for v in D[c]] for c in D}}
    path = os.path.join(HERE, "found", "liq_extra.json")
    if NEXT:
        path = os.environ.get("DCA_LIQ", path); bad = health(D, dt.datetime.now(dt.timezone.utc).date())
        old = len(json.load(open(path))["t"]) if os.path.exists(path) else 0
        if len(t) < old - 5: raise SystemExit(f"собрано {len(t)} дней вместо {old}: файл не меняю")
        json.dump(js, open(path + ".tmp", "w")); os.replace(path + ".tmp", path)
        print("проверка рядов:", "; ".join(bad) if bad else "в порядке")
    else:
        json.dump(js, open(path, "w"))
    print(D.tail(3).T)
