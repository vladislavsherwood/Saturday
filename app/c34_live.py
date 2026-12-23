"""c34: откуда каждый день брать OI и оборот для части В1 по 14 монетам: открытый архив Binance (без ключа). Сверка с рядами c25 (Coinalyze / metrics) и время появления файлов. Запуск: python3 -I c34_live.py"""
import io, json, urllib.request, urllib.error, zipfile, email.utils as eu, datetime as dt
D = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/"; U = "BTC ETH SOL DOGE PEPE ENA ZEC PENGU HYPE PUMP XMR FARTCOIN USELESS LIT".split(); VL = json.load(open(D + "c25/liq/vol_A.json")); B = "https://data.binance.vision/data/futures/um/daily/"; day = lambda s: (dt.date.fromisoformat(s) - dt.date(1970, 1, 1)).days; out = open(D + "c34/live.txt", "w")
def get(u):
    try:
        with urllib.request.urlopen(u, timeout=60) as r: b = r.read(); lm = eu.parsedate_to_datetime(r.headers["last-modified"])
    except urllib.error.HTTPError as e: return None, e.code
    z = zipfile.ZipFile(io.BytesIO(b)); return [x.replace('"', "").split(",") for x in z.read(z.namelist()[0]).decode().splitlines()], lm
def lg(*a): s = " ".join(map(str, a)); print(s, flush=True); out.write(s + "\n")
for n in U:
    s = ("1000PEPE" if n == "PEPE" else n) + "USDT"; v = VL.get(f"{n}|{s}_PERP.A"); m = dict(zip(v["t"], v["v"])) if v else {}; e, h = [], []; ok = 0
    for d in ("2026-12-15", "2026-12-18", "2026-12-20", "2026-12-21", "2026-12-22"):
        end = dt.datetime.fromisoformat(d).replace(tzinfo=dt.timezone.utc) + dt.timedelta(days=1); k, lk = get(f"{B}klines/{s}/1d/{s}-1d-{d}.zip"); x, lx = get(f"{B}metrics/{s}/{s}-metrics-{d}.zip")
        if not k or not x: lg(n, d, "нет файла: свеча", lk if not k else "есть", "| OI", lx if not x else "есть"); continue
        ok += 1; h += [(lk - end).total_seconds() / 3600, (lx - end).total_seconds() / 3600]; vol = float(k[-1][5]); r = sorted(x[1:], key=lambda q: q[0])[-1]
        if m.get(day(d)): e.append(abs(vol / m[day(d)] - 1))
    lg(f"{n:9s} {s:14s} дней с обоими файлами {ok}/5 | оборот против ряда c25: макс расхождение {max(e) if e else float('nan'):.2%} | файл появился через {min(h):.1f}…{max(h):.1f} ч после конца дня | последняя запись OI {r[0]} = {float(r[2]):,.0f}")
