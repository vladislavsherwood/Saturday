"""Круг 4: (A) лимитки ниже/выше рынка «на фитиль» и (B) фильтр дневного плана combo7. Подбор — 2024-01…2026-05 (DEV2) на всех 22 монетах;
старый период 2020–2023 — для устойчивости; 2026-06…11 (HOLD) не смотрю.
A: на каждой свече лимит на следующую свечу по c·exp(∓m·σ√k) (σ свечи за 3 дня); выход: тейк мейкером на доле r пути назад к цене сигнала или по времени H.
Запуск: python3 st5_r4.py [A|B|all]"""
import sys

import numpy as np

import st5_lib as S

ALL = S.DEV + S.NEW


def lim_mk(m, k, side=1, flt=None):
    def mk(d):
        sg = S.roll_std(S.lr(d), 3 * 288) * np.sqrt(k); L = d["c"] * np.exp(-side * m * sg)
        sig = np.where(np.isfinite(sg), side, 0.0)
        if flt is not None: sig = np.where(flt(d), sig, 0.0)
        mk.lim = L; mk.sg = sg
        return sig
    return mk


def run(nm, mk, hold, tpr=None, periods=("DEV2", "OLD"), **kw):
    for p in periods:
        T = []
        for s in ALL:
            import os
            if not os.path.exists(os.path.join(S.DIR, f"{s}.npz")): continue
            d = S.load(s); sig = mk(d); L = mk.lim; tp = (tpr * mk.sg * mk.m_) if tpr else 0.0
            best = None
            for dl in (0, 1):
                tr = S.bt(d, sig, tp=tp, hold=hold, delay=dl, limit=L, **kw)
                if len(tr):
                    t = d["t"][tr[:, 1].astype(int)]; P = getattr(S, p); tr = tr[(t >= P[0]) & (t < P[1])]
                v = np.log1p(tr[:, 4]).sum() if len(tr) else 0.0
                if best is None or v < best[0]: best = (v, tr)
            T += [(s, int(d["t"][int(a[1])] // 86400000), a[4]) for a in best[1]]
        S.report(f"{nm} [{p}]", T)


def A():
    print("=== A: лимитный лонг на фитиль (вход мейкером), все режимы ===")
    for k in (12, 48):
        for m in (2, 3, 4, 5):
            for H in (12, 48):
                for tpr in (None, 0.5):
                    mk = lim_mk(m, k); mk.m_ = m
                    run(f"лим лонг −{m}σ√{k}, {'тейк ½ пути' if tpr else 'без тейка'}, выход {H // 12}ч", mk, H, tpr)
    print("\n=== A: лимитный шорт на прострел вверх ===")
    for k in (12, 48):
        for m in (3, 5):
            mk = lim_mk(m, k, -1); mk.m_ = m
            run(f"лим шорт +{m}σ√{k}, тейк ½, выход 4ч", mk, 48, 0.5)


def B():
    up = lambda d: S.daily_regime(d)[0] > 1  # noqa: E731
    pb = lambda d: S.plan_day(d) > 1.0001  # noqa: E731
    pb2 = lambda d: S.plan_day(d) >= 1.9  # noqa: E731
    ps = lambda d: S.plan_day(d) < 0  # noqa: E731
    pns = lambda d: S.plan_day(d) >= 0.999  # noqa: E731
    print("=== B: лимитный лонг −3σ√12 / −4σ√48, тейк ½, 4ч — с фильтрами ===")
    for m, k in ((3, 12), (4, 48)):
        for fn, f in (("выше SMA200", up), ("план: покупка (>1)", pb), ("план: сильная покупка (≥1,9)", pb2), ("план: не продажа (≥1)", pns), ("план: продажа (<0)", ps)):
            mk = lim_mk(m, k, 1, f); mk.m_ = m
            run(f"лим лонг −{m}σ√{k} | {fn}", mk, 48, 0.5)
    print("\n=== B: лимитный шорт +3σ√12 / +4σ√48, тейк ½, 4ч — с фильтрами ===")
    for m, k in ((3, 12), (4, 48)):
        for fn, f in (("план: продажа (<0)", ps), ("план: покупка (>1)", pb), ("ниже SMA200", lambda d: S.daily_regime(d)[0] < 1)):
            mk = lim_mk(m, k, -1, f); mk.m_ = m
            run(f"лим шорт +{m}σ√{k} | {fn}", mk, 48, 0.5)
    print("\n=== B: рыночный вход после обвала 2ч z<−5 (F1), 4ч — с фильтром плана ===")
    for fn, f in (("все", None), ("план: покупка (>1)", pb), ("план: не продажа", pns), ("план: продажа", ps)):
        def mk(d, f=f):
            c = S.zret(d, 24) < -5
            if f is not None: c &= f(d)
            return S.first(c).astype(float)
        for p in ("DEV2", "OLD"):
            S.report(f"обвал 2ч z<−5 | {fn} [{p}]", S.collect(mk, ALL, getattr(S, p), hold=48))


if __name__ == "__main__":
    w = sys.argv[1] if len(sys.argv) > 1 else "all"
    if w in ("A", "all"): A()
    if w in ("B", "all"): B()
