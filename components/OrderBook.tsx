
import React from 'react';
import { OrderBookEntry } from '../types';
import OrderBookList from './order-book/OrderBookList';

interface Props {
  data: { asks: OrderBookEntry[], bids: OrderBookEntry[] };
  connectionStatus: 'connecting' | 'live' | 'disconnected';
}

const OrderBook: React.FC<Props> = ({ data, connectionStatus }) => {
  const formatPrice = (val: number) => {
        if (!val) return '0.00';
        if (val < 0.0001) return val.toFixed(8);
        if (val < 1) return val.toFixed(5);
        return val.toFixed(2);
  };
  const bestAsk = data.asks[0]?.price;
  const bestBid = data.bids[0]?.price;
  const hasBook = bestAsk !== undefined && bestBid !== undefined;
  const midPrice = hasBook ? (bestAsk + bestBid) / 2 : null;
  const unavailableMessage = connectionStatus === 'connecting'
    ? 'Connecting to live order book...'
    : connectionStatus === 'disconnected'
      ? 'Live order book connection unavailable'
      : 'No live order book data';

  return (
    <div className="flex flex-col h-full bg-gray-900 border border-gray-800 rounded-lg overflow-hidden text-[10px] font-mono">
      <div className="flex justify-between px-2 py-1 bg-gray-850 text-gray-500 border-b border-gray-800">
          <span>Price</span>
          <span>Amount</span>
          <span>Total</span>
      </div>
      
      {/* Asks (Sells) - Red - Rendered Reverse visually via Flex */}
      <div className="flex-1 overflow-hidden flex flex-col-reverse justify-end">
          {hasBook
            ? <OrderBookList entries={data.asks} type="ask" formatPrice={formatPrice} />
            : <div className="flex flex-1 items-center justify-center text-gray-600">{unavailableMessage}</div>}
      </div>

      <div className="py-1 text-center font-bold text-lg bg-gray-850 border-y border-gray-800 flex items-center justify-center gap-2">
          {midPrice !== null ? (
            <>
              <span className="text-blue-400">{formatPrice(midPrice)}</span>
              <span className="text-xs font-normal text-gray-500">MID</span>
            </>
          ) : <span className="text-xs font-normal text-gray-500">No live price</span>}
      </div>

      {/* Bids (Buys) - Green */}
      <div className="flex-1 overflow-hidden">
           {hasBook && <OrderBookList entries={data.bids} type="bid" formatPrice={formatPrice} />}
      </div>
    </div>
  );
};

export default OrderBook;
