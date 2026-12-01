"""c8: новые ряды для 10 кругов улучшения combo7 (research/c8_journal.md) → cache/c8_mkt.json.

Источники (без ключей, через прокси):
  CoinMetrics community API v4 — BTC: SplyExNtv (резервы бирж, BTC), FlowInExNtv / FlowOutExNtv (потоки на/с бирж), IssTotUSD (выпуск, $ → Puell),
      HashRate, SplyCur, CapMrktCurUSD, CapMVRVCur; ETH: SplyExNtv, FlowIn/Out, SplyCur; USDT, USDC: SplyCur (эмиссия стейблов).
  Deribit public get_tradingview_chart_data — квартальные фьючерсы BTC (последняя пятница марта/июня/сентября/декабря) с 2017-01 и BTC-PERPETUAL с 2018-08;
      свеча 1D Deribit — с 08:00 UTC до 08:00 UTC следующего дня, поэтому значение помечено датой закрытия (D+1).
  bitcoin-data.com /v1/sopr — SOPR BTC (бесплатно только последние ~4 года, с 2022-12; лимит 15 запросов в сутки) — только для диагностики.
Недоступно (проверено 2026-12-01): Glassnode (401, ключ), CoinGlass (ликвидации, ключ/500), Farside ETF-потоки (403 Cloudflare),
  Binance fapi/dapi (451, регион), Bybit (403), скос 25Δ и структура DVOL у Deribit — только текущий снимок.
Запуск: python3 c8_data.py
"""
import json, urllib.request, time, datetime as dt, os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cache', 'c8_mkt.json')


def cm(asset, metrics, start='2014-01-01'):
    out = {}
    url = (f"https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets={asset}&metrics={','.join(metrics)}"
           f"&frequency=1d&start_time={start}&page_size=10000")
    while url:
        d = json.load(urllib.request.urlopen(url, timeout=120))
        for r in d['data']:
            for m in metrics:
                if r.get(m) is not None:
                    out.setdefault(m, {})[r['time'][:10]] = float(r[m])
        url = d.get('next_page_url')
        time.sleep(0.5)
    return out


MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']


def lastfri(y, m):
    d = (dt.date(y, m + 1, 1) - dt.timedelta(days=1)) if m < 12 else dt.date(y, 12, 31)
    while d.weekday() != 4:
        d -= dt.timedelta(days=1)
    return d


def closeday(ticks):
    # свеча Deribit 1D начинается в 08:00 UTC дня D и закрывается в 08:00 UTC дня D+1 → значение известно в сутки D+1 (UTC), им и помечаем (без заглядывания)
    return [dt.datetime.fromtimestamp(t / 1000 + 86400, dt.timezone.utc).date().isoformat() for t in ticks]


def perp():
    url = ('https://www.deribit.com/api/v2/public/get_tradingview_chart_data?instrument_name=BTC-PERPETUAL'
           f'&start_timestamp=1470000000000&end_timestamp={int(time.time() * 1000)}&resolution=1D')
    r = json.load(urllib.request.urlopen(url, timeout=60))['result']
    return {'d': closeday(r['ticks']), 'c': r['close']}


def deribit(today):
    out = {}
    for y in range(2017, today.year + 2):
        for m in (3, 6, 9, 12):
            e = lastfri(y, m)
            name = f"BTC-{e.day}{MON[m - 1]}{str(y)[2:]}"
            ms = lambda d: int(dt.datetime.combine(d, dt.time(), tzinfo=dt.timezone.utc).timestamp() * 1000)
            st, en = ms(e - dt.timedelta(days=200)), ms(min(e, today))
            if st >= en:
                continue
            url = (f"https://www.deribit.com/api/v2/public/get_tradingview_chart_data?instrument_name={name}"
                   f"&start_timestamp={st}&end_timestamp={en}&resolution=1D")
            try:
                r = json.load(urllib.request.urlopen(url, timeout=60))['result']
            except Exception as ex:  # noqa
                print(name, 'нет', str(ex)[:60]); continue
            if r.get('status') != 'ok' or not r.get('ticks'):
                continue
            out[name] = {'exp': e.isoformat(), 'd': closeday(r['ticks']), 'c': r['close'], 'v': r['volume']}
            time.sleep(0.3)
    return out


def main():
    res = {'cm': {}, 'drb': {}, 'sopr': {}}
    res['cm']['btc'] = cm('btc', ['SplyExNtv', 'FlowInExNtv', 'FlowOutExNtv', 'IssTotUSD', 'HashRate', 'SplyCur', 'CapMrktCurUSD', 'CapMVRVCur'])
    res['cm']['eth'] = cm('eth', ['SplyExNtv', 'FlowInExNtv', 'FlowOutExNtv', 'SplyCur'])
    res['cm']['usdt'] = cm('usdt', ['SplyCur'])
    res['cm']['usdc'] = cm('usdc', ['SplyCur'])
    res['drb'] = deribit(dt.date.today())
    res['perp'] = perp()
    try:
        d = json.load(urllib.request.urlopen('https://bitcoin-data.com/v1/sopr', timeout=60))
        res['sopr'] = {x['d']: x['sopr'] for x in d}
    except Exception as ex:  # noqa
        print('SOPR недоступен:', str(ex)[:80])
    json.dump(res, open(OUT, 'w'))
    for a in res['cm']:
        for m, v in res['cm'][a].items():
            ks = sorted(v); print(a, m, len(ks), ks[0], ks[-1])
    print('Deribit квартальных:', len(res['drb']), 'перп дней:', len(res['perp']['d']), 'SOPR дней:', len(res['sopr']))


if __name__ == '__main__':
    main()
