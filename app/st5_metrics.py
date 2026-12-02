"""5-минутные метрики перпов Binance (data.binance.vision, daily/metrics, без ключа): открытый интерес (монеты и USDT), соотношение лонгов/шортов
крупных трейдеров (по счетам и по позициям), всех счетов, отношение объёмов покупок/продаж тейкеров. Сохраняет cache/st5/<SYM>_met.npz:
t (мс), oi, oiv, tt_acc, tt_pos, ls_acc, taker. Запуск: python3 st5_metrics.py [SYM ...]"""
import os
import sys
import zipfile
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone

import numpy as np

import st5_data as D

BASE = "https://data.binance.vision/data/futures/um/daily/metrics"


def sym(s, start=date(2020, 9, 1)):
    raw = os.path.join(D.RAW, "met"); os.makedirs(raw, exist_ok=True)
    days = []; d = start; end = date.today() - timedelta(days=2)
    while d <= end: days.append(d); d += timedelta(days=1)
    jobs = [(f"{BASE}/{s}/{s}-metrics-{x}.zip", os.path.join(raw, f"{s}-{x}.zip")) for x in days]
    with ThreadPoolExecutor(16) as ex: res = list(ex.map(lambda j: D.get(*j), jobs))
    R = []
    for p in res:
        if not p: continue
        try:
            z = zipfile.ZipFile(p); t = z.read(z.namelist()[0]).decode().splitlines()
        except Exception:  # noqa: BLE001
            continue
        for ln in t[1:]:
            x = ln.split(",")
            if len(x) < 8: continue
            try:
                ts = datetime.strptime(x[0], "%Y-%m-%d %H:%M:%S").replace(tzinfo=timezone.utc).timestamp() * 1000
                R.append([ts] + [float(v) if v not in ("", "null") else np.nan for v in x[2:8]])
            except ValueError:
                continue
    if not R: print(s, "нет метрик"); return
    a = np.array(R); a = a[np.argsort(a[:, 0])]; a = a[np.r_[True, np.diff(a[:, 0]) > 0]]
    np.savez_compressed(os.path.join(D.OUT, f"{s}_met.npz"), t=a[:, 0].astype(np.int64), oi=a[:, 1], oiv=a[:, 2], tt_acc=a[:, 3], tt_pos=a[:, 4], ls_acc=a[:, 5], taker=a[:, 6])
    print(f"{s}: {len(a)} строк, с {datetime.fromtimestamp(a[0, 0] / 1000, timezone.utc):%Y-%m-%d}")


if __name__ == "__main__":
    for s in (sys.argv[1:] or D.SYMS): sym(s)
