"""c10a: история сделок опционов Deribit (открытый history.deribit.com, без ключа) — выборка раз в 7 дней,
до 1000 сделок с 00:00 UTC дня (по 24 ч). Сырые сделки -> scratchpad/c10a/raw_<валюта>.json.gz,
сводка (улыбка, спред, ATM IV по датам) строится c10a_iv.py.  Запуск: python3 c10a_data.py [BTC ETH USDC SOL]"""
import json, gzip, sys, time, os, urllib.request, datetime as dt
OUT = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c10a/'
URL = 'https://history.deribit.com/api/v2/public/get_last_trades_by_currency_and_time?currency={c}&kind=option&start_timestamp={a}&end_timestamp={b}&count=1000&sorting=asc'
START = {'BTC': '2016-12-01', 'ETH': '2019-03-01', 'USDC': '2022-01-01', 'SOL': '2022-01-01'}
END = {'SOL': '2023-12-31'}
def get(u):
    for k in range(5):
        try:
            with urllib.request.urlopen(u, timeout=60) as r: return json.load(r)['result']
        except Exception as e:
            time.sleep(2 + 3 * k)
    return {'trades': []}
for cur in (sys.argv[1:] or ['BTC', 'ETH', 'USDC', 'SOL']):
    fn = OUT + f'raw_{cur}.json.gz'; done = {}
    if os.path.exists(fn): done = json.load(gzip.open(fn, 'rt'))
    d = dt.date.fromisoformat(START[cur]); end = dt.date.fromisoformat(END.get(cur, '2026-11-30'))
    while d <= end:
        k = d.isoformat()
        if k not in done:
            a = int(dt.datetime(d.year, d.month, d.day, tzinfo=dt.timezone.utc).timestamp() * 1000)
            res = get(URL.format(c=cur, a=a, b=a + 86400000))
            done[k] = [[t['timestamp'], t['instrument_name'], t['price'], t.get('mark_price'), t.get('iv'), t.get('index_price'), 1 if t['direction'] == 'buy' else -1, t['amount']] for t in res.get('trades', [])]
            time.sleep(0.25)
            if len(done) % 25 == 0:
                json.dump(done, gzip.open(fn, 'wt')); print(cur, k, len(done[k]), flush=True)
        d += dt.timedelta(days=7)
    json.dump(done, gzip.open(fn, 'wt')); print(cur, 'done', len(done), flush=True)
