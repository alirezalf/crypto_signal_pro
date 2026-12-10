import React from 'react';
import { StrategyConfig } from '../types';
import { Server } from 'lucide-react';
import { EXCHANGES } from '../constants';

interface Props {
  config: StrategyConfig;
  setConfig: (config: StrategyConfig) => void;
}

const DataSourceSelector: React.FC<Props> = ({ config, setConfig }) => {
  const selectedExchange = EXCHANGES.find(exchange => exchange.id === config.exchange);
  const isOperational = selectedExchange?.status === 'Operational';

  return (
    <div className="flex h-8 min-w-[116px] max-w-[150px] shrink-0 items-center gap-1.5 rounded-lg border border-gray-700 bg-gray-950 px-2">
      <Server size={13} className="shrink-0 text-blue-400" />
      <select
        value={config.exchange}
        onChange={event => setConfig({ ...config, exchange: event.target.value })}
        className="h-full min-w-0 flex-1 cursor-pointer truncate bg-transparent text-[11px] font-semibold text-gray-200 outline-none"
        aria-label="انتخاب صرافی"
        title="انتخاب صرافی"
      >
        {EXCHANGES.map(exchange => (
          <option key={exchange.id} value={exchange.id} className="bg-gray-900 text-white">
            {exchange.name}
          </option>
        ))}
      </select>
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
          isOperational ? 'bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.5)]' : 'bg-yellow-500'
        }`}
        title={isOperational ? 'صرافی در دسترس' : 'وضعیت صرافی نامشخص'}
        aria-label={isOperational ? 'صرافی در دسترس' : 'وضعیت صرافی نامشخص'}
      />
    </div>
  );
};

export default DataSourceSelector;
