// In-memory cache
let cache = null;
let cacheTime = null;
const CACHE_DURATION = 60000; // 60 seconds

const DEMO_DATA = {
  vix: 20.5,
  vxn: 22.3,
  rvx: 24.1,
  hy_oas: 350,
  ig_oas: 120,
  ccc_oas: 800,
  yield_10y: 4.2,
  yield_2y: 4.5,
  yield_3m: 5.1,
  gld: 195.5,
  uso: 75.2,
  btc: 45000,
  tlt: 95.5,
  hyg: 75.8,
  rsi: 55,
  stoch_rsi: 60,
  macd_hist: 0.5,
  adv_dec_ratio: 1.2,
};

// Helper to fetch from FRED API
async function fetchFRED(seriesId, apiKey) {
  if (!apiKey) return null;
  try {
    const url = `https://api.stlouisfed.org/fred/series/observations?series_id=${seriesId}&api_key=${apiKey}&file_type=json&limit=1&sort_order=desc`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.observations && data.observations.length > 0 && data.observations[0].value !== '.') {
      return parseFloat(data.observations[0].value);
    }
    return null;
  } catch (e) {
    return null;
  }
}

// Helper to fetch from Finnhub API
async function fetchFinnhub(symbol, apiKey) {
  if (!apiKey) return null;
  try {
    const url = `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.c && data.c > 0) {
      return data.c;
    }
    return null;
  } catch (e) {
    return null;
  }
}

// Helper to fetch from AlphaVantage API
async function fetchAlphaVantage(functionName, symbol, apiKey) {
  if (!apiKey) return null;
  try {
    const url = `https://www.alphavantage.co/query?function=${functionName}&symbol=${symbol}&apikey=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    if (functionName === 'GLOBAL_QUOTE' && data['Global Quote'] && data['Global Quote']['05. price']) {
      return parseFloat(data['Global Quote']['05. price']);
    }
    if (functionName === 'TREASURY_YIELD' && data.data && data.data.length > 0) {
      return parseFloat(data.data[0].value);
    }
    return null;
  } catch (e) {
    return null;
  }
}

// Fallback chain: FRED → Finnhub → AlphaVantage → null
async function fetchWithFallback(key, config, apiKeys) {
  const { fred, finnhub, alphavantage } = config;
  
  // Try FRED
  if (fred) {
    const fredValue = await fetchFRED(fred.seriesId, apiKeys.FRED_API_KEY);
    if (fredValue !== null) return { value: fredValue, source: 'fred' };
  }
  
  // Try Finnhub
  if (finnhub) {
    const finnhubValue = await fetchFinnhub(finnhub.symbol, apiKeys.FINNHUB_API_KEY);
    if (finnhubValue !== null) return { value: finnhubValue, source: 'finnhub' };
  }
  
  // Try AlphaVantage
  if (alphavantage) {
    const avValue = await fetchAlphaVantage(alphavantage.functionName, alphavantage.symbol, apiKeys.ALPHAVANTAGE_API_KEY);
    if (avValue !== null) return { value: avValue, source: 'alphavantage' };
  }
  
  return { value: null, source: 'null' };
}

export async function GET() {
  // Headers to prevent caching
  const noCacheHeaders = {
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
    'Pragma': 'no-cache',
    'Expires': '0',
  };

  // Check cache
  const now = Date.now();
  if (cache && cacheTime && (now - cacheTime) < CACHE_DURATION) {
    return Response.json(cache, { headers: noCacheHeaders });
  }

  const apiKeys = {
    FRED_API_KEY: process.env.FRED_API_KEY,
    FINNHUB_API_KEY: process.env.FINNHUB_API_KEY,
    ALPHAVANTAGE_API_KEY: process.env.ALPHAVANTAGE_API_KEY,
  };

  const dataConfig = {
    vix: { fred: { seriesId: 'VIXCLS' } },
    vxn: { finnhub: { symbol: 'VIX' } },
    rvx: { finnhub: { symbol: 'RVX' } },
    hy_oas: { fred: { seriesId: 'BAMLC0A0CM' } },
    ig_oas: { fred: { seriesId: 'BAMLC0A1CAAA' } },
    ccc_oas: { fred: { seriesId: 'BAMLC0A4CBBB' } },
    yield_10y: { fred: { seriesId: 'DGS10' } },
    yield_2y: { fred: { seriesId: 'DGS2' } },
    yield_3m: { fred: { seriesId: 'DGS3MO' } },
    gld: { finnhub: { symbol: 'GLD' }, alphavantage: { functionName: 'GLOBAL_QUOTE', symbol: 'GLD' } },
    uso: { finnhub: { symbol: 'USO' }, alphavantage: { functionName: 'GLOBAL_QUOTE', symbol: 'USO' } },
    btc: { finnhub: { symbol: 'BINANCE:BTCUSDT' } },
    tlt: { finnhub: { symbol: 'TLT' }, alphavantage: { functionName: 'GLOBAL_QUOTE', symbol: 'TLT' } },
    hyg: { finnhub: { symbol: 'HYG' }, alphavantage: { functionName: 'GLOBAL_QUOTE', symbol: 'HYG' } },
    rsi: { finnhub: { symbol: 'SPY' } },
    stoch_rsi: {},
    macd_hist: {},
    adv_dec_ratio: {},
  };

  const data = {};
  const sources = {};
  const errors = [];

  // Fetch all data points
  const fetchPromises = Object.keys(dataConfig).map(async (key) => {
    try {
      const result = await fetchWithFallback(key, dataConfig[key], apiKeys);
      data[key] = result.value;
      sources[key] = result.source;
      if (result.value === null && dataConfig[key].fred) {
        errors.push(`${key}: All sources failed`);
      }
    } catch (error) {
      data[key] = null;
      sources[key] = 'null';
      errors.push(`${key}: ${error.message}`);
    }
  });

  await Promise.all(fetchPromises);

  const response = {
    timestamp: new Date().toISOString(),
    data,
    sources,
    errors,
  };

  // Update cache
  cache = response;
  cacheTime = now;

  return Response.json(response, { headers: noCacheHeaders });
}

