"""c22: пересборка данных стенда на свежих ценах (сессию перенесли на новый сервер, старый scratchpad пропал).

Ничего в репозитории не перезаписывает: кэш data.py (DCA_CACHE), рыночные ряды (op/au/st/op_pc), market_extra, liq_extra —
в scratchpad/c22/dcache; страницы стенда — scratchpad/pages; выгрузка рядов — node app/c22_export.js → scratchpad/agent_data.
Node-скрипты c22 читают ряды из dcache через подмену путей (app/c22_data.js).
Запуск: python3 app/c22_data.py <шаг> [...]   шаги: pre mx liq mkt pages:<имя,имя> btccsv fng
"""
import json
import os
import runpy
import shutil
import sys

S = "/tmp/claude-0/s/340590105700/scratchpad"
DC = f"{S}/c22/dcache"
PG = f"{S}/pages"
os.makedirs(DC, exist_ok=True)
os.makedirs(PG, exist_ok=True)
os.environ["DCA_CACHE"] = DC
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import data  # noqa: E402
import build_builder as bb  # noqa: E402

bb.EXTRA = f"{DC}/market_extra.json"
# монеты пользователя вне групп стенда (страница mine; в оценку не входит)
bb.ASSETS["ena"] = {"symbol": "ENA-USD", "slug": "ena", "title": "Ethena", "ticker": "ENA", "bpy": 365, "skip": 20, "pair": ("BTC-USD", "ENA/BTC"), "crypto": True, "rules": bb.CRYPTO_RULES}
bb.ASSETS["zec"] = {"symbol": "ZEC-USD", "slug": "zec", "title": "Zcash", "ticker": "ZEC", "bpy": 365, "skip": 205, "pair": ("BTC-USD", "ZEC/BTC"), "crypto": True, "rules": bb.CRYPTO_RULES}
bb.PAGES["mine"] = (["ena", "zec", "useless"], "Монеты пользователя")
bb.PAGES["memes6"] = (["shib", "pepe", "bonk", "wif", "floki", "fartcoin"], "Мемы экзамена")
bb.PAGES["metals"] = (["mxau", "mxag", "mxpt", "mxpd", "mcu"], "Металлы")
bb.PAGES["strategy-builder-sol"] = bb.PAGES["crypto"]
for p in ("mine", "memes6", "metals", "strategy-builder-sol"):
    bb.STORE[p] = "tmp"


def chunks(f, pre):
    L = json.load(open(os.path.join(HERE, "found", f + ".json"), encoding="utf-8"))
    out = {}
    for k in range(0, len(L), 10):
        nm = f"{pre}{k // 10}"
        lst = [{"cid": c["cid"], "ticker": c["ticker"], "name": c["name"], "skip": c["skip"], "year": c["year"]} for c in L[k:k + 10]]
        p = f"{PG}/{nm}.list.json"
        json.dump(lst, open(p, "w"), ensure_ascii=False)
        out[nm] = "file:" + p
    return out


SPEC = {**chunks("random50", "rnd"), **chunks("random100", "n")}


def page(nm):
    out = f"{PG}/{nm}.html"
    if nm in SPEC:
        bb.main(out, SPEC[nm])
    else:
        bb.main(out, nm)


def run(step):
    if step == "pre":
        print("fng", data.fear_greed().index[-1]); d = data.dominances(); print("dom", d.index[-1]); print("btc", data.history("BTC-USD")[0].index[-1])
        print("LIT", data.history("LIT39125-USD")[0].index[-1])
    elif step == "mx":
        import market_extra
        market_extra.main(f"{DC}/market_extra.json")
    elif step == "liq":
        import liq_data as lq
        import pandas as pd
        old = json.load(open(os.path.join(HERE, "found", "liq_extra.json")))
        last = max(t for t, v in zip(old["t"], old["boi"]) if v is not None)
        d0 = pd.Timestamp("1970-01-01") + pd.Timedelta(days=last - 10)
        _dr = pd.date_range
        lq.pd.date_range = lambda a, b=None, **k: _dr(d0 if a == "2020-09-01" else a, b, **k)
        out = {}
        for sym, k in [("BTCUSDT", "b"), ("ETHUSDT", "e")]:
            m = lq.metrics(sym); f = lq.funding(sym)
            print(sym, "metrics", m.index[0].date(), "…", m.index[-1].date(), "| funding …", f.index[-1].date())
            for col in m:
                out[k + col] = m[col]
            out[k + "fund"] = f
        lq.pd.date_range = _dr
        N = pd.DataFrame(out).sort_index(); N.index = pd.to_datetime(N.index).normalize(); N = N[~N.index.duplicated()]
        O = pd.DataFrame({c: old[c] for c in old if c != "t"}, index=pd.Timestamp("1970-01-01") + pd.to_timedelta(old["t"], unit="D"))
        # старые дни — как были; новые дни и funding (пересчитан полностью) — новые
        D = O.combine_first(N)
        for c in N:
            if c.endswith("fund"):
                D[c] = N[c].reindex(D.index.union(N.index)).combine_first(D[c])
            else:
                nn = N[c].dropna(); D.loc[nn.index[nn.index > pd.Timestamp("1970-01-01") + pd.Timedelta(days=last)], c] = nn[nn.index > pd.Timestamp("1970-01-01") + pd.Timedelta(days=last)]
        D = D.sort_index()
        t = [(x - pd.Timestamp("1970-01-01")).days for x in D.index]
        js = {"t": t, **{c: [None if pd.isna(v) else round(float(v), 6) for v in D[c]] for c in old if c != "t"}}
        json.dump(js, open(f"{DC}/liq_extra.json", "w"))
        print(D.tail(4).T)
    elif step == "mkt":
        for f in ("op_data.py", "au_data.py", "st_data.py"):
            try:
                runpy.run_path(os.path.join(HERE, f), run_name="__main__")
            except Exception as e:  # noqa: BLE001
                print(f, "ошибка", e)
        if not os.path.exists(f"{DC}/op_pc.json"):
            shutil.copy(os.path.join(HERE, "cache", "op_pc.json"), f"{DC}/op_pc.json")
        try:
            runpy.run_path(os.path.join(HERE, "op_pc.py"), run_name="__main__")
        except Exception as e:  # noqa: BLE001
            print("op_pc ошибка", e)
    elif step.startswith("pages:"):
        for nm in step[6:].split(","):
            page(nm)
    elif step == "btccsv":
        sys.path.insert(0, os.path.join(HERE, "..", "dca"))
        import backtest
        print("dca BTC-USD", backtest.yahoo("BTC-USD").index[-1])
    elif step == "fng":
        os.makedirs(f"{S}/fng", exist_ok=True)
        d = data._get("https://api.alternative.me/fng/?limit=0")
        json.dump(d, open(f"{S}/fng/fng.json", "w"))
        print("fng", len(d["data"]))


if __name__ == "__main__":
    for s in sys.argv[1:]:
        run(s)
