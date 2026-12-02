"""Круг 6: плато «лимитки на фитиль» (лонг) + фильтр дневного плана «не продажа» + портфель с ограничением капитала. Подбор — DEV2 (2024-01…2026-05), OLD для устойчивости.
Уровень лимита: c·exp(−D·σ), σ — σ 5-мин свечи за 3 дня, D — глубина в σ свечи (D = m·√k из круга 4: −3σ√48 ≈ 21σ, −4σ√48 ≈ 28σ).
Тейк — мейкером на доле r пути назад к цене сигнала; выход по времени H. Портфель: на сделку f капитала, не больше cap одновременно; комиссии уже в доходе сделки.
Запуск: python3 st5_r6.py [grid|port]"""
import os
import sys

import numpy as np

import st5_lib as S

ALL = S.DEV + S.NEW


def trades(D, H, tpr, flt=None, period=S.DEV2, coins=ALL, xslip=0.0):
    T = []
    for s in coins:
        if not os.path.exists(os.path.join(S.DIR, f"{s}.npz")): continue
        d = S.load(s); sg = S.roll_std(S.lr(d), 3 * 288); L = d["c"] * np.exp(-D * sg)
        sig = np.where(np.isfinite(sg), 1.0, 0.0)
        if flt == "notsell": sig = np.where(S.plan_day(d) >= 0.999, sig, 0.0)
        if flt == "up": sig = np.where(S.daily_regime(d)[0] > 1, sig, 0.0)
        tp = tpr * D * sg if tpr else 0.0
        best = None
        for dl in (0, 1):
            tr = S.bt(d, sig, tp=tp, hold=H, delay=dl, limit=L, xslip=xslip)
            if len(tr):
                t = d["t"][tr[:, 1].astype(int)]; tr = tr[(t >= period[0]) & (t < period[1])]
            v = np.log1p(np.maximum(tr[:, 4], -0.99)).sum() if len(tr) else 0.0
            if best is None or v < best[0]: best = (v, tr)
        for a in best[1]:
            T.append((s, int(d["t"][int(a[1])] // 86400000), a[4], int(d["t"][int(a[1])]), int(d["t"][int(a[2])])))
    return T


def rep(nm, T):
    r = S.report(nm, [(a, b, c) for a, b, c, *_ in T])
    if r:
        x = np.array([t[2] for t in T]); print(f"{'':58s}   худшая сделка {x.min() * 100:+.1f}%, 1-й перцентиль {np.percentile(x, 1) * 100:+.1f}%")
    return r


def port(T, f=0.1, cap=1.0):
    """капитал 1; сделка берёт f текущего капитала, если свободно (сумма занятого ≤ cap); результат — итог, годовая доходность, худшая просадка"""
    ev = sorted(T, key=lambda x: x[3]); eq = 1.0; busy = []; peak = 1.0; mdd = 0.0; taken = 0
    for s, day, r, t0, t1 in ev:
        done = [b for b in busy if b[0] <= t0]
        for b in done: eq += b[1] * b[2]; busy.remove(b)
        peak = max(peak, eq); mdd = max(mdd, 1 - eq / peak)
        used = sum(b[1] for b in busy)
        if used + f * eq <= cap * eq + 1e-12 and all(b[3] != s for b in busy):
            busy.append((t1, f * eq, max(r, -1.0), s)); taken += 1
    for b in busy: eq += b[1] * b[2]
    yrs = (ev[-1][4] - ev[0][3]) / 86400000 / 365.25 if ev else 1
    return eq, eq ** (1 / max(yrs, 0.1)) - 1, mdd, taken


if __name__ == "__main__":
    w = sys.argv[1] if len(sys.argv) > 1 else "grid"
    if w == "grid":
        print("=== плато по глубине D, выходу H и тейку r (DEV2 | OLD) ===")
        for D in (14, 17, 21, 25, 28, 35):
            for H in (24, 48, 96):
                for tpr in (0.3, 0.5, 0.8):
                    for flt in (None, "notsell"):
                        nm = f"лим −{D}σ, тейк {tpr}, {H // 12}ч{', план≥1' if flt else ''}"
                        rep(nm + " [DEV2]", trades(D, H, tpr, flt))
                        rep(nm + " [OLD]", trades(D, H, tpr, flt, S.OLD))
    else:
        print("=== портфель: доля на сделку f, лимит занятого капитала 100% (DEV2 и OLD) ===")
        for D, H, tpr, flt in ((21, 48, 0.5, "notsell"), (21, 48, 0.5, None), (28, 48, 0.5, "notsell"), (17, 48, 0.5, "notsell")):
            for per, pn in ((S.DEV2, "DEV2"), (S.OLD, "OLD")):
                T = trades(D, H, tpr, flt, per)
                for f in (0.05, 0.1, 0.2):
                    eq, cagr, mdd, n = port(T, f)
                    print(f"лим −{D}σ тейк {tpr} {H // 12}ч {flt or 'все'} [{pn}] f={f:.0%}: итог ×{eq:.2f}, в год {cagr:+.0%}, просадка −{mdd:.0%}, сделок {n}/{len(T)}")
