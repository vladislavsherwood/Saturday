/* c26 круг 0: движок c26_lib = c22_px.edge / c22_port.port (расхождение), база, скорость. */
const Q = require('./c26_lib.js'); const { B, L, PF, P0, dec, sim, USER, UNIQ, SF } = Q; const lg = Q.log('r0'); const { P, C, F75p } = B;
let mx = 0, my = 0, n = 0, bad = ''; for (const X of [...UNIQ, ...USER.map((u) => u.X), ...L.G.mine]) { const D = dec(X, P0); for (const lag of [0, 1]) { const e = Math.log1p(P.edge(X, C.mini, lag, 'full', false, F75p).e / 100), r = sim(X, D, 0, X.n, lag), d = Math.abs(e - Math.log(r.v / r.dca)); if (d > mx) { mx = d; bad = X.name; } n++; } }
let t = Date.now(); const p = Q.portOf((X) => dec(X, P0)); const tp = Date.now() - t; const b = B.pfBase(F75p); b.full.forEach(([, v], k) => { my = Math.max(my, Math.abs(v - p.x[k])); });
t = Date.now(); const w = Q.wideOf((X) => dec(X, P0)); const tw = Date.now() - t;
lg(`равенство: монеты ${n} прогонов, макс |Δлог| ${mx.toExponential(1)} (${bad}); портфель ${b.full.length} стартов, макс |Δлог| ${my.toExponential(1)}`);
lg(`база: портфель медиана ${p.med.toFixed(3)} (×${Math.exp(p.med).toFixed(2)}) p10 ${p.p10.toFixed(3)}; DCA медиана ${p.dmed.toFixed(3)} (×${Math.exp(p.dmed).toFixed(2)}) p10 ${p.dp10.toFixed(3)}; широкая мера ${w.mean.toFixed(3)} (медиана ${w.med.toFixed(3)}, монет ${w.n})`);
lg(`скорость: портфель ${tp} мс, широкая ${tw} мс; логических порогов ${Object.keys(Q.TH).length}`);
