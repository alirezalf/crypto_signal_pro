
import { Candle, StrategyConfig } from '../../types';
import { StrategySignal } from './types';

export const analyzeSMC = (candles: Candle[], config: StrategyConfig): StrategySignal => {
    if (!candles || candles.length === 0) return { score: 0, reasons: [] };
    
    const last = candles[candles.length - 1];
    if (!last) return { score: 0, reasons: [] };
    
    const currentPrice = last.close;

    let score = 0;
    const reasons: string[] = [];
    
    // --- 1. ORDER BLOCKS (Expert Refined) ---
    // Institutional Order Blocks require high volume on the engulfing candle to be valid.
    let nearestBullishOB = null;
    let nearestBearishOB = null;

    // Fix loop bounds: Ensure we don't go below index 2 (need history for volume calculation)
    // The previous loop condition (i > candles.length - 60) could go negative if length < 60.
    const lookbackLimit = Math.max(2, candles.length - 60);

    for (let i = candles.length - 2; i >= lookbackLimit; i--) {
        const c = candles[i];
        if (!c) continue;
        
        // Defensive access for volume
        const cVolume = c.volume || 0;
        const hasVolume = cVolume > 0;
        
        // Fix precedence: (vol1 || 0) + (vol2 || 0)
        const prevVol1 = candles[i-1]?.volume || 0;
        const prevVol2 = candles[i-2]?.volume || 0;
        const avgVol = hasVolume ? (prevVol1 + prevVol2) / 2 : 0;
        
        const isVolumeSpike = hasVolume && avgVol > 0 && cVolume > avgVol * 1.5;

        // Valid OB Buffer
        const buffer = c.close * 0.003; 

        if (c.orderBlock === 'Bullish' && !nearestBullishOB) {
            // Price must be re-testing the OB zone
            if (currentPrice > c.low && currentPrice < c.high + buffer) {
                // EXPERT FILTER: Only valid if the OB creation candle had decent volume or was a Swing Low
                // Use optional chaining for safety
                const prevLow = candles[i-1]?.low ?? Infinity;
                if (isVolumeSpike || c.low < prevLow) {
                    nearestBullishOB = c;
                }
            }
        }
        if (c.orderBlock === 'Bearish' && !nearestBearishOB) {
            if (currentPrice < c.high && currentPrice > c.low - buffer) {
                const prevHigh = candles[i-1]?.high ?? 0;
                if (isVolumeSpike || c.high > prevHigh) {
                    nearestBearishOB = c;
                }
            }
        }
    }

    if (nearestBullishOB) {
        score = 85;
        reasons.push('Mitigation of High Vol Bullish OB');
    } else if (nearestBearishOB) {
        score = -85;
        reasons.push('Mitigation of High Vol Bearish OB');
    }

    // --- 2. FAIR VALUE GAPS (FVG) ---
    // A Bullish FVG is when Candle[i-2].high < Candle[i].low (Gap Up)
    // We look for recent FVGs that price is currently testing
    
    let activeBullishFVG = false;
    let activeBearishFVG = false;

    // Check last 20 candles for FVG. Ensure i-2 >= 0, so i >= 2.
    const fvgLimit = Math.max(2, candles.length - 20);

    for (let i = candles.length - 2; i >= fvgLimit; i--) {
        const c = candles[i];     // Middle candle of the 3-candle sequence
        const prev = candles[i-1]; // Left
        const next = candles[i+1]; // Right 
        
        if (!prev || !next) continue;

        // Bullish FVG (Demand Imbalance)
        // Candle 1 (i-1) High < Candle 3 (i+1) Low
        if (prev.high < next.low) {
            const fvgLow = prev.high;
            const fvgHigh = next.low;
            // Is current price inside this gap?
            if (currentPrice >= fvgLow && currentPrice <= fvgHigh) {
                activeBullishFVG = true;
                break; // Found the nearest one
            }
        }

        // Bearish FVG (Supply Imbalance)
        // Candle 1 (i-1) Low > Candle 3 (i+1) High
        if (prev.low > next.high) {
            const fvgHigh = prev.low;
            const fvgLow = next.high;
            // Is current price inside this gap?
            if (currentPrice >= fvgLow && currentPrice <= fvgHigh) {
                activeBearishFVG = true;
                break;
            }
        }
    }

    if (activeBullishFVG) {
        score += 45;
        reasons.push('Filling Bullish FVG (Imbalance)');
    } else if (activeBearishFVG) {
        score -= 45;
        reasons.push('Filling Bearish FVG (Imbalance)');
    }

    // Clamp score
    score = Math.max(-95, Math.min(95, score));

    return { score, reasons };
};
