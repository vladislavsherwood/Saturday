"""c35 круг 1: воспроизведение С из c29 её же кодом и данными; какой вклад дают ошибки данных (торговля снятыми монетами, экстраполяция фандинга декабря). Запуск: python3 c35_r1.py"""
import numpy as np

import c29_lib as L
import c29_xs as X

SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c35/"
_f = open(SP + "r1.txt", "w")


def lg(*a): t = " ".join(map(str, a)); print(t, flush=True); _f.write(t + "\n"); _f.flush()


def av(D): D = np.array(D); return np.where(np.all(np.isfinite(D), 0), np.mean(D, 0), np.nan)


def row(nm, s):
    a, b = L.own(s), L.own(s, "2024-01-01"); lg(f"{nm:44s} весь срок {a['cagr']:+.1%} −{a['mdd']:.0%} | с 2024 {b['cagr']:+.1%} −{b['mdd']:.0%} | годы " + " ".join(f"{x:+.2f}" for x in L.syears(s)))


def seven(lag=0, **k): return av([X.run(dow=d, lag=lag, **k) for d in range(7)])


if __name__ == "__main__":
    row("воскресенье, лучший из двух сдвигов (как c29)", min((X.run(), X.run(lag=1)), key=lambda v: np.nansum(np.log1p(v))))
    row("воскресенье, сдвиг 0", X.run()); row("воскресенье, сдвиг 1", X.run(lag=1))
    row("7 дней, худший сдвиг по дню (как c29)", av([min((X.run(dow=d), X.run(dow=d, lag=1)), key=lambda v: np.nansum(np.log1p(v))) for d in range(7)]))
    row("7 дней, сдвиг 0", seven()); row("7 дней, сдвиг 1", seven(1))
    row("7 дней, без фандинга", seven(F=np.zeros_like(X.FM)))
    F = X.FM.copy(); F[-21:] = 0; row("7 дней, без фандинга в декабре", seven(F=F))
    live = X.LIVE.copy(); X.LIVE = X.LIVE & (X.Q > 0); row("7 дней, без торговли снятыми монетами", seven()); X.LIVE = live
