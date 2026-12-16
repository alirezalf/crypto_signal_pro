import { SignalType } from '../types';

export type AnalysisReasonCategory = 'confirmation' | 'opposition' | 'warning' | 'info';

export interface AnalyzedReason {
    category: AnalysisReasonCategory;
    fa: string;
}

type Direction = 'bullish' | 'bearish' | 'neutral' | 'active';

const directionalReasons: Array<{ matches: string[]; direction: Direction; fa: string }> = [
    { matches: ['supertrend buy'], direction: 'bullish', fa: 'سیگنال خرید سوپرترند؛ احتمال تغییر روند به صعودی' },
    { matches: ['supertrend sell'], direction: 'bearish', fa: 'سیگنال فروش سوپرترند؛ احتمال تغییر روند به نزولی' },
    { matches: ['supertrend perfect bounce'], direction: 'bullish', fa: 'واکنش صعودی قیمت به خط حمایتی سوپرترند' },
    { matches: ['resistance reject'], direction: 'bearish', fa: 'رد قیمت از مقاومت سوپرترند' },
    { matches: ['strong bullish trend confirmed'], direction: 'bullish', fa: `قدرت روند صعودی تأیید شده است (ADX: {value})` },
    { matches: ['strong bearish trend confirmed'], direction: 'bearish', fa: `قدرت روند نزولی تأیید شده است (ADX: {value})` },
    { matches: ['rsi oversold'], direction: 'bullish', fa: 'RSI در ناحیهٔ اشباع فروش است؛ احتمال برگشت صعودی، نه تضمین آن' },
    { matches: ['rsi overbought'], direction: 'bearish', fa: 'RSI در ناحیهٔ اشباع خرید است؛ احتمال اصلاح نزولی، نه تضمین آن' },
    { matches: ['bullish divergence'], direction: 'bullish', fa: 'واگرایی مثبت RSI؛ ضعف فشار فروش و احتمال برگشت صعودی' },
    { matches: ['bearish divergence'], direction: 'bearish', fa: 'واگرایی منفی RSI؛ ضعف فشار خرید و احتمال برگشت نزولی' },
    { matches: ['rsi bullish cross'], direction: 'bullish', fa: 'عبور RSI از سطح ۵۰ به سمت بالا' },
    { matches: ['rsi bearish cross'], direction: 'bearish', fa: 'عبور RSI از سطح ۵۰ به سمت پایین' },
    { matches: ['macd bullish cross'], direction: 'bullish', fa: 'تقاطع صعودی MACD' },
    { matches: ['macd bearish cross'], direction: 'bearish', fa: 'تقاطع نزولی MACD' },
    { matches: ['zero line bullish'], direction: 'bullish', fa: 'عبور MACD از خط صفر به سمت بالا' },
    { matches: ['zero line bearish'], direction: 'bearish', fa: 'عبور MACD از خط صفر به سمت پایین' },
    { matches: ['momentum accelerating up'], direction: 'bullish', fa: 'شتاب صعودی هیستوگرام MACD در حال افزایش است' },
    { matches: ['momentum accelerating down'], direction: 'bearish', fa: 'شتاب نزولی هیستوگرام MACD در حال افزایش است' },
    { matches: ['bullish momentum fading'], direction: 'bearish', fa: 'شتاب صعودی MACD در حال کاهش است' },
    { matches: ['bullish engulfing'], direction: 'bullish', fa: 'الگوی پوشای صعودی؛ خریداران بر کندل نزولی قبل غلبه کرده‌اند' },
    { matches: ['bearish engulfing'], direction: 'bearish', fa: 'الگوی پوشای نزولی؛ فروشندگان بر کندل صعودی قبل غلبه کرده‌اند' },
    { matches: ['piercing line'], direction: 'bullish', fa: 'الگوی خط نفوذی؛ قیمت بالای میانهٔ بدنهٔ نزولی قبل بسته شده است' },
    { matches: ['dark cloud cover'], direction: 'bearish', fa: 'الگوی ابر تیره؛ قیمت پایین میانهٔ بدنهٔ صعودی قبل بسته شده است' },
    { matches: ['morning star'], direction: 'bullish', fa: 'الگوی ستارهٔ صبحگاهی؛ احتمال برگشت صعودی پس از افت' },
    { matches: ['evening star'], direction: 'bearish', fa: 'الگوی ستارهٔ شامگاهی؛ احتمال برگشت نزولی پس از رشد' },
    { matches: ['three white soldiers'], direction: 'bullish', fa: 'الگوی سه سرباز سفید؛ مومنتوم صعودی پس از افت، بدون تضمین ادامهٔ روند' },
    { matches: ['three black crows'], direction: 'bearish', fa: 'الگوی سه کلاغ سیاه؛ مومنتوم نزولی پس از رشد، بدون تضمین ادامهٔ روند' },
    { matches: ['hanging man'], direction: 'bearish', fa: 'الگوی مرد آویزان پس از رشد؛ هشدار احتمالی فشار فروش و نیازمند تأیید' },
    { matches: ['inverted hammer'], direction: 'bullish', fa: 'الگوی چکش وارونه پس از افت؛ تلاش خریداران و نیازمند تأیید' },
    { matches: ['dragonfly doji (indecision)'], direction: 'neutral', fa: 'دوجی سنجاقک بدون هم‌زمانی با حمایت یا اشباع فروش؛ جهت قطعی ندارد' },
    { matches: ['gravestone doji (indecision)'], direction: 'neutral', fa: 'دوجی سنگ‌قبر بدون هم‌زمانی با مقاومت یا اشباع خرید؛ جهت قطعی ندارد' },
    { matches: ['dragonfly doji'], direction: 'bullish', fa: 'دوجی سنجاقک؛ واکنش خریداران به کف قیمت، با نیاز به تأیید روند' },
    { matches: ['gravestone doji'], direction: 'bearish', fa: 'دوجی سنگ‌قبر؛ رد قیمت‌های بالاتر، با نیاز به تأیید روند' },
    { matches: ['long-legged doji'], direction: 'neutral', fa: 'دوجی پا‌بلند؛ نوسان دوطرفه و بلاتکلیفی بازار' },
    { matches: ['spinning top'], direction: 'neutral', fa: 'الگوی فرفره؛ بدنهٔ کوچک و تردید نسبی بازار' },
    { matches: ['hammer'], direction: 'bullish', fa: 'الگوی چکش؛ رد قیمت‌های پایین و احتمال برگشت صعودی' },
    { matches: ['shooting star'], direction: 'bearish', fa: 'الگوی ستارهٔ ثاقب؛ رد قیمت‌های بالا و احتمال برگشت نزولی' },
    { matches: ['doji'], direction: 'neutral', fa: 'دوجی؛ تردید بازار و نبود جهت قطعی' },
    { matches: ['rejection at support'], direction: 'bullish', fa: 'رد قیمت از حمایت؛ نشانهٔ احتمالی حضور خریداران' },
    { matches: ['rejection at resistance'], direction: 'bearish', fa: 'رد قیمت از مقاومت؛ نشانهٔ احتمالی حضور فروشندگان' },
    { matches: ['bullish ob'], direction: 'bullish', fa: 'قیمت در محدودهٔ اوردر بلاک صعودی قرار دارد' },
    { matches: ['bearish ob'], direction: 'bearish', fa: 'قیمت در محدودهٔ اوردر بلاک نزولی قرار دارد' },
    { matches: ['bullish fvg'], direction: 'bullish', fa: 'قیمت در محدودهٔ عدم‌تعادل صعودی (FVG) قرار دارد' },
    { matches: ['bearish fvg'], direction: 'bearish', fa: 'قیمت در محدودهٔ عدم‌تعادل نزولی (FVG) قرار دارد' },
    { matches: ['squeeze breakout'], direction: 'bullish', fa: 'شکست صعودی باند بولینگر پس از فشردگی' },
    { matches: ['squeeze breakdown'], direction: 'bearish', fa: 'شکست نزولی باند بولینگر پس از فشردگی' },
    { matches: ['upper band touch'], direction: 'bullish', fa: 'قیمت بالای باند بالایی بولینگر؛ مومنتوم صعودی، با احتمال اشباع' },
    { matches: ['lower band touch'], direction: 'bearish', fa: 'قیمت پایین باند پایینی بولینگر؛ مومنتوم نزولی، با احتمال اشباع' },
    { matches: ['lower band support'], direction: 'bullish', fa: 'حمایت قیمت از باند پایینی بولینگر' },
    { matches: ['upper band resistance'], direction: 'bearish', fa: 'مقاومت قیمت در باند بالایی بولینگر' },
    { matches: ['tenkan-kijun bullish'], direction: 'bullish', fa: 'تقاطع صعودی تنکان و کیجون ایچیموکو' },
    { matches: ['tenkan-kijun bearish'], direction: 'bearish', fa: 'تقاطع نزولی تنکان و کیجون ایچیموکو' },
    { matches: ['price above cloud'], direction: 'bullish', fa: 'قیمت بالای ابر کومو؛ ساختار روند صعودی' },
    { matches: ['price below cloud'], direction: 'bearish', fa: 'قیمت زیر ابر کومو؛ ساختار روند نزولی' },
    { matches: ['chikou span bullish'], direction: 'bullish', fa: 'چیکو اسپن بالاتر از قیمت گذشته قرار دارد' },
    { matches: ['chikou span bearish'], direction: 'bearish', fa: 'چیکو اسپن پایین‌تر از قیمت گذشته قرار دارد' },
    { matches: ['high volatility confirms'], direction: 'active', fa: 'افزایش نوسان از حرکت فعلی پشتیبانی می‌کند' },
    { matches: ['perfect setup'], direction: 'active', fa: 'تلاقی شرایط تکنیکال؛ این مورد به‌تنهایی تضمین موفقیت نیست' }
];

const warningTranslation = (text: string): string => {
    const value = text.toLowerCase();
    if (value.includes('estimated') || value.includes('simulated') || value.includes('analysis disabled')) {
        return 'دادهٔ قیمت تخمینی یا شبیه‌سازی‌شده است؛ تحلیل معامله غیرفعال شده';
    }
    if (value.includes('low volume')) return 'حجم معاملات پایین است و قدرت حرکت را کاهش می‌دهد';
    if (value.includes('choppy')) return 'بازار رنج و پرنوسان است؛ کیفیت سیگنال کاهش می‌یابد';
    if (value.includes('rsi overbought') && value.includes('trend')) {
        return 'تعارض: روند صعودی است اما RSI در محدودهٔ اشباع خرید قرار دارد';
    }
    if (value.includes('rsi oversold') && value.includes('trend')) {
        return 'تعارض: روند نزولی است اما RSI در محدودهٔ اشباع فروش قرار دارد';
    }
    if (value.includes('no strong candle')) return 'الگوی کندلی قوی برای تأیید جهت حرکت وجود ندارد';
    if (value.includes('price below ema')) return 'قیمت زیر EMA 200 است؛ روند بلندمدت با خرید هم‌جهت نیست';
    if (value.includes('price above ema')) return 'قیمت بالای EMA 200 است؛ روند بلندمدت با فروش هم‌جهت نیست';
    if (value.includes('low historical winrate')) return 'وین‌ریت تاریخی این استراتژی پایین است';
    if (value.includes('not ready')) return 'دادهٔ کافی برای محاسبهٔ این بخش از تحلیل وجود ندارد';
    return text.replace(/^(warning|caution|danger|critical):?\s*/i, '');
};

export const analyzeReasonType = (text: string, signalType: SignalType): AnalyzedReason => {
    const value = text.toLowerCase();
    const isExplicitWarning = /^(warning|caution|danger|critical):/i.test(text) ||
        value.includes('estimated') || value.includes('simulated') || value.includes('analysis disabled');
    if (isExplicitWarning) {
        return { category: 'warning', fa: warningTranslation(text) };
    }

    if (value.includes('ignored in strong uptrend')) {
        return { category: 'info', fa: 'RSI اشباع خرید در روند صعودی قوی به‌عنوان سیگنال فروش مستقل استفاده نشده است' };
    }

    const reason = directionalReasons.find(item => item.matches.some(match => value.includes(match)));
    if (!reason) {
        if (value.includes('market is neutral')) return { category: 'info', fa: 'شرایط فعلی بازار جهت مشخصی ندارد' };
        if (value.includes('calculating')) return { category: 'info', fa: 'اندیکاتور ایچیموکو هنوز دادهٔ کافی ندارد' };
        return { category: 'info', fa: text };
    }

    const isBullishSignal = signalType === SignalType.BUY || signalType === SignalType.STRONG_BUY;
    const isBearishSignal = signalType === SignalType.SELL || signalType === SignalType.STRONG_SELL;
    const translated = reason.fa.replace('{value}', text.match(/\d+(?:\.\d+)?/)?.[0] ?? '—');
    if (reason.direction === 'neutral') return { category: 'info', fa: translated };

    if (reason.direction === 'active') {
        return {
            category: isBullishSignal || isBearishSignal ? 'confirmation' : 'info',
            fa: translated
        };
    }

    if (!isBullishSignal && !isBearishSignal) {
        return {
            category: 'info',
            fa: `نشانهٔ ${reason.direction === 'bullish' ? 'صعودی' : 'نزولی'}: ${translated}`
        };
    }

    const aligns = (isBullishSignal && reason.direction === 'bullish') ||
        (isBearishSignal && reason.direction === 'bearish');
    return {
        category: aligns ? 'confirmation' : 'opposition',
        fa: aligns ? translated : `${translated}؛ مغایر با جهت سیگنال فعلی`
    };
};
