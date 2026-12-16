import React, { useEffect, useMemo, useState } from 'react';
import {
    Bar,
    CartesianGrid,
    ComposedChart,
    Line,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from 'recharts';
import { AlertTriangle, RotateCcw, TrendingUp } from 'lucide-react';
import { ChartType, SignalResult, SignalType, StoredForecast } from '../types';
import { prepareChartData } from '../services/chartUtils';
import {
    FORECAST_MODEL_VERSION,
    getForecastPointStatus,
    ForecastPointStatus
} from '../services/forecastEngine';

interface Props {
    forecast: StoredForecast | null;
    currentSignal: SignalResult | null;
    loading: boolean;
    error: string | null;
    onReset: () => void;
}

interface CandleShapeProps {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    payload?: {
        candleHigh: number;
        candleLow: number;
        candleOpen: number;
        candleClose: number;
        [key: string]: unknown;
    };
}

const HistoricalCandleShape: React.FC<CandleShapeProps> = ({ x, y, width, height, payload }) => {
    if (x === undefined || y === undefined || width === undefined || height === undefined || !payload) return null;
    const { candleHigh, candleLow, candleOpen, candleClose } = payload;
    if (![candleHigh, candleLow, candleOpen, candleClose].every(Number.isFinite)) return null;
    const isUp = candleClose >= candleOpen;
    const color = isUp ? '#089981' : '#F23645';
    const bodyMax = Math.max(candleOpen, candleClose);
    const bodyMin = Math.min(candleOpen, candleClose);
    const bodyRange = bodyMax - bodyMin;
    const pixelsPerUnit = bodyRange > 1e-10 ? height / bodyRange : 0;
    const centerX = x + width / 2;
    const wickTop = Math.max(0, Math.min(5000, (candleHigh - bodyMax) * pixelsPerUnit));
    const wickBottom = Math.max(0, Math.min(5000, (bodyMin - candleLow) * pixelsPerUnit));
    const visualHeight = Math.max(1, height);
    const visualY = height < 1 ? y - (1 - height) / 2 : y;

    return (
        <g>
            {pixelsPerUnit > 0 && (
                <line
                    x1={centerX}
                    y1={y - wickTop}
                    x2={centerX}
                    y2={y}
                    stroke={color}
                    strokeWidth={1}
                />
            )}
            {pixelsPerUnit > 0 && (
                <line
                    x1={centerX}
                    y1={y + height}
                    x2={centerX}
                    y2={y + height + wickBottom}
                    stroke={color}
                    strokeWidth={1}
                />
            )}
            <rect
                x={x + 1}
                y={visualY}
                width={Math.max(1, width - 2)}
                height={visualHeight}
                fill={color}
                stroke={color}
                strokeWidth={0}
                rx={1}
            />
        </g>
    );
};

const formatPrice = (value: number): string =>
    value < 1 ? value.toPrecision(6) : value.toLocaleString(undefined, { maximumFractionDigits: 2 });

const formatSignedScore = (score: number): string => `${score > 0 ? '+' : ''}${score}`;

const formatDate = (timestamp: number): string =>
    new Date(timestamp).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

const outcomeLabels: Record<ForecastPointStatus, { label: string; className: string }> = {
    confirmed: { label: 'تأیید شد · داخل دامنه', className: 'text-emerald-300' },
    unconfirmed: { label: 'تأیید نشد · خارج دامنه', className: 'text-rose-300' },
    forming: { label: 'کندل هنوز بسته نشده', className: 'text-amber-300' },
    upcoming: { label: 'هنوز آغاز نشده', className: 'text-gray-400' },
    missing: { label: 'بسته‌شده · کندل منطبق دریافت نشد', className: 'text-sky-300' }
};

const getSignalDirection = (type: SignalType): 'BUY' | 'SELL' | 'NEUTRAL' =>
    type === SignalType.BUY || type === SignalType.STRONG_BUY
        ? 'BUY'
        : type === SignalType.SELL || type === SignalType.STRONG_SELL
            ? 'SELL'
            : 'NEUTRAL';

const getForecastStrategyScore = (forecast: StoredForecast): number | null => {
    const snapshot = forecast.signalSnapshot;
    if (!snapshot) return null;
    if (typeof snapshot.strategyScore === 'number' && Number.isFinite(snapshot.strategyScore)) {
        return snapshot.strategyScore;
    }
    if (snapshot.type === SignalType.BUY || snapshot.type === SignalType.STRONG_BUY) {
        return Math.abs(snapshot.technicalScore);
    }
    if (snapshot.type === SignalType.SELL || snapshot.type === SignalType.STRONG_SELL) {
        return -Math.abs(snapshot.technicalScore);
    }
    return null;
};

const hasDirectionalProjection = (forecast: StoredForecast): boolean => {
    const snapshot = forecast.signalSnapshot;
    const strategyScore = getForecastStrategyScore(forecast);
    const baseClose = forecast.baseCandles.at(-1)?.close;
    if (
        !snapshot ||
        strategyScore === null ||
        strategyScore === 0 ||
        baseClose === undefined
    ) {
        return false;
    }

    return forecast.forecastPoints.some(point => point.close !== baseClose);
};

const hasMeasuredUncertainty = (forecast: StoredForecast): boolean =>
    forecast.forecastPoints.some(point =>
        point.uncertaintyLower < point.close && point.close < point.uncertaintyUpper
    );

export const buildPredictionChartData = (forecast: StoredForecast) => {
    const observed = new Map(forecast.observations.map(item => [item.timestamp, item.actualClose]));
    const history = prepareChartData(forecast.baseCandles, ChartType.CANDLE);
    const lastHistoryIndex = history.length - 1;
    const showCentralProjection = hasDirectionalProjection(forecast);
    const historicalData = history.map((candle, index) => ({
        ...candle,
        projectedClose: index === lastHistoryIndex && showCentralProjection ? candle.close : undefined,
        uncertaintyUpper: index === lastHistoryIndex ? candle.close : undefined,
        uncertaintyLower: index === lastHistoryIndex ? candle.close : undefined
    }));
    const projectionData = forecast.forecastPoints.map(point => ({
        ...point,
        projectedClose: showCentralProjection ? point.close : undefined,
        actualClose: observed.get(point.timestamp)
    }));
    return [...historicalData, ...projectionData];
}

const PredictionView: React.FC<Props> = ({ forecast, currentSignal, loading, error, onReset }) => {
    const [statusNow, setStatusNow] = useState(() => Date.now());
    const chartData = useMemo(
        () => forecast ? buildPredictionChartData(forecast) : [],
        [forecast]
    );

    useEffect(() => {
        if (!forecast) return;
        const timer = window.setInterval(() => setStatusNow(Date.now()), 30_000);
        return () => window.clearInterval(timer);
    }, [forecast?.id]);

    if (loading) {
        return (
            <div className="flex h-full flex-col items-center justify-center gap-2 bg-[#131722] text-xs text-gray-400">
                <TrendingUp size={22} className="animate-pulse text-amber-400" />
                پیش‌بینی ثابت این ارز، استراتژی و تایم‌فریم بارگذاری می‌شود...
            </div>
        );
    }

    if (error || !forecast) {
        return (
            <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#131722] p-6 text-center">
                <AlertTriangle size={24} className="text-amber-400" />
                <p className="max-w-md text-xs leading-6 text-gray-300">
                    {error ?? 'برای این ترکیب هنوز پیش‌بینی‌ای وجود ندارد.'}
                </p>
                <p className="text-[10px] text-gray-500">نمودار و دادهٔ واقعی دست‌نخورده باقی می‌مانند.</p>
            </div>
        );
    }

    const lastActual = forecast.baseCandles.at(-1)?.close ?? 0;
    const finalForecast = forecast.forecastPoints.at(-1)?.close ?? lastActual;
    const savedDirection = forecast.signalSnapshot
        ? getSignalDirection(forecast.signalSnapshot.type)
        : null;
    const savedStrategyScore = getForecastStrategyScore(forecast);
    const showCentralProjection = hasDirectionalProjection(forecast);
    const showUncertaintyRange = hasMeasuredUncertainty(forecast);
    const projectedChange = showCentralProjection && lastActual > 0
        ? (finalForecast / lastActual - 1) * 100
        : null;
    const meanAbsoluteError = forecast.observations.length > 0
        ? forecast.observations.reduce((sum, item) => sum + Math.abs(item.closeErrorPercent), 0) /
            forecast.observations.length
        : null;
    const isLegacyModel = forecast.modelVersion < FORECAST_MODEL_VERSION;
    const currentDirection = currentSignal ? getSignalDirection(currentSignal.type) : null;
    const signalDirectionChanged = savedDirection !== null &&
        currentDirection !== null &&
        savedDirection !== currentDirection;
    const currentStrategyScore = typeof currentSignal?.strategyScore === 'number' &&
        Number.isFinite(currentSignal.strategyScore)
        ? currentSignal.strategyScore
        : null;
    const savedStrategyScoreLabel = savedStrategyScore === null
        ? 'نامشخص'
        : formatSignedScore(savedStrategyScore);
    const currentStrategyScoreLabel = currentStrategyScore === null
        ? 'نامشخص'
        : formatSignedScore(currentStrategyScore);
    const strategyBiasChanged = savedStrategyScore !== null &&
        currentStrategyScore !== null &&
        Math.sign(savedStrategyScore) !== Math.sign(currentStrategyScore);
    const forecastInputsChanged = signalDirectionChanged || strategyBiasChanged;
    const observations = new Map<number, StoredForecast['observations'][number]>();
    forecast.observations.forEach(item => observations.set(item.timestamp, item));
    const missingOutcomeCount = forecast.forecastPoints.filter(point =>
        getForecastPointStatus(
            point,
            observations.get(point.timestamp),
            forecast.timeFrame,
            statusNow
        ) === 'missing'
    ).length;

    return (
        <div className="flex h-full min-h-0 flex-col gap-2 overflow-y-auto bg-[#131722] p-2 text-gray-200">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/20 bg-gray-900/80 px-3 py-2">
                <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                        <TrendingUp size={14} /> سناریوی مبتنی بر استراتژی · {forecast.strategy} · {forecast.timeFrame}
                    </div>
                    <div className="mt-1 text-[9px] text-gray-500">
                        ساخته‌شده {new Date(forecast.createdAt).toLocaleString()} · مبنا {formatDate(forecast.sourceTimestamp)}
                    </div>
                    <div className="mt-1 text-[9px] text-gray-500">
                        ورودی زمان ساخت: {forecast.signalSnapshot
                            ? `${forecast.signalSnapshot.type} · امتیاز ${forecast.signalSnapshot.technicalScore}${
                                savedStrategyScore === null ? '' : ` · امتیاز جهت‌دار استراتژی ${formatSignedScore(savedStrategyScore)}`
                            }`
                            : 'وضعیت سیگنال ذخیره نشده'}
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onReset}
                    className="flex items-center gap-1 rounded border border-gray-700 px-2 py-1 text-[10px] text-gray-300 hover:border-amber-500/50 hover:text-amber-300"
                    title="فقط پیش‌بینی همین ارز، استراتژی و تایم‌فریم را پاک و دوباره محاسبه می‌کند"
                >
                    <RotateCcw size={12} /> بازنشانی پیش‌بینی
                </button>
            </div>

            {(isLegacyModel || !forecast.signalSnapshot || forecastInputsChanged) && (
                <div role="status" className="shrink-0 rounded border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[10px] leading-5 text-amber-200">
                    {isLegacyModel
                        ? 'این سناریو با نسخهٔ قدیمی ساخته شده است؛ با دریافت کندل‌های بسته‌شدهٔ معتبر، خودکار با مدل فعلی بازسازی می‌شود و مشاهدات قبلی حفظ می‌شوند.'
                        : !forecast.signalSnapshot
                            ? 'سیگنال زمان ساخت این سناریو ثبت نشده است؛ جهت آن قابل ممیزی با سیگنال فعلی نیست. برای سناریوی قابل مقایسه، پیش‌بینی را بازنشانی کنید.'
                            : signalDirectionChanged
                                ? `جهت سیگنال از ${forecast.signalSnapshot.type} هنگام ساخت به ${currentSignal?.type ?? 'نامشخص'} تغییر کرده است. سناریو ثابت مانده؛ برای محاسبه بر اساس ورودی فعلی، آن را بازنشانی کنید.`
                                : `جهت امتیاز استراتژی از ${savedStrategyScoreLabel} به ${currentStrategyScoreLabel} تغییر کرده است. سناریو ثابت مانده؛ برای محاسبه بر اساس ورودی فعلی، آن را بازنشانی کنید.`}
                </div>
            )}

            {!showCentralProjection && (
                <div role="status" className="shrink-0 rounded border border-sky-500/30 bg-sky-500/5 px-3 py-2 text-[10px] leading-5 text-sky-200">
                    {savedDirection === null
                        ? 'سیگنال زمان ساخت ثبت نشده است؛ مسیر مرکزی قیمت قابل اتکا نیست و نمایش داده نمی‌شود.'
                        : savedStrategyScore === null
                            ? 'این سناریو امتیاز جهت‌دار پیوستهٔ استراتژی را ذخیره نکرده است؛ برای محاسبهٔ مسیر جدید، آن را بازنشانی کنید.'
                            : savedStrategyScore === 0
                                ? 'امتیاز جهت‌دار استراتژی صفر است؛ مسیر مرکزی جهت‌دار ساخته نمی‌شود.'
                                : 'با نوسان ثبت‌شده، حرکت مرکزی قابل‌اندازه‌گیری نیست؛ خط ثابت به‌عنوان پیش‌بینی نمایش داده نمی‌شود.'}
                    {showUncertaintyRange
                        ? ' خطوط نقطه‌چین دامنه‌ای تقریبی بر پایهٔ نوسان و الگوهای تاریخی مشابه‌اند؛ احتمال آماری کالیبره‌شده یا تضمین نیستند.'
                        : ' در بازده‌های تاریخی تغییرپذیری قابل‌اندازه‌گیری وجود ندارد؛ دامنهٔ آینده نیز نمایش داده نمی‌شود.'}
                </div>
            )}

            <div className="grid shrink-0 grid-cols-3 gap-2 text-[10px]">
                <div className="rounded border border-gray-800 bg-gray-900/70 p-2">
                    <div className="text-gray-500">قیمت مبنا</div>
                    <div className="mt-1 font-mono text-gray-100">${formatPrice(lastActual)}</div>
                </div>
                <div className="rounded border border-amber-500/20 bg-gray-900/70 p-2">
                    <div className="text-gray-500">
                        {showCentralProjection
                            ? `سناریوی مرکزی پس از ${forecast.forecastPoints.length} کندل`
                            : 'وضعیت مسیر قیمت'}
                    </div>
                    {showCentralProjection && projectedChange !== null
                        ? <>
                            <div className="mt-1 font-mono text-amber-300">${formatPrice(finalForecast)}</div>
                            <div className={projectedChange >= 0 ? 'mt-0.5 text-emerald-400' : 'mt-0.5 text-red-400'}>
                                {projectedChange >= 0 ? '+' : ''}{projectedChange.toFixed(2)}%
                            </div>
                        </>
                        : <div className="mt-1 text-sky-200">پیش‌بینی جهت‌دار ارائه نمی‌شود</div>}
                </div>
                <div className="rounded border border-gray-800 bg-gray-900/70 p-2">
                    <div className="text-gray-500">نتایج واقعی ثبت‌شده</div>
                    <div className="mt-1 font-mono text-gray-100">
                        {forecast.observations.length}
                        {meanAbsoluteError !== null && (
                            <span className="ml-1 text-gray-500">
                                · {showCentralProjection ? 'خطای میانگین' : 'اختلاف میانگین از مبنا'} {meanAbsoluteError.toFixed(2)}%
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {missingOutcomeCount > 0 && (
                <div role="status" className="shrink-0 rounded border border-sky-500/30 bg-sky-500/5 px-3 py-2 text-[10px] leading-5 text-sky-200">
                    برای {missingOutcomeCount} کندلِ بسته‌شده، کندل واقعی با همان زمان در تاریخچهٔ دریافت‌شده پیدا نشد؛ این به‌تنهایی نشانهٔ قطع API نیست. نتیجه فقط پس از دریافت کندل معتبر ثبت می‌شود.
                </div>
            )}

            <div className="min-h-[180px] flex-1 rounded-lg border border-gray-800 bg-[#131722] p-1">
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={chartData} margin={{ top: 16, right: 60, left: 8, bottom: 8 }}>
                        <CartesianGrid stroke="#2A2E39" strokeDasharray="3 3" vertical={false} />
                        <XAxis
                            dataKey="timestamp"
                            type="number"
                            scale="time"
                            domain={['dataMin', 'dataMax']}
                            tickFormatter={(value: number) => formatDate(value)}
                            tick={{ fontSize: 9, fill: '#787B86' }}
                            minTickGap={45}
                        />
                        <YAxis
                            yAxisId="price"
                            orientation="right"
                            domain={['auto', 'auto']}
                            tickFormatter={formatPrice}
                            tick={{ fontSize: 9, fill: '#B2B5BE', fontFamily: 'monospace' }}
                            width={65}
                        />
                        <Tooltip
                            labelFormatter={value => formatDate(Number(value))}
                            formatter={(value: number | undefined, name: string | undefined) => [
                                value == null ? '—' : `$${formatPrice(value)}`,
                                name === 'uncertaintyUpper' || name === 'کران بالای دامنهٔ تقریبی'
                                    ? 'کران بالای دامنهٔ تقریبی'
                                    : name === 'uncertaintyLower' || name === 'کران پایین دامنهٔ تقریبی'
                                        ? 'کران پایین دامنهٔ تقریبی'
                                        : name === 'actualClose' || name === 'قیمت واقعی'
                                            ? 'قیمت واقعی بسته‌شده'
                                            : 'مسیر مرکزی سناریو'
                            ]}
                            contentStyle={{ background: '#111827', border: '1px solid #374151', color: '#E5E7EB', fontSize: 10 }}
                            itemStyle={{ color: '#E5E7EB' }}
                            labelStyle={{ color: '#F9FAFB' }}
                        />
                        <ReferenceLine
                            x={forecast.forecastPoints[0].timestamp}
                            yAxisId="price"
                            stroke="#f59e0b"
                            strokeDasharray="5 4"
                            label={{ value: 'شروع سناریو', fill: '#fbbf24', fontSize: 9, position: 'insideTopRight' }}
                        />
                        {showUncertaintyRange && (
                            <>
                                <Line
                                    yAxisId="price"
                                    dataKey="uncertaintyUpper"
                                    name="کران بالای دامنهٔ تقریبی"
                                    stroke="#f59e0b"
                                    strokeOpacity={0.45}
                                    strokeDasharray="3 4"
                                    dot={false}
                                    connectNulls
                                    isAnimationActive={false}
                                />
                                <Line
                                    yAxisId="price"
                                    dataKey="uncertaintyLower"
                                    name="کران پایین دامنهٔ تقریبی"
                                    stroke="#f59e0b"
                                    strokeOpacity={0.45}
                                    strokeDasharray="3 4"
                                    dot={false}
                                    connectNulls
                                    isAnimationActive={false}
                                />
                            </>
                        )}
                        <Bar yAxisId="price" dataKey="candleBody" shape={<HistoricalCandleShape />} isAnimationActive={false} />
                        {showCentralProjection && (
                            <Line
                                yAxisId="price"
                                dataKey="projectedClose"
                                name="مسیر مرکزی سناریو"
                                stroke="#fbbf24"
                                strokeDasharray="5 4"
                                strokeWidth={1.5}
                                dot={false}
                                connectNulls
                                isAnimationActive={false}
                            />
                        )}
                        <Line
                            yAxisId="price"
                            dataKey="actualClose"
                            name="قیمت واقعی"
                            stroke="#38bdf8"
                            strokeWidth={2}
                            dot={{ r: 3, fill: '#38bdf8' }}
                            connectNulls
                            isAnimationActive={false}
                        />
                    </ComposedChart>
                </ResponsiveContainer>
            </div>

            <div className="shrink-0 rounded border border-gray-800 bg-gray-900/70 px-2 py-1.5 text-[9px] text-gray-500">
                {showCentralProjection
                    ? 'مسیر مرکزی از امتیاز جهت‌دار و پیوستهٔ استراتژی ذخیره‌شده (حتی زیر آستانهٔ ورود) و نوسان واقعی داده‌ها ساخته می‌شود؛ خنثی بودن سیگنال معامله به‌تنهایی آن را متوقف نمی‌کند.'
                    : 'امتیاز جهت‌دار قابل‌استفاده یا نوسان کافی ثبت نشده است؛ مسیر تصادفی یا تغییر ظاهری برای پرکردن نمودار ساخته نمی‌شود.'}
                {' '}دامنهٔ نقطه‌چین، در صورت نمایش، فقط از نوسان ۲۴ بازده اخیر محاسبه می‌شود و کالیبره‌شده یا احتمال آماری نیست.
                امتیاز سیگنال احتمال موفقیت نیست و هیچ سناریویی تضمین قیمت آینده محسوب نمی‌شود.
                این مدل هنوز با آزمون walk-forward خارج از نمونه کالیبره نشده؛ خطا فقط پس از بسته‌شدن هر کندل واقعی ثبت می‌شود.
                وضعیت هر کندل پس از بسته‌شدن واقعی و با مقایسهٔ قیمت آن با دامنهٔ تقریبی همان نقطه مشخص می‌شود.
                کندل‌های آینده ساخته نمی‌شوند؛ خط آبی فقط قیمت واقعی پس از بسته‌شدن هر کندل را نشان می‌دهد. محاسبه داخلی است و تضمین دقت ندارد.
            </div>

            <div className="max-h-36 shrink-0 overflow-auto rounded border border-gray-800">
                <div className="grid min-w-[560px] grid-cols-[1.1fr_1.5fr_1fr_1fr_0.8fr] border-b border-gray-800 bg-gray-900 px-2 py-1 text-[9px] font-bold text-gray-400">
                    <span>زمان کندل</span><span>وضعیت پیش‌بینی</span>
                    <span>{showCentralProjection ? 'سناریو' : 'قیمت مرجع'}</span>
                    <span>بسته‌شدن واقعی</span>
                    <span>{showCentralProjection ? 'خطا' : 'اختلاف از مبنا'}</span>
                </div>
                <div className="min-w-[560px]">
                    {forecast.forecastPoints.map(point => {
                        const observation = observations.get(point.timestamp);
                        const status = getForecastPointStatus(point, observation, forecast.timeFrame, statusNow);
                        const outcome = outcomeLabels[status];
                        return (
                            <div
                                key={point.timestamp}
                                className="grid grid-cols-[1.1fr_1.5fr_1fr_1fr_0.8fr] border-b border-gray-800/70 px-2 py-1.5 font-mono text-[9px] text-gray-200 last:border-b-0"
                            >
                                <span className="text-gray-400">{formatDate(point.timestamp)}</span>
                                <span className={`font-sans ${outcome.className}`}>{outcome.label}</span>
                                <span>{showCentralProjection ? `$${formatPrice(point.close)}` : '—'}</span>
                                <span className="text-sky-200">
                                    {observation ? `$${formatPrice(observation.actualClose)}` : '—'}
                                </span>
                                <span className={observation
                                    ? observation.closeErrorPercent >= 0 ? 'text-emerald-300' : 'text-rose-300'
                                    : 'text-gray-500'}
                                >
                                    {observation
                                        ? `${observation.closeErrorPercent >= 0 ? '+' : ''}${observation.closeErrorPercent.toFixed(2)}%`
                                        : '—'}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default PredictionView;
