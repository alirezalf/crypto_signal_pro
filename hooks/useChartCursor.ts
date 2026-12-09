
import { useState, useCallback } from 'react';
import { HoverData } from '../types';

export const useChartCursor = (onHover?: (data: HoverData | null) => void) => {
    const [crosshair, setCrosshair] = useState<{x: any, y: any} | null>(null);

    const handleCursorMove = useCallback((e: any) => {
        const candlePayload = e?.activePayload?.find((item: any) => {
            const candle = item?.payload;
            return candle && [
                candle.candleOpen,
                candle.candleHigh,
                candle.candleLow,
                candle.candleClose
            ].every(Number.isFinite);
        })?.payload;

        if (candlePayload) {
            const d = candlePayload;
            
            // Snap to candle time for X-axis crosshair
            if (e.chartX) {
                // We store chartY if we want horizontal line later, mostly we use time for X
                setCrosshair({ x: d.time, y: e.chartY }); 
            }

            // Call parent callback for updating header summary
            if (onHover) {
                onHover({
                    open: d.candleOpen, 
                    high: d.candleHigh, 
                    low: d.candleLow, 
                    close: d.candleClose,
                    change: ((d.candleClose - d.candleOpen) / d.candleOpen) * 100, 
                    time: d.time
                });
            }
        } else {
            setCrosshair(null);
            if (onHover) onHover(null);
        }
    }, [onHover]);

    const handleCursorLeave = useCallback(() => {
        setCrosshair(null);
        if (onHover) onHover(null);
    }, [onHover]);

    return { crosshair, handleCursorMove, handleCursorLeave };
};
