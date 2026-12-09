
export enum StrategyType {
  RSI = 'RSI',
  MACD = 'MACD',
  BOLLINGER = 'BOLLINGER',
  ICHIMOKU = 'ICHIMOKU', 
  HYBRID = 'HYBRID',
  SUPERTREND = 'SUPERTREND',
  PRICE_ACTION = 'PRICE_ACTION',
  SMC = 'SMC'
}

export enum TimeFrame {
  M1 = '1m',   // 1 Minute
  M15 = '15m', // 15 Minutes
  H1 = '1h',   // 1 Hour
  H4 = '4h',   // 4 Hours
  D1 = '1d',   // 1 Day
  W1 = '1w',   // 1 Week
  MN1 = '1M'   // 1 Month (New)
}

export enum ChartType {
  CANDLE = 'CANDLE',
  LINE = 'LINE',
  HEIKIN_ASHI = 'HEIKIN_ASHI'
}

export enum SignalType {
  BUY = 'BUY',
  SELL = 'SELL',
  NEUTRAL = 'NEUTRAL',
  STRONG_BUY = 'STRONG_BUY',
  STRONG_SELL = 'STRONG_SELL'
}
