import React, { useState } from 'react';
import { BookOpenText, X } from 'lucide-react';
import { StrategyType } from '../types';
import { STRATEGY_MODULES } from '../services/strategies';

interface Props {
    isOpen: boolean;
    onClose: () => void;
}

interface StrategyGuideEntry {
    type: StrategyType;
    label: string;
    source: string;
    indicatorSources: string[];
    calculation: string[];
    note?: string;
}

const strategyGuide: StrategyGuideEntry[] = [
    {
        type: StrategyType.RSI,
        label: 'RSI',
        source: 'services/strategies/rsi.ts',
        indicatorSources: ['services/indicators/oscillators.ts'],
        calculation: [
            'RSI با میانگین‌گیری هموار Wilder از سود و زیان کندل‌ها و دورهٔ rsiPeriod محاسبه می‌شود (پیش‌فرض ۱۴).',
            'RSI پایین‌تر از rsiOversold امتیاز +۶۰ و بالاتر از rsiOverbought امتیاز −۶۰ می‌گیرد؛ آستانه‌های پیش‌فرض به‌ترتیب ۳۰ و ۷۰ هستند.',
            'واگرایی صعودی: کف قیمت پایین‌تر و کف RSI بالاتر در دو pivot تأییدشدهٔ اخیر، با RSI زیر ۴۵؛ +۴۰. واگرایی نزولی متناظر با RSI بالای ۵۵ امتیاز −۴۰ دارد.',
            'اگر واگرایی پیدا نشود، عبور RSI از ۵۰ به بالا +۱۵ و عبور به پایین −۱۵ می‌دهد. امتیاز در بازهٔ −۱۰۰ تا +۱۰۰ محدود می‌شود.'
        ]
    },
    {
        type: StrategyType.MACD,
        label: 'MACD',
        source: 'services/strategies/macd.ts',
        indicatorSources: ['services/indicators/oscillators.ts'],
        calculation: [
            'MACD برابر EMA سریع منهای EMA کند است؛ خط سیگنال EMA خط MACD و هیستوگرام اختلاف این دو است. دوره‌ها از تنظیمات MACD خوانده می‌شوند (پیش‌فرض ۱۲، ۲۶ و ۹).',
            'تقاطع صعودی MACD از خط سیگنال +۶۰ می‌دهد و اگر زیر صفر باشد +۸۵؛ تقاطع نزولی −۶۰ است و اگر بالای صفر باشد −۸۵.',
            'عبور خط MACD از صفر به بالا +۳۰ و به پایین −۳۰ اضافه می‌کند.',
            'دو گام رشد پیاپی هیستوگرام مثبت، در نبود سیگنال پایه +۲۰ یا در صورت وجود +۱۰ اضافه می‌کند؛ شتاب منفی متناظر −۲۰/−۱۰ است. افت دوگامهٔ هیستوگرام مثبت −۱۵ می‌دهد.'
        ]
    },
    {
        type: StrategyType.BOLLINGER,
        label: 'Bollinger',
        source: 'services/strategies/bollinger.ts',
        indicatorSources: ['services/indicators/volatility.ts'],
        calculation: [
            'میانگین ۲۰ قیمت بسته‌شدن، خط میانی است؛ باند بالا/پایین برابر میانگین ± دو انحراف معیار جمعیت در همان پنجره است.',
            'بسته‌شدن بیرون باند بالا +۴۰ و بیرون باند پایین −۴۰ می‌دهد.',
            'فشردگی وقتی تأیید می‌شود که یکی از پنج پهنای قبلی کمتر از ۷۵٪ خط مبنای پهنا بوده و پهنای فعلی بیش از ۱۱۰٪ پهنای قبلی شود؛ شکست باند همراه آن +۸۵/−۸۵ می‌گیرد.',
            'در بازار بدون فشردگی و با پهنای کمتر از ۵٪، نزدیکی قیمت به باند پایین +۳۰ و به باند بالا −۳۰ می‌دهد.'
        ]
    },
    {
        type: StrategyType.ICHIMOKU,
        label: 'Ichimoku',
        source: 'services/strategies/ichimoku.ts',
        indicatorSources: ['services/indicators/trends.ts'],
        calculation: [
            'Tenkan میانگین بیشترین سقف و کمترین کف ۹ کندل؛ Kijun همین مقدار در ۲۶ کندل است. Senkou A میانگین این دو و Senkou B میانهٔ بازهٔ ۵۲ کندلی است؛ ابر با جابه‌جایی ۲۶ کندل خوانده می‌شود.',
            'تقاطع Tenkan/Kijun صعودی +۴۰ و نزولی −۴۰ می‌دهد.',
            'بسته‌شدن بالای ابر +۳۰، زیر ابر −۳۰؛ داخل ابر امتیاز قبلی را در ۰٫۲ ضرب می‌کند.',
            'Chikou به‌صورت مقایسهٔ قیمت بسته‌شدن فعلی با سقف/کف ۲۶ کندل قبل تقریب زده می‌شود و +۱۵/−۱۵ می‌دهد. برای تحلیل زنده حداقل ۷۸ کندل لازم است.'
        ]
    },
    {
        type: StrategyType.HYBRID,
        label: 'Hybrid',
        source: 'services/strategies/hybrid.ts',
        indicatorSources: [
            'services/strategies/superTrend.ts',
            'services/strategies/rsi.ts',
            'services/strategies/macd.ts',
            'services/strategies/priceAction.ts',
            'services/strategies/smc.ts',
            'services/strategies/bollinger.ts'
        ],
        calculation: [
            'رژیم با ADX تعیین می‌شود: روند قوی ≥۳۰، ضعیف ≥۲۰، و در غیر این صورت رنج. هر مؤلفه در وزن تنظیم‌شدهٔ کاربر و ضریب رژیم ضرب می‌شود.',
            'روند قوی: SuperTrend×۱٫۸؛ MACD×۰٫۸ و فقط هم‌جهت؛ RSI×۰٫۶ در صورت هم‌جهتی یا واگرایی؛ SMC×۰٫۵ و فقط هم‌جهت. RSI اشباع خریدِ خلاف‌روند صعودی قوی کنار گذاشته می‌شود.',
            'روند ضعیف: SuperTrend×۱، RSI×۰٫۸، MACD×۰٫۷، Price Action×۰٫۷، SMC×۰٫۸، Bollinger×۰٫۴.',
            'رنج: RSI×۱٫۲، Bollinger×۱٫۳، Price Action×۱، SuperTrend×۰٫۱۵، SMC×۰٫۶، MACD×۰٫۳.',
            'اگر ATR آخر بیش از ۱٫۳ برابر میانگین ATR تا ۲۰ کندل اخیر باشد و قدر مطلق امتیاز از ۵۰ بیشتر باشد، امتیاز در ۱٫۱ ضرب می‌شود؛ خروجی گرد و در بازهٔ −۱۰۰ تا +۱۰۰ محدود می‌شود.'
        ]
    },
    {
        type: StrategyType.SUPERTREND,
        label: 'SuperTrend',
        source: 'services/strategies/superTrend.ts',
        indicatorSources: ['services/indicators/trends.ts', 'services/indicators/volatility.ts'],
        calculation: [
            'خط پایه از میانهٔ سقف/کف به‌علاوه/منهای ۳×ATR ساخته می‌شود؛ ATR این محاسبه ۱۰ کندلی است و باندها با بسته‌شدن قیمت دنبال می‌شوند.',
            'روند Bullish امتیاز +۳۰ و Bearish امتیاز −۳۰ می‌گیرد؛ تغییر جهت تازه به‌ترتیب +۸۵/−۸۵ می‌دهد.',
            'اگر فاصلهٔ قیمت تا خط کمتر از ۱٪ باشد و کندل نشانهٔ برگشت در جهت روند بدهد، امتیاز +۹۰/−۹۰ می‌شود.',
            'ADX بالاتر از ۲۵، در صورت وجود امتیاز جهت‌دار، ۱۰ واحد در همان جهت اضافه می‌کند.'
        ]
    },
    {
        type: StrategyType.PRICE_ACTION,
        label: 'Price Action',
        source: 'services/strategies/priceAction.ts',
        indicatorSources: ['services/indicators/patterns.ts'],
        calculation: [
            'الگوهای کندلی از OHLC سه کندل و نسبت بدنه/سایه تشخیص داده می‌شوند: Engulfing، Morning/Evening Star، Hammer، Shooting Star و Doji.',
            'Engulfing و Star معمولاً ±۵۰ می‌گیرند و اگر با RSI اشباع یا سطح حمایت/مقاومت هم‌مکان شوند ±۹۰؛ Hammer در RSI زیر ۴۰ +۷۰ یا بدون زمینه +۲۰ می‌گیرد.',
            'Shooting Star در RSI بالای ۶۰ یا مقاومت −۷۰ و در غیر این صورت −۲۰ می‌گیرد؛ Doji امتیاز صفر دارد.',
            'Pinbar با سایهٔ حداقل دو برابر بدنه نزدیک S1/R1، به امتیاز صعودی +۳۰ یا نزولی −۳۰ اضافه می‌کند.'
        ]
    },
    {
        type: StrategyType.SMC,
        label: 'SMC',
        source: 'services/strategies/smc.ts',
        indicatorSources: ['services/indicators/patterns.ts'],
        calculation: [
            'Order Block تقریبی از یک کندل مخالف و دو کندل تأییدکنندهٔ ایمپالس ساخته می‌شود؛ تحلیل، ناحیهٔ بازآزمایی‌شده را در حداکثر ۶۰ کندل اخیر بررسی می‌کند.',
            'OB فقط با جهش حجم بیش از ۱٫۵ برابر میانگین دو کندل قبل یا شرط سقف/کف محلی پذیرفته می‌شود؛ بازآزمایی ناحیه با حاشیهٔ ۰٫۳٪ لازم است و امتیاز آن +۸۵/−۸۵ است.',
            'FVG سه‌کندلی در ۲۰ کندل اخیر با شکاف High/Low بین کندل اول و سوم تعریف می‌شود؛ قیمت درون شکاف صعودی +۴۵ یا نزولی −۴۵ می‌دهد.',
            'خروجی به بازهٔ −۹۵ تا +۹۵ محدود می‌شود. این‌ها قواعد تقریبی OHLCV در کد هستند و اثبات جریان سفارش یا حضور مؤسسه نیستند.'
        ],
        note: 'عنوان Smart Money Concepts به‌تنهایی دادهٔ سفارشات نهادی فراهم نمی‌کند؛ پیاده‌سازی فعلی فقط از کندل و حجم قابل‌دسترسی استفاده می‌کند.'
    }
];

const StrategyMethodsModal: React.FC<Props> = ({ isOpen, onClose }) => {
    const [activeStrategy, setActiveStrategy] = useState(StrategyType.HYBRID);
    if (!isOpen) return null;

    const selected = strategyGuide.find(item => item.type === activeStrategy) ?? strategyGuide[0];
    const minimumCandles = STRATEGY_MODULES[selected.type].minimumCandles;

    return (
        <div
            className="fixed inset-0 z-[160] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm"
            dir="rtl"
            onClick={onClose}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="strategy-methods-title"
                className="flex h-[min(88vh,760px)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-gray-700 bg-gray-950 shadow-2xl"
                onClick={event => event.stopPropagation()}
            >
                <header className="flex shrink-0 items-center justify-between border-b border-gray-800 bg-gray-900 p-4">
                    <div className="flex items-center gap-2">
                        <BookOpenText size={19} className="text-purple-300" />
                        <div>
                            <h2 id="strategy-methods-title" className="text-sm font-bold text-white">
                                روش محاسبهٔ استراتژی‌ها
                            </h2>
                            <p className="mt-1 text-[10px] text-gray-400">
                                قواعد و فایل‌های منبع واقعی برنامه؛ بدون هوش مصنوعی یا دادهٔ بیرونی
                            </p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} aria-label="بستن" className="rounded-lg p-2 text-gray-400 hover:bg-gray-800 hover:text-white">
                        <X size={18} />
                    </button>
                </header>

                <nav aria-label="استراتژی‌ها" className="flex shrink-0 gap-1 overflow-x-auto border-b border-gray-800 bg-gray-900/50 p-2">
                    {strategyGuide.map(item => (
                        <button
                            key={item.type}
                            type="button"
                            onClick={() => setActiveStrategy(item.type)}
                            aria-pressed={activeStrategy === item.type}
                            className={`shrink-0 rounded-lg px-3 py-2 text-[10px] font-bold transition-colors ${
                                activeStrategy === item.type
                                    ? 'bg-purple-500/20 text-purple-200 ring-1 ring-purple-400/40'
                                    : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                            }`}
                        >
                            {item.label}
                        </button>
                    ))}
                </nav>

                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
                    <section className="rounded-xl border border-purple-500/25 bg-purple-500/5 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h3 className="text-sm font-bold text-white">{STRATEGY_MODULES[selected.type].name}</h3>
                                <p className="mt-1 text-[10px] text-gray-400">
                                    حداقل کندل برای تحلیل: {minimumCandles} · خروجی: امتیاز جهت‌دار، نه تضمین معامله
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                <code className="rounded bg-gray-950 px-2 py-1 text-[9px] text-purple-200">
                                    {selected.source}
                                </code>
                                {selected.indicatorSources.map(source => (
                                    <code key={source} className="rounded bg-gray-950 px-2 py-1 text-[9px] text-gray-400">
                                        {source}
                                    </code>
                                ))}
                            </div>
                        </div>
                        <ol className="mt-4 list-decimal space-y-2 pr-5 text-[11px] leading-6 text-gray-300">
                            {selected.calculation.map(step => <li key={step}>{step}</li>)}
                        </ol>
                        {selected.note && (
                            <p className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-2 text-[10px] leading-5 text-amber-200">
                                {selected.note}
                            </p>
                        )}
                    </section>

                    <section className="rounded-xl border border-gray-800 bg-gray-900/60 p-4">
                        <h3 className="text-xs font-bold text-gray-200">قواعد مشترک پس از محاسبهٔ استراتژی</h3>
                        <ul className="mt-2 list-disc space-y-1 pr-5 text-[10px] leading-5 text-gray-400">
                            <li><code>services/strategyAnalysis.ts</code>: حجم آخر کمتر از نصف میانگین ۲۰ کندل، امتیاز را ×۰٫۸؛ Choppiness بالاتر از ۶۱٫۸ آن را ×۰٫۵ می‌کند؛ قرارگرفتن خلاف EMA200 آن را ×۰٫۹ کاهش می‌دهد.</li>
                            <li><code>services/marketAnalyzer.ts</code>: امتیاز ≥۸۰ خرید قوی، ≥۳۰ خرید، ≤−۳۰ فروش، ≤−۸۰ فروش قوی؛ بین −۳۰ و +۳۰ نوع سیگنال خنثی است اما خود امتیاز جهت‌دار حفظ می‌شود.</li>
                            <li><code>services/indicatorProcessor.ts</code>: اندیکاتورها از OHLCV کندل‌ها محاسبه می‌شوند؛ نمودار آینده یا دادهٔ قیمت ساختگی ورودی محاسبات نیست.</li>
                        </ul>
                    </section>
                </div>
            </section>
        </div>
    );
};

export default StrategyMethodsModal;
