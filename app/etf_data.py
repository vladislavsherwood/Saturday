"""etf: дневные нетто-потоки спотовых ETF на BTC (США) для research/etf_journal.md → cache/etf_flows.json.

Источник BTC: TFTC «The Commoner Bitcoin ETF Tracker» — открытый JSON (CC BY 4.0), https://www.tftc.io/bitcoin-etf-flows/data.json
  (агрегаты SoSoValue, по фондам — issuer disclosures / Farside до середины 2026; цена BTC — mempool.space, отметка ≈ 21:00 UTC).
Поля дня (days[]):
  date             — торговый день США (YYYY-MM-DD), только дни торгов (без выходных и праздников США);
  netFlowUsd       — нетто-поток всех фондов за день, $ (сумма perEtfUsd; без разбивки — vendorNetFlowUsd);
  vendorNetFlowUsd — итог поставщика (SoSoValue), $;
  totalNetAssetsUsd— суммарные чистые активы ETF, $ (только с 2025-05-06, раньше null);
  btcCloseUsd      — цена BTC на ≈ 21:00 UTC дня, $;
  perEtfUsd        — поток по фондам, $: IBIT, FBTC, GBTC, BTC (мини-траст Grayscale, с 2024-07), ARKB, BITB, HODL, BRRR, BTCO, BTCW, EZBC, MSBT (с 2026), DEFI.
Время: поток дня D публикуется после закрытия США (вечер D / утро D+1 UTC) — в стенде он считается известным с дня D+1 (etf_lib.js, сдвиг s = 1; проверка s = 2).

ETH ETF (с 2024-07): бесплатной открытой истории не найдено (проверено 2026-12-01): SoSoValue api/gw — 403 Cloudflare; Farside — 403 Cloudflare;
  DefiLlama etfs.llama.fi — 402 (платный план); The Block charts API — 410 (закрыт); TFTC — только BTC (ethereum-etf-flows — 404); Glassnode — ключ;
  CoinStats — страница отдаёт только последние ≈ 20 торговых дней (initialNetflow), API — с ключом. Сохраняю этот снимок для раздела «сейчас» (не для проверки).
Запуск: python3 etf_data.py
"""
import json, os, re, urllib.request, datetime as dt

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'cache', 'etf_flows.json')
UA = {'User-Agent': 'Mozilla/5.0 (research script)'}


def get(url, timeout=60):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout).read()


def main():
    d = json.loads(get('https://www.tftc.io/bitcoin-etf-flows/data.json'))
    days = d['days']
    assert days and all(k in days[0] for k in ('date', 'netFlowUsd', 'perEtfUsd')), 'формат TFTC изменился'
    meta = {k: v for k, v in d.items() if k != 'days'}
    out = {
        'about': 'Дневные нетто-потоки спотовых BTC ETF США (TFTC, CC BY 4.0, данные SoSoValue). Описание полей — etf_data.py; индикаторы — etf_lib.js.',
        'fields': {
            'date': 'торговый день США', 'netFlowUsd': 'нетто-поток всех фондов, $', 'vendorNetFlowUsd': 'итог SoSoValue, $',
            'totalNetAssetsUsd': 'чистые активы всех ETF, $ (с 2025-05-06)', 'btcCloseUsd': 'цена BTC ≈ 21:00 UTC, $',
            'perEtfUsd': 'поток по фондам, $ (IBIT, FBTC, GBTC, BTC — мини Grayscale, ARKB, BITB, HODL, BRRR, BTCO, BTCW, EZBC, MSBT, DEFI)'},
        'timing': 'поток дня D известен для решения с D+1 (после закрытия США); в etf_lib.js — сдвиг s = 1 (и проверка s = 2)',
        'source': meta, 'fetched': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), 'btc': days,
        'eth': {'history': None, 'note': 'бесплатной открытой истории потоков ETH ETF не найдено (SoSoValue/Farside — 403 Cloudflare, DefiLlama — 402, The Block — 410, '
                'TFTC — только BTC, Glassnode/CoinStats API — ключ); snapshot — последние ≈ 20 дней со страницы CoinStats (только «сейчас»)'},
    }
    try:
        s = get('https://coinstats.app/etf/ethereum/').decode('utf8', 'ignore')
        k = s.find('initialNetflow')
        rows = re.findall(r'timestamp\\?":(\d{13}),\\?"flowUsd\\?":(-?[\d.]+),\\?"priceUsd\\?":([\d.]+)', s[k:k + 200000])
        out['eth']['snapshot'] = [{'date': dt.datetime.fromtimestamp(int(t) / 1000, dt.timezone.utc).strftime('%Y-%m-%d'), 'netFlowUsd': float(f), 'ethUsd': float(p)} for t, f, p in rows]
        out['eth']['snapshot_source'] = 'https://coinstats.app/etf/ethereum/ (страница, initialNetflow)'
    except Exception as e:  # снимок необязателен
        out['eth']['snapshot_error'] = str(e)[:200]
    with open(OUT, 'w') as f:
        json.dump(out, f, separators=(',', ':'))
    print(f"{OUT}: BTC {len(days)} дней {days[0]['date']} … {days[-1]['date']}; ETH снимок {len(out['eth'].get('snapshot') or [])} дней")


if __name__ == '__main__':
    main()
