
import { Candle, TimeFrame } from '../types';
import { MOCK_COINS } from '../constants/coins';

// Re-export constants for compatibility
export { MOCK_COINS };

export const getCandleDuration = (timeFrame: TimeFrame): number => {
    switch(timeFrame) {
        case TimeFrame.M1: return 60 * 1000;
        case TimeFrame.M15: return 15 * 60 * 1000;
        case TimeFrame.H1: return 60 * 60 * 1000;
        case TimeFrame.H4: return 4 * 60 * 60 * 1000;
        case TimeFrame.D1: return 24 * 60 * 60 * 1000;
        case TimeFrame.W1: return 7 * 24 * 60 * 60 * 1000;
        case TimeFrame.MN1: return 30 * 24 * 60 * 60 * 1000; 
        default: return 60 * 60 * 1000;
    }
}

// --- DETERMINISTIC RANDOM GENERATOR (Seeded Random) ---
const mulberry32 = (a: number) => {
    return function() {
      var t = a += 0x6D2B79F5;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
}

const stringToSeed = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return Math.abs(hash);
}

// Generate Unique 'DNA' for chart structure based on Symbol
export const generateCandles = (symbol: string, targetCurrentPrice: number, count: number = 300, timeFrame: TimeFrame = TimeFrame.H1): Candle[] => {
  const candles: Candle[] = [];
  const now = new Date();
  const duration = getCandleDuration(timeFrame);
  
  // Align start time
  let endTime = Math.floor(now.getTime() / duration) * duration; 
  let startTime = endTime - (count * duration);
  
  // Initialize Seeded RNG based on Symbol + TimeFrame
  // This ensures BTC looks different from ETH, and H1 looks different from D1
  const seed = stringToSeed(symbol + timeFrame + "v2"); // v2 for fresh pattern
  const rng = mulberry32(seed);

  // --- COIN DNA PARAMETERS ---
  // Derive personality from symbol characters to make it deterministic but unique per coin
  const charSum = symbol.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  
  // 1. Volatility DNA: Some coins are stable, some are wild
  const volatilityBase = 0.002 + ((charSum % 10) / 1000); 
  
  // 2. Trend DNA: Some trend up, some down, some chop
  // 0 = Bearish, 1 = Ranging, 2 = Bullish
  const trendType = charSum % 3; 
  const trendBias = trendType === 2 ? 0.0005 : (trendType === 0 ? -0.0005 : 0);

  // 3. Pattern Frequency (Sine Wave speed)
  const cycleSpeed = 0.05 + ((charSum % 5) / 50); 

  // TimeFrame Multiplier
  let tfMultiplier = 1;
  if (timeFrame === TimeFrame.M1) tfMultiplier = 0.1;
  if (timeFrame === TimeFrame.M15) tfMultiplier = 0.4; 
  if (timeFrame === TimeFrame.D1) tfMultiplier = 3.0;
  if (timeFrame === TimeFrame.W1) tfMultiplier = 6.0;

  const volatility = volatilityBase * tfMultiplier;

  // Start Generation
  let tempPrice = 1000;
  const tempCandles = [];
  
  for (let i = 0; i < count; i++) {
    const timestamp = startTime + (i * duration);
    const dateObj = new Date(timestamp);
    
    let timeLabel;
    if (timeFrame === TimeFrame.MN1 || timeFrame === TimeFrame.W1) {
        timeLabel = dateObj.toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
    } else {
        timeLabel = dateObj.toLocaleTimeString('en-US', {hour: '2-digit', minute: '2-digit', hour12: false});
    }

    // Organic Random Walk
    const randomComponent = (rng() - 0.5) * 2 * volatility;
    
    // Market Cycle Component (Sine Wave)
    const cycleComponent = Math.sin(i * cycleSpeed) * (volatility * 0.8);
    
    // Sudden Shock Component (Whale movement) - Occurs rarely
    let shock = 0;
    if (rng() > 0.97) shock = (rng() - 0.5) * volatility * 8; 

    const changePct = randomComponent + trendBias + cycleComponent + shock;
    const change = tempPrice * changePct;
    
    const open = tempPrice;
    const close = tempPrice + change;
    
    // Realistic Wicks
    // High is always >= max(open, close), Low is always <= min(open, close)
    const bodyMax = Math.max(open, close);
    const bodyMin = Math.min(open, close);
    
    const highWickSize = rng() * volatility * 1.5 * tempPrice;
    const lowWickSize = rng() * volatility * 1.5 * tempPrice;
    
    const high = bodyMax + highWickSize;
    const low = bodyMin - lowWickSize;
    
    // Volume: Correlate with volatility size
    const candleRange = high - low;
    const volumeBase = 500 + (rng() * 1000);
    const volume = volumeBase * (1 + (candleRange / tempPrice) * 1000);

    tempCandles.push({ 
        time: timeLabel, timestamp, open, high, low, close, volume, 
        comparisonClose: 0 
    });
    
    tempPrice = close;
  }

  // 2. Normalize to Target Price
  const lastGeneratedClose = tempCandles[tempCandles.length - 1].close;
  const safeLastClose = lastGeneratedClose <= 0 ? 1000 : lastGeneratedClose;
  const safeTarget = targetCurrentPrice <= 0 ? 1000 : targetCurrentPrice;
  const shiftRatio = safeTarget / safeLastClose;

  // 3. Apply Shift
  return tempCandles.map(c => ({
      ...c,
      open: c.open * shiftRatio,
      high: c.high * shiftRatio,
      low: c.low * shiftRatio,
      close: c.close * shiftRatio,
      comparisonClose: c.close * shiftRatio 
  }));
};

