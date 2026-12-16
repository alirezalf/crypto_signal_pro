
import React, { useEffect, useState } from 'react';
import { Calendar, Globe, HelpCircle } from 'lucide-react';
import { EconomicEvent } from '../types';
import { fetchEconomicEvents } from '../services/api';

const IMPACT_COLORS = {
    'High': 'bg-red-500/20 text-red-500',
    'Medium': 'bg-yellow-500/20 text-yellow-500',
    'Low': 'bg-gray-700 text-gray-400'
};

interface Props {
    onOpenGuide?: (term: string) => void;
    apiUrls?: string[];
}

const EconomicCalendar: React.FC<Props> = ({ onOpenGuide, apiUrls }) => {
    const [events, setEvents] = useState<EconomicEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let isCurrent = true;
        setLoading(true);
        setError(null);
        const configuredUrls = apiUrls?.map(url => url.trim()).filter(Boolean) ?? [];
        if (configuredUrls.length === 0) {
            setEvents([]);
            setError('Calendar source is not configured.');
            setLoading(false);
            return () => { isCurrent = false; };
        }

        fetchEconomicEvents(configuredUrls).then(result => {
            if (isCurrent) {
                setEvents(result);
                setError(null);
            }
        }).catch(caught => {
            if (!isCurrent) return;
            setEvents([]);
            const message = caught instanceof Error ? caught.message : 'Calendar request failed.';
            setError(message);
            console.error('Economic calendar request failed:', caught);
        }).finally(() => {
            if (isCurrent) setLoading(false);
        });

        return () => {
            isCurrent = false;
        };
    }, [apiUrls]);

    const primaryUrl = apiUrls?.find(url => url.trim())?.trim();

    const sourceHost = (() => {
        try {
            return new URL(primaryUrl ?? '').hostname;
        } catch {
            return null;
        }
    })();

    return (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-3 shadow-lg relative group">
             <button 
                onClick={(e) => {e.stopPropagation(); onOpenGuide && onOpenGuide('Upcoming Events')}}
                className="absolute top-3 right-3 text-gray-600 hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity"
            >
                <HelpCircle size={12} />
            </button>
             <div className="flex items-center justify-between mb-3 border-b border-gray-800 pb-2">
                 <h4 className="text-xs font-bold text-gray-400 flex items-center gap-1">
                     <Calendar size={12} /> Economic Calendar
                 </h4>
                 <div className="flex items-center gap-1" title={apiUrls?.join('\n') || 'No calendar provider configured'}>
                     {sourceHost && <span className="max-w-28 truncate text-[8px] text-gray-500">{sourceHost}{(apiUrls?.filter(url => url.trim()).length ?? 0) > 1 ? ` +${(apiUrls?.filter(url => url.trim()).length ?? 1) - 1}` : ''}</span>}
                     <Globe size={12} className={error ? 'text-rose-400' : 'text-blue-500'} />
                 </div>
             </div>
             <div className="space-y-2">
                 {loading && <div className="text-[10px] text-gray-500">Loading calendar data...</div>}
                 {!loading && error && <div role="status" className="text-[10px] leading-4 text-rose-300">
                     دریافت تقویم ناموفق بود: {error}
                 </div>}
                 {!loading && !error && events.length === 0 && (
                     <div className="text-[10px] text-gray-500">رویداد آینده‌ای در فید این هفته پیدا نشد.</div>
                 )}
                 {events.map((evt, i) => (
                     <div
                         key={i}
                         title={`${evt.event} · ${evt.currency} · ${evt.impact} · ${new Date(evt.time).toLocaleString()}`}
                         aria-label={`${evt.event}، ارز ${evt.currency}، اهمیت ${evt.impact}، ${new Date(evt.time).toLocaleString()}`}
                         className="flex items-center justify-between text-[10px] group cursor-default hover:bg-gray-800/50 p-1 rounded transition-colors"
                     >
                         <span className="text-gray-500 w-20 shrink-0 font-mono" title={new Date(evt.time).toLocaleString()}>
                             {new Date(evt.time).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                         </span>
                         <span className={`font-bold w-8 ${evt.currency === 'USD' ? 'text-green-500' : 'text-blue-500'}`}>{evt.currency}</span>
                         <span className="text-gray-300 flex-1 truncate px-1">{evt.event}</span>
                         <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${IMPACT_COLORS[evt.impact]}`}>{evt.impact}</span>
                     </div>
                 ))}
             </div>
        </div>
    );
};

export default EconomicCalendar;
