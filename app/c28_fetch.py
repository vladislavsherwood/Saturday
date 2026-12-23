"""c28: честная вселенная «первые 100 на дату» с умершими монетами — те же открытые данные CoinMarketCap, что в c10d_fetch.py (кэша c10d на этой машине нет), но в scratchpad/c28/cmc и со снимками раз в 4 недели.
Запуск: python3 c28_fetch.py snap | daily part:i:n"""
import os, sys, json, time
from datetime import date, timedelta
import c10d_fetch as F
F.CACHE = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c28/cmc"; os.makedirs(F.CACHE, exist_ok=True)
def snap():
    fn = os.path.join(F.CACHE, "c10d_snap.json"); S = json.load(open(fn)) if os.path.exists(fn) else {"meta": {}, "d": {}}; d = date(2017, 12, 3)
    while d <= date(2026, 12, 13):
        k = d.isoformat()
        if k not in S["d"]:
            rows = []
            for x in F.get(f"{F.B}/listings/historical?date={k}&start=1&limit=500&convertId=2781").get("data") or []:
                q = (x.get("quotes") or [{}])[0]; rows.append([x["id"], x.get("cmcRank"), q.get("price"), q.get("volume24h"), q.get("marketCap")])
                S["meta"].setdefault(str(x["id"]), [x.get("symbol"), x.get("name"), x.get("slug"), (x.get("dateAdded") or "")[:10], x.get("tags") or []])
            S["d"][k] = rows; time.sleep(0.3)
        d += timedelta(days=28)
    json.dump(S, open(fn, "w")); print("snap", len(S["d"]), min(len(v) for v in S["d"].values()), flush=True)
if __name__ == "__main__":
    if sys.argv[1] == "snap": snap()
    else:
        u = F.universe
        def uni(top=100): # первые 100 на любом снимке, без стейблов
            S = json.load(open(os.path.join(F.CACHE, "c10d_snap.json"))); pr = {}
            for rows in S["d"].values():
                for r in rows: pr.setdefault(str(r[0]), []).append(r[2])
            ok = {}; ids = set()
            for rows in S["d"].values():
                n = 0
                for r in rows:
                    i = r[0]
                    if i not in ok: ok[i] = not F.is_stable(S["meta"][str(i)], pr[str(i)])
                    if ok[i]: ids.add(i); n += 1
                    if n >= 100: break
            return sorted(ids), S
        F.universe = uni; F.daily(sys.argv[2] if len(sys.argv) > 2 else None)
