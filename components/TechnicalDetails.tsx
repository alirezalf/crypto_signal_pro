
import React from 'react';
import { SignalResult, Coin, Candle } from '../types';
import PatternStatus from './technical-details/PatternStatus';
import SuperTrendStatus from './technical-details/SuperTrendStatus';
import CorrelationCard from './technical-details/CorrelationCard';
import FundamentalCard from './technical-details/FundamentalCard';

interface Props {
    signal: SignalResult;
    coin: Coin;
    candles?: Candle[]; 
    onOpenGuide?: (term: string) => void;
}

const TechnicalDetails: React.FC<Props> = ({ signal, coin, candles, onOpenGuide }) => {
    return (
        <div className="space-y-2 mt-2">
            <PatternStatus detectedPattern={signal.detectedPattern} onOpenGuide={onOpenGuide} />
            <SuperTrendStatus status={signal.superTrendStatus} onOpenGuide={onOpenGuide} />
            <CorrelationCard candles={candles} onOpenGuide={onOpenGuide} />
            <FundamentalCard coin={coin} onOpenGuide={onOpenGuide} />
        </div>
    );
};

export default TechnicalDetails;
