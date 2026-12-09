import { Candle } from '../types';

export const hasReliableCandleHistory = (candles: Candle[]): boolean =>
    candles.length > 0 && candles.every((candle, index) => {
        const validPrices = [
            candle.open,
            candle.high,
            candle.low,
            candle.close
        ].every(price => Number.isFinite(price) && price > 0);
        const validRange = candle.high >= Math.max(candle.open, candle.close) &&
            candle.low <= Math.min(candle.open, candle.close);
        const validTimestamp = Number.isFinite(candle.timestamp) &&
            (index === 0 || candle.timestamp > candles[index - 1].timestamp);
        const validVolume = Number.isFinite(candle.volume) && candle.volume >= 0;

        return !candle.dataQuality && validPrices && validRange && validTimestamp && validVolume;
    });
