
import { SignalType, TimeFrame } from './enums';

export interface BacktestResult {
    totalTrades: number;
    winRate: number;
    profitFactor: number;
    maxDrawdown: number;
    netProfit: number;
    trades: { time: string, type: 'Buy'|'Sell', profit: number, entryPrice: number }[];
}

export interface SignalResult {
  type: SignalType;
  entryPrice: number;
  stopLoss: number;
  takeProfit1: number;
  takeProfit2: number;
  takeProfit3: number;
  reason: string[];
  timestamp: number;
  winRate: number;
  mtf: {
      m15: 'Bullish' | 'Bearish' | 'Neutral' | 'Unavailable';
      h1: 'Bullish' | 'Bearish' | 'Neutral' | 'Unavailable';
      h4: 'Bullish' | 'Bearish' | 'Neutral' | 'Unavailable';
  };
  longRatio: number;
  technicalScore: number; 
  strategyScore?: number;
  scoreBreakdown?: {
      trend: number;
      momentum: number; // RSI
      volatility: number; // Bollinger
      action: number; // Price Action
      smc: number; // Smart Money
      macro: number; // MACD
  };
  marketPhase: 'Accumulation' | 'Markup' | 'Distribution' | 'Markdown';
  detectedPattern?: string;
  superTrendStatus?: 'Bullish' | 'Bearish';
  backtest: BacktestResult;
}

export interface SentSignal {
    id: string;
    coinId: string;
    symbol: string;
    type: 'LONG' | 'SHORT';
    entryPrice: number;
    stopLoss: number;
    takeProfit1: number;
    takeProfit2: number;
    takeProfit3: number;
    timestamp: number;
    status: 'ACTIVE' | 'TP1_HIT' | 'TP2_HIT' | 'TP3_HIT' | 'SL_HIT' | 'CLOSED';
    maxPriceReached: number; 
    minPriceReached: number;
    exitPrice?: number;
    closedAt?: number;
    strategy: string; 
    timeFrame?: TimeFrame;
}
