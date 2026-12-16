
import { ChartType } from './enums';

export interface StrategyConfig {
  rsiPeriod: number;
  rsiOverbought: number;
  rsiOversold: number;
  macdFast: number;
  macdSlow: number;
  macdSignal: number;
  riskRewardRatio: number;
  investmentAmount: number;
  riskPerTradePercent?: number;
  leverage: number;
  slippage: number; 
  tradingFees: number;
  exchange: string;
  apiSource: 'REST' | 'WebSocket' | 'Mock';
  activeApiId?: string; 
  customApiUrl?: string;
  calendarApiUrl?: string; // New: Economic Calendar API
  calendarApiUrls?: string[];
  newsPrimaryProvider?: string;
  newsFallbackProviders?: string[];
  backtestCandles: number; 
}

export interface TelegramConfig {
  botToken: string;
  chatId: string;
  userId?: string; 
  channelUsername?: string;
  isVerified?: boolean;
  priceAlertsEnabled?: boolean;
  priceAlertThresholdPercent?: number;
}

export interface ChartSettings {
    chartType: ChartType;
    showVolumeProfile: boolean;
    showVolume: boolean; 
    showTradeLines: boolean;
    showEvents: boolean;
    logScale: boolean;
    magnet: boolean;
    lockDrawings: boolean;
    hideAll: boolean;
    showSessionBreaks: boolean;
    watermark: boolean;
    showSMC: boolean; 
    showFib: boolean;
    showIchimoku?: boolean; 
    showBollinger?: boolean; 
    showSuperTrend?: boolean; 
    compareSymbol?: string | null;
    showMA20?: boolean;
    showMA50?: boolean;
    showMA100?: boolean;
    showEMA200?: boolean;
    showMACD?: boolean;
    showTooltip: boolean;
    showPatterns: boolean; // New: Toggle for Candle Patterns
    showChartPatterns2?: boolean;
}

export interface StrategyWeights {
    rsi: number;
    macd: number;
    trend: number;
    priceAction: number;
    smc: number;
    volatility: number;
}
