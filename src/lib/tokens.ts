// ============ TOKENS BNB CHAIN (BSC — Chain ID 56) ============
// Depurado 2026-11-26: solo tokens con liquidez verificada en DEXs (Uniswap/PancakeSwap)
// Fuente: chequeo DexScreener (scripts poolcheck-dexscreener.mjs / bstocks-discover.mjs)
// Todos los tokens usan 18 decimals en BSC (excepto DOGE: 8, FLOKI: 9)

export type TokenCategory = 'crypto' | 'wrapped' | 'stable' | 'defi' | 'rwa' | 'stock' | 'meme' | 'commodity' | 'portfolio';

export interface TokenInfo {
  symbol: string;
  name: string;
  address: string;
  decimals: number;
  color: string;
  category: TokenCategory;
  chain: 'BNB';
  chainId: number;
  desc: string;
}

export const CHAIN_COLORS: Record<string, string> = {
  BNB: '#F0B90B',
};

export const MAX_TOKENS = 6;

// Liquidez mínima (USD) en DEX para mostrar un token en el onboarding
export const MIN_LIQUIDITY_USD = 1_000;

// ============================================================
//   TOKENS PEGGED DE BINANCE (con liquidez Uniswap BSC)
// ============================================================

export const ALL_TOKENS: TokenInfo[] = [
  // --- Stablecoins ---
  { symbol: 'USDT', name: 'Tether USD (BSC)', address: '0x55d398326f99059fF775485246999027B3197955', decimals: 18, color: '#26A17B', category: 'stable', chain: 'BNB', chainId: 56, desc: 'Binance-Peg USDT. Stablecoin de Tether en BSC. 18 decimals.' },
  { symbol: 'USDC', name: 'USD Coin (BSC)', address: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d', decimals: 18, color: '#2775CA', category: 'stable', chain: 'BNB', chainId: 56, desc: 'Binance-Peg USDC. Stablecoin de Circle en BSC. 18 decimals.' },
  { symbol: 'DAI', name: 'Dai Stablecoin (BSC)', address: '0x1AF3F329e8BE154074D8769D1FFa4eE058B1DBc3', decimals: 18, color: '#F5AC37', category: 'stable', chain: 'BNB', chainId: 56, desc: 'Binance-Peg DAI. MakerDAO Dai en BNB Chain.' },

  // --- Crypto majors pegged ---
  { symbol: 'BTCB', name: 'BTCB Token', address: '0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c', decimals: 18, color: '#F7931A', category: 'wrapped', chain: 'BNB', chainId: 56, desc: 'Binance-pegged Bitcoin en BNB Chain.' },
  { symbol: 'ETH', name: 'Ethereum (BSC)', address: '0x2170Ed0880ac9A755fd29B2688956BD959F933F8', decimals: 18, color: '#627EEA', category: 'wrapped', chain: 'BNB', chainId: 56, desc: 'Binance-pegged Ethereum en BSC.' },
  { symbol: 'WBNB', name: 'Wrapped BNB', address: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c', decimals: 18, color: '#F0B90B', category: 'crypto', chain: 'BNB', chainId: 56, desc: 'Wrapped BNB para DEX trading en PancakeSwap/Uniswap.' },
  { symbol: 'LINK', name: 'Chainlink (BSC)', address: '0xF8A0BF9cF54Bb92F17374d9e9A321E6a111a51bD', decimals: 18, color: '#2A5ADA', category: 'defi', chain: 'BNB', chainId: 56, desc: 'Binance-Peg Chainlink. Oracle network.' },
  { symbol: 'AAVE', name: 'Aave (BSC)', address: '0xfb6115445Bff7b52FeB98650C87f44907E58f802', decimals: 18, color: '#B6509E', category: 'defi', chain: 'BNB', chainId: 56, desc: 'Binance-Peg Aave. Lending protocol governance.' },
  { symbol: 'DOT', name: 'Polkadot (BSC)', address: '0x7083609fCE4d1d8Dc0C979AAb8c869Ea2C873402', decimals: 18, color: '#E6007A', category: 'crypto', chain: 'BNB', chainId: 56, desc: 'Binance-Peg DOT. Polkadot governance.' },
  { symbol: 'ADA', name: 'Cardano (BSC)', address: '0x3EE2200Efb3400fAbB9AacF31297cBdD1d435D47', decimals: 18, color: '#0033AD', category: 'crypto', chain: 'BNB', chainId: 56, desc: 'Binance-Peg ADA. Cardano governance.' },
  { symbol: 'XRP', name: 'XRP (BSC)', address: '0x1D2F0da169ceB9fC7B3144628dB156f3F6c60dBE', decimals: 18, color: '#23292F', category: 'crypto', chain: 'BNB', chainId: 56, desc: 'Binance-Peg XRP. Ripple.' },
  { symbol: 'LTC', name: 'Litecoin (BSC)', address: '0x4338665CBB7B2485A8855A139b75D5e34AB0DB94', decimals: 18, color: '#345D9D', category: 'crypto', chain: 'BNB', chainId: 56, desc: 'Binance-Peg LTC. Litecoin.' },
  { symbol: 'BCH', name: 'Bitcoin Cash (BSC)', address: '0x8fF795a6F4D97E7887C79beA79aba5cc76444aDf', decimals: 18, color: '#0AC18E', category: 'crypto', chain: 'BNB', chainId: 56, desc: 'Binance-Peg BCH. Bitcoin Cash.' },
  { symbol: 'SOL', name: 'Solana (BSC)', address: '0x570A5D26f7765Ecb712C0924E4De545B89fD43dF', decimals: 18, color: '#9945FF', category: 'crypto', chain: 'BNB', chainId: 56, desc: 'Binance-Peg SOL. Solana L1.' },
  { symbol: 'ATOM', name: 'Cosmos (BSC)', address: '0x0Eb3a705fc54725037CC9e008bDede697f62F335', decimals: 18, color: '#2E3148', category: 'crypto', chain: 'BNB', chainId: 56, desc: 'Binance-Peg ATOM. Cosmos Hub.' },
  { symbol: 'NEAR', name: 'NEAR Protocol (BSC)', address: '0x1Fa4a73a3F0133f0025378af00236f3aBDEE5D63', decimals: 18, color: '#00EC97', category: 'crypto', chain: 'BNB', chainId: 56, desc: 'Binance-Peg NEAR. NEAR Protocol L1.' },
  { symbol: 'FIL', name: 'Filecoin (BSC)', address: '0x0D8Ce2A99Bb6e3B7Db580eD848240e4a0F9aE153', decimals: 18, color: '#0090FF', category: 'crypto', chain: 'BNB', chainId: 56, desc: 'Binance-Peg FIL. Filecoin storage network.' },
  { symbol: 'UNI', name: 'Uniswap (BSC)', address: '0xBf5140A22578168FD562DCcF235E5D43A02ce9B1', decimals: 18, color: '#FF007A', category: 'defi', chain: 'BNB', chainId: 56, desc: 'Binance-Peg UNI. Uniswap governance.' },
  { symbol: 'ZEC', name: 'Zcash (BSC)', address: '0x1Ba42e5193dfA8B03D15dd1B86a3113bbBEF8Eeb', decimals: 18, color: '#F4B728', category: 'crypto', chain: 'BNB', chainId: 56, desc: 'Binance-Peg ZEC. Zcash privacy coin.' },
  { symbol: 'DOGE', name: 'Dogecoin (BSC)', address: '0xbA2aE424d960c26247Dd6c32edC70B295c744C43', decimals: 8, color: '#C2A633', category: 'meme', chain: 'BNB', chainId: 56, desc: 'Binance-Peg DOGE. 8 decimals.' },
  { symbol: 'SHIB', name: 'Shiba Inu (BSC)', address: '0x2859e4544C4bB03966803b044A93563Bd2D0DD4D', decimals: 18, color: '#FFA409', category: 'meme', chain: 'BNB', chainId: 56, desc: 'Binance-Peg SHIB.' },
  { symbol: 'PEPE', name: 'Pepe (BSC)', address: '0x25d887Ce7a35172C62FeBFD67a1856F20FaEbB00', decimals: 18, color: '#3D9C3D', category: 'meme', chain: 'BNB', chainId: 56, desc: 'Binance-Peg PEPE.' },

  // --- ETH staking ---
  { symbol: 'WBETH', name: 'Wrapped Beacon ETH', address: '0xa2E3356610840701BDf5611a53974510Ae27E2e1', decimals: 18, color: '#0052FF', category: 'wrapped', chain: 'BNB', chainId: 56, desc: 'Wrapped Beacon ETH. Staking liquido de Binance.' },

  // --- Ondo (solo los que tienen pool con liquidez) ---
  { symbol: 'AAPLon', name: 'Apple (Ondo)', address: '0x390a684EF9cADE28A7AD0DFa61AB1Eb3842618c4', decimals: 18, color: '#A2AAAD', category: 'stock', chain: 'BNB', chainId: 56, desc: 'Apple Inc. tokenizado via Ondo Finance.' },
  { symbol: 'SPCXon', name: 'SpaceX (Ondo)', address: '0xd0a58BC9D88D3FF48C0294Cb7e45937d0E41A928', decimals: 18, color: '#0033FF', category: 'stock', chain: 'BNB', chainId: 56, desc: 'SpaceX tokenizado via Ondo Finance.' },
  { symbol: 'FXLon', name: 'iShares China Large-Cap ETF (Ondo)', address: '0x9b8E987e6fEc8Cf1380C4dcA7071e2C7853AEEA1', decimals: 18, color: '#DE2910', category: 'stock', chain: 'BNB', chainId: 56, desc: 'iShares China Large-Cap ETF tokenizado via Ondo Finance.' },

  // ============================================================
  //   BSTOCKS — ACCIONES TOKENIZADAS DE BINANCE
  //   (verificar liquidez: mayormente en PancakeSwap/Uniswap)
  // ============================================================
  { symbol: 'NVDAB', name: 'NVIDIA (bStocks)', address: '0x02Fca66C1D1aFB4E2A7884261eB00F63598a7436', decimals: 18, color: '#76B900', category: 'stock', chain: 'BNB', chainId: 56, desc: 'NVIDIA tokenizado por Binance (bStocks). ~$1M liquidez en DEX.' },
  { symbol: 'QQQB', name: 'Invesco QQQ (bStocks)', address: '0x205812CdBed920aFf76C6580abD681a46D11efc7', decimals: 18, color: '#0D3880', category: 'stock', chain: 'BNB', chainId: 56, desc: 'Invesco QQQ Nasdaq-100 ETF tokenizado (bStocks). ~$915K liquidez.' },
  { symbol: 'SPCXB', name: 'SpaceX (bStocks)', address: '0xbe9D156892E55e7154BcD3cB0FEA677F9D3103E1', decimals: 18, color: '#0033FF', category: 'stock', chain: 'BNB', chainId: 56, desc: 'SpaceX tokenizado (bStocks). ~$357K liquidez en DEX.' },
  { symbol: 'BNCB', name: 'CEA Industries (bStocks)', address: '0x4902C5ebc598265Ed2212b559B042De8a5Eeec3f', decimals: 18, color: '#2540EB', category: 'stock', chain: 'BNB', chainId: 56, desc: 'CEA Industries tokenizado (bStocks). ~$500K liquidez en BNCB/CRCLB.' },
  { symbol: 'GOOGLB', name: 'Alphabet (bStocks)', address: '0x3F53De71c126BdaBAe20f9cD64848d317f6C3238', decimals: 18, color: '#4285F4', category: 'stock', chain: 'BNB', chainId: 56, desc: 'Alphabet/Google tokenizado (bStocks). ~$127K liquidez en DEX.' },
  { symbol: 'CRCLB', name: 'Circle (bStocks)', address: '0x80f3D493EBCe97e343c53D29a137942416B4ffC0', decimals: 18, color: '#0075FF', category: 'stock', chain: 'BNB', chainId: 56, desc: 'Circle Internet Group (emisor USDC) tokenizado (bStocks). ~$115K liquidez.' },
  { symbol: 'TSLAB', name: 'Tesla (bStocks)', address: '0x5b1910eAaD6450E50f816082Aa078C41F10C292f', decimals: 18, color: '#CC0000', category: 'stock', chain: 'BNB', chainId: 56, desc: 'Tesla tokenizado (bStocks).' },
  { symbol: 'BABAB', name: 'Alibaba (bStocks)', address: '0x4eF9d3062c7F6ebA4AAE4990c5036598C6eff4ec', decimals: 18, color: '#FF6A00', category: 'stock', chain: 'BNB', chainId: 56, desc: 'Alibaba Group tokenizado (bStocks). ~$58K liquidez en DEX.' },
  { symbol: 'GMEB', name: 'GameStop (bStocks)', address: '0x46cEeFDa28Dd7207059ed19B0acdc026955bb15C', decimals: 18, color: '#CC0000', category: 'stock', chain: 'BNB', chainId: 56, desc: 'GameStop tokenizado (bStocks). ~$37K liquidez en DEX.' },
  { symbol: 'SPYB', name: 'SPY S&P 500 (bStocks)', address: '0x7138b48df7D98D7e3cc221BfE7192D0a178182D8', decimals: 18, color: '#1A1A1A', category: 'stock', chain: 'BNB', chainId: 56, desc: 'SPDR S&P 500 ETF tokenizado (bStocks). ~$22K liquidez en DEX.' },
];

// ============================================================
//   TIPOS DE INVERSOR — BNB CHAIN (tokens con liquidez)
// ============================================================
export const INVESTOR_TYPES = [
  {
    id: 'conservative',
    label: 'Conservador',
    desc: 'Prioriza estabilidad. Stablecoins y ETFs indexados de bajo riesgo.',
    icon: 'Shield',
    tokens: ['USDT', 'USDC', 'DAI', 'QQQB', 'SPYB'],
  },
  {
    id: 'balanced',
    label: 'Balanceado',
    desc: 'Mezcla de crypto bluechip, stablecoins y stocks top. Riesgo moderado.',
    icon: 'TrendingUp',
    tokens: ['BTCB', 'ETH', 'WBNB', 'USDT', 'USDC', 'LINK', 'NVDAB', 'QQQB', 'GOOGLB'],
  },
  {
    id: 'aggressive',
    label: 'Agresivo',
    desc: 'Maximiza retornos. Crypto, DeFi, memes y stocks de alto crecimiento.',
    icon: 'Gem',
    tokens: ['BTCB', 'ETH', 'SOL', 'ZEC', 'DOGE', 'PEPE', 'SHIB', 'TSLAB', 'SPCXB', 'CRCLB', 'GMEB', 'BABAB'],
  },
  {
    id: 'global',
    label: 'Global RWA',
    desc: 'Exposicion a assets del mundo real: stocks y ETFs tokenizados (bStocks + Ondo).',
    icon: 'Globe',
    tokens: ['NVDAB', 'QQQB', 'TSLAB', 'SPCXB', 'GOOGLB', 'CRCLB', 'BABAB', 'GMEB', 'SPYB', 'AAPLon', 'FXLon'],
  },
];
