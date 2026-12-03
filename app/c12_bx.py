"""c12: дневные минимум/закрытие биржи в дни-кандидаты скальпа (scratchpad/c12/bx_events.json от c12_bxev.js).
Источник — Binance спот 1d (data.binance.vision, помесячные архивы; уже скачанные c11 в cache/c11_wx читаются, новые — в cache/c12_bx), иначе Hyperliquid 1d (перп).
Пишет scratchpad/c12/bx_prices.json: { монета: { src, d: { день T: [low, close] } } }. Запуск: python3 c12_bx.py"""
import io, json, os, time, urllib.request, urllib.error, zipfile
from concurrent.futures import ThreadPoolExecutor
from datetime import date

SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c12/"
HERE = os.path.dirname(os.path.abspath(__file__))
OLD = os.path.join(HERE, "cache", "c11_wx"); CA = os.path.join(HERE, "cache", "c12_bx"); os.makedirs(CA, exist_ok=True)
EV = json.load(open(SP + "bx_events.json"))


def get(url, path, post=None, old=None):
    if old and os.path.exists(old): return open(old, "rb").read() or None
    if os.path.exists(path): return open(path, "rb").read() or None
    for k in range(4):
        try:
            req = urllib.request.Request(url, data=post, headers={"Content-Type": "application/json"} if post else {})
            with urllib.request.urlopen(req, timeout=60) as r: b = r.read()
            open(path, "wb").write(b); return b
        except urllib.error.HTTPError as e:
            if e.code in (404, 400, 403): open(path, "wb").close(); return None
            time.sleep(2 ** k)
        except Exception:  # noqa: BLE001
            time.sleep(2 ** k)
    return None


def ym(day):
    d = date.fromordinal(date(1970, 1, 1).toordinal() + day); return f"{d.year}-{d.month:02d}"


def bmonth(sym, m):
    fn = f"bn_{sym}_{m}.zip"
    b = get(f"https://data.binance.vision/data/spot/monthly/klines/{sym}/1d/{sym}-1d-{m}.zip", os.path.join(CA, fn), old=os.path.join(OLD, fn))
    if not b: return []
    try: z = zipfile.ZipFile(io.BytesIO(b))
    except Exception: return []  # noqa: BLE001
    rows = []
    for ln in z.read(z.namelist()[0]).decode().splitlines():
        x = ln.split(",")
        if not x[0].isdigit(): continue
        ts = int(x[0]); ts = ts // 1000 if ts > 10 ** 14 else ts
        rows.append((ts // 86400000, float(x[3]), float(x[4])))
    return rows


def hyper(nm):
    out = {}
    for coin, mul in ((nm, 1), ("k" + nm, 1000)):
        b = get("https://api.hyperliquid.xyz/info", os.path.join(CA, f"hl_{coin}.json"),
                json.dumps({"type": "candleSnapshot", "req": {"coin": coin, "interval": "1d", "startTime": 1500000000000, "endTime": 1800000000000}}).encode(), old=os.path.join(OLD, f"hl_{coin}.json"))
        try: js = json.loads(b) if b else []
        except Exception: js = []  # noqa: BLE001
        if js:
            for k in js: out[int(k["t"]) // 86400000] = (float(k["l"]) / mul, float(k["c"]) / mul)
            return out
    return out


def coin(e):
    nm = e["nm"]; days = set(e["days"]); months = sorted({ym(d) for d in days}); sym = f"{nm}USDT"
    # быстрая проба: есть ли пара на Binance хоть в одном из 3 последних месяцев событий
    B = {}
    with ThreadPoolExecutor(6) as ex:
        for rows in ex.map(lambda m: bmonth(sym, m), months):
            for d, lo, cl in rows: B[d] = (lo, cl)
    src = "binance"
    if not any(d in B for d in days):
        B = hyper(nm); src = "hyperliquid"
    return nm, {"src": src if B else "нет", "d": {str(d): B[d] for d in days if d in B}}


res = {}
with ThreadPoolExecutor(4) as ex:
    for k, (nm, r) in enumerate(ex.map(coin, EV)):
        res[nm] = r; print(k, nm, r["src"], len(r["d"]), flush=True)
json.dump(res, open(SP + "bx_prices.json", "w"))
print("готово", sum(len(r["d"]) for r in res.values()))
