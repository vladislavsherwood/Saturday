// c9n, круг 0: воспроизведение основы (черновик combo8 списком = мини + множитель с «У») и время прогона
const N = require('./c9n_lib.js'); N.tee('r0');
let t = Date.now(); console.log('расхождение форм:', N.eqCheck().toExponential(2), (Date.now() - t) / 1000 + ' с');
t = Date.now(); const r = N.run('основа (мини + множитель)', N.POLU); console.log('время C.run', (Date.now() - t) / 1000 + ' с');
