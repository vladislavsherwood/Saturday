"""c29, идея С: недельный портфель «лонг сильных, шорт слабых» по всем USDT-перпам Binance, включая снятые с торгов (данные — c29_xsdata.py).
Режим fund — докачать фандинг монет, попадавших в первые 50 по объёму. Без аргументов — круг 5: главная точка, соседи, плацебо со случайными рангами."""
import datetime as dt
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np

import c29_lib as L
import c29_xsdata as XD

Z = np.load(L.SP + "xs.npz", allow_pickle=False); C, Q = Z["c"], Z["q"]; SY = [str(s) for s in Z["syms"]]
DAY = [XD.D0 + dt.timedelta(days=i) for i in range(XD.ND)]; OFF = (XD.D0 - L.DATES[0]).days
STABLE = {"USDCUSDT", "BUSDUSDT", "TUSDUSDT", "FDUSDUSDT", "USDPUSDT", "USDEUSDT", "USD1USDT", "BTCDOMUSDT", "DEFIUSDT", "FOOTBALLUSDT", "BLUEBIRDUSDT", "ALLUSDT",
          "XAUUSDT", "XAGUSDT", "XPTUSDT", "XPDUSDT", "PAXGUSDT", "XAUTUSDT", "TSLAUSDT", "EURUSDT", "USTCUSDT_"}
# токены акций, фондов и нефти (появились на Binance в 2026 г.) — не монеты; список составлен по названиям до первого расчёта идеи
STABLE |= {x + "USDT" for x in "AMD BZ CL CRCL DRAM EWY GOOGL INTC KORU MRVL MSTR MU MUU NBIS NVDA QQQ SAMSUNG SKHYNIX SKHY SNDK SNXX SOXL SOXS SPCX SPY TQQQ COIN HOOD AMZN AAPL META MSFT PLTR AVGO NATGAS COPPER".split()}


def _ff(c):
    c = c.copy()
    for i in range(1, len(c)): m = ~np.isfinite(c[i]); c[i, m] = c[i - 1, m]
    return c


CF = _ff(C); LIVE = np.isfinite(C); AGE = np.cumsum(LIVE, axis=0)
Q30 = np.vstack([Q[max(0, i - 29):i + 1].mean(0) for i in range(len(Q))])
OKS = np.array([s not in STABLE for s in SY])


def universe(i, n=30):
    ok = OKS & LIVE[i] & (AGE[i] >= 90) & (Q30[i] > 0); j = np.where(ok)[0]; return j[np.argsort(-Q30[i, j])[:n]]


def fund_mat():
    try: z = np.load(L.SP + "xs_fund.npz"); return z["f"]
    except FileNotFoundError: return np.zeros_like(C)


def get_fund():
    use = sorted({SY[j] for i in range(89, len(C), 7) for j in universe(i, 50)}); print("монет для фандинга", len(use), flush=True); F = np.zeros_like(C); ix = {s: k for k, s in enumerate(SY)}

    def one(s):
        ks, _ = XD.ls(f"data/futures/um/monthly/fundingRate/{s}/"); v = np.zeros(len(C))
        for k in ks:
            if k.endswith(".zip"):
                b = XD.fetch(XD.WEB + k)
                for r in (XD.rows(b) if b else []):
                    i = int((float(r[0]) - 60000) // 86400000) - (XD.D0 - dt.date(1970, 1, 1)).days          # ставка в 00:00 платится за вчерашний день
                    if 0 <= i < len(v): v[i] += float(r[2])
        n = np.nonzero(v)[0]
        if len(n) and DAY[n[-1]] >= dt.date(2026, 11, 29): m = v[n[-1] - 6:n[-1] + 1].mean(); v[n[-1] + 1:] = m   # декабрь ещё не выложен — средняя последней недели
        return s, v
    with ThreadPoolExecutor(24) as ex:
        for s, v in ex.map(one, use): F[:, ix[s]] = v
    np.savez_compressed(L.SP + "xs_fund.npz", f=F); print("готово")


def run(lag=0, look=28, n=30, m=6, cost=0.00045 + 0.0005, F=None, rank=None, longonly=False, drop=None, dow=6, detail=False, mask=None, side=0, drops=(), clip=None):
    """решение по закрытию воскресенья (dow 6), сделка — закрытие следующего дня + lag; лонг m лучших, шорт m худших, по 1/(2m) счёта; доли плывут до следующей недели"""
    F = FM if F is None else F; T, K = C.shape; w = np.zeros(K); cur = None; out = np.full(T, np.nan); pend = {}; ret = CF[1:] / CF[:-1] - 1; contrib = np.zeros(K); to = []
    for i in range(90, T):
        r = np.nan_to_num(ret[i - 1]); r = np.clip(r, -clip, clip) if clip else r; g = float(w @ r) - float(w @ F[i]); contrib += w * r - w * F[i]
        if cur is not None: out[i] = g; w = w * (1 + r) / (1 + g); w[~LIVE[i]] = 0.0                    # снята с торгов — закрыта по последней цене
        if i in pend:
            tg = pend.pop(i); tg[~LIVE[i]] = 0; c = np.abs(tg - w).sum(); to.append(c)
            if cur is not None: out[i] = (1 + out[i]) * (1 - c * cost) - 1
            w = tg.copy(); cur = 1
        if DAY[i].weekday() == dow and i - look >= 0:
            j = universe(i, n); j = j[j != drop] if drop is not None else j; j = np.array([a for a in j if a not in drops], int) if drops else j
            if len(j) >= 2 * m:
                s = np.log(CF[i, j] / CF[i - look, j]) if rank is None else rank.random(len(j)); o = j[np.argsort(s)]; tg = np.zeros(K)
                tg[o[-m:]] = 1 / (2 * m) if not longonly else 1 / m
                if not longonly: tg[o[:m]] = -1 / (2 * m)
                if side: tg = np.maximum(tg, 0) if side > 0 else np.minimum(tg, 0)
                if mask is not None: tg = tg * mask[i]
                pend[i + 1 + lag] = tg
    s = np.full(L.N, np.nan); k = min(T, L.N - OFF); s[OFF:OFF + k] = out[:k]
    return (s, contrib, np.mean(to) * 52 / 2) if detail else s


FM = fund_mat()
if __name__ == "__main__":
    if len(sys.argv) > 1: get_fund(); sys.exit()
    import c29_r1 as R1
    lg = L.Log("r5"); R1.lg = lg; W = lambda **k: min((run(lag=0, **k), run(lag=1, **k)), key=lambda s: np.nansum(np.log1p(s)))
    lg(f"монет в архиве {len(SY)}, из них уже не торгуются {int((~LIVE[-1]).sum())}; фандинг есть у {int((np.abs(FM).sum(0) > 0).sum())}")
    for y in (2020, 2022, 2024, 2026): i = DAY.index(dt.date(y, 6, 1)); lg(f"  отбор {DAY[i]}: " + " ".join(SY[j][:-4] for j in universe(i)))
    M_ = {"С ГЛАВНАЯ 28 дн, 30 монет, 6+6": {}, "14 дн": dict(look=14), "56 дн": dict(look=56), "20 монет": dict(n=20, m=4), "50 монет": dict(n=50, m=10), "по 3 монеты": dict(m=3), "по 10 монет": dict(m=10), "издержки ×2": dict(cost=.0019), "только лонг (для сведения)": dict(longonly=True)}
    for nm, kw in M_.items(): R1.line(nm, W(**kw))
    s, con, to = run(detail=True); lg(f"оборот {to:.0f} счётов в год; вклад по монетам, лучшие: " + ", ".join(f"{SY[j]} {con[j]:+.2f}" for j in np.argsort(-con)[:5]) + "; худшие: " + ", ".join(f"{SY[j]} {con[j]:+.2f}" for j in np.argsort(con)[:5]))
    j = int(np.argmax(con)); R1.line("без лучшей монеты " + SY[j], W(drop=j))
    P = []
    for k in range(200): z = run(rank=np.random.default_rng(k)); P.append((L.own(z)["cagr"], L.own(z, "2024-01-01")["cagr"]))
    P = np.array(P); m = W(); a, b = L.own(m)["cagr"], L.own(m, "2024-01-01")["cagr"]; lg(f"плацебо (случайные ранги, 200): весь срок середина {np.median(P[:, 0]):+.1%} 95% {np.quantile(P[:, 0], .95):+.1%}, настоящее {a:+.1%} лучше {np.mean(P[:, 0] < a):.0%}; с 2024 середина {np.median(P[:, 1]):+.1%}, настоящее {b:+.1%} лучше {np.mean(P[:, 1] < b):.0%}")
    np.savez(L.SP + "xs_s.npz", main=m)
