import React from 'react';
import { Coin, StrategyConfig, StrategyType } from '../types';
import { Activity } from 'lucide-react';
import DataSourceSelector from './DataSourceSelector';

interface Props {
  config: StrategyConfig;
  setConfig: (config: StrategyConfig) => void;
  marketCoins: Coin[];
  strategy: StrategyType;
  setStrategy: (strategy: StrategyType) => void;
}

const StrategyToolbar: React.FC<Props> = ({ config, setConfig, marketCoins, strategy, setStrategy }) => (
  <div className="flex h-11 min-w-0 items-center gap-2 border-b border-gray-800 bg-gray-900 px-2">
    <DataSourceSelector config={config} setConfig={setConfig} marketCoins={marketCoins} />
    <div className="h-5 w-px shrink-0 bg-gray-800" />
    <label className="flex h-8 min-w-0 max-w-[280px] flex-1 items-center gap-2 rounded-lg border border-gray-700 bg-gray-950 px-2">
      <Activity size={14} className="shrink-0 text-blue-400" />
      <select
        value={strategy}
        onChange={event => setStrategy(event.target.value as StrategyType)}
        className="h-full min-w-0 flex-1 cursor-pointer truncate bg-transparent text-[11px] font-semibold text-gray-200 outline-none"
        aria-label="انتخاب استراتژی"
        title="انتخاب استراتژی"
      >
        <option className="bg-gray-900 text-gray-100" value={StrategyType.HYBRID}>Hybrid Strategy (PRO)</option>
        <option className="bg-gray-900 text-gray-100" value={StrategyType.SUPERTREND}>SuperTrend Strategy</option>
        <option className="bg-gray-900 text-gray-100" value={StrategyType.BOLLINGER}>Bollinger Bands Strategy</option>
        <option className="bg-gray-900 text-gray-100" value={StrategyType.PRICE_ACTION}>Price Action</option>
        <option className="bg-gray-900 text-gray-100" value={StrategyType.SMC}>Smart Money (SMC)</option>
        <option className="bg-gray-900 text-gray-100" value={StrategyType.ICHIMOKU}>Ichimoku Cloud</option>
        <option className="bg-gray-900 text-gray-100" value={StrategyType.RSI}>RSI Momentum</option>
        <option className="bg-gray-900 text-gray-100" value={StrategyType.MACD}>MACD Trend</option>
      </select>
    </label>
  </div>
);

export default StrategyToolbar;
