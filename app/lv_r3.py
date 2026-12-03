"""LV круг 3: стоп раньше ликвидации — портфель SX-A (LC1 + WL) с защитным стопом, номинал сделки nf × счёт, K позиций; кросс и изолированная.
Запуск: python3 lv_r3.py"""
import itertools

import lv_lib as V
import lv_r1 as R1

STOPS = (0.0, 0.08, 0.12, 0.15, 0.2, 0.25)
NF = (0.2, 0.3, 0.5, 0.75, 1.0, 1.5)
KS = (2, 3, 5, 8)


def iso_L(stop):
    """плечо изолированной позиции, при котором ликвидация (альт mmr 5%) дальше стопа с запасом 1 п.п.: 1/L ≥ stop + mmr + 0.01"""
    return max(1, int(1 / (stop + 0.06))) if stop else 1


if __name__ == "__main__":
    data = {pn: (V.cat(*R1.legs(V.PERIODS[pn])), V.PERIODS[pn]) for pn in ("DEV2", "OLD")}
    ok_rows = []
    for cross in (1, 0):
        print(f"\n=== {'КРОСС (плечо монеты, маржа не ограничивает)' if cross else 'ИЗОЛИРОВАННАЯ (плечо = ликвидация дальше стопа)'} ===")
        for st, K in itertools.product(STOPS, KS):
            L = None if cross else iso_L(st)
            row = []
            for nf in NF:
                o = {pn: V.port(R, p, nf=nf, L=L, cap=50, K=K, cross=cross, stop=st) for pn, (R, p) in data.items()}
                o1 = {pn: V.port(R, p, nf=nf, L=L, cap=50, K=K, cross=cross, stop=st, stop_slip=0.01) for pn, (R, p) in data.items()}
                a, b = o["DEV2"], o["OLD"]
                ok = all((not x["ruined"]) and x["mdd"] <= 0.5 for x in list(o.values()) + list(o1.values()))
                cg = lambda x: "разор" if x["ruined"] else f"{x['cagr']:+.0%}"  # noqa: E731
                row.append(f"n{nf}:{cg(a)}/{cg(b)} −{a['mdd']:.0%}/−{b['mdd']:.0%}{'*' if ok else ' '}")
                if ok: ok_rows.append((min(a["cagr"], b["cagr"]), cross, st, K, nf, L, a, b, o1))
            print(f"стоп {st:.0%} K {K} {'' if cross else f'L {L}×'} | " + " | ".join(row))
    print("\n=== лучшие допустимые (min годового DEV2/OLD; * — ещё и при проскальзывании стопа +1%) ===")
    for sc, cross, st, K, nf, L, a, b, o1 in sorted(ok_rows, key=lambda x: -x[0])[:30]:
        print(f"{'кросс' if cross else f'изол {L}×'} стоп {st:.0%} K {K} номинал сделки {nf}: DEV2 {a['cagr']:+.0%} −{a['mdd']:.0%} стопов {a['nstop']} ликв {a['nliq']} | "
              f"OLD {b['cagr']:+.0%} −{b['mdd']:.0%} стопов {b['nstop']} | при +1% на стоп DEV2 {o1['DEV2']['cagr']:+.0%} OLD {o1['OLD']['cagr']:+.0%}")
