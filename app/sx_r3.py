"""SX круг 3: покупка каскада ликвидаций по рынку (цена падает и открытый интерес резко сокращается) — сигнал из событийного разбора st5_ev2.
LC1: обвал 1ч z<−3 и OI за 1ч < −X; LC2: обвал 2ч z<−4 и OI за 4ч < −X. Выход: по времени / тейк / стоп 15%. Подбор DEV2, устойчивость 2022–23 (метрики с 2021-12).
Запуск: python3 sx_r3.py"""
import numpy as np

import st5_ev2 as E
import st5_lib as S
import sx_lib as X
import sx_r1 as R

P23 = (1640995200000, S.OLD[1])


def LC(kind, x, H, tp=0.0, sl=0.0):
    def mk(d):
        M = E.met(d)
        if M is None: return np.zeros(len(d["c"])), {"hold": H}
        if kind == 1: c = (S.zret(d, 12) < -3) & (E.chg(M["oi"], 12) < -x)
        else: c = (S.zret(d, 24) < -4) & (E.chg(M["oi"], 48) < -x)
        return S.first(c).astype(float), {"hold": H, "tp": tp, "sl": sl, "cool": 12}
    return mk


def go(nm, mk):
    for p, pn in ((S.DEV2, "DEV2"), (P23, "OLD")):
        X.summ(f"{nm} [{pn}]", X.trades(mk, p))


if __name__ == "__main__":
    for kind, xs in ((1, (0.03, 0.05, 0.08)), (2, (0.03, 0.05, 0.08))):
        for x in xs:
            for H in (48, 144, 288):
                for sl in (0.0, 0.15):
                    go(f"LC{kind} OI<−{x:.0%} выход {H // 12}ч стоп {f'{sl:.0%}' if sl else 'нет'}", LC(kind, x, H, 0.0, sl))
