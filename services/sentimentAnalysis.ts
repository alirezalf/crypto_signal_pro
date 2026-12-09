import { Coin, SignalResult } from '../types';

export const generateSentimentMetrics = (coin: Coin, signal: SignalResult) => {
    const score = Number.isFinite(signal.technicalScore) ? Math.max(-100, Math.min(100, signal.technicalScore)) : 0;
    const estimatedFundingRate = (score * 0.0004).toFixed(4);
    const rsi = Number.isFinite(coin.rsi14) ? coin.rsi14 : 50;
    let priceSentimentScore = rsi;

    if (coin.change24h > 5) priceSentimentScore += 10;
    if (coin.change24h < -5) priceSentimentScore -= 10;
    priceSentimentScore = Math.min(99, Math.max(1, Math.round(priceSentimentScore)));

    const priceSentimentLabel = priceSentimentScore > 65
        ? 'Euphoria'
        : priceSentimentScore > 50
            ? 'Bullish'
            : priceSentimentScore > 35
                ? 'Bearish'
                : 'Fear';

    return {
        estimatedFundingRate,
        priceSentimentScore,
        priceSentimentLabel,
        isLargePriceMove: Math.abs(coin.change24h) > 5,
        change24h: coin.change24h
    };
};
