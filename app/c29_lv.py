"""c29: LV-1 (found/lv-best.json) как второй кошелёк — непрерывный счёт 2020-01-01 … 2026-12-21, дневной ряд дохода на сетке c29_lib.
C29_DIR=st5 — старый набор до 30.11.2026 (воспроизведение), st5d (по умолчанию) — с декабрём. Сигналы, размеры, маржа — из lv_* без изменений."""
import os

import numpy as np

import st5_lib as S

S.DIR = os.path.join(S.HERE, "cache", os.environ.get("C29_DIR", "st5d"))
import lv_lib as V  # noqa: E402  (после подмены каталога)
import lv_r1 as R1  # noqa: E402
import lv_r10 as R10  # noqa: E402
import lv_r18 as R18  # noqa: E402

FULL = (S.OLD[0], 1797897600000)          # до 22.12.2026 00:00 UTC
PER = ("OLD", "DEV2", "HOLD")


def trades(xs=0.0, delays=(0, 1)):
    """сделки LC1 (leg 0) и WL (leg 1) по трём периодам lv, худшая из задержек внутри периода — как в lv"""
    tag = "" if not xs else f"x{xs * 1e4:.0f}"
    if delays == (0, 1): parts = [R1.legs(V.PERIODS[p], xs=xs, tag=tag) for p in PER]
    else:
        import sx_r2 as R2; import sx_r3 as R3
        t = tag + "d" + "".join(map(str, delays)); kw = {"delays": delays, "xslip": xs}
        parts = [(V.gen(R3.LC(1, 0.03, 288, 0.0, 0.0), V.PERIODS[p], name="LC1" + t, **kw), V.gen(R2.WLs(17, 1.0, 48, 0, None), V.PERIODS[p], name="WL17" + t, **kw)) for p in PER]
    lc, wl = [x[0] for x in parts if x[0] is not None], [x[1] for x in parts if x[1] is not None]
    return V.cat(*(lc + wl), legs=[0] * len(lc) + [1] * len(wl))


def account(R, m=1.25, w=None, period=FULL, **kw):
    w = R18.weights(R, m) if w is None else w
    return V.port(R, period, nf=1.0, w=w, L=None, cap=50, K=2, Kr=1, cross=1, rest=(R["leg"] == 1).astype(int), **kw)


def daily(o, L):
    """дневной доход счёта на сетке c29_lib"""
    d = np.asarray(o["daily"]); r = d / np.r_[1.0, d[:-1]] - 1; s = np.full(L.N, np.nan); a = L.didx("2020-01-01"); n = min(len(r), L.N - a); s[a:a + n] = r[:n]
    s[a + n:] = 0.0; return s
