import React from 'react';
import { RiskPlan } from '../../services/riskCalculator';

interface Props {
    plan: RiskPlan;
    formatPrice: (val: number) => string;
}

const DcaRiskTab: React.FC<Props> = ({ plan, formatPrice }) => {
    const unitsPerEntry = plan.dcaTotalUnits / plan.dcaEntries.length;

    return (
        <div className="space-y-3">
            <div className="text-xs text-gray-400 text-center">
                Hypothetical equal-size entries distributed between the signal entry and stop.
            </div>
            <div className="grid grid-cols-3 gap-1 text-[10px] text-gray-400 text-center bg-gray-800 p-1 rounded">
                <span>Entry</span><span>Price</span><span>Units</span>
            </div>
            {plan.dcaEntries.map((price, index) => (
                <div key={index} className="grid grid-cols-3 gap-1 text-xs">
                    <span className="bg-gray-800 p-1 rounded text-center">#{index + 1}</span>
                    <span className="font-mono text-center">{formatPrice(price)}</span>
                    <span className="font-mono text-center">{unitsPerEntry.toFixed(6)}</span>
                </div>
            ))}
            <div className="border-t border-gray-700 pt-2 space-y-1 text-xs">
                <div className="flex justify-between">
                    <span>Total units:</span>
                    <span className="font-mono">{plan.dcaTotalUnits.toFixed(6)}</span>
                </div>
                <div className="flex justify-between">
                    <span>Weighted average entry:</span>
                    <span className="text-blue-400 font-bold font-mono">{formatPrice(plan.dcaAverageEntry)}</span>
                </div>
                <div className="flex justify-between">
                    <span>Initial margin estimate:</span>
                    <span className="font-mono">${plan.dcaMarginRequired.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-red-300">
                    <span>Loss at stop, incl. costs:</span>
                    <span className="font-mono">${plan.dcaRiskAtStop.toFixed(2)}</span>
                </div>
            </div>
            <div className="text-[9px] text-yellow-500/80 leading-relaxed">
                Scenario only, not a recommendation. It assumes every entry fills before the stop and splits the configured risk budget across the full ladder.
            </div>
        </div>
    );
};

export default DcaRiskTab;
