"""c10c: календарь разлоков (research/c10c_journal.md).
Источник — открытый набор DefiLlama (без ключа): https://defillama-datasets.llama.fi/emissionsIndex (список токенов, события, категории)
и https://defillama-datasets.llama.fi/emissions/<slug> (documentedData: по каждой секции аллокации накопленный разлок по дням, прошлое и будущее).
(api.llama.fi/emissions и /emission/<slug> — платные, 402.)

Что делает:
  1) берёт монеты стенда (scratchpad/c10c/names.json) + монеты Binance (USDT-пары) с расписанием DefiLlama;
  2) по каждой — дневной накопленный разлок (сумма секций, без 'burned'), разбивка по типам получателей
     (team = insiders, inv = privateSale, eco = noncirculating/ecosystem/community, pub = airdrop/publicSale, emis = farming/staking/liquidity, unk = Uncategorized/прочее);
  3) клифф дня = сумма по секциям max(0, прирост дня − max(медиана прироста за 30 дн до, за 30 дн после)) (скачок сверх линейного темпа);
  4) цены монет вне стенда — Binance daily (data-api.binance.vision) → cache/c10c_px.json.
Выход: cache/c10c_unlocks.json — { meta, coins: { SYM: { slug, gecko, grp, d0, cum (доля max, по дням от d0), cumT {тип: …}, ev: [[дата, %разлоч., токены, тип, доля клиффа]] } } }.
Ручные графики (HYPE — нет в DefiLlama) — c10c_manual.json (добавляются тем же форматом).
Запуск: python3 -I c10c_data.py [--nodl]
"""
import json, os, sys, subprocess, datetime, statistics

APP = os.path.dirname(os.path.abspath(__file__))
SP = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c10c/'
DL = SP + 'dl/'
os.makedirs(DL, exist_ok=True)
NODL = '--nodl' in sys.argv


def get(url, path, force=False):
    if os.path.exists(path) and os.path.getsize(path) > 100 and (NODL or not force):
        return True
    if NODL:
        return False
    r = subprocess.run(['curl', '-s', '-m', '120', '-o', path, '-w', '%{http_code}', url], capture_output=True, text=True)
    return r.stdout.strip() == '200'


get('https://defillama-datasets.llama.fi/emissionsIndex', DL + 'index.json')
get('https://data-api.binance.vision/api/v3/exchangeInfo?permissions=SPOT', DL + 'exinfo.json')
IDX = json.load(open(DL + 'index.json'))['data']
BN = sorted(set(q['baseAsset'] for q in json.load(open(DL + 'exinfo.json'))['symbols'] if q['quoteAsset'] == 'USDT'))
NAMES = json.load(open(SP + 'names.json'))
GRP = {}
for g, v in NAMES.items():
    for c in v:
        GRP.setdefault(c[0], g)
GRP.setdefault('LIT', 'mine')
ALIAS = {'RNDR': 'RENDER'}
# символ → запись индекса (с событиями); неоднозначные/ошибочные совпадения — вручную
SKIP_SLUG = {'aerodrome-slipstream', 'qidao', 'polkadot-treasury', 'polygon-bridge', 'starknet-bridge', 'megaeth-bridge', 'sophon-bridge', 'xai-bridge', 'hyphen', 'stella',
             'merit-circle', 'pheasant-network', 'ooia'}
FIX = {'GRAM': 'TON'}  # символ в индексе DefiLlama → наш символ


def sym(e):
    s = (e.get('tokenPrice') or [{}])[0].get('symbol', '?').upper()
    return FIX.get(s, s)


cand = {}
for e in IDX:
    s, slug = sym(e), e.get('protocolSlug')
    if e.get('name') == 'Pudgy Penguins':
        s = 'PENGU'
    if not slug or slug in SKIP_SLUG or not e.get('events'):
        continue
    if s in GRP or s in BN or s == 'PENGU':
        if s in cand:  # дубль символа: берём запись с большим числом событий
            if len(e['events']) <= len(cand[s]['events']):
                continue
        cand[s] = e
# есть в наборе DefiLlama, но нет в emissionsIndex (найдено перебором slug)
EXTRA = {'HYPE': 'hyperliquid', 'ONDO': 'ondo-finance', 'NEAR': 'near', 'VVV': 'venice', 'ASTER': 'aster', 'XPL': 'plasma', 'BERA': 'berachain', 'IP': 'story',
         'KAITO': 'kaito', 'TIA': 'celestia'}
for s, slug in EXTRA.items():
    if s not in cand and (s in GRP or s in BN):
        cand[s] = {'protocolSlug': slug, 'events': [1], 'name': slug, 'gecko_id': None}
print('кандидатов', len(cand))

TYP = {'insiders': 'team', 'privateSale': 'inv', 'noncirculating': 'eco', 'ecosystem': 'eco', 'community': 'eco', 'airdrop': 'pub', 'publicSale': 'pub',
       'farming': 'emis', 'staking': 'emis', 'liquidity': 'emis'}
D = lambda ts: datetime.datetime.fromtimestamp(ts, datetime.timezone.utc).strftime('%Y-%m-%d')
out = {}
for s, e in sorted(cand.items()):
    slug = e['protocolSlug']
    p = DL + 'em_' + slug.replace('/', '_') + '.json'
    if not get('https://defillama-datasets.llama.fi/emissions/' + slug, p):
        print('нет файла', s, slug)
        continue
    try:
        d = json.load(open(p))
    except Exception:
        print('плохой файл', s, slug)
        continue
    cats = d.get('categories') or {}
    sec2t = {}
    for c, labs in cats.items():
        for lb in labs:
            sec2t[lb] = 'burn' if c == 'burned' else TYP.get(c, 'unk')
    secs = (d.get('documentedData') or {}).get('data') or []
    if not secs:
        secs = d.get('data') or []
    if not secs:
        print('нет рядов', s, slug)
        continue
    # общий календарь дней
    t0 = min(x['data'][0]['timestamp'] for x in secs if x.get('data'))
    t1 = max(x['data'][-1]['timestamp'] for x in secs if x.get('data'))
    n = int((t1 - t0) // 86400) + 1
    if n > 20000:
        continue
    cum = [0.0] * n
    cumT = {}
    cl = [0.0] * n
    clT = [dict() for _ in range(n)]
    for x in secs:
        lb, rows = x.get('label'), x.get('data') or []
        t = sec2t.get(lb, 'unk')
        if t == 'burn' or not rows:
            continue
        a = [None] * n
        for r in rows:
            k = int((r['timestamp'] - t0) // 86400)
            if 0 <= k < n:
                a[k] = float(r.get('unlocked') or 0)
        last = 0.0
        for k in range(n):  # перенос вперёд
            if a[k] is None:
                a[k] = last
            last = a[k]
        ct = cumT.setdefault(t, [0.0] * n)
        inc = [0.0] + [max(0.0, a[k] - a[k - 1]) for k in range(1, n)]
        for k in range(n):
            cum[k] += a[k]
            ct[k] += a[k]
            if inc[k] <= 0:
                continue
            lo, hi = inc[max(1, k - 30):k], inc[k + 1:k + 31]
            med = max(statistics.median(lo) if lo else 0.0, statistics.median(hi) if hi else 0.0)  # линейный темп до и после (расписание известно)
            j = inc[k] - med
            if j > 0:
                cl[k] += j
                clT[k][t] = clT[k].get(t, 0) + j
    mx = max(cum) or 1.0
    ev = []
    for k in range(1, n):
        if cl[k] > 0 and cum[k - 1] > 0:
            pct = cl[k] / cum[k - 1] * 100
            if pct >= 0.1:
                tt = max(clT[k].items(), key=lambda z: z[1])[0]
                ev.append([D(t0 + k * 86400), round(pct, 3), round(cl[k]), tt, {q: round(v / cl[k], 2) for q, v in clT[k].items()}])
    out[s] = {'slug': slug, 'gecko': e.get('gecko_id'), 'name': e.get('name'), 'grp': GRP.get(s, 'bn' if s in BN else '-'), 'd0': D(t0),
              'cum': [round(v / mx, 5) for v in cum], 'cumT': {q: [round(v / mx, 4) for v in a] for q, a in cumT.items()}, 'max': mx, 'ev': ev}
# ручные графики (официальная документация проектов)
mp = os.path.join(APP, 'cache', 'c10c_manual.json')
if os.path.exists(mp):
    for s, v in json.load(open(mp)).items():
        if not s.startswith('_'):
            out[s] = v
json.dump({'meta': {'src': 'defillama-datasets.llama.fi/emissions/<slug> (documentedData), emissionsIndex; ручные — c10c_manual.json',
                    'built': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d'), 'ev': '[дата, клифф % от разлоченного накануне, токены, основной тип, доли типов]',
                    'types': 'team/inv/eco/pub/emis/unk'}, 'coins': out}, open(os.path.join(APP, 'cache', 'c10c_unlocks.json'), 'w'), separators=(',', ':'))
print('монет', len(out))

# цены Binance для монет вне стенда
px_p = os.path.join(APP, 'cache', 'c10c_px.json')
px = json.load(open(px_p)) if os.path.exists(px_p) else {}
for s, v in out.items():
    if v['grp'] != 'bn' or s in px or NODL:
        continue
    rows, st = [], 1500000000000
    while True:
        f = DL + 'k.json'
        if not get(f'https://data-api.binance.vision/api/v3/klines?symbol={s}USDT&interval=1d&limit=1000&startTime={st}', f, force=True):
            break
        r = json.load(open(f))
        if not isinstance(r, list) or not r:
            break
        rows += r
        if len(r) < 1000:
            break
        st = r[-1][0] + 86400000
    if rows:
        px[s] = {'t': [int(x[0] // 1000) for x in rows], 'o': [float(x[1]) for x in rows], 'h': [float(x[2]) for x in rows], 'l': [float(x[3]) for x in rows], 'c': [float(x[4]) for x in rows]}
        print('цены', s, len(rows))
json.dump(px, open(px_p, 'w'), separators=(',', ':'))
print('цен', len(px))
