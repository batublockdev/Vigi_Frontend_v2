// API: liquidez real de tokens en DEXs BSC vía DexScreener
// GET /api/token-liquidity                      → liquidez de todos los ALL_TOKENS
// GET /api/token-liquidity?address=0x..         → un token
// GET /api/token-liquidity?addresses=0x..,0x..  → varios (chunk de 1: el batch de DexScreener recorta a 30 pares)
//
// Respuesta: { total, liquid, minLiquidityUsd, tokens: [{ address, symbol, liquidityUsd, dex, pair, priceUsd, poolLiquid }] }

import { NextRequest, NextResponse } from 'next/server';
import { ALL_TOKENS, MIN_LIQUIDITY_USD } from '@/lib/tokens';

const DEXSCREENER = 'https://api.dexscreener.com/latest/dex';

type LiquidityEntry = {
  address: string;
  symbol: string;
  liquidityUsd: number;
  dex: string;
  pair: string | null;
  priceUsd: string | null;
  poolLiquid: boolean;
};

// Cache en memoria (10 min) — evita rate limits (DexScreener: 300 req/min)
const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { data: LiquidityEntry; expires: number }>();

interface DexPair {
  chainId: string;
  dexId: string;
  baseToken: { address: string; symbol: string; name?: string };
  quoteToken: { symbol: string };
  liquidity?: { usd?: number };
  priceUsd?: string;
}

function toEntry(address: string, pairs: DexPair[]): LiquidityEntry {
  const lower = address.toLowerCase();
  const bsc = pairs
    .filter((p) => p.chainId === 'bsc' && p.baseToken.address.toLowerCase() === lower)
    .sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0));
  const best = bsc[0];
  return {
    address,
    symbol: best?.baseToken.symbol || '',
    liquidityUsd: Math.round(best?.liquidity?.usd || 0),
    dex: best?.dexId || '',
    pair: best ? `${best.baseToken.symbol}/${best.quoteToken.symbol}` : null,
    priceUsd: best?.priceUsd || null,
    poolLiquid: (best?.liquidity?.usd || 0) >= MIN_LIQUIDITY_USD,
  };
}

// Fetch individual por token — el endpoint batch de DexScreener recorta la respuesta
// a 30 pares totales, lo que dejaba tokens sin datos
async function fetchLiquidity(address: string): Promise<LiquidityEntry> {
  const key = address.toLowerCase();
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.data;

  const res = await fetch(`${DEXSCREENER}/tokens/${address}`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`DexScreener HTTP ${res.status}`);
  const json = (await res.json()) as { pairs?: DexPair[] };
  const entry = toEntry(address, json.pairs || []);
  cache.set(key, { data: entry, expires: Date.now() + CACHE_TTL_MS });
  // pacing suave: ~200ms entre llamadas para no golpear el rate limit
  await new Promise((s) => setTimeout(s, 200));
  return entry;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const singleAddr = searchParams.get('address');
    const multiAddr = searchParams.get('addresses');

    if (singleAddr) {
      return NextResponse.json(await fetchLiquidity(singleAddr));
    }

    const addresses = multiAddr
      ? multiAddr.split(',').map((a) => a.trim()).filter(Boolean)
      : ALL_TOKENS.map((t) => t.address);
    // dedupe
    const unique = [...new Set(addresses.map((a) => a.toLowerCase()))];

    // Servir del cache primero; solo fetch los faltantes
    const entries: LiquidityEntry[] = [];
    const toFetch: string[] = [];
    for (const a of unique) {
      const hit = cache.get(a);
      if (hit && hit.expires > Date.now()) entries.push(hit.data);
      else toFetch.push(a);
    }
    for (const a of toFetch) {
      try {
        entries.push(await fetchLiquidity(a));
      } catch {
        // si falla uno, seguimos con el resto
      }
    }

    const liquid = entries.filter((e) => e.poolLiquid);
    return NextResponse.json({
      total: entries.length,
      liquid: liquid.length,
      minLiquidityUsd: MIN_LIQUIDITY_USD,
      tokens: entries.sort((a, b) => b.liquidityUsd - a.liquidityUsd),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
