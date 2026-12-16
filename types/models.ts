
export interface Coin {
  id: string;
  symbol: string;
  name: string;
  category: 'Major' | 'DeFi' | 'Meme' | 'Layer1' | 'Metaverse' | 'AI';
  logo: string;
  currentPrice: number;
  priceSource?: 'live' | 'mock';
  historySource?: 'live' | 'mock';
  priceUpdatedAt?: number;
  marketDataProvider?: string;
  change24h: number;
  spread?: number;
  history: number[]; 
  
  marketCap?: string;
  marketCapProvider?: string;
  vol24h?: string;
  marketCapToFdv?: number;
  tradeCount24h?: number;
  athPrice?: number;
  athProvider?: string;
  change7d?: number;
  realizedVolatility30d?: number;
  dominance?: number;
  sentiment?: 'Bullish' | 'Bearish' | 'Neutral';
  trend?: 'Uptrend' | 'Downtrend' | 'Ranging';
  whaleActivity?: 'High' | 'Normal' | 'Low';
  technicalRating?: 'Strong Buy' | 'Buy' | 'Neutral' | 'Sell' | 'Strong Sell';
  fundamentalScore?: number;
  volatility?: 'High' | 'Medium' | 'Low';
  suitability?: 'Scalp' | 'DayTrade' | 'Swing' | 'HODL';
  rsi14?: number;
  nextSupport?: number;
  nextResistance?: number;
  athDistance?: number;
  holdersChange?: number;

  prediction1d?: number;
  prediction1w?: number;
}

export interface Candle {
  time: string;
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  isPrediction?: boolean;
  dataQuality?: 'estimated' | 'simulated';
  
  // Technical Indicators
  rsi?: number;
  macd?: number;
  signal?: number; 
  histogram?: number;
  upperBand?: number;
  middleBand?: number; 
  lowerBand?: number;
  pivot?: number;
  r1?: number;
  s1?: number;
  tenkan?: number;
  kijun?: number;
  senkouA?: number;
  senkouB?: number;
  kumoA?: number;
  kumoB?: number;
  fib0?: number;
  fib23?: number;
  fib38?: number;
  fib50?: number;
  fib61?: number;
  fib100?: number;
  fibDirection?: 'Bullish' | 'Bearish';
  
  // Moving Averages
  ma20?: number;
  ma50?: number;
  ma100?: number;
  
  ema50?: number;
  ema200?: number;

  vwap?: number;
  superTrend?: number;
  superTrendDirection?: 'Bullish' | 'Bearish';
  
  // Pattern Recognition
  candlePattern?:
    | 'Bullish Engulfing'
    | 'Bearish Engulfing'
    | 'Hammer'
    | 'Hanging Man'
    | 'Inverted Hammer'
    | 'Shooting Star'
    | 'Doji'
    | 'Dragonfly Doji'
    | 'Gravestone Doji'
    | 'Long-legged Doji'
    | 'Spinning Top'
    | 'Morning Star'
    | 'Evening Star'
    | 'Piercing Line'
    | 'Dark Cloud Cover'
    | 'Three White Soldiers'
    | 'Three Black Crows'
    | null;
  patternDirection?: 'Bullish' | 'Bearish' | 'Neutral';

  orderBlock?: 'Bullish' | 'Bearish'; 
  structure?: 'HH' | 'LL' | 'MSB';
  comparisonClose?: number; 
  actualClose?: number;
  haOpen?: number;
  haHigh?: number;
  haLow?: number;
  haClose?: number;
  atr?: number;
  choppiness?: number; 
  candleBody?: [number, number]; 
  candleOpen?: number;
  candleClose?: number;
  candleHigh?: number;
  candleLow?: number;
  adx?: number; 
  diPlus?: number;
  diMinus?: number;
}

export interface PortfolioItem {
  id: string;
  coinId: string;
  symbol: string;
  buyPrice: number;
  amount: number;
  dateAdded: number;
}

export interface OrderBookEntry {
  price: number;
  amount: number;
  total: number;
  type: 'bid' | 'ask';
  percent: number; 
}

export interface RecentTrade {
  price: number;
  amount: number;
  time: string;
  side: 'buy' | 'sell';
  isWhale?: boolean; 
}

export interface EconomicEvent {
  time: string;
  currency: string;
  event: string;
  impact: 'High' | 'Medium' | 'Low';
}

export interface CryptoNewsItem {
  id: string;
  title: string;
  source: string;
  url?: string;
}

export interface Drawing {
    id: string;
    type: 'horizontal' | 'vertical' | 'trend' | 'text';
    y: number;
    x: string | number;
    y2?: number;
    x2?: string | number;
    text?: string;
    color: string;
}

export interface HoverData {
    open: number;
    high: number;
    low: number;
    close: number;
    change: number;
    time: string;
}
