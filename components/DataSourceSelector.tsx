import React, { useEffect, useState } from 'react';
import { Coin, StrategyConfig } from '../types';
import { Server } from 'lucide-react';
import { API_PROVIDERS, EXCHANGES } from '../constants';

interface Props {
  config: StrategyConfig;
  setConfig: (config: StrategyConfig) => void;
  marketCoins: Coin[];
}

const DATA_FRESHNESS_LIMIT_MS = 120_000;

const DataSourceSelector: React.FC<Props> = ({ config, setConfig, marketCoins }) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const latestMarketCoin = marketCoins.reduce((latest: Coin | null, coin: Coin) => {
    if (
      coin.priceSource !== 'live' ||
      !Number.isFinite(coin.priceUpdatedAt) ||
      (coin.priceUpdatedAt ?? 0) > now
    ) return latest;
    return !latest || (coin.priceUpdatedAt ?? 0) > (latest.priceUpdatedAt ?? 0) ? coin : latest;
  }, null);
  const lastUpdatedAt = latestMarketCoin?.priceUpdatedAt;
  const isFresh = lastUpdatedAt !== undefined && now - lastUpdatedAt <= DATA_FRESHNESS_LIMIT_MS;
  const providerName = API_PROVIDERS.find(provider =>
    provider.id === latestMarketCoin?.marketDataProvider
  )?.name ?? latestMarketCoin?.marketDataProvider ?? 'نامشخص';
  const statusLabel = isFresh
    ? `آخرین دریافت فهرست بازار از ${providerName} تازه است؛ اتصال وب‌سوکت را نشان نمی‌دهد.`
    : 'دادهٔ تازهٔ بازار دریافت نشده؛ این نشانگر اتصال وب‌سوکت را بررسی نمی‌کند.';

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
          isFresh ? 'bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.5)]' : 'bg-red-500'
        }`}
        title={statusLabel}
        aria-label={statusLabel}
      />
    </div>
  );
};

export default DataSourceSelector;
