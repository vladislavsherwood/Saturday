"""c35 круг 11: хвосты — худшие недели, скачки шорта внутри дня, удар +500% по самой большой позиции; что было бы без монет, которых нет на HL. Запуск: python3 c35_r11.py"""
import warnings

import numpy as np

import c35_hlmap as HM
import c35_lib as E
from c35_r4 import boot

warnings.filterwarnings("ignore")
if __name__ == "__main__":
    lg = E.Log("r11"); S = E.score(); TG, has = E.targets(S=S); o = E.sim(TG, has); r = np.nan_to_num(o["r"]); W = np.zeros((E.ND, E.K)); pos = np.zeros((7, E.K))
    for i in range(E.START, E.ND):
        W[i] = pos.sum(0); pos = pos * (1 + E.R[i]) / (1 + r[i]); pos[:, ~E.LIVE[i]] = 0; k = i - 1
        if has[k]: pos[k % 7] = TG[k] / 7
    w = [(np.prod(1 + r[i:i + 7]) - 1, E.DS[i]) for i in range(E.A_, E.ND - 6)]; w.sort(); out = []
    for v, d in w:
        if all(abs((np.datetime64(d) - np.datetime64(x)).astype(int)) > 7 for _, x in out): out.append((v, d))
        if len(out) == 5: break
    lg("худшие недели: " + ", ".join(f"{d} {v:+.1%}" for v, d in out))
    a = E.di(out[0][1]); c = o["con"][a:a + 7].sum(0); j = np.argsort(c)[:5]; lg("  худшая неделя по монетам: " + ", ".join(f"{E.SY[k][:-4]} {c[k]:+.3f} ({'шорт' if W[a:a + 7, k].sum() < 0 else 'лонг'}, цена {E.CF[a + 6, k] / E.CF[a - 1, k] - 1:+.0%})" for k in j))
    mx = E.HH.max(1); sh = W < -.002; T = np.arange(E.ND)[:, None]
    for nm, u, v in (("подбор", E.A_, E.T_), ("проверка", E.T_, E.ND)): m = sh & (T >= u) & (T < v); lg(f"{nm}: монето-дней в шорте {m.sum()}, внутри дня выше +30% {(m & (mx > 1.3)).sum()}, +50% {(m & (mx > 1.5)).sum()}, +100% {(m & (mx > 2)).sum()}, +200% {(m & (mx > 3)).sum()}; самая большая доля шорта в счёте {-(W * m).min():.1%}; удар +500% по ней: {(W * m).min() * 5:.0%} счёта")
    k = np.argwhere(sh & (mx > 2)); lg("скачки шорта > +100% внутри дня: " + ", ".join(f"{E.SY[b][:-4]} {E.DS[a]} макс +{mx[a, b] - 1:.0%} закр {E.R[a, b]:+.0%} доля {-W[a, b]:.1%}" for a, b in k))
    # комплементарная вселенная: монеты, которых на HL в тот день нет
    for nm, L_ in (("только монеты HL на дату", HM.LIST), ("только монеты вне HL на дату", ~HM.LIST)): x = E.sim(*E.targets(S=S, listed=L_), mode=2); z = boot(x["r"], E.T_, E.ND); lg(f"{nm:32s}", E.line(x), f"| бутстрэп проверки {np.quantile(z, .05):+.0%}…{np.quantile(z, .95):+.0%}, P(≤ 0) {np.mean(z <= 0):.0%}")
    N = 200; g = np.array([E.st(E.sim(*E.targets(S=S, listed=HM.LIST, rng=np.random.default_rng(k), volgrp=5), mode=2)["r"], E.T_)["g"] for k in range(N)]); m = E.st(E.sim(*E.targets(S=S, listed=HM.LIST), mode=2)["r"], E.T_)["g"]; lg(f"плацебо HL, проверка: середина {np.median(g):+.1%}, 95% {np.quantile(g, .95):+.1%}, настоящее {m:+.1%}, лучше {np.mean(g < m):.0%}")
    lg("задержка и полугодия М (изол.), лог: " + " ".join(f"{y}H{h}: {np.log1p(np.maximum(np.nan_to_num(E.sim(TG, has, mode=2)['r']) if 0 else r, -.99))[(E.YEAR == y) & (np.array([d.month > 6 for d in E.DAY]) == (h == 2)) & (np.arange(E.ND) >= E.A_)].sum():+.2f}" for y in E.YRS for h in (1, 2)))
