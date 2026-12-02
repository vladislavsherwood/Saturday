"""Круг 5 (C): позиционирование толпы — событийный разбор на 5-мин свечах, подбор 2024-01…2026-05 (DEV2), для устойчивости — 2022–2023.
Метрики Binance (cache/st5/<SYM>_met.npz), выравнивание с запасом: свеча i видит значение с меткой ≤ времени открытия свечи i (на 5 мин позже, чем можно).
События (первая свеча условия, не чаще раза в час) → доходность в сторону сделки через 30 мин … 24 ч после издержек тейкера.
Запуск: python3 st5_ev2.py"""
import os

import numpy as np

import st5_lib as S

ALL = S.DEV + S.NEW
HZ = [("30м", 6), ("1ч", 12), ("4ч", 48), ("12ч", 144), ("24ч", 288)]


def met(d):
    p = os.path.join(S.DIR, f"{d['sym']}_met.npz")
    if not os.path.exists(p): return None
    z = np.load(p); j = np.searchsorted(z["t"], d["t"], side="right") - 1; ok = j >= 0; jj = np.maximum(j, 0)
    # метрика должна быть свежей (не старше 30 мин)
    fresh = ok & (d["t"] - z["t"][jj] <= 1800000)
    return {k: np.where(fresh, z[k][jj], np.nan) for k in ("oi", "oiv", "tt_acc", "tt_pos", "ls_acc", "taker")}


def pctl(x, w):
    """перцентиль значения в окне w свечей (по подвыборке каждые 12 свечей — быстро)"""
    o = np.full(len(x), np.nan); step = 12
    for i in range(w, len(x), step):
        win = x[i - w:i:step]; win = win[np.isfinite(win)]
        if len(win) > 20 and np.isfinite(x[i]): o[i:i + step] = (win < x[i]).mean()
    return o


def chg(x, k):
    o = np.full(len(x), np.nan); o[k:] = np.log(x[k:] / x[:-k]); return o


def fwd(d, h):
    o = d["o"]; n = len(o); r = np.full(n, np.nan); r[:n - 1 - h] = np.log(o[1 + h:n] / o[1:n - h]); return r


def events(cond, gap=12):
    cond = np.nan_to_num(cond, nan=0).astype(bool); e = np.zeros(len(cond), bool); last = -10 ** 9
    for i in np.nonzero(cond & ~np.r_[False, cond[:-1]])[0]:
        if i - last >= gap: e[i] = True; last = i
    return e


def main():
    acc = {}
    for s in ALL:
        if not os.path.exists(os.path.join(S.DIR, f"{s}.npz")): continue
        d = S.load(s); M = met(d)
        if M is None: continue
        t = d["t"]; per = {"DEV2": (t >= S.DEV2[0]) & (t < S.DEV2[1]), "2022–23": (t >= 1640995200000) & (t < S.OLD[1])}
        z1, z2 = S.zret(d, 12), S.zret(d, 24); oi1, oi4 = chg(M["oi"], 12), chg(M["oi"], 48); oi24 = chg(M["oi"], 288)
        r4 = S.ret_k(d, 48); r24 = S.ret_k(d, 288)
        ttp = pctl(M["tt_pos"], 30 * 288); lsp = pctl(M["ls_acc"], 30 * 288); tkp = pctl(M["taker"], 30 * 288)
        fr = d["fund"]; frp = pctl(fr, 90 * 288)
        F = {h: fwd(d, n) for h, n in HZ}; cost = 2 * S.TAKER + 2 * S.slip(s)
        fam = {
            ("L", "ликвидации: обвал 1ч z<−3 и OI −3% за 1ч"): (z1 < -3) & (oi1 < -0.03),
            ("L", "ликвидации: обвал 1ч z<−3 и OI −6% за 1ч"): (z1 < -3) & (oi1 < -0.06),
            ("L", "ликвидации: обвал 2ч z<−4 и OI −5% за 4ч"): (z2 < -4) & (oi4 < -0.05),
            ("L", "обвал 2ч z<−4 и OI растёт (+2% за 4ч) — шорты набирают"): (z2 < -4) & (oi4 > 0.02),
            ("S", "памп 2ч z>4 и OI −5% за 4ч (шорт-сквиз)"): (z2 > 4) & (oi4 < -0.05),
            ("S", "памп 2ч z>4 и OI +5% за 4ч (лонги набирают)"): (z2 > 4) & (oi4 > 0.05),
            ("S", "толпа: OI +15% за сутки, цена ±2%"): (oi24 > 0.15) & (np.abs(r24) < 0.02),
            ("S", "толпа: OI +25% за сутки, цена ±3%"): (oi24 > 0.25) & (np.abs(r24) < 0.03),
            ("S", "крупные в лонгах: tt_pos > 95% за 30 дн"): ttp > 0.95,
            ("L", "крупные в шортах: tt_pos < 5% за 30 дн"): ttp < 0.05,
            ("S", "все счета в лонгах: ls_acc > 95%"): lsp > 0.95,
            ("L", "все счета в шортах: ls_acc < 5%"): lsp < 0.05,
            ("S", "тейкеры покупают: taker > 99% и памп 1ч z>2"): (tkp > 0.99) & (z1 > 2),
            ("L", "тейкеры продают: taker < 1% и обвал 1ч z<−2"): (tkp < 0.01) & (z1 < -2),
            ("S", "фандинг > 95% за 90 дн"): frp > 0.95,
            ("L", "фандинг < 5% за 90 дн"): frp < 0.05,
            ("L", "фандинг < 0 и обвал 4ч −8%"): (fr < 0) & (r4 < -0.08),
            ("S", "фандинг > 95% и OI +10% за сутки"): (frp > 0.95) & (oi24 > 0.10),
        }
        for (side, nm), c in fam.items():
            for pn, pm in per.items():
                e = events(c & pm); a = acc.setdefault((pn, side, nm), {h: [] for h, _ in HZ}); a.setdefault("n", 0); a["n"] += int(e.sum())
                for h, _ in HZ:
                    x = F[h][e]; a[h].append((1 if side == "L" else -1) * x - cost)
        for pn, pm in per.items():
            a = acc.setdefault((pn, "·", "безусловный лонг"), {h: [] for h, _ in HZ}); a.setdefault("n", 0)
            for h, _ in HZ: a[h].append(F[h][pm][::12] - cost)
    print("Сделка в сторону метки (L лонг / S шорт) после издержек тейкера, средняя в б.п. и доля + ; события не чаще раза в час")
    for pn in ("DEV2", "2022–23"):
        print(f"\n=== {pn} ===\n{'событие':62s} {'n':>6s} " + " ".join(f"{h:>12s}" for h, _ in HZ))
        for (p, side, nm), a in acc.items():
            if p != pn: continue
            cells = []
            for h, _ in HZ:
                x = np.concatenate(a[h]); x = x[np.isfinite(x)]
                cells.append(f"{x.mean() * 1e4:+6.1f} {np.mean(x > 0):3.0%}" if len(x) > 20 else "      —     ")
            print(f"{side} {nm:60s} {a['n']:6d} " + " ".join(f"{c:>12s}" for c in cells))


if __name__ == "__main__":
    main()
