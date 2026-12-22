/* c22: свежие данные стенда (research/c22_journal.md). Подключается первым в скриптах c22:
   чтение app/cache/<файл> и app/found/{market_extra,liq_extra}.json подменяется на scratchpad/c22/dcache/<файл>, если он там есть
   (ряды пересобраны app/c22_data.py; файлы репозитория не трогаются). Выгрузка страниц — scratchpad/agent_data (agent_sim.js по умолчанию). */
const fs = require('fs'), path = require('path');
const DC = '/tmp/claude-0/s/340590105700/scratchpad/c22/dcache/';
const APP = __dirname + '/';
const MAP = (p) => {
  if (typeof p !== 'string') return p;
  const a = path.resolve(p);
  if (a.startsWith(APP + 'cache/')) { const f = DC + a.slice((APP + 'cache/').length); if (fs.existsSync(f)) return f; }
  if (a === APP + 'found/market_extra.json' || a === APP + 'found/liq_extra.json') { const f = DC + path.basename(a); if (fs.existsSync(f)) return f; }
  return p;
};
if (!fs.__c22) {
  const rf = fs.readFileSync; fs.readFileSync = function (p, ...a) { return rf.call(fs, MAP(p), ...a); };
  fs.__c22 = true;
}
module.exports = { DC, MAP };
