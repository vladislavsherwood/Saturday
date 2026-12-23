"""c34: собирает c34_msim.py из c11_msim.py (потолок на монету последним действием дня). Запуск один раз: python3 c34_mkmsim.py"""
import re
s = open("c11_msim.py").read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a); s = s.replace(a, b)
i = s.index('import numpy as np'); s = '''"""c34: копия c11_msim.sim6w + потолок на монету (research/c34_journal.md). Собрано c34_mkmsim.py; руками не править.
CAPL > 0 — потолок (доля), 0 — выключен (тогда счёт ровно как c11_msim); CAPEV — продавать лишнее раз в CAPEV дней (DAYN % CAPEV == 0), отмена сегодняшней покупки — каждый день;
CAPM: 0 — проданное сначала гасит свою долю займа монеты, дальше идут только свои деньги; 1 — заём переезжает вместе с монетой; CAPFEE — издержки потолка.
Предел = max(CAPL, 1 / число живых монет) от стоимости (все монеты + max(0, резервы) + остаток); шорт не участвует. Проверка ликвидации — до потолка и после.
REC — (n, 5): доля главной монеты, стоимость монет, свободные деньги, долг, номер главной монеты (после потолка); пустой — не писать.
Возврат: как sim6w + (заявок продажи потолка, отдельных заявок покупки, продано / вложено)."""
''' + s[i:]
rep("def sim6w(", "def sim_cap(")
rep("SK, SF, WPH, WFM):", "SK, SF, WPH, WFM, CAPL, CAPEV, CAPM, CAPFEE, REC):")
rep("    for t in range(s0, n):\n        tot = 0.0\n", "    bv = np.zeros(K); bo = np.zeros(K); bd = np.zeros(K); ncs = 0; ncb = 0; csd = 0.0; room = np.zeros(K); exo = np.zeros(K); exd = np.zeros(K)\n    for t in range(s0, n):\n        for k in range(K):\n            bv[k] = 0.0; bo[k] = 0.0; bd[k] = 0.0\n        tot = 0.0\n")
rep("                            u[k] += (v + b) * (1 - fe) / p\n", "                            u[k] += (v + b) * (1 - fe) / p; bv[k] = (v + b) * (1 - fe); bo[k] = v; bd[k] = b\n")
# проверка: до потолка (cp = 0) и после (cp = 1)
a, b = s.index("        R = shc\n        for k in range(K):\n            R += r[k]\n        # wk: WST = 2"), s.index("    fin = side + shc\n")
chk = s[a:b]
cap = '''            if cp == 1:   # потолок
                TR = 0.0; SV = 0.0; nlive = 0
                for k in range(K):
                    TR += r[k]
                    if not np.isnan(C[t, k]):
                        nlive += 1; SV += u[k] * C[t, k]
                V = side + max(TR, 0.0) + SV; lim = max(CAPL, 1.0 / max(nlive, 1)); trim = DAYN[t] % CAPEV == 0
                pot = 0.0; pdb = 0.0; wn = 0
                for k in range(K):
                    room[k] = -1.0; exo[k] = 0.0; exd[k] = 0.0; p = C[t, k]
                    if np.isnan(p):
                        continue
                    E = u[k] * p - lim * V
                    if E <= 1e-9:
                        room[k] = -E; wn += 1; continue
                    a = min(E, bv[k])
                    if a > 0:   # отмена сегодняшней покупки: свои деньги обратно, заём меньше
                        z = a / bv[k]; u[k] -= a / p; debt[k] -= bd[k] * z; exo[k] += bo[k] * z
                        if CAPM == 1:
                            exd[k] += bd[k] * z
                    E -= a
                    if E > 1e-9 and trim and u[k] > 0:
                        y = min(E, u[k] * p)
                        if MINO > 0:
                            stp = 0.01 * MK[k]; y = np.floor(y / p / stp) * stp * p
                        if y > 0:
                            fr = min(1.0, y / (u[k] * p)); dd = fr * debt[k]; u[k] *= 1 - fr; debt[k] -= dd; own = y * (1 - CAPFEE) - dd; ncs += 1; csd += y
                            for q in range(NL):
                                wlu[k, q] *= 1 - fr
                            if own < 0:
                                r[k] += own; own = 0.0
                            elif CAPM == 1:
                                exd[k] += dd
                            exo[k] += own
                    if PERP[k]:
                        pu[k] = u[k]
                    pot += exo[k]; pdb += exd[k]
                if pot > 0:
                    left = pot; g = (pot + pdb) / pot   # g — сколько стоимости на 1 свой $
                    if wn > 0:
                        for k in range(K):
                            if room[k] < 0:
                                continue
                            a = min(room[k], pot * g / wn)
                            if MINO > 0 and a < MK[k] * max(5.0, 0.01 * C[t, k]):
                                continue
                            if a > 0:
                                u[k] += a * (1 - CAPFEE) / C[t, k]; left -= a / g; debt[k] += a * (1 - 1 / g)
                                if PERP[k]:
                                    pu[k] = u[k]
                                if bv[k] <= 0:
                                    ncb += 1
                    if left > 1e-9:
                        for k in range(K):
                            if exo[k] > 0:
                                r[k] += left * exo[k] / pot
                    # непереехавший заём (CAPM = 1) просто погашен: деньги под него не занимали
'''
rec = '''        if REC.shape[0] > 0:
            TR = side + shc; SV = 0.0; DB = 0.0; mx = 0.0; im = -1
            for k in range(K):
                TR += r[k]; DB += debt[k]
                if not np.isnan(C[t, k]):
                    x = u[k] * C[t, k]; SV += x; DB += su[k] * C[t, k]
                    if x > mx:
                        mx = x; im = k
            REC[t, 0] = mx / SV if SV > 0 else 0.0; REC[t, 1] = SV; REC[t, 2] = max(TR, 0.0); REC[t, 3] = DB + max(-TR, 0.0); REC[t, 4] = im
'''
s = s[:a] + "        for cp in range(2 if CAPL > 0 else 1):\n" + cap + "".join(("    " + l if l.strip() else l) for l in chk.splitlines(True)) + rec + s[b:]
rep("wsp / inv, wcnt", "wsp / inv, wcnt, ncs, ncb, csd / inv")
open("c34_msim.py", "w").write(s); print("ok", len(s))
