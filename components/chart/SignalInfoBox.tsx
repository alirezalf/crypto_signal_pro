
import React from 'react';
import { SentSignal } from '../../types';

interface Props {
    activeSignal: SentSignal | undefined;
    isHidden: boolean;
}

const SignalInfoBox: React.FC<Props> = ({ activeSignal, isHidden }) => {
    if (!activeSignal || isHidden) return null;

    return (
        <div className="absolute top-2 right-12 z-10 flex flex-col gap-1 pointer-events-none bg-gray-900/80 p-2 rounded border border-gray-800 backdrop-blur-sm">
            <div className="text-[9px] font-bold text-white mb-1 flex items-center gap-1">
                <span className={`w-2 h-2 rounded-full ${activeSignal.type === 'LONG' ? 'bg-green-500' : 'bg-red-500'}`}></span>
                {activeSignal.type} Signal
            </div>
            <div className="flex items-center gap-1 text-[9px] text-blue-400"><span className="w-2 h-0.5 bg-blue-500"></span> Entry: {activeSignal.entryPrice.toFixed(2)}</div>
            <div className="flex items-center gap-1 text-[9px] text-red-400"><span className="w-2 h-0.5 bg-red-500"></span> Stop: {activeSignal.stopLoss.toFixed(2)}</div>
            <div className="flex items-center gap-1 text-[9px] text-green-400"><span className="w-2 h-0.5 bg-green-500"></span> TP3: {activeSignal.takeProfit3.toFixed(2)}</div>
        </div>
    );
};

export default SignalInfoBox;
