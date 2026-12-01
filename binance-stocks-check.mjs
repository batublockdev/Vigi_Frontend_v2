// Busca tokens de acciones "Binance stock" (prefijo B) con liquidez en Uniswap BSC
const tickers = ['BNCB','BGOOGL','BAMZN','BMETA','BAAPL','BMSFT','BNVDA','BTSLA','BMSTR','BCOIN','BHOOD','BPLTR','BSND','BXRP','BSOL','BIBIT','BSPY','BQQQ','BGLDG','BUSD'];
const found = [];
for (const t of tickers) {
  try {
    const r = await fetch('https://api.dexscreener.com/latest/dex/search?q=' + t);
    const j = await r.json().catch(() => ({}) );
    const uni = (j.pairs || []).filter(p => p.chainId === 'bsc' && p.dexId === 'uniswap' && p.baseToken.symbol === t && (p.liquidity?.usd || 0) > 1000);
    if (uni.length) {
      const b = uni.sort((a, b2) => (b2.liquidity?.usd || 0) - (a.liquidity?.usd || 0))[0];
      const entry = {
        symbol: t,
        address: b.baseToken.address,
        liq: Math.round(b.liquidity?.usd || 0),
        pair: b.baseToken.symbol + '/' + b.quoteToken.symbol,
        price: b.priceUsd,
        name: b.baseToken.name || '',
      };
      found.push(entry);
      console.log(t.padEnd(8), entry.address, '$' + entry.liq.toLocaleString(), 'price', entry.price, '|', entry.name);
    } else {
      await new Promise(s => setTimeout(s, 300));
    }
  } catch (e) { console.log(t, 'ERR', e.message.slice(0, 60)); }
  await new Promise(s => setTimeout(s, 300));
}
console.log('---', found.length, 'tokens B* con liq Uniswap');
console.log(JSON.stringify(found, null, 2));
