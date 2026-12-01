import { createPublicClient, http, getContract, parseAbi } from 'viem';

import { getAddress } from 'viem';
const client = createPublicClient({ transport: http('https://bsc-dataseed.binance.org') });
const cs = (a) => getAddress(a.toLowerCase());
const factory = cs('0x9c482395b75aa3194c18e8e341ebda84ab3ed4fb');
const USDT = cs('0x55d398326f99059fF775485246999027B3197955');
const WBNB = cs('0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c');
const FEES = [100, 500, 3000, 10000];

const tokens = JSON.parse(await import('fs').then(fs => fs.readFileSync('/tmp/tokens.json','utf8')));
const f = getContract({ address: factory, abi: parseAbi(['function getPool(address,address,uint24) view returns (address)']), client });

const results = [];
for (const t of tokens) {
  const a = cs(t.address);
  const found = { usdt: null, wbnb: null };
  for (const fee of FEES) {
    if (!found.usdt && a !== USDT) { const p = await f.read.getPool([a, USDT, fee]); if (p !== '0x0000000000000000000000000000000000000000') found.usdt = { fee, pool: p }; }
    if (!found.wbnb && a !== WBNB) { const p = await f.read.getPool([a, WBNB, fee]); if (p !== '0x0000000000000000000000000000000000000000') found.wbnb = { fee, pool: p }; }
    if (found.usdt && found.wbnb) break;
  }
  results.push({ symbol: t.symbol, address: a, usdt: found.usdt, wbnb: found.wbnb });
  console.log(t.symbol, found.usdt ? `USDT(fee ${found.usdt.fee})` : '-', found.wbnb ? `WBNB(fee ${found.wbnb.fee})` : '-');
}
await import('fs').then(fs => fs.writeFileSync('/tmp/pools.json', JSON.stringify(results, null, 2)));
const withLiq = results.filter(r => r.usdt || r.wbnb).length;
console.log(`\nCon pool Uniswap V3: ${withLiq}/${results.length}`);
