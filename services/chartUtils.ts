
import { Candle, ChartSettings, ChartType } from '../types';

export const prepareChartData = (data: Candle[], chartType: ChartType) => {
    const isHA = chartType === ChartType.HEIKIN_ASHI;
    
    // Filter out completely invalid data points (NaN, null, 0 prices)
    // This prevents the chart domain from collapsing to 0
    const validData = data.filter(d => 
        d && 
        typeof d.open === 'number' && !isNaN(d.open) &&
        typeof d.close === 'number' && !isNaN(d.close) &&
        typeof d.high === 'number' && !isNaN(d.high) &&
        typeof d.low === 'number' && !isNaN(d.low) &&
        d.high > 0 // Price must be positive
    );

    return validData.map(d => {
        const rawO = d.open;
        const rawC = d.close;
        const rawH = d.high;
        const rawL = d.low;

        const o = isHA ? (d.haOpen ?? rawO) : rawO;
        const c = isHA ? (d.haClose ?? rawC) : rawC;
        const h = isHA ? (d.haHigh ?? rawH) : rawH;
        const l = isHA ? (d.haLow ?? rawL) : rawL;
        
        let minBody = Math.min(o, c);
        let maxBody = Math.max(o, c);
        
        // Prevent zero-height rect artifacts in SVGs by adding epsilon
        if (Math.abs(maxBody - minBody) < 0.0000001) {
           const epsilon = (h * 0.0001) || 0.0001;
           maxBody += epsilon; 
        }

        return {
            ...d,
            candleBody: [minBody, maxBody],
            candleOpen: o,
            candleClose: c,
            candleHigh: h,
            candleLow: l
        };
    });
};

export const calculateChartDomain = (data: any[], settings: ChartSettings) => {
    let min = Infinity;
    let max = -Infinity;
    
    // We strictly use the data passed to us (which is already the visible slice)
    const visibleData = data || []; 
    const last = visibleData.length > 0 ? visibleData[visibleData.length-1].close : 0;

    for (let i = 0; i < visibleData.length; i++) {
        const d = visibleData[i];
        if (!d) continue;

        // STRICT FILTERING: Ignore 0, NaN, or Infinity
        const l = d.candleLow;
        const h = d.candleHigh;

        if (Number.isFinite(l) && l > 0 && l < min) min = l;
        if (Number.isFinite(h) && h > 0 && h > max) max = h;
        
        if (!settings.hideAll) {
            if (settings.showBollinger && d.upperBand && d.lowerBand) {
                if (Number.isFinite(d.upperBand) && d.upperBand > 0 && d.upperBand > max) max = d.upperBand;
                if (Number.isFinite(d.lowerBand) && d.lowerBand > 0 && d.lowerBand < min) min = d.lowerBand;
            }
            if (settings.showIchimoku) {
                if(Number.isFinite(d.kumoA) && d.kumoA > 0) {
                    max = Math.max(max, d.kumoA);
                    min = Math.min(min, d.kumoA);
                }
                if(Number.isFinite(d.kumoB) && d.kumoB > 0) {
                    max = Math.max(max, d.kumoB);
                    min = Math.min(min, d.kumoB);
                }
            }
            if (settings.showSuperTrend && Number.isFinite(d.superTrend) && d.superTrend > 0) {
                max = Math.max(max, d.superTrend);
                min = Math.min(min, d.superTrend);
            }
            if (settings.showEMA200 && Number.isFinite(d.ema200) && d.ema200 > 0) {
                max = Math.max(max, d.ema200);
                min = Math.min(min, d.ema200);
            }
        }
    }

    // Safety: If data is completely missing or invalid, provide a fallback domain
    if (!Number.isFinite(min) || !Number.isFinite(max) || min === Infinity || max === -Infinity) {
        if (last > 0) {
            min = last * 0.95;
            max = last * 1.05;
        } else {
            // Default fallback if everything fails
            min = 0;
            max = 100;
        }
    }
    
    // Safety: If min equals max (flat market), force a range
    if (Math.abs(max - min) < 0.0000001) {
        min = max * 0.99;
        max = max * 1.01;
    }

    // Apply Padding (Standard 5%)
    const range = max - min;
    const padding = range * 0.05; 
    
    return { 
        minPrice: min - padding, 
        maxPrice: max + padding, 
        lastPrice: last
    };
};
