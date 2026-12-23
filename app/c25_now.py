"""c25: что новые данные говорят на 21–22.12.2026: плечо и ликвидации по 14 монетам, рынок у прошлых минимумов BTC и сейчас, сверка ликвидаций с Bybit."""
import json, numpy as np, pandas as pd
D = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c25/"; J = json.load(open(D + "feat.json")); t0 = J["t0"]; day = lambda s: int((pd.Timestamp(s) - pd.Timestamp("1970-01-01")).days) - t0; U = "BTC ETH SOL DOGE PEPE ENA ZEC PENGU HYPE PUMP XMR FARTCOIN USELESS LIT".split(); g = lambda k, n, d: J["f"][k].get(n, [None] * 9999)[day(d)]; fm = lambda x: "  –  " if x is None else f"{x:6.2f}"
print("монета | OI от 30-дн макс %, OI за 7 / 30 дн %, место OI/оборот, место смыва лонгов 7 / 30 дн, лонги−шорты 7 дн, место толпы в лонгах, место «крупные − толпа»")
for d in ("2026-12-05", "2026-12-21"):
    print(d)
    for n in U: print(f"{n:9s}", " ".join(fm(g(k, n, d)) for k in ("odd30", "oc7", "oc30", "p_oivol", "p_L7", "p_L30", "im7", "p_ls7", "p_dv7")))
M = pd.read_pickle(D + "mkt.pkl"); K = ["washb", "acc", "flushb", "a_oivol", "p_a_oivol", "a_oc7", "p_a_oc7", "a_L7", "a_L30", "p_a_L30", "aim30", "a_ls7", "a_dv7"]
print("\nрынок (все монеты с рядом):", K)
for d in ("2020-03-13", "2021-05-24", "2021-07-20", "2022-06-18", "2022-11-21", "2024-08-05", "2025-10-11", "2026-02-06", "2026-06-06", "2026-11-22", "2026-12-05", "2026-12-14", "2026-12-21"): print(d, " ".join(fm(None if not np.isfinite(M.loc[d, k]) else M.loc[d, k]) for k in K))
print("\nдни страха < 40 с местом OI/оборот < 20% за последние 400 дн (П14 продаёт ×2):", {n: sum(1 for x in J["f"]["p_oivol"].get(n, [])[-401:-1] if x is not None and x < .2) for n in U})
