"""Круг 1: событийный разбор на коротких графиках (только разработка: 2020–2023, монеты DEV).
Для каждого семейства событий — средняя доходность ПОСЛЕ события (вход по открытию следующей свечи) на горизонтах 30 мин … 24 ч,
к безусловной доходности того же горизонта, и «в сделке» после издержек (тейкер туда-обратно + проскальзывание).
События: первая свеча, где условие стало истинным (без повторов подряд), и не чаще раза в 12 свечей.
Запуск: python3 st5_ev.py [tf=5] > лог"""
import sys

import numpy as np

import st5_lib as S

TF = int(sys.argv[1]) if len(sys.argv) > 1 else 5
B = 60 // TF                                   # свечей в часе
HZ = [("30м", max(1, B // 2)), ("1ч", B), ("4ч", 4 * B), ("12ч", 12 * B), ("24ч", 24 * B)]


def events(cond, gap):
    cond = np.nan_to_num(cond, nan=0).astype(bool); e = np.zeros(len(cond), bool); last = -10 ** 9
    on = np.nonzero(cond & ~np.r_[False, cond[:-1]])[0]
    for i in on:
        if i - last >= gap: e[i] = True; last = i
    return e


def fwd(d, h):
    o = d["o"]; n = len(o); r = np.full(n, np.nan); r[:n - 1 - h] = np.log(o[1 + h:n] / o[1:n - h]); return r


def main():
    acc = {}
    for s in S.DEV:
        d = S.load(s, TF); dev = d["t"] < S.SPLIT; r1 = S.lr(d)
        sig = S.roll_std(r1, 3 * 24 * B)                       # σ свечи за 3 дня
        F = {nm: fwd(d, h) for nm, h in HZ}
        cost = 2 * S.TAKER + 2 * S.slip(s)
        fam = {}
        for k, kn in ((B // 2, "30м"), (B, "1ч"), (2 * B, "2ч"), (4 * B, "4ч")):
            z = S.ret_k(d, k) / (sig * np.sqrt(k))
            vr = S.vol_ratio(d, k, 7 * 24 * B)
            ss = S.sell_share(d, k)
            for zt in (3, 4, 5, 6):
                fam[f"обвал {kn} z<−{zt}"] = z < -zt
                fam[f"рост {kn} z>{zt}"] = z > zt
            fam[f"обвал {kn} z<−4 и объём>3"] = (z < -4) & (vr > 3)
            fam[f"обвал {kn} z<−4 и продажи тейкера>0,6"] = (z < -4) & (ss > 0.6)
            fam[f"рост {kn} z>4 и объём>3"] = (z > 4) & (vr > 3)
        s200, dd = S.daily_regime(d)
        for nm in list(fam):
            if nm.startswith("обвал") and "z<−4" in nm and "и" not in nm:
                fam[nm + " | ниже SMA200"] = fam[nm] & (s200 < 1)
                fam[nm + " | выше SMA200"] = fam[nm] & (s200 > 1)
        for nm, cnd in fam.items():
            e = events(cnd & dev, 12)
            a = acc.setdefault(nm, {"n": 0, **{h: [] for h, _ in HZ}, "cost": []})
            a["n"] += int(e.sum())
            for h, _ in HZ:
                a[h].append(F[h][e]); a["cost"].append(np.full(int(e.sum()), cost)) if h == "30м" else None
        for h, _ in HZ:
            a = acc.setdefault("безусловно", {"n": 0, **{x: [] for x, _ in HZ}, "cost": []})
            a[h].append(F[h][dev & np.isfinite(F[h])][::B])
    print(f"ТФ {TF} мин; разработка 2020–2023, монеты {len(S.DEV)}; доходность — средний лог ×10⁴ (б.п.); «сделка» = в сторону отскока после издержек тейкера")
    print(f"{'событие':52s} {'n':>6s} " + " ".join(f"{h:>8s}" for h, _ in HZ) + "   лучшая сделка (б.п., доля +)")
    for nm, a in acc.items():
        row = []; best = None
        for h, _ in HZ:
            x = np.concatenate(a[h]) if a[h] else np.array([]); x = x[np.isfinite(x)]
            m = x.mean() * 1e4 if len(x) else np.nan; row.append(m)
            if nm != "безусловно" and len(x) > 30:
                side = 1 if nm.startswith("обвал") else -1
                tr = side * x * 1e4 - (np.concatenate(a["cost"]).mean() * 1e4 if a["cost"] else 12)
                cand = (tr.mean(), h, (tr > 0).mean(), side)
                if best is None or cand[0] > best[0]: best = cand
        b = f"   {best[0]:+6.1f} на {best[1]} ({best[2]:.0%}) {'лонг' if best[3] > 0 else 'шорт'}" if best else ""
        print(f"{nm:52s} {a['n']:6d} " + " ".join(f"{m:+8.1f}" for m in row) + b)


if __name__ == "__main__":
    main()
