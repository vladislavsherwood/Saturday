"""c35 круг 2: основная форма М на исправленных данных, одним счётом; от c29 к М по шагам; ликвидации, стоп, ADL, задержка. Запуск: python3 c35_r2.py"""
import time

import numpy as np

import c35_lib as E

if __name__ == "__main__":
    lg = E.Log("r2"); lg(f"монет в счёте {E.K}, не монет исключено по выходным {len(E.WEEKEND)}; мест отбора без единой выплаты фандинга за сутки: {np.mean([(E.FR[i, E.uni(i)] == 0).mean() for i in range(E.A_, E.ND)]):.2%}")
    t0 = time.time(); TG, has = E.targets(); O = lambda **k: E.sim(TG, has, **k)
    b = O(); print(time.time() - t0); c29 = np.full_like(E.COST, .00095)
    lg("c29-издержки, закрытия дня        ", E.line(O(mode=0, cost=c29, delist=0.)))
    lg("то же, фандинг по цене закрытия   ", E.line(O(mode=0, cost=c29, delist=0., fe=E.FR)))
    lg("+ издержки по обороту             ", E.line(O(mode=0, delist=0.)))
    lg("М: общая маржа                    ", E.line(b)); m2 = O(mode=2); lg("М: изолированная 1×               ", E.line(m2), "ликвидаций", m2["nl"])
    lg(f"  общая маржа: разорение {b['ruin']}, худшая точка внутри дня {np.nanmin(b['low']) - 1:+.1%}, худший день {np.nanmin(b['r']):+.1%}; оборот {np.nansum(b['to'][E.A_:]) / (E.ND - E.A_) * 365:.0f} счётов в год, издержки {b['dec'][E.A_:, 4].sum() / (E.ND - E.A_) * 365:+.1%} в год, сумма позиций {b['gross'][E.A_:].mean():.2f}")
    for lag in (-1, 1, 2, 3): lg(f"М, сделка со сдвигом {lag:+d} дн            ", E.line(O(lag=lag)))
    for s in (.3, .5, 1.): x = O(stop=s); lg(f"М + стоп на шорт +{s:.0%}               ", E.line(x), "стопов", x["ns"])
    for a in (.3, .5): lg(f"М + ADL: прибыль шорта за день ≤ {a:.0%}   ", E.line(O(adl=a)))
    lg("М, издержки ×2                    ", E.line(O(cost=E.COST * 2))); lg("М, без фандинга                   ", E.line(O(fe=np.zeros_like(E.FE))))
    d = b["dec"]; lg("\nразложение М, сумма дневных долей счёта за год: лонг цена / шорт цена / фандинг лонг / фандинг шорт / издержки")
    for y in E.YRS: m = (E.YEAR == y) & (np.arange(E.ND) >= E.A_); lg(y, " ".join(f"{x:+.3f}" for x in d[m][:, :5].sum(0)), f"итог {d[m].sum():+.3f}")
    for nm, a, z in (("подбор", E.A_, E.T_), ("проверка", E.T_, E.ND)): lg(nm, " ".join(f"{x:+.3f}" for x in d[a:z, :5].sum(0) / (z - a) * 365), "в год")
    np.savez(E.SP + "m.npz", **{k: v for k, v in b.items()})
