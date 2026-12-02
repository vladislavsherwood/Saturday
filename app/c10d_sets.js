/* c10d: наборы механизмов по кругам (имя → фабрика механизма). */
const T = (s) => Math.round(Date.parse(s + 'T00:00:00Z') / 864e5);
module.exports = {
  base: () => ({}),
};
