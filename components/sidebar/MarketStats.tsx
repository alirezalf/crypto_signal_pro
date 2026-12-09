import React, { useEffect, useState } from 'react';
import { Activity, Gauge, HelpCircle, RefreshCw } from 'lucide-react';
import { fetchFearGreedIndex, fetchVixIndex, MarketIndexReading } from '../../services/api';

interface ReadingState {
    reading: MarketIndexReading | null;
    error: string | null;
}

interface Props {
    onOpenGuide?: (term: string) => void;
}

const initialState: ReadingState = { reading: null, error: null };

const updatedLabel = (reading: MarketIndexReading | null) =>
    reading
        ? new Date(reading.updatedAt).toLocaleString([], {
            dateStyle: 'short',
            timeStyle: 'short',
            timeZone: 'UTC'
        })
        : '';

const MarketStats: React.FC<Props> = ({ onOpenGuide }) => {
    const [fearGreed, setFearGreed] = useState(initialState);
    const [vix, setVix] = useState(initialState);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        let active = true;
        let refreshTimer: ReturnType<typeof setTimeout> | undefined;

        const refresh = async () => {
            if (active) setRefreshing(true);
            const [fearGreedResult, vixResult] = await Promise.allSettled([
                fetchFearGreedIndex(),
                fetchVixIndex()
            ]);
            if (!active) return;

            if (fearGreedResult.status === 'fulfilled') {
                setFearGreed({ reading: fearGreedResult.value, error: null });
            } else {
                setFearGreed(previous => ({
                    ...previous,
                    error: fearGreedResult.reason instanceof Error
                        ? fearGreedResult.reason.message
                        : 'Fear and Greed data unavailable'
                }));
            }
            if (vixResult.status === 'fulfilled') {
                setVix({ reading: vixResult.value, error: null });
            } else {
                setVix(previous => ({
                    ...previous,
                    error: vixResult.reason instanceof Error ? vixResult.reason.message : 'VIX data unavailable'
                }));
            }
            setLoading(false);
            setRefreshing(false);
            refreshTimer = setTimeout(refresh, 15 * 60 * 1000);
        };

        void refresh();
        return () => {
            active = false;
            if (refreshTimer) clearTimeout(refreshTimer);
        };
    }, [refreshKey]);

    const requestRefresh = () => setRefreshKey(key => key + 1);

    const fearGreedLabel = fearGreed.reading
        ? fearGreed.reading.classification
        : loading ? 'Loading...' : 'Unavailable';
    const vixLabel = vix.reading
        ? vix.reading.classification
        : loading ? 'Loading...' : 'Unavailable';
    const vixColor = vix.reading?.classification === 'High' || vix.reading?.classification === 'Elevated'
        ? 'text-red-400'
        : vix.reading?.classification === 'Moderate'
            ? 'text-yellow-400'
            : 'text-green-400';

    return (
        <div className="grid grid-cols-2 gap-2 border-b border-gray-800 bg-gray-850/50 px-3 py-2">
            <section className="min-w-0" title={fearGreed.error ?? undefined}>
                <div className="mb-1 flex items-center justify-between gap-1">
                    <span className="flex items-center gap-1 text-[10px] text-gray-400">
                        <Gauge size={10} /> Fear &amp; Greed
                    </span>
                    <span className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={requestRefresh}
                            disabled={refreshing}
                            className="text-gray-500 hover:text-blue-400 disabled:opacity-50"
                            aria-label="Refresh Fear and Greed and VIX values"
                            title="Refresh values from their providers"
                        >
                            <RefreshCw size={10} className={refreshing ? 'animate-spin' : ''} />
                        </button>
                        <button
                            type="button"
                            onClick={() => onOpenGuide?.('Fear & Greed Index')}
                            className="text-gray-500 hover:text-blue-400"
                            aria-label="Fear and Greed Index explanation"
                            title="Fear and Greed Index explanation"
                        >
                            <HelpCircle size={11} />
                        </button>
                    </span>
                </div>
                <div className="flex items-baseline justify-between gap-1">
                    <span className="font-mono text-[11px] font-bold text-white">
                        {fearGreed.reading ? Math.round(fearGreed.reading.value) : '--'}
                    </span>
                    <span className="truncate text-[9px] text-gray-400">{fearGreedLabel}</span>
                </div>
                <div className="mt-1 h-1 overflow-hidden rounded bg-gray-700">
                    {fearGreed.reading && (
                        <div
                            className="h-full bg-gradient-to-r from-red-500 via-yellow-500 to-green-500"
                            style={{ width: `${fearGreed.reading.value}%` }}
                        />
                    )}
                </div>
                <div className={`mt-1 truncate text-[8px] ${fearGreed.error ? 'text-amber-400' : 'text-gray-600'}`} title={fearGreed.error ?? undefined}>
                    {fearGreed.reading
                        ? `${fearGreed.reading.source} · Daily · ${updatedLabel(fearGreed.reading)} UTC${fearGreed.error ? ' · stale' : ''}`
                        : fearGreed.error ? 'No data source available' : 'Waiting for source'}
                </div>
                {fearGreed.error && (
                    <div className="truncate text-[8px] text-amber-400" title={fearGreed.error} role="status">
                        به‌روزرسانی ناموفق
                    </div>
                )}
            </section>

            <section className="min-w-0 border-r border-gray-700 pr-2" title={vix.error ?? undefined}>
                <div className="mb-1 flex items-center justify-between gap-1">
                    <span className="flex items-center gap-1 text-[10px] text-gray-400">
                        <Activity size={10} /> VIX
                    </span>
                    <span className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={requestRefresh}
                            disabled={refreshing}
                            className="text-gray-500 hover:text-blue-400 disabled:opacity-50"
                            aria-label="Refresh Fear and Greed and VIX values"
                            title="Refresh values from their providers"
                        >
                            <RefreshCw size={10} className={refreshing ? 'animate-spin' : ''} />
                        </button>
                        <button
                            type="button"
                            onClick={() => onOpenGuide?.('VIX')}
                            className="text-gray-500 hover:text-blue-400"
                            aria-label="VIX explanation"
                            title="VIX explanation"
                        >
                            <HelpCircle size={11} />
                        </button>
                    </span>
                </div>
                <div className="flex items-baseline justify-between gap-1">
                    <span className={`font-mono text-[11px] font-bold ${vix.reading ? vixColor : 'text-gray-500'}`}>
                        {vix.reading ? vix.reading.value.toFixed(2) : '--'}
                    </span>
                    <span className="truncate text-[9px] text-gray-400">{vixLabel}</span>
                </div>
                <div className="mt-1 h-1 overflow-hidden rounded bg-gray-700" title="Reference scale: 0 to 80+ index points">
                    {vix.reading && (
                        <div
                            className={`h-full ${vixColor.replace('text-', 'bg-')}`}
                            style={{ width: `${Math.min(100, (vix.reading.value / 80) * 100)}%` }}
                        />
                    )}
                </div>
                <div className={`mt-1 truncate text-[8px] ${vix.error ? 'text-amber-400' : 'text-gray-600'}`} title={vix.error ?? undefined}>
                    {vix.reading
                        ? `${vix.reading.source} · ${updatedLabel(vix.reading)} UTC${vix.error ? ' · stale' : ''}`
                        : vix.error ? 'No data source available' : 'Waiting for source'}
                </div>
                {vix.error && (
                    <div className="truncate text-[8px] text-amber-400" title={vix.error} role="status">
                        به‌روزرسانی ناموفق
                    </div>
                )}
            </section>
        </div>
    );
};

export default MarketStats;
