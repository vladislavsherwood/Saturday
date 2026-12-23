"""c29: метрики OI с исправленным разбором. В части файлов 2022 года пустые поля записаны как "" — st5_metrics.py такие строки молча выбрасывал (294 дня 2022 года без OI). → cache/st5f (свечи, фандинг, план — ссылки на cache/st5)."""
import calendar, glob, os, time, zipfile
from multiprocessing import Pool

import numpy as np

import st5_data as D

DST = os.path.join(D.HERE, "cache", "st5f"); os.makedirs(DST, exist_ok=True)


def fl(v):
    v = v.strip('"'); return float(v) if v not in ("", "null") else np.nan


def one(s):
    R = []
    for p in sorted(glob.glob(os.path.join(D.RAW, "met", f"{s}-*.zip"))):
        if not os.path.getsize(p): continue
        z = zipfile.ZipFile(p)
        for ln in z.read(z.namelist()[0]).decode().splitlines()[1:]:
            x = ln.split(",")
            if len(x) >= 8: R.append([calendar.timegm(time.strptime(x[0], "%Y-%m-%d %H:%M:%S")) * 1000.0] + [fl(v) for v in x[2:8]])
    a = np.array(R); a = a[np.argsort(a[:, 0], kind="stable")]; a = a[np.r_[True, np.diff(a[:, 0]) > 0]]
    np.savez(os.path.join(DST, f"{s}_met.npz"), t=a[:, 0].astype(np.int64), oi=a[:, 1], oiv=a[:, 2], tt_acc=a[:, 3], tt_pos=a[:, 4], ls_acc=a[:, 5], taker=a[:, 6])
    for n in (f"{s}.npz", f"{s}_fund.npz", "plan7.json"):
        if not os.path.exists(os.path.join(DST, n)):
            try: os.link(os.path.join(D.OUT, n), os.path.join(DST, n))
            except FileExistsError: pass
    return s, len(a), len(np.unique(a[:, 0] // 86400000))


if __name__ == "__main__":
    with Pool(2) as p:
        for r in p.imap(one, D.SYMS): print(*r, flush=True)
