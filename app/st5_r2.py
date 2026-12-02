"""Круг 2: «откуп обвала» как сделка (лонг), только разработка (2020–2023, DEV).
Сигнал: z-доходность за k свечей < −Z (σ свечи за 3 дня), первая свеча условия; вход по рынку (худший из задержек 0/1) или «отложенный» (после разворота).
Выход: по времени H; варианты стопа. Отчёт: сделки, сумма лог-доходов, средняя (б.п.), доля +, PF, по годам, по монетам, без 10 лучших дней.
Запуск: python3 st5_r2.py"""
import numpy as np

import st5_lib as S

B = 12


def first(cond):
    cond = np.nan_to_num(cond, nan=0).astype(bool); return cond & ~np.r_[False, cond[:-1]]


def run(name, mk, **kw):
    T = []
    for s in S.DEV:
        d = S.load(s); sig = mk(d)
        tr = S.worst(d, sig, **kw)
        if len(tr):
            t = d["t"][tr[:, 1].astype(int)]; tr = tr[t < S.SPLIT]
            T += [(s, int(d["t"][int(a[1])] // 86400000), a[4]) for a in tr]
    if not T: print(f"{name:58s} нет сделок"); return
    r = np.array([x[2] for x in T]); day = np.array([x[1] for x in T]); sy = [x[0] for x in T]
    yr = (day * 86400 // 31557600 + 1970).astype(int)
    dsum = {}
    for dd, x in zip(day, r): dsum[dd] = dsum.get(dd, 0) + np.log1p(x)
    top = sorted(dsum.values(), reverse=True)[:10]
    tot = np.log1p(r).sum(); ex = tot - sum(top)
    by_y = " ".join(f"{y}:{np.log1p(r[yr == y]).sum():+.2f}" for y in range(2020, 2024))
    cs = {}
    for c, x in zip(sy, r): cs[c] = cs.get(c, 0) + np.log1p(x)
    pos = sum(v > 0 for v in cs.values())
    g = r[r > 0].sum(); b = -r[r < 0].sum()
    print(f"{name:58s} n {len(r):5d} Σ {tot:+6.2f} ср {r.mean() * 1e4:+6.1f} б.п. + {np.mean(r > 0):.0%} PF {g / max(b, 1e-9):.2f} | без 10 дн {ex:+6.2f} | {by_y} | монет + {pos}/{len(cs)}")


def crash(k, Z, regime=None):
    def mk(d):
        r1 = S.lr(d); sig = S.roll_std(r1, 3 * 288); z = S.ret_k(d, k) / (sig * np.sqrt(k)); c = z < -Z
        if regime is not None:
            s200, _ = S.daily_regime(d); c &= (s200 > 1) if regime == "up" else (s200 < 1)
        return first(c).astype(float)
    return mk


def crash_rev(k, Z, conf):
    """отложенный вход: после обвала ждём, пока цена поднимется от минимума обвала на conf·σ√k (в течение 4 ч)"""
    def mk(d):
        r1 = S.lr(d); sig = S.roll_std(r1, 3 * 288); z = S.ret_k(d, k) / (sig * np.sqrt(k)); e = np.nonzero(first(z < -Z))[0]
        out = np.zeros(len(z)); lo = d["l"]; c = d["c"]
        for i in e:
            m = lo[i]; thr = conf * sig[i] * np.sqrt(k)
            for j in range(i + 1, min(i + 48, len(c))):
                m = min(m, lo[j])
                if np.log(c[j] / m) > thr: out[j] = 1; break
        return out
    return mk


if __name__ == "__main__":
    print("Разработка 2020–2023, 11 монет, лонг после обвала; худший из задержек 0/1; издержки тейкера; Σ — сумма лог-доходов сделок (1 сделка = вся ставка)")
    for k, kn in ((12, "1ч"), (24, "2ч"), (48, "4ч")):
        for Z in (4, 5, 6):
            for H, hn in ((12, "1ч"), (48, "4ч"), (144, "12ч"), (288, "24ч")):
                run(f"обвал {kn} z<−{Z}, выход {hn}", crash(k, Z), hold=H)
    print("\n--- режим (дневная SMA200 монеты) ---")
    for k, kn in ((12, "1ч"), (24, "2ч"), (48, "4ч")):
        for reg in ("up", "down"):
            run(f"обвал {kn} z<−5, выход 4ч, {'выше' if reg == 'up' else 'ниже'} SMA200", crash(k, 5, reg), hold=48)
    print("\n--- стопы (обвал 2ч z<−5, выход 12ч) ---")
    for sl in (0.02, 0.04, 0.08):
        run(f"стоп −{sl:.0%}", crash(24, 5), hold=144, sl=sl)
    print("\n--- отложенный вход (после разворота) ---")
    for k, kn in ((24, "2ч"), (48, "4ч")):
        for conf in (0.5, 1.0, 2.0):
            run(f"обвал {kn} z<−5, вход после отскока {conf}σ, выход 12ч", crash_rev(k, 5, conf), hold=144)
