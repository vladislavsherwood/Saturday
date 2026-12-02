"""SX круг 1: семейства сигналов, лонг и шорт, со стопом и без. Подбор DEV2 (2024-01…2026-05), устойчивость OLD (2020–2023). Монеты — 22.
Семейства:
  WL/WS — лимитка на фитиль вниз/вверх (переставляется каждую свечу на c·exp(∓D·σ)), тейк на доле пути назад, выход по времени; стоп: нет / D·σ / 3%;
  BO — пробой N-свечного максимума/минимума с объёмом, трейлинг-стоп m·σ√(1ч·4), лонг/шорт, с фильтром тренда и без;
  RS — шорт отскока в нисходящем тренде (монета ниже дневной SMA200 и −30% от максимума, рост 2ч z>3), стоп/тейк;
  TF — следование за трендом на 15 мин: пересечение EMA, трейлинг-стоп, разворот.
σ — σ свечи за 3 дня. Запуск: python3 sx_r1.py [WL|WS|BO|RS|TF] (без аргумента — всё)"""
import sys

import numpy as np
import pandas as pd

import st5_lib as S
import sx_lib as X


def sig_(d):
    B = 60 // d["tf"]; return S.roll_std(S.lr(d), 3 * 24 * B), B


def WL(D, tpr, H, stop, side=1, flt=None):
    def mk(d):
        sg, B = sig_(d); L = d["c"] * np.exp(-side * D * sg); s = np.where(np.isfinite(sg), float(side), 0.0)
        if flt == "up": s = np.where(S.daily_regime(d)[0] > 1, s, 0.0)
        if flt == "down": s = np.where(S.daily_regime(d)[0] < 1, s, 0.0)
        sl = {"нет": 0.0, "Dσ": D * sg, "3%": 0.03}[stop]
        return s, {"limit": L, "tp": tpr * D * sg, "sl": sl, "hold": H}
    return mk


def hh(x, n):
    return pd.Series(x).rolling(n).max().shift(1).values


def ll(x, n):
    return pd.Series(x).rolling(n).min().shift(1).values


def BO(N, v, m, H, sides="LS", trend=False, sl_m=0.0):
    def mk(d):
        sg, B = sig_(d); c = d["c"]; vr = S.vol_ratio(d, B, 7 * 24 * B)
        up = c > hh(d["h"], N); dn = c < ll(d["l"], N); s = np.zeros(len(c))
        if trend:
            r = S.daily_regime(d)[0]; up &= r > 1; dn &= r < 1
        if "L" in sides: s[S.first(up & (vr > v))] = 1
        if "S" in sides: s[S.first(dn & (vr > v))] = -1
        a = m * sg * np.sqrt(4 * B)
        return s, {"trail": a, "sl": sl_m * a if sl_m else 0.0, "hold": H}
    return mk


def RS(z, tpm, slm, H):
    def mk(d):
        sg, B = sig_(d); s200, dd = S.daily_regime(d); zz = S.zret(d, 2 * B, 3 * 24 * B)
        c = (zz > z) & (s200 < 1) & (dd < -0.3); s = np.where(S.first(c), -1.0, 0.0); u = sg * np.sqrt(2 * B)
        return s, {"tp": tpm * u, "sl": slm * u if slm else 0.0, "hold": H}
    return mk


def TF(fast, slow, m, sides="LS"):
    def mk(d):
        sg, B = sig_(d); c = pd.Series(d["c"]); ef = c.ewm(span=fast, adjust=False).mean().values; es = c.ewm(span=slow, adjust=False).mean().values
        x = np.sign(ef - es); x[:slow] = 0; x[~np.isfinite(sg)] = 0; cr = np.r_[0, np.diff(x)] != 0; s = np.where(cr, x, 0.0)
        if "L" not in sides: s[s > 0] = 0
        if "S" not in sides: s[s < 0] = 0
        return s, {"trail": m * sg * np.sqrt(4 * B) if m else 0.0, "hold": 10 ** 7, "rev": 1}
    return mk


def go(nm, mk, tf=5):
    for p, pn in ((S.DEV2, "DEV2"), (S.OLD, "OLD")):
        X.summ(f"{nm} [{pn}]", X.trades(mk, p, tf=tf))


if __name__ == "__main__":
    w = sys.argv[1] if len(sys.argv) > 1 else "all"
    if w in ("WL", "all"):
        print("=== WL: лимитный лонг на фитиль, без фильтров combo ===")
        for D in (10, 14, 21):
            for stop in ("нет", "Dσ", "3%"):
                for flt in (None, "up"):
                    go(f"WL −{D}σ тейк ½ 4ч стоп {stop}{' выше SMA200' if flt else ''}", WL(D, 0.5, 48, stop, 1, flt))
    if w in ("WS", "all"):
        print("=== WS: лимитный шорт на прострел вверх ===")
        for D in (14, 21, 28):
            for stop in ("нет", "Dσ", "3%"):
                for flt in (None, "down"):
                    go(f"WS +{D}σ тейк ½ 4ч стоп {stop}{' ниже SMA200' if flt else ''}", WL(D, 0.5, 48, stop, -1, flt))
    if w in ("BO", "all"):
        print("=== BO: пробой с объёмом, трейлинг-стоп (5 и 15 мин) ===")
        for tf in (5, 15):
            B = 60 // tf
            for N in (24 * B, 72 * B):
                for m in (1.0, 2.0):
                    for sides in ("L", "S"):
                        for trend in (False, True):
                            go(f"BO{tf}м N {N // B}ч об>2 трейл {m} {sides}{' тренд' if trend else ''}", BO(N, 2.0, m, 72 * B, sides, trend), tf)
    if w in ("RS", "all"):
        print("=== RS: шорт отскока в нисходящем тренде ===")
        for z in (3, 4):
            for tpm, slm in ((1, 1), (1, 2), (2, 2), (1, 0)):
                go(f"RS z>{z} тейк {tpm}σ√2ч стоп {slm or 'нет'} 12ч", RS(z, tpm, slm, 144))
    if w in ("TF", "all"):
        print("=== TF: EMA-тренд на 15 мин, трейлинг, разворот ===")
        for fast, slow in ((20, 80), (50, 200)):
            for m in (0, 2.0, 4.0):
                for sides in ("LS", "L"):
                    go(f"TF15 EMA {fast}/{slow} трейл {m or 'нет'} {sides}", TF(fast, slow, m, sides), 15)
