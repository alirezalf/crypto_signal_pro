import React, { useEffect, useState } from 'react';
import { Coin, StrategyConfig } from '../types';
import { Database } from 'lucide-react';
import { API_PROVIDERS } from '../constants';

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
  const preferredProvider = API_PROVIDERS.find(provider => provider.id === config.activeApiId)
    ?? API_PROVIDERS[0];
  const providerName = API_PROVIDERS.find(provider =>
    provider.id === latestMarketCoin?.marketDataProvider
  )?.name ?? latestMarketCoin?.marketDataProvider ?? 'نامشخص';
  const actualProviderShortName = latestMarketCoin?.marketDataProvider === 'coinmarketcap'
    ? 'CMC'
    : latestMarketCoin?.marketDataProvider?.slice(0, 3).toUpperCase() ?? '—';
  const marketDataNote = 'این انتخاب فقط منبع ترجیحی فهرست بازار است. کندل‌ها از APIهای OHLC صرافی‌ها و در صورت خطا از منابع جایگزین دریافت می‌شوند؛ وب‌سوکت زنده فعلاً Binance است.';
  const statusLabel = isFresh
    ? `منبع ترجیحی فهرست بازار: ${preferredProvider.name}. آخرین فهرست دریافت‌شده از ${providerName} است${latestMarketCoin?.marketDataProvider !== preferredProvider.id ? '؛ ممکن است منبع جایگزین یا پاسخ قبلی باشد' : ''}. ${marketDataNote}`
    : `منبع ترجیحی فهرست بازار: ${preferredProvider.name}؛ هنوز دادهٔ تازه‌ای دریافت نشده است. ${marketDataNote}`;

  return (
    <div className="flex h-8 min-w-[180px] max-w-[230px] shrink-0 items-center gap-1.5 rounded-lg border border-gray-700 bg-gray-950 px-2">
      <Database size={13} className="shrink-0 text-blue-400" />
      <select
        value={preferredProvider.id}
        onChange={event => setConfig({ ...config, activeApiId: event.target.value, customApiUrl: '' })}
        className="h-full min-w-0 flex-1 cursor-pointer truncate bg-transparent text-[11px] font-semibold text-gray-200 outline-none"
        aria-label="منبع ترجیحی فهرست بازار"
        title="منبع ترجیحی فهرست بازار"
      >
        {API_PROVIDERS.map(provider => (
          <option key={provider.id} value={provider.id} className="bg-gray-900 text-white">
            {provider.name}
          </option>
        ))}
      </select>
      <span className="max-w-[52px] shrink-0 truncate text-[8px] text-gray-500" title={`آخرین منبع واقعی: ${providerName}`}>
        {isFresh ? actualProviderShortName : 'بدون داده'}
      </span>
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
