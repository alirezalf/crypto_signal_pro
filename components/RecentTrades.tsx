
import React from 'react';
import { RecentTrade } from '../types';

interface Props {
  trades: RecentTrade[];
}

const RecentTrades: React.FC<Props> = ({ trades }) => {
  const formatPrice = (val: number) => {
        if (!val) return '0.00';
        if (val < 0.0001) return val.toFixed(8);
        if (val < 1) return val.toFixed(5);
        return val.toFixed(2);
  };

  return (
    <div className="flex h-full flex-col bg-gray-900 border border-gray-800 rounded-lg overflow-hidden text-[10px] font-mono">
       <div className="flex justify-between px-2 py-1 bg-gray-850 text-gray-500 border-b border-gray-800">
          <span>Price</span>
          <span>Amount</span>
          <span>Time</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto hide-scrollbar">
          {trades.length === 0
            ? <div className="flex h-full items-center justify-center text-gray-600">No live trades</div>
            : trades.map((trade, i) => (
              <div key={`${trade.time}-${trade.price}-${i}`} className="flex justify-between px-2 py-0.5 hover:bg-gray-800 animate-fade-in">
                  <span className={trade.side === 'buy' ? 'text-green-400' : 'text-red-400'}>{formatPrice(trade.price)}</span>
                  <span className="text-gray-300">{trade.amount.toFixed(4)}</span>
                  <span className="text-gray-500">{trade.time}</span>
              </div>
          ))}
      </div>
    </div>
  );
};

export default RecentTrades;
