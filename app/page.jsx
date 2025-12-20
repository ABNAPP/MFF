'use client';

import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Settings, ChevronDown, ChevronUp } from 'lucide-react';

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

const DEFAULT_RANGES = {
  vix: { min: 10, max: 50 },
  vxn: { min: 10, max: 60 },
  rvx: { min: 15, max: 70 },
  hy_oas: { min: 200, max: 1000 },
  ig_oas: { min: 50, max: 400 },
  ccc_oas: { min: 400, max: 2000 },
  yield_10y: { min: 2, max: 6 },
  yield_2y: { min: 2, max: 6 },
  yield_3m: { min: 2, max: 6 },
  gld: { min: 150, max: 250 },
  uso: { min: 50, max: 100 },
  btc: { min: 30000, max: 70000 },
  tlt: { min: 80, max: 120 },
  hyg: { min: 60, max: 90 },
  rsi: { min: 0, max: 100 },
  stoch_rsi: { min: 0, max: 100 },
  macd_hist: { min: -5, max: 5 },
  adv_dec_ratio: { min: 0.5, max: 2.0 },
};

function normalize(value, min, max, invert = false) {
  if (value === null || value === undefined || typeof value !== 'number') return 50;
  const clamped = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return invert ? 100 - clamped : clamped;
}

// Helper to resolve value with priority: apiValue -> lastValue -> demoValue
function resolveValue(key, apiValue, lastValue, demoValue) {
  // Priority 1: apiValue if it's a number
  if (apiValue !== null && apiValue !== undefined && typeof apiValue === 'number') {
    return { value: apiValue, source: 'api' };
  }
  // Priority 2: lastValue if it's a number
  if (lastValue !== null && lastValue !== undefined && typeof lastValue === 'number') {
    return { value: lastValue, source: 'last' };
  }
  // Priority 3: demoValue
  if (demoValue !== null && demoValue !== undefined && typeof demoValue === 'number') {
    return { value: demoValue, source: 'demo' };
  }
  // Fallback: null
  return { value: null, source: 'demo' };
}

function Gauge({ value }) {
  if (value === null || value === undefined) {
    return (
      <div className="flex flex-col items-center">
        <div className="text-4xl font-bold mt-2 text-gray-400">N/A</div>
        <div className="text-sm text-gray-400">MFFI Score</div>
      </div>
    );
  }

  const percentage = Math.max(0, Math.min(100, value));
  const angle = (percentage / 100) * 180 - 90;
  const x = 50 + 40 * Math.cos((angle * Math.PI) / 180);
  const y = 90 + 40 * Math.sin((angle * Math.PI) / 180);
  const largeArc = percentage > 50 ? 1 : 0;
  
  let color = '#10b981'; // green
  if (percentage > 70) color = '#ef4444'; // red
  else if (percentage > 50) color = '#f59e0b'; // yellow

  return (
    <div className="flex flex-col items-center">
      <svg width="200" height="120" className="transform -scale-x-100">
        <path
          d="M 50 90 A 40 40 0 0 1 90 90"
          fill="none"
          stroke="#374151"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d={`M 50 90 A 40 40 0 ${largeArc} 1 ${x} ${y}`}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
        />
      </svg>
      <div className="text-4xl font-bold mt-2" style={{ color }}>
        {Math.round(percentage)}
      </div>
      <div className="text-sm text-gray-400">MFFI Score</div>
    </div>
  );
}

function CategoryCard({ title, score, metrics, ranges, onRangeChange, simulation, simData, onSimChange }) {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const displayScore = score !== null && score !== undefined ? Math.round(score) : 'N/A';
  const colorClass = score === null || score === undefined 
    ? 'border-gray-500 bg-gray-500/10' 
    : score >= 70 
    ? 'border-red-500 bg-red-500/10' 
    : score >= 50 
    ? 'border-yellow-500 bg-yellow-500/10' 
    : 'border-green-500 bg-green-500/10';

  return (
    <div className={`border-2 rounded-lg p-4 ${colorClass}`}>
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-lg font-semibold">{title}</h3>
        <div className="text-2xl font-bold">{displayScore}</div>
      </div>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="text-sm text-gray-400 hover:text-gray-200"
      >
        {isExpanded ? 'Dölj' : 'Visa'} detaljer
      </button>
      {isExpanded && (
        <div className="mt-3 space-y-2">
          {metrics.map(({ key, label, invert, unit = '', currentValue, originalApiValue, source }) => {
            const value = simulation && simData[key] !== undefined ? simData[key] : currentValue;
            const range = ranges[key] || DEFAULT_RANGES[key];
            const isApiNull = originalApiValue === null || originalApiValue === undefined;
            const isFallback = source === 'last' || source === 'demo';
            
            return (
              <div key={key} className="text-sm">
                <div className="flex justify-between items-center">
                  <span>{label}:</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono">
                      {value !== null && value !== undefined && typeof value === 'number' ? value.toFixed(2) : 'N/A'} {unit}
                    </span>
                    {isApiNull && value !== null && value !== undefined && typeof value === 'number' && (
                      <span className="text-xs text-yellow-400">(fallback)</span>
                    )}
                  </div>
                </div>
                {simulation && (
                  <div className="mt-1">
                    <input
                      type="range"
                      min={range.min}
                      max={range.max}
                      step={range.max - range.min > 100 ? 1 : 0.01}
                      value={simData[key] !== undefined ? simData[key] : (currentValue !== null && currentValue !== undefined && typeof currentValue === 'number' ? currentValue : range.min)}
                      onChange={(e) => onSimChange(key, parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [liveData, setLiveData] = useState(null);
  const [simData, setSimData] = useState({});
  const [simulation, setSimulation] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [ranges, setRanges] = useState(DEFAULT_RANGES);
  const [lastKnownValues, setLastKnownValues] = useState({});
  
  // Debug states
  const [showDebug, setShowDebug] = useState(false);
  const [fetchStatus, setFetchStatus] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'
  const [httpStatus, setHttpStatus] = useState(null);
  const [apiErrors, setApiErrors] = useState([]);
  const [apiSources, setApiSources] = useState({});
  const [rawJsonPayload, setRawJsonPayload] = useState(null);
  const [showRawJson, setShowRawJson] = useState(false);

  // Set mounted flag after client-side mount
  useEffect(() => {
    setMounted(true);
  }, []);

  // Load ranges from localStorage after mount
  useEffect(() => {
    if (!mounted) return;
    if (typeof window === 'undefined') return;
    
    try {
      const stored = localStorage.getItem('mffi_ranges');
      if (stored) {
        const parsed = JSON.parse(stored);
        setRanges({ ...DEFAULT_RANGES, ...parsed });
      }
    } catch (e) {
      console.error('Failed to load ranges from localStorage', e);
    }
  }, [mounted]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setFetchStatus('loading');
    try {
      const res = await fetch(`/api/mffi?ts=${Date.now()}`, { cache: "no-store" });
      const status = res.status;
      setHttpStatus(status);
      
      if (!res.ok) {
        setFetchStatus('error');
        setApiErrors([`HTTP ${status}: ${res.statusText}`]);
        return;
      }
      
      const result = await res.json();
      setLiveData(result.data);
      setLastUpdated(result.timestamp);
      
      // Store debug information
      setFetchStatus('success');
      setApiErrors(result.errors || []);
      setApiSources(result.sources || {});
      setRawJsonPayload(result);
      
      // Update last known values for null data points
      setLastKnownValues(prev => {
        const newLastKnown = { ...prev };
        Object.keys(result.data).forEach((key) => {
          if (result.data[key] !== null && result.data[key] !== undefined && typeof result.data[key] === 'number') {
            newLastKnown[key] = result.data[key];
          }
        });
        return newLastKnown;
      });
    } catch (error) {
      setFetchStatus('error');
      setHttpStatus(null);
      setApiErrors([error.message || 'Unknown error']);
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!mounted) return;
    fetchData();
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, [mounted, fetchData]);

  // Get resolved value with metadata
  const getResolvedValue = useCallback((key) => {
    if (simulation && simData[key] !== undefined) {
      return { value: simData[key], source: 'simulation', originalApiValue: null };
    }
    
    const apiValue = liveData?.[key];
    const lastValue = lastKnownValues[key];
    const demoValue = DEMO_DATA[key];
    
    const resolved = resolveValue(key, apiValue, lastValue, demoValue);
    return {
      ...resolved,
      originalApiValue: apiValue,
    };
  }, [simulation, simData, liveData, lastKnownValues]);

  const calculateScore = useCallback(() => {
    // Volatility category (30%)
    const vixResolved = getResolvedValue('vix');
    const vxnResolved = getResolvedValue('vxn');
    const rvxResolved = getResolvedValue('rvx');
    const volatilityValues = [vixResolved.value, vxnResolved.value, rvxResolved.value].filter(v => v !== null && typeof v === 'number');
    const volatility = volatilityValues.length > 0 
      ? volatilityValues.reduce((sum, v) => sum + normalize(v, ranges.vix.min, ranges.vix.max), 0) / 3
      : null;

    // Credit category (25%)
    const hy_oasResolved = getResolvedValue('hy_oas');
    const ig_oasResolved = getResolvedValue('ig_oas');
    const ccc_oasResolved = getResolvedValue('ccc_oas');
    const creditValues = [hy_oasResolved.value, ig_oasResolved.value, ccc_oasResolved.value].filter(v => v !== null && typeof v === 'number');
    const credit = creditValues.length > 0
      ? creditValues.reduce((sum, v) => sum + normalize(v, ranges.hy_oas.min, ranges.hy_oas.max), 0) / 3
      : null;

    // Yield curve category (20%)
    const yield10yResolved = getResolvedValue('yield_10y');
    const yield2yResolved = getResolvedValue('yield_2y');
    const yield10y = yield10yResolved.value;
    const yield2y = yield2yResolved.value;
    let yieldCurve = null;
    if (yield10y !== null && typeof yield10y === 'number' && yield2y !== null && typeof yield2y === 'number') {
      const spread = yield10y - yield2y;
      yieldCurve = normalize(spread, -1, 2, true);
    }

    // Cross-asset category (15%)
    const gldResolved = getResolvedValue('gld');
    const usoResolved = getResolvedValue('uso');
    const btcResolved = getResolvedValue('btc');
    const tltResolved = getResolvedValue('tlt');
    const hygResolved = getResolvedValue('hyg');
    const crossAssetValues = [gldResolved.value, usoResolved.value, btcResolved.value, tltResolved.value, hygResolved.value].filter(v => v !== null && typeof v === 'number');
    const crossAsset = crossAssetValues.length > 0
      ? Math.abs(crossAssetValues.reduce((sum, v) => {
          const norm = normalize(v, ranges.gld.min, ranges.gld.max, true);
          return sum + (norm - 50);
        }, 0)) / 5
      : null;

    // Sentiment category (10%)
    const rsiResolved = getResolvedValue('rsi');
    const sentiment = rsiResolved.value !== null && typeof rsiResolved.value === 'number'
      ? normalize(rsiResolved.value, ranges.rsi.min, ranges.rsi.max, true)
      : null;

    // Calculate total with renormalization if categories are missing
    const categories = [
      { value: volatility, weight: 0.30 },
      { value: credit, weight: 0.25 },
      { value: yieldCurve, weight: 0.20 },
      { value: crossAsset, weight: 0.15 },
      { value: sentiment, weight: 0.10 },
    ];

    const availableCategories = categories.filter(c => c.value !== null && typeof c.value === 'number');
    if (availableCategories.length === 0) {
      return null; // No data available
    }

    // Renormalize weights if some categories are missing
    const totalWeight = availableCategories.reduce((sum, c) => sum + c.weight, 0);
    const renormalizedCategories = availableCategories.map(c => ({
      value: c.value,
      weight: c.weight / totalWeight,
    }));

    const total = renormalizedCategories.reduce((sum, c) => sum + (c.value * c.weight), 0);
    return total;
  }, [getResolvedValue, ranges]);

  const score = calculateScore();

  const calculateCategoryScore = useCallback((keys, rangesKey, invert = false) => {
    const values = keys.map(key => {
      const resolved = getResolvedValue(key);
      return resolved.value;
    }).filter(v => v !== null && typeof v === 'number');
    
    if (values.length === 0) return null;
    
    const range = ranges[rangesKey] || DEFAULT_RANGES[rangesKey];
    return values.reduce((sum, v) => sum + normalize(v, range.min, range.max, invert), 0) / keys.length;
  }, [getResolvedValue, ranges]);

  const volatilityScore = calculateCategoryScore(['vix', 'vxn', 'rvx'], 'vix');
  const creditScore = calculateCategoryScore(['hy_oas', 'ig_oas', 'ccc_oas'], 'hy_oas');
  
  const yieldScore = (() => {
    const yield10yResolved = getResolvedValue('yield_10y');
    const yield2yResolved = getResolvedValue('yield_2y');
    const yield10y = yield10yResolved.value;
    const yield2y = yield2yResolved.value;
    if (yield10y !== null && typeof yield10y === 'number' && yield2y !== null && typeof yield2y === 'number') {
      const spread = yield10y - yield2y;
      return normalize(spread, -1, 2, true);
    }
    return null;
  })();

  const crossAssetScore = (() => {
    const values = ['gld', 'uso', 'btc', 'tlt', 'hyg'].map(key => {
      const resolved = getResolvedValue(key);
      return resolved.value;
    }).filter(v => v !== null && typeof v === 'number');
    
    if (values.length === 0) return null;
    
    return Math.abs(values.reduce((sum, v) => {
      const norm = normalize(v, ranges.gld.min, ranges.gld.max, true);
      return sum + (norm - 50);
    }, 0)) / 5;
  })();

  const sentimentScore = (() => {
    const rsiResolved = getResolvedValue('rsi');
    const rsi = rsiResolved.value;
    if (rsi !== null && typeof rsi === 'number') {
      return normalize(rsi, ranges.rsi.min, ranges.rsi.max, true);
    }
    return null;
  })();

  const handleSimChange = (key, value) => {
    setSimData(prev => ({ ...prev, [key]: value }));
  };

  const handleRangeChange = (key, field, value) => {
    const newRanges = {
      ...ranges,
      [key]: { ...ranges[key], [field]: parseFloat(value) },
    };
    setRanges(newRanges);
    
    // Only access localStorage after mount
    if (mounted && typeof window !== 'undefined') {
      try {
        localStorage.setItem('mffi_ranges', JSON.stringify(newRanges));
      } catch (e) {
        console.error('Failed to save ranges to localStorage', e);
      }
    }
  };

  const volatilityMetrics = [
    { key: 'vix', label: 'VIX', getResolvedValue },
    { key: 'vxn', label: 'VXN', getResolvedValue },
    { key: 'rvx', label: 'RVX', getResolvedValue },
  ].map(m => {
    const resolved = m.getResolvedValue(m.key);
    return {
      key: m.key,
      label: m.label,
      currentValue: resolved.value,
      originalApiValue: resolved.originalApiValue,
      source: resolved.source,
    };
  });

  const creditMetrics = [
    { key: 'hy_oas', label: 'HY OAS', unit: 'bp', getResolvedValue },
    { key: 'ig_oas', label: 'IG OAS', unit: 'bp', getResolvedValue },
    { key: 'ccc_oas', label: 'CCC OAS', unit: 'bp', getResolvedValue },
  ].map(m => {
    const resolved = m.getResolvedValue(m.key);
    return {
      key: m.key,
      label: m.label,
      unit: m.unit,
      currentValue: resolved.value,
      originalApiValue: resolved.originalApiValue,
      source: resolved.source,
    };
  });

  const yieldMetrics = [
    { key: 'yield_10y', label: '10Y Yield', unit: '%', getResolvedValue },
    { key: 'yield_2y', label: '2Y Yield', unit: '%', getResolvedValue },
    { key: 'yield_3m', label: '3M Yield', unit: '%', getResolvedValue },
  ].map(m => {
    const resolved = m.getResolvedValue(m.key);
    return {
      key: m.key,
      label: m.label,
      unit: m.unit,
      currentValue: resolved.value,
      originalApiValue: resolved.originalApiValue,
      source: resolved.source,
    };
  });

  const crossAssetMetrics = [
    { key: 'gld', label: 'GLD', invert: true, getResolvedValue },
    { key: 'uso', label: 'USO', invert: true, getResolvedValue },
    { key: 'btc', label: 'BTC', invert: true, getResolvedValue },
    { key: 'tlt', label: 'TLT', invert: true, getResolvedValue },
    { key: 'hyg', label: 'HYG', invert: true, getResolvedValue },
  ].map(m => {
    const resolved = m.getResolvedValue(m.key);
    return {
      key: m.key,
      label: m.label,
      invert: m.invert,
      currentValue: resolved.value,
      originalApiValue: resolved.originalApiValue,
      source: resolved.source,
    };
  });

  const sentimentMetrics = [
    { key: 'rsi', label: 'RSI', invert: true, getResolvedValue },
    { key: 'stoch_rsi', label: 'Stoch RSI', getResolvedValue },
    { key: 'macd_hist', label: 'MACD Hist', getResolvedValue },
    { key: 'adv_dec_ratio', label: 'Adv/Dec Ratio', getResolvedValue },
  ].map(m => {
    const resolved = m.getResolvedValue(m.key);
    return {
      key: m.key,
      label: m.label,
      invert: m.invert,
      currentValue: resolved.value,
      originalApiValue: resolved.originalApiValue,
      source: resolved.source,
    };
  });

  const getStatusColor = (status) => {
    switch (status) {
      case 'success': return 'text-green-400';
      case 'error': return 'text-red-400';
      case 'loading': return 'text-yellow-400';
      default: return 'text-gray-400';
    }
  };

  // Prepare debug data with resolved values
  const debugResolvedData = liveData ? Object.keys(liveData).map(key => {
    const resolved = getResolvedValue(key);
    return {
      key,
      apiValue: resolved.originalApiValue,
      resolvedValue: resolved.value,
      source: resolved.source,
    };
  }) : [];

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-4 md:p-8">
      {simulation && (
        <div className="bg-yellow-500/20 border border-yellow-500 text-yellow-200 px-4 py-2 rounded mb-4 text-center">
          SIMULERINGSLÄGE AKTIVT
        </div>
      )}

      <header className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-3xl font-bold">MFFI Dashboard</h1>
          <div className="flex gap-2">
            <button
              onClick={fetchData}
              disabled={loading}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded flex items-center gap-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Uppdatera
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded flex items-center gap-2"
            >
              <Settings className="w-4 h-4" />
              Inställningar
            </button>
          </div>
        </div>
        {lastUpdated && (
          <div className="text-sm text-gray-400">
            Senast uppdaterad: {new Date(lastUpdated).toLocaleString('sv-SE')}
          </div>
        )}
      </header>

      {/* Debug Section */}
      <div className="mb-4 border border-gray-700 rounded-lg overflow-hidden">
        <button
          onClick={() => setShowDebug(!showDebug)}
          className="w-full px-4 py-2 bg-gray-800 hover:bg-gray-750 flex items-center justify-between text-sm"
        >
          <span className="font-semibold">Debug</span>
          {showDebug ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {showDebug && (
          <div className="p-4 bg-gray-800 space-y-3 text-sm">
            <div>
              <span className="text-gray-400">Senaste fetch-status: </span>
              <span className={getStatusColor(fetchStatus)}>{fetchStatus}</span>
            </div>
            <div>
              <span className="text-gray-400">HTTP Status Code: </span>
              <span className="font-mono">{httpStatus !== null ? httpStatus : 'N/A'}</span>
            </div>
            <div>
              <span className="text-gray-400">Errors: </span>
              {apiErrors.length > 0 ? (
                <ul className="list-disc list-inside text-red-400 mt-1">
                  {apiErrors.map((error, idx) => (
                    <li key={idx}>{error}</li>
                  ))}
                </ul>
              ) : (
                <span className="text-green-400">Inga fel</span>
              )}
            </div>
            <div>
              <span className="text-gray-400">Sources:</span>
              <div className="mt-1 font-mono text-xs bg-gray-900 p-2 rounded max-h-32 overflow-y-auto">
                {Object.keys(apiSources).length > 0 ? (
                  <table className="w-full">
                    <tbody>
                      {Object.entries(apiSources).map(([key, source]) => (
                        <tr key={key} className="border-b border-gray-700">
                          <td className="py-1 pr-4">{key}:</td>
                          <td className="py-1">
                            <span className={source === 'null' ? 'text-red-400' : 'text-green-400'}>
                              {source}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <span className="text-gray-500">Inga sources tillgängliga</span>
                )}
              </div>
            </div>
            <div>
              <span className="text-gray-400">Resolved Values:</span>
              <div className="mt-1 font-mono text-xs bg-gray-900 p-2 rounded max-h-48 overflow-y-auto">
                {debugResolvedData.length > 0 ? (
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-700">
                        <th className="text-left py-1 pr-4">Key</th>
                        <th className="text-left py-1 pr-4">API Value</th>
                        <th className="text-left py-1 pr-4">Resolved</th>
                        <th className="text-left py-1">Source</th>
                      </tr>
                    </thead>
                    <tbody>
                      {debugResolvedData.map(({ key, apiValue, resolvedValue, source }) => (
                        <tr key={key} className="border-b border-gray-700">
                          <td className="py-1 pr-4">{key}</td>
                          <td className="py-1 pr-4">
                            <span className={apiValue === null || apiValue === undefined ? 'text-red-400' : 'text-green-400'}>
                              {apiValue !== null && apiValue !== undefined ? apiValue.toString() : 'null'}
                            </span>
                          </td>
                          <td className="py-1 pr-4">
                            <span className={resolvedValue !== null && resolvedValue !== undefined ? 'text-green-400' : 'text-red-400'}>
                              {resolvedValue !== null && resolvedValue !== undefined ? resolvedValue.toString() : 'null'}
                            </span>
                          </td>
                          <td className="py-1">
                            <span className={
                              source === 'api' ? 'text-green-400' : 
                              source === 'last' ? 'text-yellow-400' : 
                              source === 'demo' ? 'text-blue-400' : 
                              'text-gray-400'
                            }>
                              {source}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <span className="text-gray-500">Inga data tillgängliga</span>
                )}
              </div>
            </div>
            <div>
              <button
                onClick={() => setShowRawJson(!showRawJson)}
                className="text-gray-400 hover:text-gray-200 flex items-center gap-2"
              >
                {showRawJson ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                <span>Raw JSON Payload</span>
              </button>
              {showRawJson && rawJsonPayload && (
                <pre className="mt-2 text-xs bg-gray-900 p-3 rounded overflow-x-auto max-h-64 overflow-y-auto">
                  {JSON.stringify(rawJsonPayload, null, 2)}
                </pre>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-center mb-8">
        <Gauge value={score} />
      </div>

      <div className="mb-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={simulation}
            onChange={(e) => setSimulation(e.target.checked)}
            className="w-5 h-5"
          />
          <span>Simuleringsläge</span>
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <CategoryCard
          title="Volatility (30%)"
          score={volatilityScore}
          metrics={volatilityMetrics}
          ranges={ranges}
          onRangeChange={handleRangeChange}
          simulation={simulation}
          simData={simData}
          onSimChange={handleSimChange}
        />
        <CategoryCard
          title="Credit (25%)"
          score={creditScore}
          metrics={creditMetrics}
          ranges={ranges}
          onRangeChange={handleRangeChange}
          simulation={simulation}
          simData={simData}
          onSimChange={handleSimChange}
        />
        <CategoryCard
          title="Yield Curve (20%)"
          score={yieldScore}
          metrics={yieldMetrics}
          ranges={ranges}
          onRangeChange={handleRangeChange}
          simulation={simulation}
          simData={simData}
          onSimChange={handleSimChange}
        />
        <CategoryCard
          title="Cross-Asset (15%)"
          score={crossAssetScore}
          metrics={crossAssetMetrics}
          ranges={ranges}
          onRangeChange={handleRangeChange}
          simulation={simulation}
          simData={simData}
          onSimChange={handleSimChange}
        />
        <CategoryCard
          title="Sentiment (10%)"
          score={sentimentScore}
          metrics={sentimentMetrics}
          ranges={ranges}
          onRangeChange={handleRangeChange}
          simulation={simulation}
          simData={simData}
          onSimChange={handleSimChange}
        />
      </div>

      {showSettings && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold">Inställningar</h2>
              <button
                onClick={() => setShowSettings(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="space-y-4">
              {Object.keys(DEFAULT_RANGES).map((key) => (
                <div key={key} className="border-b border-gray-700 pb-3">
                  <div className="font-semibold mb-2">{key}</div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-gray-400">Min</label>
                      <input
                        type="number"
                        value={ranges[key].min}
                        onChange={(e) => handleRangeChange(key, 'min', e.target.value)}
                        className="w-full bg-gray-700 rounded px-3 py-2 mt-1"
                      />
                    </div>
                    <div>
                      <label className="text-sm text-gray-400">Max</label>
                      <input
                        type="number"
                        value={ranges[key].max}
                        onChange={(e) => handleRangeChange(key, 'max', e.target.value)}
                        className="w-full bg-gray-700 rounded px-3 py-2 mt-1"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
