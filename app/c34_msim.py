"""c34: копия c11_msim.sim6w + потолок на монету (research/c34_journal.md). Собрано c34_mkmsim.py; руками не править.
CAPL > 0 — потолок (доля), 0 — выключен (тогда счёт ровно как c11_msim); CAPEV — продавать лишнее раз в CAPEV дней (DAYN % CAPEV == 0), отмена сегодняшней покупки — каждый день;
CAPM: 0 — проданное сначала гасит свою долю займа монеты, дальше идут только свои деньги; 1 — заём переезжает вместе с монетой; CAPFEE — издержки потолка.
Предел = max(CAPL, 1 / число живых монет) от стоимости (все монеты + max(0, резервы) + остаток); шорт не участвует. Проверка ликвидации — до потолка и после.
REC — (n, 5): доля главной монеты, стоимость монет, свободные деньги, долг, номер главной монеты (после потолка); пустой — не писать.
Возврат: как sim6w + (заявок продажи потолка, отдельных заявок покупки, продано / вложено)."""
import numpy as np
from numba import njit
from agent_margin import ML, UNIT


@njit(cache=True)
def sim_cap(C, LO, HI, ACT, GRP, SHW, LEVM, s0, LEV, stress, sh_rate, rate,
          WT, SPL, FEES, FEEP, PERP, FUND, MINO, MINB, hl, MM, MMSH, LD, XC, YLD, MK,
          WK, WF, WEV, DAYN, WAGE, WST, WFEE, WEXIT, WMIN, WGD, SK, SF, WPH, WFM, CAPL, CAPEV, CAPM, CAPFEE, REC):
    n, K = C.shape
    r = np.zeros(K); u = np.zeros(K); pu = np.zeros(K); debt = np.zeros(K); su = np.zeros(K); stg = np.zeros(K); dca = np.zeros(K); col = np.zeros(K)
    NS = 4
    QS = np.zeros((NS, K)); QV = np.zeros((NS, K)); QB = np.zeros((NS, K))
    inv = 0.0; nl = 0; side = 0.0; worst = 1e9; shpnl = 0.0; paid = 0.0; shc = 0.0; skipped = 0.0
    nw = WT.shape[0]
    # wk: состояние ловушки — окно заявок (день выставления), исполненные уровни, суммы заявок, опорная цена, лоты для выхода
    NL = WK.shape[0]
    NP = WPH.shape[0]
    wjj = np.full((NP, K), -10 ** 9); wdone = np.zeros((NP, K, max(NL, 1))); wamt = np.zeros((NP, K, max(NL, 1))); wref = np.zeros((NP, K))
    wlu = np.zeros((K, max(NL, 1))); wlr = np.zeros((K, max(NL, 1))); wld = np.zeros((K, max(NL, 1))); wsp = 0.0; wcnt = 0
    vsk = np.zeros(K); vuk = np.zeros(K)
    # wk, круг 6: фитильная продажа — окно, исполненные уровни, количество монет на уровень (доля позиции на момент выставления)
    NSK = SK.shape[0]; sjj = np.full(K, -10 ** 9); sref = np.zeros(K); sdone = np.zeros((K, max(NSK, 1))); sunits = np.zeros((K, max(NSK, 1)))
    bv = np.zeros(K); bo = np.zeros(K); bd = np.zeros(K); ncs = 0; ncb = 0; csd = 0.0; room = np.zeros(K); exo = np.zeros(K); exd = np.zeros(K)
    for t in range(s0, n):
        for k in range(K):
            bv[k] = 0.0; bo[k] = 0.0; bd[k] = 0.0
        tot = 0.0
        for k in range(K):
            tot += r[k]
        if shc < 0:
            fee = -shc * rate; paid += fee; shc -= fee
        if tot < 0:
            fee = -tot * rate; paid += fee; neg = 0.0
            for k in range(K):
                if r[k] < 0:
                    neg += r[k]
            for k in range(K):
                if r[k] < 0:
                    r[k] -= fee * r[k] / neg
        elif YLD > 0 and tot > 0:
            sp = 0.0
            for k in range(K):
                if r[k] > 0:
                    sp += r[k]
            for k in range(K):
                if r[k] > 0:
                    r[k] += tot * YLD * r[k] / sp
        slot = t % NS
        for k in range(K):
            p = C[t, k]
            if np.isnan(p):
                QS[slot, k] = 0.0; QV[slot, k] = 0.0; QB[slot, k] = 0.0
                continue
            inv += UNIT; before = r[k]; r[k] += UNIT
            if hl:
                if PERP[k]:
                    fnd = u[k] * p * FUND
                else:
                    fnd = pu[k] * p * FUND
                r[k] -= fnd; paid += fnd
            else:
                paid += debt[k] * rate; debt[k] *= 1 + rate
            if su[k] > 0:
                shc -= su[k] * p * sh_rate; shpnl -= su[k] * p * sh_rate
            if WEXIT > 0 and NL > 0:   # wk: лимит на продажу купленного на фитиле — возврат к опорной цене (со следующего дня)
                for q in range(NL):
                    if wlu[k, q] > 0 and wld[k, q] < t and HI[t, k] >= wlr[k, q]:
                        av_u = u[k] - pu[k] if (hl and not PERP[k]) else u[k]
                        uu = min(wlu[k, q], max(av_u, 0.0))
                        if uu > 0:
                            r[k] += uu * wlr[k, q] * (1 - WFEE); u[k] -= uu
                            if PERP[k]:
                                pu[k] = u[k]
                        wlu[k, q] = 0.0
            a = ACT[t - 1, k] if t > s0 else 1.0
            g = GRP[t - 1, k] if t > s0 else 0
            lm = LEVM[t - 1, k] if t > s0 else 1.0
            sp = SPL[g] > 0 and nw > 1
            # что исполнить сегодня: отложенные части + сегодняшняя доля
            qs = QS[slot, k]; qv = QV[slot, k]; qb = QB[slot, k]
            QS[slot, k] = 0.0; QV[slot, k] = 0.0; QB[slot, k] = 0.0
            fe = FEES[k]
            if PERP[k]:
                fe = FEEP[k]
            if a < 0:
                f = -a
                w0 = WT[0] if sp else 1.0
                if sp:
                    for j in range(1, nw):
                        QS[(t + j) % NS, k] += f * WT[j] * u[k]
                qs += f * w0 * u[k]
            extra = 0.0
            if a > 1:
                extra = (a - 1) * before
                if sp:
                    for j in range(1, nw):
                        x = extra * WT[j]
                        QV[(t + j) % NS, k] += x; QB[(t + j) % NS, k] += max(0.0, (LEV[g, k] - 1) * lm * x) * LD
                    extra *= WT[0]
            # продажа
            if qs > 0 and u[k] > 0:
                q = min(qs, u[k])
                if MINO > 0:   # продажа: шаг количества 0,01 монеты (в единицах симулятора — 0,01 × MK), округление вниз; меньше шага — не продаётся
                    stp = 0.01 * MK[k]
                    if q < u[k] * 0.999:
                        q = np.floor(q / stp) * stp
                if q > 0:
                    fr = q / u[k]
                    if hl and not PERP[k]:
                        spu = u[k] - pu[k]
                        r[k] += fr * (spu * p * (1 - FEES[k]) + pu[k] * p * (1 - FEEP[k]) - debt[k] + col[k]); col[k] *= 1 - fr
                    else:
                        r[k] += fr * (u[k] * p * (1 - fe) - debt[k])
                    u[k] *= 1 - fr; pu[k] *= 1 - fr; debt[k] *= 1 - fr
                    for q in range(NL):
                        wlu[k, q] *= 1 - fr
                else:
                    skipped += q * p
            # покупка
            if a >= 0:
                if a >= 1 or True:
                    dca[k] += UNIT if a >= 0 else 0.0
                want = dca[k] + extra + qv
                bwant = max(0.0, (LEV[g, k] - 1) * lm) * (dca[k] + extra) + qb
                mn = MK[k] * max(5.0, 0.01 * p) if MINO > 0 else 0.0   # Bybit перп: открытие от max($5, 0,01 монеты); MK — единиц симулятора на $1 пользователя
                if want >= mn:
                    v = min(r[k], want)
                    if v > 0 and v >= mn:
                        b = bwant * v / want
                        r[k] -= v
                        if hl and not PERP[k]:
                            x = min(v, b * XC)
                            u[k] += (v - x) * (1 - FEES[k]) / p + (b + x) * (1 - FEEP[k]) / p; pu[k] += (b + x) * (1 - FEEP[k]) / p
                            col[k] += x; debt[k] += x
                        else:
                            u[k] += (v + b) * (1 - fe) / p; bv[k] = (v + b) * (1 - fe); bo[k] = v; bd[k] = b
                            if PERP[k]:
                                pu[k] = u[k]
                        debt[k] += b
                    dca[k] = 0.0
            else:
                if qv > 0:   # в день продажи отложенная покупка пропадает (сигналы противоположны)
                    pass
            # wk: «ловушка для фитилей» — лимитные покупки из своего резерва монеты (без плеча) ниже опорной цены; исполнение по минимуму дня
            # (в стресс-тесте WST = 1 — по минимуму со стрессом, т. е. фитили глубже и заявок исполняется больше); WGD — не тратить, пока по монете есть заём (debt)
            if NL > 0 and t > s0 and t > WAGE[k] and not (WGD > 0 and debt[k] > 0):
              for ph in range(NP):
                tj = t - 1
                if WEV > 1:
                    tj = tj - ((DAYN[tj] + WPH[ph]) % WEV)
                if tj != wjj[ph, k]:
                    wjj[ph, k] = tj; rf = C[tj, k] if tj >= 0 else np.nan
                    if np.isnan(rf):
                        rf = C[t - 1, k]
                    wref[ph, k] = rf; carry = 0.0
                    for q in range(NL):
                        wdone[ph, k, q] = 0.0; x = WFM[ph, q] * max(before, 0.0) + carry; lim = rf * (1 - WK[q])
                        mn = MK[k] * max(5.0, 0.01 * lim) if (MINO > 0 and WMIN > 0) else 0.0
                        if x < mn:
                            wamt[ph, k, q] = 0.0; carry = x
                        else:
                            wamt[ph, k, q] = x; carry = 0.0
                lo_w = LO[t, k] * (stress if WST == 1 else 1.0)
                for q in range(NL):
                    if wdone[ph, k, q] > 0 or wamt[ph, k, q] <= 0:
                        continue
                    lim = wref[ph, k] * (1 - WK[q])
                    if lo_w <= lim and lim > 0:
                        v = min(wamt[ph, k, q], max(r[k], 0.0))
                        if v > 0:
                            r[k] -= v; dq = v * (1 - WFEE) / lim; u[k] += dq
                            if PERP[k]:
                                pu[k] = u[k]
                            wdone[ph, k, q] = 1.0; wsp += v; wcnt += 1
                            if WEXIT > 0 and ph == 0:
                                wlu[k, q] += dq; wlr[k, q] = wref[ph, k]; wld[k, q] = t
            # wk, круг 6: фитильная продажа — лимитки выше опорной цены (то же окно обновления); продажа по лимиту, если максимум дня ≥ лимита;
            # как продажа правила: доля позиции, заём по монете гасится пропорционально; на перпах — шаг 0,01 монеты (MINO > 0), без минимума $5
            if NSK > 0 and t > s0 and t > WAGE[k] and u[k] > 0:
                tj = t - 1
                if WEV > 1:
                    tj = tj - (DAYN[tj] % WEV)
                if tj != sjj[k]:
                    sjj[k] = tj; rf = C[tj, k] if tj >= 0 else np.nan
                    if np.isnan(rf):
                        rf = C[t - 1, k]
                    sref[k] = rf
                    for q in range(NSK):
                        sdone[k, q] = 0.0; sunits[k, q] = SF[q] * u[k]
                for q in range(NSK):
                    if sdone[k, q] > 0 or u[k] <= 0:
                        continue
                    lim = sref[k] * (1 + SK[q])
                    if HI[t, k] >= lim and lim > 0:
                        qu = min(sunits[k, q], u[k])
                        if MINO > 0 and qu < u[k] * 0.999:
                            stp = 0.01 * MK[k]; qu = np.floor(qu / stp) * stp
                        sdone[k, q] = 1.0
                        if qu > 0:
                            fr = qu / u[k]
                            if hl and not PERP[k]:
                                spu = u[k] - pu[k]
                                r[k] += fr * (spu * lim * (1 - FEES[k]) + pu[k] * lim * (1 - FEEP[k]) - debt[k] + col[k]); col[k] *= 1 - fr
                            else:
                                r[k] += fr * (u[k] * lim * (1 - fe) - debt[k])
                            u[k] *= 1 - fr; pu[k] *= 1 - fr; debt[k] *= 1 - fr
                            for q2 in range(NL):
                                wlu[k, q2] *= 1 - fr
            if t > s0:
                want = SHW[t - 1, k]
                if want > stg[k] + 1e-12:
                    eq = side + shc
                    for j in range(K):
                        eq += r[j] - debt[j] + col[j]
                        if not np.isnan(C[t, j]):
                            eq += u[j] * C[t, j] - su[j] * C[t, j]
                    q = (want - stg[k]) * max(eq, 0.0) / p
                    su[k] += q; shpnl -= q * p * FEEP[k]; shc += q * p * (1 - FEEP[k]); stg[k] = want
                elif want == 0 and su[k] > 0:
                    shc -= su[k] * p * (1 + FEEP[k]); shpnl -= su[k] * p * FEEP[k]; su[k] = 0.0; stg[k] = 0.0
        for cp in range(2 if CAPL > 0 else 1):
            if cp == 1:   # потолок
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
            R = shc
            for k in range(K):
                R += r[k]
            # wk: WST = 2 — проверка «в худший момент»: все ещё не исполненные заявки окна, до которых достал бы минимум со стрессом,
            # считаются исполненными прямо перед проверкой (резерв потрачен, монеты по минимуму со стрессом), в состояние это не переносится
            VS = 0.0
            for k in range(K):
                vsk[k] = 0.0; vuk[k] = 0.0
                if WST != 2 or NL == 0 or np.isnan(C[t, k]) or t <= WAGE[k] or (WGD > 0 and debt[k] > 0):
                    continue
                rr = max(r[k], 0.0); los = LO[t, k] * stress
                for ph in range(NP):
                    if wjj[ph, k] < -10 ** 8:
                        continue
                    for q in range(NL):
                        if wdone[ph, k, q] > 0 or wamt[ph, k, q] <= 0:
                            continue
                        lim = wref[ph, k] * (1 - WK[q])
                        if los <= lim and lim > 0:
                            v = min(wamt[ph, k, q], rr); rr -= v; vsk[k] += v; vuk[k] += v * (1 - WFEE) / lim
                VS += vsk[k]
            if hl == 2:
                av = R - VS; mm = 0.0
                for k in range(K):
                    if not np.isnan(C[t, k]):
                        lo = LO[t, k] * stress; hi = HI[t, k] * (2.0 - stress)
                        if PERP[k]:
                            av += (u[k] + vuk[k]) * lo; mm += MM[k] * (u[k] + vuk[k]) * lo
                        else:
                            av += pu[k] * lo; mm += MM[k] * pu[k] * lo
                        av -= su[k] * hi; mm += MMSH * su[k] * hi
                    av -= debt[k]; av += col[k]
                if mm > 0:
                    lv = av / mm
                    if lv < worst:
                        worst = lv
                    if av <= mm:
                        nl += 1
                        for k in range(K):     # перпы закрыты, USDC = остаток залога; спот остаётся
                            if PERP[k]:
                                u[k] = 0.0
                            else:
                                u[k] -= pu[k]
                            pu[k] = 0.0; debt[k] = 0.0; su[k] = 0.0; stg[k] = 0.0; r[k] = 0.0; col[k] = 0.0
                        shc = 0.0; side += max(0.0, av - mm)
            else:
                assets = side + max(R - VS, 0.0); D = max(-R, 0.0)
                for k in range(K):
                    if not np.isnan(C[t, k]):
                        assets += (u[k] + vuk[k]) * LO[t, k] * stress
                        D += su[k] * HI[t, k] * (2.0 - stress)
                    D += debt[k]
                if D > 0:
                    lv = assets / D
                    if lv < worst:
                        worst = lv
                    if lv <= ML:
                        nl += 1; left = assets - D
                        for k in range(K):
                            r[k] = 0.0; u[k] = 0.0; pu[k] = 0.0; debt[k] = 0.0; su[k] = 0.0; stg[k] = 0.0
                        side = max(0.0, left); shc = 0.0
        if REC.shape[0] > 0:
            TR = side + shc; SV = 0.0; DB = 0.0; mx = 0.0; im = -1
            for k in range(K):
                TR += r[k]; DB += debt[k]
                if not np.isnan(C[t, k]):
                    x = u[k] * C[t, k]; SV += x; DB += su[k] * C[t, k]
                    if x > mx:
                        mx = x; im = k
            REC[t, 0] = mx / SV if SV > 0 else 0.0; REC[t, 1] = SV; REC[t, 2] = max(TR, 0.0); REC[t, 3] = DB + max(-TR, 0.0); REC[t, 4] = im
    fin = side + shc
    for k in range(K):
        if not np.isnan(C[n - 1, k]):
            fin += r[k] - debt[k] + col[k] + (u[k] - su[k]) * C[n - 1, k]
        else:
            fin += r[k] - debt[k] + col[k]
    return nl, fin / inv - 1, worst, shpnl / inv, paid / inv, skipped / inv, wsp / inv, wcnt, ncs, ncb, csd / inv
