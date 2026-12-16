import { Candle, InternalLearningState, SignalResult, StoredForecast, StrategyType, TimeFrame } from '../types';
import { getCandlePatternLabel } from './indicators/patternInfo';

export interface MarketBriefEvidence {
    title: string;
    detail: string;
    tone: 'bullish' | 'bearish' | 'neutral' | 'warning';
}

export interface MarketBrief {
    bias: 'صعودی' | 'نزولی' | 'خنثی';
    risk: 'بالا' | 'متوسط' | 'پایین';
    evidence: MarketBriefEvidence[];
    support: number | null;
    resistance: number | null;
    primaryScenario: string;
    bullishScenario: string;
    bearishScenario: string;
    forecastChangePercent: number | null;
    learningSampleCount: number;
    learningWinRate: number | null;
}

const isFiniteNumber = (value: number | undefined): value is number =>
    typeof value === 'number' && Number.isFinite(value);

const getLearningStats = (
    state: InternalLearningState,
    symbol: string,
    strategy: StrategyType,
    timeFrame: TimeFrame
): { sampleCount: number; winRate: number | null } => {
    const tracked = state.history.filter(record =>
        record.symbol === symbol && record.strategy === strategy && record.timeFrame === timeFrame
    );
    const reviewed = state.reviewedSignals.filter(record =>
        record.symbol === symbol &&
        record.strategy === strategy &&
        record.timeFrame === timeFrame &&
        record.outcome !== 'PENDING'
    );
    const wins = tracked.filter(record => record.outcome === 'WIN').length +
        reviewed.filter(record => record.outcome === 'WIN').length;
    const sampleCount = tracked.length + reviewed.length;
    return {
        sampleCount,
        winRate: sampleCount > 0 ? wins / sampleCount * 100 : null
    };
};

const nearestLevels = (candles: Candle[], price: number) => {
    const history = candles.slice(0, -1).slice(-80);
    if (history.length === 0) return { support: null, resistance: null };
    const supportPivots = history.flatMap((candle, index) => {
        const left = history[index - 1];
        const right = history[index + 1];
        return left && right && candle.low <= left.low && candle.low <= right.low
            ? [candle.low]
            : [];
    });
    const resistancePivots = history.flatMap((candle, index) => {
        const left = history[index - 1];
        const right = history[index + 1];
        return left && right && candle.high >= left.high && candle.high >= right.high
            ? [candle.high]
            : [];
    });
    const supports = supportPivots
        .filter(level => Number.isFinite(level) && level < price)
        .sort((left, right) => right - left);
    const resistances = resistancePivots
        .filter(level => Number.isFinite(level) && level > price)
        .sort((left, right) => left - right);
    return {
        support: supports[0] ?? null,
        resistance: resistances[0] ?? null
    };
};

export const buildMarketBrief = (
    symbol: string,
    strategy: StrategyType,
    timeFrame: TimeFrame,
    candles: Candle[],
    signal: SignalResult,
    forecast: StoredForecast | null,
    learningState: InternalLearningState
): MarketBrief => {
    const closedCandles = candles.slice(0, -1);
    const last = closedCandles.at(-1) ?? candles.at(-1);
    const previous = closedCandles.at(-2);
    const signedScore = isFiniteNumber(signal.strategyScore)
        ? signal.strategyScore
        : signal.type.includes('BUY')
            ? signal.technicalScore
            : signal.type.includes('SELL')
                ? -signal.technicalScore
                : 0;
    const bias: MarketBrief['bias'] = signedScore >= 20
        ? 'صعودی'
        : signedScore <= -20
            ? 'نزولی'
            : 'خنثی';
    const evidence: MarketBriefEvidence[] = [];

    if (last && isFiniteNumber(last.ema50) && isFiniteNumber(last.ema200)) {
        const trendTone = last.close > last.ema50 && last.ema50 > last.ema200
            ? 'bullish'
            : last.close < last.ema50 && last.ema50 < last.ema200
                ? 'bearish'
                : 'neutral';
        evidence.push({
            title: 'روند و EMA',
            detail: trendTone === 'bullish'
                ? 'قیمت بالای EMA50 و EMA50 بالای EMA200 است؛ ساختار میان‌مدت صعودی است.'
                : trendTone === 'bearish'
                    ? 'قیمت زیر EMA50 و EMA50 زیر EMA200 است؛ ساختار میان‌مدت نزولی است.'
                    : 'قیمت و میانگین‌های EMA هم‌جهت نیستند؛ روند تأیید کامل ندارد.',
            tone: trendTone
        });
    } else {
        evidence.push({
            title: 'روند و EMA',
            detail: 'برای مقایسهٔ EMA50 و EMA200 تاریخچهٔ کافی در دسترس نیست.',
            tone: 'warning'
        });
    }

    if (last && isFiniteNumber(last.macd) && isFiniteNumber(last.signal) && isFiniteNumber(last.histogram)) {
        const macdTone = last.macd > last.signal ? 'bullish' : last.macd < last.signal ? 'bearish' : 'neutral';
        const momentum = previous && isFiniteNumber(previous.histogram)
            ? Math.abs(last.histogram) > Math.abs(previous.histogram)
                ? 'قدرت هیستوگرام نسبت به کندل بستهٔ قبل بیشتر شده'
                : 'قدرت هیستوگرام نسبت به کندل بستهٔ قبل کاهش یافته'
            : `هیستوگرام ${last.histogram >= 0 ? 'مثبت' : 'منفی'} است`;
        evidence.push({
            title: 'MACD',
            detail: `${last.macd > last.signal ? 'خط MACD بالای خط سیگنال' : 'خط MACD زیر خط سیگنال'} است؛ ${momentum}.`,
            tone: macdTone
        });
    } else {
        evidence.push({
            title: 'MACD',
            detail: 'خط سیگنال هنوز آماده نیست؛ برای MACD(12,26,9) حداقل ۳۴ کندل لازم است.',
            tone: 'warning'
        });
    }

    if (last && isFiniteNumber(last.rsi)) {
        const rsiTone = last.rsi >= 70 ? 'bearish' : last.rsi <= 30 ? 'bullish' : 'neutral';
        evidence.push({
            title: 'RSI',
            detail: last.rsi >= 70
                ? `RSI برابر ${last.rsi.toFixed(1)} و در محدودهٔ اشباع خرید است؛ احتمال اصلاح وجود دارد، نه قطعیت آن.`
                : last.rsi <= 30
                    ? `RSI برابر ${last.rsi.toFixed(1)} و در محدودهٔ اشباع فروش است؛ برگشت هنوز به تأیید نیاز دارد.`
                    : `RSI برابر ${last.rsi.toFixed(1)} است و در محدودهٔ میانی قرار دارد.`,
            tone: rsiTone
        });
    }

    if (
        last &&
        isFiniteNumber(last.upperBand) &&
        isFiniteNumber(last.middleBand) &&
        isFiniteNumber(last.lowerBand)
    ) {
        const bandRange = last.upperBand - last.lowerBand;
        const nearLower = bandRange > 0 && (last.close - last.lowerBand) / bandRange <= 0.15;
        const nearUpper = bandRange > 0 && (last.upperBand - last.close) / bandRange <= 0.15;
        evidence.push({
            title: 'بولینگر',
            detail: nearLower
                ? `قیمت نزدیک باند پایینی است و ${last.close < last.middleBand ? 'زیر' : 'بالای'} خط میانی قرار دارد؛ لمس باند به‌تنهایی سیگنال برگشت نیست.`
                : nearUpper
                    ? `قیمت نزدیک باند بالایی و ${last.close > last.middleBand ? 'بالای' : 'زیر'} خط میانی است؛ شکست یا برگشت باید تأیید شود.`
                    : `قیمت ${last.close >= last.middleBand ? 'بالای' : 'زیر'} خط میانی بولینگر قرار دارد.`,
            tone: nearLower
                ? last.close < last.middleBand ? 'bearish' : 'neutral'
                : nearUpper
                    ? last.close > last.middleBand ? 'bullish' : 'neutral'
                    : last.close >= last.middleBand ? 'bullish' : 'bearish'
        });
    }

    if (last?.candlePattern) {
        evidence.push({
            title: 'الگوی کندلی',
            detail: `در آخرین کندل بسته‌شده الگوی ${getCandlePatternLabel(last.candlePattern)} دیده شده است؛ به‌تنهایی سیگنال نیست و واکنش کندل بعدی، سطح قیمت و حجم را هم بررسی کنید.`,
            tone: last.patternDirection === 'Bullish'
                ? 'bullish'
                : last.patternDirection === 'Bearish'
                    ? 'bearish'
                    : 'neutral'
        });
    }

    const timeframeBiases = [
        ['۱۵ دقیقه', signal.mtf.m15],
        ['۱ ساعت', signal.mtf.h1],
        ['۴ ساعت', signal.mtf.h4]
    ].filter(([, value]) => value !== 'Unavailable');
    if (timeframeBiases.length > 0) {
        evidence.push({
            title: 'هم‌سویی تایم‌فریم',
            detail: timeframeBiases.map(([label, value]) => `${label}: ${value === 'Bullish' ? 'صعودی' : value === 'Bearish' ? 'نزولی' : 'خنثی'}`).join(' · '),
            tone: timeframeBiases.every(([, value]) => value === 'Bullish')
                ? 'bullish'
                : timeframeBiases.every(([, value]) => value === 'Bearish')
                    ? 'bearish'
                    : 'neutral'
        });
    }

    if (signal.reason.some(reason => /choppy|low volume|warning|caution|danger/i.test(reason))) {
        evidence.push({
            title: 'احتیاط',
            detail: 'تحلیل استراتژی هشدارِ نوسان خنثی، حجم ضعیف یا شواهد متعارض دارد؛ اندازهٔ ریسک را محافظه‌کارانه در نظر بگیرید.',
            tone: 'warning'
        });
    }

    const close = last?.close ?? 0;
    const { support, resistance } = nearestLevels(candles, close);
    const formatPrice = (value: number | null) => value === null
        ? 'نامشخص'
        : value < 1 ? value.toPrecision(5) : value.toLocaleString(undefined, { maximumFractionDigits: 2 });
    const supportLabel = formatPrice(support);
    const resistanceLabel = formatPrice(resistance);
    const forecastStart = forecast?.baseCandles.at(-1)?.close;
    const forecastEnd = forecast?.forecastPoints.at(-1)?.close;
    const hasForecastDirection = forecast?.signalSnapshot?.strategyScore !== undefined &&
        forecast.signalSnapshot.strategyScore !== 0 &&
        forecast?.forecastPoints.some(point => point.close !== forecastStart);
    const forecastChangePercent = forecastStart && forecastEnd && hasForecastDirection
        ? (forecastEnd / forecastStart - 1) * 100
        : null;
    const atrRatio = last && isFiniteNumber(last.atr) && close > 0 ? last.atr / close : null;
    const risk: MarketBrief['risk'] = evidence.some(item => item.tone === 'warning') ||
        (atrRatio !== null && atrRatio > 0.04)
        ? 'بالا'
        : atrRatio !== null && atrRatio < 0.015 &&
            evidence.filter(item => item.tone === 'neutral').length === 0
            ? 'پایین'
            : 'متوسط';
    const primaryScenario = bias === 'صعودی'
        ? `تا وقتی حمایت نزدیک ${supportLabel} حفظ شود، سناریوی ادامهٔ حرکت صعودی معتبرتر است؛ تثبیت بالای مقاومت ${resistanceLabel} تأیید بیشتری می‌دهد.`
        : bias === 'نزولی'
            ? `تا وقتی قیمت زیر مقاومت نزدیک ${resistanceLabel} است، فشار اصلاحی غالب است؛ شکست حمایت ${supportLabel} هشدار ادامهٔ افت است.`
            : `بازار فعلاً جهت قطعی ندارد؛ واکنش به حمایت ${supportLabel} و مقاومت ${resistanceLabel} را تا شکست و تثبیت دنبال کنید.`;
    const learning = getLearningStats(learningState, symbol, strategy, timeFrame);

    return {
        bias,
        risk,
        evidence,
        support,
        resistance,
        primaryScenario: forecastChangePercent === null
            ? primaryScenario
            : `${primaryScenario} سناریوی مدل برای ${forecastChangePercent >= 0 ? '+' : ''}${forecastChangePercent.toFixed(2)}٪ در ۱۲ کندل آینده است؛ این برآورد احتمال تضمین‌شده نیست.`,
        bullishScenario: `سناریوی صعودی: تثبیت بالای مقاومت ${resistanceLabel} و حفظ آن می‌تواند راه را برای ادامهٔ رشد باز کند.`,
        bearishScenario: `سناریوی نزولی: بسته‌شدن زیر حمایت ${supportLabel} ریسک ادامهٔ افت را بیشتر می‌کند.`,
        forecastChangePercent,
        learningSampleCount: learning.sampleCount,
        learningWinRate: learning.winRate
    };
};
