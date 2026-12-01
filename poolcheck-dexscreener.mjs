import fs from 'fs';
const tokens = JSON.parse(fs.readFileSync('/tmp/tokens.json','utf8'));
const out = [];
for (const t of tokens) {
  const r = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${t.address}`);
  if (r.status === 429) { await new Promise(s=>setTimeout(s,3000)); continue; }
  const j = await r.json().catch(()=>({}));
  const pairs = (j.pairs||[]).filter(p => p.chainId==='bsc' && p.dexId==='uniswap' && (p.liquidity?.usd||0) > 1000);
  const best = pairs.sort((a,b)=>(b.liquidity?.usd||0)-(a.liquidity?.usd||0))[0];
  out.push({ ...t, uniLiquidityUsd: best?.liquidity?.usd || 0, pair: best ? `${best.baseToken.symbol}/${best.quoteToken.symbol}` : null, version: best?.labels?.join(',') || null });
  console.log(t.symbol.padEnd(11), out[out.length-1].uniLiquidityUsd ? `$${Math.round(out[out.length-1].uniLiquidityUsd).toLocaleString()} ${out[out.length-1].pair}` : 'SIN LIQUIDEZ UNISWAP');
  await new Promise(s=>setTimeout(s,250));
}
fs.writeFileSync('/tmp/uni-liquid.json', JSON.stringify(out,null,2));
const ok = out.filter(t=>t.uniLiquidityUsd>0);
console.log(`\nRESUMEN: ${ok.length}/${out.length} con liquidez en Uniswap (BSC)`);
console.log('CON liquidez:', ok.map(t=>t.symbol).join(', '));
console.log('SIN liquidez:', out.filter(t=>!t.uniLiquidityUsd).map(t=>t.symbol).join(', '));
