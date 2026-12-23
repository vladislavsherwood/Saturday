"""c29 круг 9 (объяснение, после просмотра круга 8): идея С, 7 дней недели поровну — плацебо, что случилось в декабре, доля монет, доступных на Hyperliquid, смеси. Запуск: python3 c29_r9.py"""
import json
import urllib.request

import numpy as np

import c29_judge as J
import c29_lib as L
import c29_xs as X

lg = L.Log("r9"); av = lambda D: np.where(np.all(np.isfinite(D), 0), np.mean(D, 0), np.nan)
s7 = av([min((X.run(dow=d), X.run(dow=d, lag=1)), key=lambda v: np.nansum(np.log1p(v))) for d in range(7)]); real = av([X.run(dow=d) for d in range(7)])
P = np.array([[L.own(z := av([X.run(dow=d, rank=np.random.default_rng(1000 * k + d)) for d in range(7)]))["cagr"], L.own(z, "2024-01-01")["cagr"]] for k in range(60)]); a, b = L.own(real)["cagr"], L.own(real, "2024-01-01")["cagr"]
lg(f"плацебо (случайные ранги, 60 раз, 7 дней поровну): весь срок {np.median(P[:, 0]):+.1%} (95% {np.quantile(P[:, 0], .95):+.1%}) против {a:+.1%}, лучше {np.mean(P[:, 0] < a):.0%}; с 2024 {np.median(P[:, 1]):+.1%} (95% {np.quantile(P[:, 1], .95):+.1%}) против {b:+.1%}, лучше {np.mean(P[:, 1] < b):.0%}")
i0 = X.DAY.index(L.DATES[L.didx("2026-12-01")]); R = X.CF[1:] / X.CF[:-1] - 1
for j in np.argsort(-np.nanmax(np.where(np.isfinite(R[i0 - 1:]), R[i0 - 1:], -9), 0)):
    if j in X.universe(i0 + 7) or j in X.universe(i0 + 14): lg("декабрь, самые резкие:", X.SY[j], "дневные ходы", (R[i0 - 1:, j][np.argsort(-np.abs(R[i0 - 1:, j]))[:4]] * 100).round(0), "объём/день млн $", round(X.Q30[-1, j] / 1e6)); k_ = locals().get("k_", 0) + 1
    if locals().get("k_", 0) >= 4: break
x = json.loads(urllib.request.urlopen(urllib.request.Request("https://api.hyperliquid.xyz/info", data=b'{"type":"meta"}', headers={"Content-Type": "application/json"}), timeout=30).read()); hl = {u["name"].upper().lstrip("K") if u["name"][0] == "k" else u["name"].upper() for u in x["universe"] if not u.get("isDelisted")}
nm = [s[:-4].replace("1000", "") for s in X.SY]; ok = np.array([n in hl for n in nm]); u = [ok[X.universe(i)].mean() for i in range(len(X.C) - 180, len(X.C), 7)]; lg(f"монет Hyperliquid сейчас {len(hl)}; из 30 монет отбора за последние полгода там торгуется {np.mean(u):.0%}")
keep = X.OKS.copy(); X.OKS = keep & ok; z = min((X.run(), X.run(lag=1)), key=lambda v: np.nansum(np.log1p(v))); o, h = L.own(z), L.own(z, "2024-01-01"); lg(f"только монеты, которые сейчас есть на HL (заглядывание в будущее — для сведения): весь срок {o['cagr']:+.1%} −{o['mdd']:.0%}, с 2024 {h['cagr']:+.1%} −{h['mdd']:.0%}"); X.OKS = keep
J.judge(lg, "С, 7 дней поровну", s7, modes=("hold",)); J.judge(lg, "С, 7 дней поровну", s7, "E1", modes=("hold",)); J.link(lg, "С, 7 дней", s7)
lg("нужный доход (10%): " + ", ".join(f"{b} {J.need(b, s7, .1):+.0%}" for b in ("combo8", "K", "E1", "DCA"))); np.savez(L.SP + "xs7.npz", s7=s7)
