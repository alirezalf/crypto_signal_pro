import React from 'react';
import { Brain } from 'lucide-react';
import { BacktestResult } from '../../types';

interface Props {
    technicalScore?: number;
    backtest?: BacktestResult;
}

const MIN_HISTORICAL_TRADES = 30;

const StrategicInsight: React.FC<Props> = ({ technicalScore, backtest }) => {
    const hasSample = Boolean(backtest && backtest.totalTrades >= MIN_HISTORICAL_TRADES);
    const profitFactor = backtest && Number.isFinite(backtest.profitFactor)
        ? backtest.profitFactor.toFixed(2)
        : backtest?.profitFactor === Number.POSITIVE_INFINITY ? '∞' : '—';

    return (
        <div className="mb-4 rounded-xl border border-gray-700 bg-gray-800/70 p-3">
            <div className="flex items-center gap-2 mb-2 border-b border-white/10 pb-2">
                <Brain size={14} className="text-purple-300"/>
                <span className="font-bold text-xs text-white">Measured analysis</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[10px]">
                <div className="bg-gray-900/50 p-1.5 rounded flex justify-between">
                    <span className="text-gray-400">Technical score</span>
                    <span className="text-white font-bold">
                        {Number.isFinite(technicalScore) ? `${technicalScore}/100` : '—'}
                    </span>
                </div>
                <div className="bg-gray-900/50 p-1.5 rounded flex justify-between">
                    <span className="text-gray-400">Backtest sample</span>
                    <span className="text-white font-bold">{backtest?.totalTrades ?? 0} trades</span>
                </div>
                <div className="bg-gray-900/50 p-1.5 rounded flex justify-between">
                    <span className="text-gray-400">Historical win rate</span>
                    <span className="text-white font-bold">
                        {backtest && backtest.totalTrades > 0 ? `${backtest.winRate.toFixed(1)}%` : '—'}
                    </span>
                </div>
                <div className="bg-gray-900/50 p-1.5 rounded flex justify-between">
                    <span className="text-gray-400">Profit factor</span>
                    <span className="text-white font-bold">{backtest?.totalTrades ? profitFactor : '—'}</span>
                </div>
            </div>
            <div className={`mt-2 text-[9px] leading-relaxed ${hasSample ? 'text-gray-400' : 'text-yellow-400'}`}>
                {hasSample
                    ? `Historical results only (${backtest?.totalTrades ?? 0} trades); they are not a forecast or entry recommendation.`
                    : `Insufficient historical sample for a statistical conclusion; at least ${MIN_HISTORICAL_TRADES} trades are required.`}
            </div>
        </div>
    );
};

export default StrategicInsight;
