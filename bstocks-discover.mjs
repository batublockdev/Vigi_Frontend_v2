// Descubre tokens bStocks (tokenized stocks de Binance) en BSC con liq en Uniswap
const queries = ['bStocks', 'bStock', 'tokenized stock'];
const seen = new Map();
for (const q of queries) {
  const r = await fetch('https://api.dexscreener.com/latest/dex/search?q=' + encodeURIComponent(q));
  const j = await r.json().catch(() => ({}) );
  for (const p of (j.pairs || [])) {
    if (p.chainId !== 'bsc') continue;
    const isUni = p.dexId === 'uniswap';
    const name = (p.baseToken.name || '') + ' ' + (p.quoteToken.name || '');
    const sym = p.baseToken.symbol;
    // bStocks: nombre contiene 'bStocks' o symbol prefijo B + 3-5 letras
    if (!name.toLowerCase().includes('bst') && !/^B[A-Z]{2,6}$/.test(sym)) continue;
    const key = p.baseToken.address.toLowerCase();
    const prev = seen.get(key);
    const liq = p.liquidity?.usd || 0;
    if (!prev || liq > prev.liq) seen.set(key, {
      symbol: sym, name: p.baseToken.name, address: p.baseToken.address,
      liqUni: isUni ? Math.round(liq) : 0, liqTotal: Math.round(liq),
      dex: p.dexId, price: p.priceUsd,
    });
  }
  await new Promise(s => setTimeout(s, 400));
}
const arr = [...seen.values()].sort((a,b) => b.liqUni - a.liqUni || b.liqTotal - a.liqTotal);
for (const t of arr) console.log(t.symbol.padEnd(8), t.liqUni ? '$'+t.liqUni.toLocaleString() : 'uni:0', '| total $'+t.liqTotal.toLocaleString(), '|', t.name, '|', t.address);
console.log('---', arr.length, 'tokens bStocks encontrados');
