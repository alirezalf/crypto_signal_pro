import React from 'react';
import { AlertCircle, Info } from 'lucide-react';
import { RiskPlan } from '../../services/riskCalculator';

interface Props {
    entryPrice: number;
    balance: number;
    leverage: number;
    riskPercent: number;
    feesPercent: number;
    slippagePercent: number;
    plan: RiskPlan;
    formatPrice: (val: number) => string;
}

const SimpleRiskTab: React.FC<Props> = ({
    entryPrice, balance, leverage, riskPercent, feesPercent, slippagePercent, plan, formatPrice
}) => (
    <div className="space-y-3">
        <div className="flex justify-between items-center text-xs bg-blue-500/10 p-2 rounded border border-blue-500/20 text-blue-300">
            <span className="flex items-center gap-1"><Info size={12}/> Entry price</span>
            <span className="font-mono font-bold">${formatPrice(entryPrice)}</span>
        </div>

        <div className="grid grid-cols-3 gap-1 text-center text-[10px]">
            <div className="bg-gray-800 rounded p-2">
                <span className="block text-gray-500">Capital</span>
                <span className="text-white font-mono">${balance.toFixed(2)}</span>
            </div>
            <div className="bg-gray-800 rounded p-2">
                <span className="block text-gray-500">Risk limit</span>
                <span className="text-blue-300">{riskPercent}%</span>
            </div>
            <div className="bg-gray-800 rounded p-2">
                <span className="block text-gray-500">Leverage</span>
                <span className="text-purple-300">{leverage}x</span>
            </div>
        </div>

        <div className="bg-gray-800/50 rounded-lg p-3 border border-dashed border-gray-700 space-y-2">
            <div className="flex justify-between text-xs">
                <span className="text-gray-400">Position size</span>
                <span className="text-white font-mono font-bold">{plan.units.toFixed(6)} units</span>
            </div>
            <div className="flex justify-between text-xs">
                <span className="text-gray-400">Notional value</span>
                <span className="text-white font-mono font-bold">${plan.positionValue.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs">
                <span className="text-gray-400">Initial margin estimate</span>
                <span className="text-white font-mono">${plan.marginRequired.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs bg-red-500/10 p-1.5 rounded border border-red-500/20">
                <span className="text-gray-300 flex items-center gap-1"><AlertCircle size={10} className="text-red-400"/> Loss at stop, incl. costs</span>
                <span className="text-red-300 font-mono font-bold">${plan.riskAtStop.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs bg-green-500/10 p-1.5 rounded border border-green-500/20">
                <span className="text-gray-300">Net target result</span>
                <span className={`${plan.targetProfit >= 0 ? 'text-green-300' : 'text-red-300'} font-mono font-bold`}>
                    ${plan.targetProfit.toFixed(2)}
                </span>
            </div>
        </div>

        <div className="text-[9px] text-gray-500">
            Assumptions: {feesPercent}% fee and {slippagePercent}% slippage per side.
        </div>
        <div className="text-[9px] text-gray-500 leading-relaxed">
            Uses the configured fee and slippage percentages on entry and exit. Funding, taxes, maintenance margin, exchange tiers, and liquidation price are not estimated here.
        </div>
    </div>
);

export default SimpleRiskTab;
