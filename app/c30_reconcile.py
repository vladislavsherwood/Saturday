"""c30: сверка настоящих сделок с планом combo8 + F75p. Только читает файлы, никуда не ходит.
Вход: fills.csv — time (UTC, «2026-12-05 14:30»), coin (BTC, PEPE …), side (buy / sell), qty (в монетах), price ($ за монету), fee ($); необязательные столбцы: kind (rule / limit), exchange, id, note.
      plan.csv — из node c30_plan.js. Взнос на монету: --unit 10 (умножается на вес монеты из plan.csv) или --units файл.json {"BTC": 20}. Старт сверки: --start 2026-01-01 (по умолчанию — день первой сделки).
      Если до старта уже что-то куплено — --hold файл.json {"BTC": {"qty": 0.01, "cash": 150}} (монет и резерва в $ на утро старта), иначе план посчитается от нуля.
План каждого дня считается от НАСТОЯЩЕГО остатка и резерва (как в приложении), поэтому одна ошибка не тянет за собой остальные.
Запуск: python3 c30_reconcile.py [fills.csv] [--unit 10] [--start …]     Проверка на УЧЕБНЫХ данных: python3 c30_reconcile.py --demo"""
import csv, json, math, os, random, sys, datetime as dt
SP = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c30/"
WICK = ((.25, .15), (.4, .25), (.6, .35)); FEE = .001; MIN = 10.0  # лесенки F75p; комиссия расчёта; мельче MIN $ — «пыль», отдельно не ругаемся
D = lambda s: (dt.date.fromisoformat(s[:10]) - dt.date(1970, 1, 1)).days  # noqa: E731
S = lambda n: (dt.date(1970, 1, 1) + dt.timedelta(n)).isoformat()  # noqa: E731


def read_plan(p):
    P = {}
    for r in csv.DictReader(open(p)): P.setdefault(r["coin"], {})[D(r["day"])] = dict(a=float(r["a"]), F=int(r["flags"]), q=int(r["rule"]), c=float(r["close"]), l=float(r["low"]), age=float(r["age"] or 0), w=float(r["w"]))
    return P


def read_fills(p):
    ok, bad = [], []
    for n, r in enumerate(csv.DictReader(open(p, encoding="utf-8-sig")), 2):
        try:
            x = dict(n=n, t=dt.datetime.fromisoformat(r["time"].strip().replace("Z", "")), coin=r["coin"].strip().upper().replace("USDT", ""), side=r["side"].strip().lower(), qty=float(r["qty"]), price=float(r["price"]), fee=float(r.get("fee") or 0), kind=(r.get("kind") or "").strip().lower(), id=r.get("id") or "")
            if x["side"] not in ("buy", "sell") or not (x["qty"] > 0 and x["price"] > 0) or x["fee"] < 0: raise ValueError("сторона / количество / цена / комиссия")
            x["d"] = D(str(x["t"])); ok.append(x)
        except Exception as e: bad.append((n, "строка", f"строка {n} не читается: {e}"))  # noqa: BLE001
    return ok, bad


class Coin:
    """Состояние одной монеты: тот же порядок действий, что в c26_lib.sim (сдвиг 0)."""
    def __init__(s, P, unit): s.P, s.K, s.cash, s.u, s.owed, s.ep, s.jj, s.ref, s.am, s.dn = P, unit, 0., 0., 0., -1, [None] * 3, [0.] * 3, [0.] * 9, [False] * 9
    def rule(s, d):  # d — день сделки; план по решению d − 1 → сколько $ (+ купить, − продать) по цене закрытия d
        x = s.P.get(d - 1); s.x = x; p = s.P[d]["c"]; s.before = s.cash; s.cash += s.K; s.F = F = x["F"] if x else 0; a = x["a"] if x else 1.
        if F & 8 and s.ep != d - 1: s.owed = 0.; s.ep = d - 1
        if a < 0: return a * s.u * p
        rl = rel = 0.
        if F & 1: sh = a - 1; fr = 0. if F & 2 else sh; want = s.K + fr * s.before; s.owed = min(s.before + s.K - want, s.owed + (sh - fr) * s.before)
        else: want = a * s.K if a < 1 else s.K + (a - 1) * s.before
        if s.owed > 0 and x:
            if F & 4: rel = s.owed; s.owed = 0.
            elif F & 16: rl = rel = s.owed; s.owed = 0.
        if rl: rel += min(1, rl / max(s.before, 1e-9)) * s.before
        return min(s.cash, want + rel)
    def limits(s, d):  # лимитки, до которых дошёл минимум дня: [(z, цена, $)]
        o = []; x = s.x
        if not x or x["age"] <= 60: return o
        for w in range(3):
            jj = (d - 1) - ((d - 1 + w) % 3)
            if jj != s.jj[w]:
                s.jj[w] = jj; s.ref[w] = s.P[jj]["c"] if jj in s.P else x["c"]
                for z, (_, f) in enumerate(WICK): s.am[w * 3 + z] = round(f * (.75 if w else 1), 6) * s.before; s.dn[w * 3 + z] = False
            for z, (k, _) in enumerate(WICK):
                i = w * 3 + z; lim = s.ref[w] * (1 - k)
                if s.dn[i] or not s.P[d]["l"] <= lim or s.cash < .01: continue  # меньше цента — денег нет
                m = min(max(0., s.cash - max(0., s.owed)) if w else s.cash, s.am[i])  # отложенное < 0 не даёт права тратить больше, чем есть
                if m > 0: o.append((i, lim, m))
        return o
    def levels(s, d):  # уровни лимиток, до которых дошёл минимум дня (без денег) — чтобы узнать лимитку в выгрузке без столбца kind
        if not s.x or s.x["age"] <= 60: return []
        o = []
        for w in range(3): jj = (d - 1) - ((d - 1 + w) % 3); r = s.P[jj]["c"] if jj in s.P else s.x["c"]; o += [r * (1 - k) for k, _ in WICK if s.P[d]["l"] <= r * (1 - k)]
        return o
    def buy(s, usd, price, fee): s.u += (usd - fee) / price; s.cash -= usd
    def sell(s, usd, price, fee): s.u -= usd / price; s.cash += usd - fee


def reconcile(P, fills, unit, start=None, units=None, hold=None):
    """→ (замечания [(строка файла | None, код, текст)], потери {причина: $}, свод). Плюс в потерях = реальность хуже плана."""
    A = []; add = lambda n, k, t: A.append((n, k, t)); L = {}; lose = lambda k, v: L.__setitem__(k, L.get(k, 0.) + v)  # noqa: E731
    if not fills: return [(None, "пусто", "сделок нет")], L, {}
    start = D(start) if start else min(f["d"] for f in fills); end = max(max(p) for p in P.values()); seen = {}; good = []
    for f in sorted(fills, key=lambda f: (f["t"], f["n"])):
        p = P.get(f["coin"]); nm = f"{f['t']:%d.%m %H:%M} {f['coin']}"
        if not p: add(f["n"], "чужая монета", f"{nm}: монеты нет в стратегии"); continue
        if f["d"] not in p: add(f["n"], "вне плана", f"{nm}: на этот день нет плана"); continue
        q = p[f["d"]]; hi = max(q["c"], p.get(f["d"] - 1, q)["c"])
        if not q["l"] * .7 <= f["price"] <= hi * 1.8: add(f["n"], "цена", f"{nm}: цена {f['price']:g} не похожа на рынок ({q['l']:g}…{hi:g}); не тот множитель или опечатка — строка не учтена"); continue
        key = (f["id"],) if f["id"] else (f["t"], f["coin"], f["side"], f["qty"], f["price"])
        if key in seen: add(f["n"], "дубль", f"{nm}: повтор строки {seen[key]} — не учтена"); continue
        seen[key] = f["n"]; good.append(f)
    G = {}; [G.setdefault((f["coin"], f["d"]), []).append(f) for f in good]; tot = dict(v=0., inv=0., n=len(good), plan=0, done=0)
    for c, p in P.items():
        K = (units or {}).get(c, unit * next(iter(p.values()))["w"]); s = Coin(p, K); h0 = (hold or {}).get(c, {}); s.u, s.cash = float(h0.get("qty", 0)), float(h0.get("cash", 0)); pe = p[max(p)]["c"]; miss = []; dust = 0.
        for d in range(max(start, min(p)), end + 1):
            if d not in p: continue
            plan = s.rule(d); C = p[d]["c"]; T = G.get((c, d), []); big = abs(plan) >= max(MIN, 2 * K); lv = s.levels(d)
            for f in T:
                if not f["kind"]: f["kind"] = "limit" if f["side"] == "buy" and any(abs(f["price"] / z - 1) < (.01 if abs(f["price"] / C - 1) > .02 else .0005) for z in lv) else "rule"
            R = [f for f in T if f["kind"] != "limit"]; M = [f for f in T if f["kind"] == "limit"]
            got = sum((1 if f["side"] == "buy" else -1) * f["qty"] * f["price"] for f in R)
            for f in R:
                usd = f["qty"] * f["price"]; sg = 1 if f["side"] == "buy" else -1; nm = f"{f['t']:%d.%m} {c}"
                (s.buy(usd + f["fee"], f["price"], f["fee"]) if sg > 0 else s.sell(usd, f["price"], f["fee"])); sl = sg * f["qty"] * (f["price"] - C); lose("цена против расчётной", sl); lose("комиссия сверх 0,1%", f["fee"] - FEE * usd)
                if f["fee"] > .004 * usd + .01: add(f["n"], "комиссия", f"{nm}: комиссия {f['fee'] / usd * 100:.2f}%")
                b = p.get(d - 1, p[d])["c"]; far = max(sg * (f["price"] / max(C, b) - 1), sg * (f["price"] / min(C, b) - 1) if sg < 0 else -1) if sg > 0 else 1 - f["price"] / min(C, b)
                if far > .02: add(f["n"], "проскальзывание", f"{nm}: цена {f['price']:g} хуже обоих закрытий ({b:g}, {C:g}) на {far * 100:.1f}%")
            if big: tot["plan"] += 1
            late = [m for m in miss if d - m[0] <= 7 and m[1] * got > 0 and abs(abs(got) - (abs(plan) if plan * got > 0 else 0) - abs(m[1])) < .3 * abs(m[1])]
            if got and late and not (big and abs(got - plan) < .2 * abs(plan)):
                m = late[-1]; miss.remove(m); add(R[0]["n"], "опоздание", f"{S(d)} {c}: сделка на ${abs(m[1]):.0f} выполнена на {d - m[0]} дн. позже плана ({S(m[0])})"); lose("опоздание", (1 if m[1] > 0 else -1) * abs(m[1]) * (C / m[2] - 1)); tot["done"] += 1
            elif big and got * plan < 0: add(R[0]["n"], "не та сторона", f"{S(d)} {c}: по плану {'купить' if plan > 0 else 'продать'} ${abs(plan):.0f}, в файле — {'покупка' if got > 0 else 'продажа'} ${abs(got):.0f}"); lose("не та сторона", (plan - got) * (pe / C - 1))
            elif big and abs(got) < .05 * abs(plan): miss.append((d, plan, C))
            elif big and abs(got - plan) > max(MIN, .25 * abs(plan)): add(R[0]["n"], "размер", f"{S(d)} {c}: по плану ${abs(plan):.0f}, сделано ${abs(got):.0f}"); lose("размер", (plan - got) * (pe / C - 1))
            elif not big and abs(got) > max(5 * MIN, 5 * K) and abs(got - dust) > max(5 * MIN, 5 * K): add(R[0]["n"], "лишняя сделка", f"{S(d)} {c}: по плану только взнос, в файле {'покупка' if got > 0 else 'продажа'} ${abs(got):.0f}"); lose("лишняя сделка", (plan - got) * (pe / C - 1))
            elif big: tot["done"] += 1
            dust = 0. if got else dust + (0 if big else plan)
            W = s.limits(d); done = set()
            for f in M:
                usd = f["qty"] * f["price"]; z = [w for w in W if w[0] not in done and abs(f["price"] / w[1] - 1) < .015]
                s.buy(usd + f["fee"], f["price"], f["fee"]); lose("комиссия сверх 0,1%", f["fee"] - FEE * usd)
                if z: done.add(z[0][0]); s.dn[z[0][0]] = True
                elif usd >= MIN: add(f["n"], "лимитка не по плану", f"{S(d)} {c}: лимитка исполнена по {f['price']:g}, такого уровня в плане нет")
            for z, lim, m in W:
                if z not in done and m >= MIN: s.dn[z] = True; add(None, "лимитка пропущена", f"{S(d)} {c}: минимум дня дошёл до {lim:g}, в плане покупка ${m:.0f}, в файле её нет"); lose("лимитка пропущена", m * (pe / lim - 1))
            if s.F & 4: s.owed = 0.
        for d, a, C in miss: add(None, "пропуск", f"{S(d)} {c}: по плану {'купить' if a > 0 else 'продать'} ${abs(a):.0f}, сделки нет"); lose("пропуск", a * (pe / C - 1))
        if s.u * pe < -MIN: add(None, "минус монет", f"{c}: по файлу продано больше, чем куплено — в файле нет части покупок или стартового остатка")
        days = len([d for d in p if d >= start]); tot["v"] += s.u * pe + s.cash; tot["inv"] += K * days
    return A, L, tot


def follow(P, unit, start, err=None, rnd=None):
    """УЧЕБНЫЙ владелец: выполняет план от своего остатка; err(c, d, вид, $) → изменённая сделка / None (пропуск) / список."""
    R = []
    for c, p in P.items():
        s = Coin(p, unit * next(iter(p.values()))["w"]); r = rnd
        for d in range(max(D(start), min(p)), max(p) + 1):
            if d not in p: continue
            C = p[d]["c"]; x = s.rule(d)
            if abs(x) > 1e-9:
                f = dict(d=d, coin=c, side="buy" if x > 0 else "sell", price=C * (1 + (r.gauss(0, .0005) if r else 0)), kind="rule", hh=23); f["qty"] = abs(x) / f["price"] * ((1 - FEE) if x > 0 else 1); f["fee"] = abs(x) * FEE
                g = err(f, x) if err else f
                for f in (g if isinstance(g, list) else [g] if g else []):
                    R.append(f)
                    if not f.get("ghost"): u = f["qty"] * f["price"]; s.buy(u + f["fee"], f["price"], f["fee"]) if f["side"] == "buy" else s.sell(u, f["price"], f["fee"])
            for z, lim, m in s.limits(d):
                f = dict(d=d, coin=c, side="buy", price=lim, qty=m * (1 - FEE) / lim, fee=m * FEE, kind="limit", hh=12); s.dn[z] = True; g = err(f, m) if err else f
                if g: R.append(g); s.buy(m, lim, m * FEE)
            if s.F & 4: s.owed = 0.
        follow.v[c] = s.u * p[max(p)]["c"] + s.cash
    return R


follow.v = {}


def write(p, R, kind=True):
    with open(p, "w") as h:
        h.write("time,coin,side,qty,price,fee" + (",kind" if kind else "") + "\n")
        for f in sorted(R, key=lambda f: (f["d"], f["hh"])): h.write(f"{S(f['d'])} {f['hh']}:{f.get('mm', 59)},{f['coin']},{f['side']},{f['qty']:.12g},{f['price']:.12g},{f['fee']:.10g}" + (f",{f['kind']}" if kind else "") + "\n")


def show(A, L, tot, k=40):
    from collections import Counter
    print("замечаний:", len(A), dict(Counter(a[1] for a in A))); [print("  •", t) for _, _, t in A[:k]]
    if tot: print(f"важных сделок по плану {tot['plan']}, выполнено вовремя или позже {tot['done']}; счёт ${tot['v']:.0f}, внесено ${tot['inv']:.0f}"); b = max(tot["inv"], 1); print("потери к плану, $ (плюс — хуже) и % от внесённого: " + "; ".join(f"{q} {v:+.0f} ({v / b * 100:+.1f}%)" for q, v in sorted(L.items(), key=lambda x: -x[1])))


def demo():
    print("*** УЧЕБНЫЕ (ПРИДУМАННЫЕ) ДАННЫЕ: настоящих сделок в файле нет ***"); P = read_plan(SP + "plan.csv"); J = json.load(open(SP + "plan_chk.json")); st = J["t0"]; follow(P, 1, st); e = max(abs(follow.v[c] / (J["v"][c] * next(iter(P[c].values()))["w"]) - 1) for c in P if J["v"][c]); print(f"движок сверки против стенда (все монеты, с {st}): наибольшее расхождение {e:.1e}")
    fp = SP + "fills_UCHEBNYE.csv"; U = 10; big = lambda f, x: f["kind"] == "rule" and abs(x) > 60  # noqa: E731
    write(fp, follow(P, U, st, rnd=random.Random(1))); ok, bad = read_fills(fp); A, L, t = reconcile(P, ok, U, st); print(f"чистый файл: сделок {len(ok)}, замечаний {len(A) + len(bad)}"); show(A, L, t, 5)
    write(fp, follow(P, U, st, rnd=random.Random(2)), False); ok, bad = read_fills(fp); A, L, t = reconcile(P, ok, U, st); print(f"чистый файл без столбца kind: замечаний {len(A) + len(bad)}"); show(A, L, t, 5)
    def fee(f, x): f["fee"] *= 12; return f
    def slip(f, x): f["price"] *= 1.05 if f["side"] == "buy" else .95; return f
    def side(f, x): f["side"] = "sell" if f["side"] == "buy" else "buy"; f["qty"] *= .3; return f
    def px(f, x): return {**f, "price": f["price"] * 1000, "ghost": True}
    ER = {"пропуск": lambda f, x: None, "размер": lambda f, x: {**f, "qty": f["qty"] * .5, "fee": f["fee"] * .5}, "дубль": lambda f, x: [f, {**f, "ghost": True}], "комиссия": fee, "проскальзывание": slip, "не та сторона": side, "цена": px, "чужая монета": lambda f, x: [f, {**f, "coin": "TON", "ghost": True}]}; tb = {k: [0, 0, 0] for k in [*ER, "опоздание", "лишняя сделка", "лимитка пропущена", "строка"]}
    for rep in range(25):
        for k in tb:
            r = random.Random(1000 * rep + len(k)); base = follow(P, U, st); cand = [i for i, f in enumerate(base) if (f["kind"] == "limit" if k == "лимитка пропущена" else f["kind"] == "rule" and f["qty"] * f["price"] > 60) and (f["side"] == "sell" or k not in ("не та сторона",) or True)]
            if not cand: continue
            z = base[r.choice(cand)]; hit = [0]
            def err(f, x):
                if (f["coin"], f["d"], f["kind"]) != (z["coin"], z["d"], z["kind"]) or hit[0] or (z["kind"] == "limit" and abs(f["price"] / z["price"] - 1) > 1e-9):
                    if k == "лишняя сделка" and f["coin"] == z["coin"] and f["d"] > z["d"] and not hit[0] and f["kind"] == "rule" and 0 < x <= 2 * U * 3 and f["qty"] * f["price"] < 40: hit[0] = 1; hit.append(f["d"]); return {**f, "qty": f["qty"] + 150 / f["price"], "fee": f["fee"] + .15}
                    return f
                if k == "лишняя сделка": return f
                hit[0] = 1; hit.append(f["d"])
                if k in ("лимитка пропущена",): return None
                if k == "опоздание": late.append((f, x)); return None
                return ER[k](f, x) if k in ER else f
            late = []; R = follow(P, U, st, err)
            if k == "опоздание" and late:
                f, x = late[0]; d2 = f["d"] + 3
                if d2 not in P[f["coin"]]: continue
                done = [0]
                def err2(g, y):
                    if (g["coin"], g["d"], g["kind"]) == (f["coin"], f["d"], "rule"): return None
                    if (g["coin"], g["d"], g["kind"]) == (f["coin"], d2, "rule"): done[0] = 1; q = P[f["coin"]][d2]["c"]; return [g, {**f, "d": d2, "price": q, "qty": abs(x) / q * .99, "mm": 58}]
                    return g
                R = follow(P, U, st, err2)
                if not done[0]: continue
            elif not hit[0]: continue
            write(fp, R)
            if k == "строка": h = open(fp).read().split("\n"); h[r.randrange(1, len(h) - 2)] = "вчера,BTC,buy,abc,100,0,rule"; open(fp, "w").write("\n".join(h))
            ok, bad = read_fills(fp); A, _, _ = reconcile(P, ok, U, st); A += bad; tb[k][1] += 1; f = any(a[1] == k for a in A); tb[k][0] += f; tb[k][2] += len([a for a in A if a[1] != k])
    for k, (a, b, c) in tb.items(): print(f"  вставлено «{k}»: найдено {a} из {b}, посторонних замечаний на файл {c / max(b, 1):.1f}")
    n, m = sum(v[0] for v in tb.values()), sum(v[1] for v in tb.values()); print(f"всего найдено {n} из {m}")


if __name__ == "__main__":
    a = sys.argv[1:]; opt = lambda k, d=None: a[a.index(k) + 1] if k in a else d  # noqa: E731
    if "--demo" in a: demo(); sys.exit()
    fp = a[0] if a and not a[0].startswith("--") else SP + "fills.csv"
    if not os.path.exists(fp): print(f"Нет файла настоящих сделок {fp}. Формат — в начале скрипта. Проверка на учебных данных: --demo"); sys.exit(1)
    ok, bad = read_fills(fp); A, L, t = reconcile(read_plan(SP + "plan.csv"), ok, float(opt("--unit", 10)), opt("--start"), *(json.load(open(opt(k))) if opt(k) else None for k in ("--units", "--hold"))); show(bad + A, L, t)
