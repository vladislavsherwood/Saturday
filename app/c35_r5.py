"""c35 круг 5: Hyperliquid с листингом на дату; фандинг Binance и HL. Запуск: python3 c35_r5.py"""
import os

import numpy as np

import c35_hlmap as HM
import c35_lib as E

if __name__ == "__main__":
    lg = E.Log("r5"); S = E.score(); a = E.T_
    def go(nm, fe=None, cost=None, TGk=None, **k):
        TG, has = E.targets(S=S, listed=HM.LIST, **(TGk or {})); o = E.sim(TG, has, fe=fe, cost=cost, **k); s = E.st(o["r"], E.di("2023-07-01"), low=o["low"]); lg(f"{nm:44s} с 07.2023 {s['g']:+.1%} −{s['dd']:.0%} |", E.line(o)); return o, TG
    TB0, h0 = E.targets(S=S); sk = []
    for z in range(40): m = np.random.default_rng(z).random(TB0.shape) > .25; o = E.sim(TB0 * m, h0, mode=2); sk.append((E.st(o["r"])["g"], E.st(o["r"], a)["g"]))
    lg("М на Binance, 25% позиций не открылись (40 раз), весь срок / проверка: середина " + " / ".join(f"{x:+.1%}" for x in np.median(sk, 0)) + ", худший " + " / ".join(f"{x:+.1%}" for x in np.min(sk, 0)))
    b, TG = go("HL-листинг, фандинг Binance"); go("  на день позже", lag=1); go("  изолированная 1×", mode=2); go("  без фандинга", fe=np.zeros_like(E.FE))
    lg("разложение проверки в год: " + " ".join(f"{x:+.3f}" for x in b["dec"][a:, :5].sum(0) / (E.ND - a) * 365))
    q = np.sort(np.where(TG[a:] != 0, HM.OKV[a:], np.nan).ravel()); q = q[np.isfinite(q)]; lg("оборот HL монет в отборе, млн $/сутки: 10/25/50/75% " + " ".join(f"{np.quantile(q, p) / 1e6:.1f}" for p in (.1, .25, .5, .75)))
    CH = .00045 + np.select([HM.OKV > 5e8, HM.OKV > 5e7, HM.OKV > 5e6, HM.OKV > 1e6], [3e-4, 5e-4, 10e-4, 20e-4], 40e-4); go("  издержки по обороту HL", cost=CH)
    OV = HM.LIST & (HM.OKV > 1e6); L0 = HM.LIST; HM.LIST = OV; go("  только оборот HL > 1 млн $", cost=CH); HM.LIST = L0
    if os.path.exists(E.SP + "hl_fund.json"):
        FEH, FH, have = HM.fund(); W = np.abs(TG[:-1]).copy(); n = (W > 0) & HM.LIST[1:]; lg(f"фандинг HL есть для {have[1:][n].mean():.1%} позиций (с 07.2023 — {have[E.di('2023-07-01') + 1:][n[E.di('2023-07-01'):]].mean():.1%})")
        FM = np.where(have, FEH, E.FE); o, _ = go("HL-листинг, фандинг HL", fe=FM); lg("разложение проверки в год: " + " ".join(f"{x:+.3f}" for x in o["dec"][a:, :5].sum(0) / (E.ND - a) * 365)); go("  + издержки HL", fe=FM, cost=CH); go("  + издержки по стакану сейчас (комиссия + 2 б.п.)", fe=FM, cost=np.full_like(CH, 6.5e-4)); go("  + издержки HL, на день позже", fe=FM, cost=CH, lag=1); go("  + издержки HL, изолированная", fe=FM, cost=CH, mode=2)
        for k, t in (("20 монет 4+4", dict(n=20, m=4)), ("50 монет 10+10", dict(n=50, m=10)), ("по 4", dict(m=4)), ("по 10", dict(m=10))): go("  + издержки HL, " + k, fe=FM, cost=CH, TGk=t)
        c = o["con"][a:].sum(0); d = [E.SY[j] for j in np.argsort(-c)[:5]]; lg("пять лучших: " + ", ".join(f"{E.SY[j][:-4]} {c[j]:+.2f}" for j in np.argsort(-c)[:5])); go("  + издержки HL, без них", fe=FM, cost=CH, TGk=dict(drops=tuple(d)))
        g = have & (E.FR != 0) & (np.arange(E.ND)[:, None] >= a); lg(f"фандинг HL к Binance, монето-дней {g.sum()}: корреляция {np.corrcoef(FH[g], E.FR[g])[0, 1]:+.2f}; в дни Binance ≤ −1%: Binance {E.FR[g & (E.FR <= -.01)].mean():+.2%}, HL {FH[g & (E.FR <= -.01)].mean():+.2%} (n {(g & (E.FR <= -.01)).sum()})")
