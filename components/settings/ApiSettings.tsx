import React, { useEffect, useState } from 'react';
import { Link as LinkIcon, Globe, CheckCircle2, Wifi, CalendarClock, Database, Activity } from 'lucide-react';
import { StrategyConfig } from '../../types';
import { BackgroundMonitorStatus, loadBackgroundMonitorStatus } from '../../services/serverStorage';
import {
    API_PROVIDERS,
    DEFAULT_ECONOMIC_CALENDAR_URL,
    DEFAULT_NEWS_FALLBACK_PROVIDER_IDS,
    DEFAULT_NEWS_PROVIDER_ID,
    NEWS_FEED_PROVIDERS
} from '../../constants';

interface Props {
    appConfig: StrategyConfig;
    setAppConfig: (config: StrategyConfig) => void;
    handleTestApi: (url: string) => void;
    handleSelectApi: (id: string, url: string) => void;
    handleTestDatabase: () => void;
}

const ApiSettings: React.FC<Props> = ({ appConfig, setAppConfig, handleTestApi, handleSelectApi, handleTestDatabase }) => {
    const [monitorStatus, setMonitorStatus] = useState<BackgroundMonitorStatus | null>(null);
    const [monitorStatusError, setMonitorStatusError] = useState<string | null>(null);
    const calendarUrls = appConfig.calendarApiUrls ??
        (appConfig.calendarApiUrl ? [appConfig.calendarApiUrl] : [DEFAULT_ECONOMIC_CALENDAR_URL]);
    const [calendarUrlDraft, setCalendarUrlDraft] = useState(calendarUrls.join('\n'));
    useEffect(() => {
        setCalendarUrlDraft(calendarUrls.join('\n'));
    }, [appConfig.calendarApiUrls, appConfig.calendarApiUrl]);
    useEffect(() => {
        let active = true;
        const refreshMonitorStatus = async () => {
            try {
                const status = await loadBackgroundMonitorStatus();
                if (!active) return;
                setMonitorStatus(status);
                setMonitorStatusError(null);
            } catch (error) {
                if (!active) return;
                setMonitorStatusError(error instanceof Error ? error.message : 'وضعیت پایش سرور دریافت نشد.');
            }
        };
        void refreshMonitorStatus();
        const timer = window.setInterval(() => { void refreshMonitorStatus(); }, 30_000);
        return () => {
            active = false;
            window.clearInterval(timer);
        };
    }, []);
    const commitCalendarUrls = () => {
        const urls = calendarUrlDraft.split(/\r?\n/).map(url => url.trim()).filter(Boolean);
        if (urls.length === calendarUrls.length && urls.every((url, index) => url === calendarUrls[index])) return;
        setAppConfig({
            ...appConfig,
            calendarApiUrls: urls,
            calendarApiUrl: urls[0] ?? ''
        });
    };
    const primaryNewsProvider = NEWS_FEED_PROVIDERS.some(
        provider => provider.id === appConfig.newsPrimaryProvider
    )
        ? appConfig.newsPrimaryProvider ?? DEFAULT_NEWS_PROVIDER_ID
        : DEFAULT_NEWS_PROVIDER_ID;
    const fallbackNewsProviders = appConfig.newsFallbackProviders ??
        DEFAULT_NEWS_FALLBACK_PROVIDER_IDS.filter(provider => provider !== primaryNewsProvider);

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Database Connection Test */}
            <div className="bg-blue-900/20 p-4 rounded-lg border border-blue-500/30">
                <label className="block text-sm font-bold text-blue-300 mb-2 flex items-center gap-2">
                    <Database size={16} className="text-blue-400"/> وضعیت ذخیره‌سازی محلی (SQLite)
                </label>
                <div className="flex flex-col gap-2">
                    <div className="text-xs text-gray-400 font-mono bg-gray-950 p-2 rounded border border-gray-800 break-all dir-ltr text-left">
                        Database: local SQLite file
                    </div>
                    <button 
                        onClick={handleTestDatabase}
                        className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded text-sm font-bold transition-colors flex items-center justify-center gap-2"
                    >
                        <Wifi size={16}/> بررسی اتصال SQLite
                    </button>
                    <p className="text-[10px] text-gray-500 mt-1">
                        داده‌های برنامه فقط روی همین رایانه ذخیره می‌شوند و برای این بخش به Firebase یا MySQL نیاز نیست.
                    </p>
                </div>
            </div>

            <div className="rounded-lg border border-gray-700 bg-gray-800/50 p-4">
                <label className="mb-2 flex items-center gap-2 text-sm font-bold text-gray-200">
                    <Activity size={16} className="text-green-400"/> پایش مستقل سمت سرور
                </label>
                {monitorStatus ? (
                    <div className="space-y-1 text-[10px] leading-5 text-gray-400">
                        <div>دادهٔ بازار: <span className={monitorStatus.marketStatus === 'live' ? 'text-green-300' : 'text-amber-300'}>
                            {monitorStatus.marketStatus === 'live' ? 'دریافت شده' : monitorStatus.marketStatus === 'waiting' ? 'در انتظار' : 'ناموجود'}
                        </span>{monitorStatus.marketProvider ? ` · ${monitorStatus.marketProvider}` : ''}</div>
                        <div>تحلیل هوشمند: <span className={monitorStatus.scanStatus === 'complete' ? 'text-green-300' : monitorStatus.scanStatus === 'error' ? 'text-red-300' : 'text-amber-300'}>
                            {monitorStatus.scanStatus === 'complete' ? 'آخرین اسکن کامل شد'
                                : monitorStatus.scanStatus === 'running' ? 'در حال اسکن'
                                    : monitorStatus.scanStatus === 'error' ? 'اسکن ناموفق'
                                        : 'در انتظار اسکن'}
                        </span>{monitorStatus.lastScanAt ? ` · ${new Date(monitorStatus.lastScanAt).toLocaleString()}` : ''}</div>
                        {monitorStatus.lastError && <div className="break-words text-red-300">{monitorStatus.lastError}</div>}
                    </div>
                ) : (
                    <p className="text-[10px] leading-5 text-gray-400">
                        {monitorStatusError || 'هنوز وضعیت پایش ثبت نشده است.'}
                    </p>
                )}
                <p className="mt-2 text-[10px] leading-5 text-gray-500">
                    اسکن بازار هر ۵ دقیقه و هشدارهای قیمت هر ۱ دقیقه در فرایند Node اجرا می‌شوند؛ خاموشی هاست یا توقف فرایند را خود برنامه نمی‌تواند خنثی کند.
                </p>
            </div>

            {/* Market Data API */}
            <div className="bg-gray-800/50 p-3 rounded-lg border border-gray-700">
                <label className="block text-xs font-bold text-gray-300 mb-2 flex items-center gap-2">
                    <LinkIcon size={14} className="text-purple-400"/> آدرس API سفارشی (اختیاری)
                </label>
                <div className="flex gap-2">
                    <input 
                        type="text" 
                        value={appConfig.customApiUrl || ''}
                        onChange={(e) => setAppConfig({...appConfig, customApiUrl: e.target.value, activeApiId: ''})}
                        className="flex-1 bg-gray-900 border border-gray-600 rounded p-2 text-xs font-mono text-white dir-ltr text-left focus:border-purple-500 outline-none"
                        placeholder="https://api.example.com/v3/coins..."
                    />
                    <button 
                        onClick={() => handleTestApi(appConfig.customApiUrl || '')}
                        disabled={!appConfig.customApiUrl}
                        className="bg-purple-600 hover:bg-purple-500 text-white px-3 py-1 rounded text-xs disabled:opacity-50"
                    >
                        تست
                    </button>
                </div>
            </div>

            {/* Economic calendar sources */}
            <div className="bg-gray-800/50 p-3 rounded-lg border border-gray-700">
                <label className="block text-xs font-bold text-gray-300 mb-2 flex items-center gap-2">
                    <CalendarClock size={14} className="text-orange-400"/> منابع تقویم اقتصادی (Upcoming Events)
                </label>
                <div className="flex gap-2">
                    <textarea
                        rows={3}
                        value={calendarUrlDraft}
                        onChange={(e) => setCalendarUrlDraft(e.target.value)}
                        onBlur={commitCalendarUrls}
                        className="flex-1 bg-gray-900 border border-gray-600 rounded p-2 text-xs font-mono text-white dir-ltr text-left focus:border-orange-500 outline-none"
                        placeholder="https://nfs.faireconomy.media/ff_calendar_thisweek.json"
                    />
                    <button 
                        onClick={() => handleTestApi(calendarUrlDraft.split(/\r?\n/).map(url => url.trim()).find(Boolean) || '')}
                        disabled={!calendarUrlDraft.split(/\r?\n/).some(url => url.trim())}
                        className="bg-orange-600 hover:bg-orange-500 text-white px-3 py-1 rounded text-xs disabled:opacity-50"
                    >
                        تست اصلی
                    </button>
                </div>
                <p className="text-[10px] text-gray-500 mt-1">
                    هر URL را در یک خط و به‌ترتیب اولویت وارد کنید؛ در خطای شبکه، پاسخ 429 یا قالب نامعتبر، منبع بعدی امتحان می‌شود. منبع پیش‌فرض Forex Factory است. فید جایگزین باید JSON با فیلدهای زمان، عنوان و ارز داشته باشد و ممکن است به CORS نیاز داشته باشد.
                </p>
            </div>

            {/* News RSS providers */}
            <div className="bg-gray-800/50 p-3 rounded-lg border border-gray-700">
                <label className="block text-xs font-bold text-gray-300 mb-2 flex items-center gap-2">
                    <Globe size={14} className="text-cyan-400"/> منابع نوار خبرها
                </label>
                <label className="block text-[10px] text-gray-400 mb-1">منبع اصلی</label>
                <select
                    value={primaryNewsProvider}
                    onChange={(event) => {
                        const nextPrimary = event.target.value;
                        const nextFallbacks = NEWS_FEED_PROVIDERS
                            .map(provider => provider.id)
                            .filter(provider =>
                                provider !== nextPrimary &&
                                (fallbackNewsProviders.includes(provider) || provider === primaryNewsProvider)
                            );
                        setAppConfig({
                            ...appConfig,
                            newsPrimaryProvider: nextPrimary,
                            newsFallbackProviders: nextFallbacks
                        });
                    }}
                    className="w-full bg-gray-900 border border-gray-600 rounded p-2 text-xs text-white focus:border-cyan-500 outline-none"
                >
                    {NEWS_FEED_PROVIDERS.map(provider => (
                        <option key={provider.id} value={provider.id}>{provider.name}</option>
                    ))}
                </select>
                <div className="mt-3 space-y-2">
                    <div className="text-[10px] text-gray-400">جایگزین‌های مجاز در صورت خطا</div>
                    {NEWS_FEED_PROVIDERS.filter(provider => provider.id !== primaryNewsProvider).map(provider => (
                        <label key={provider.id} className="flex items-center gap-2 text-xs text-gray-300">
                            <input
                                type="checkbox"
                                checked={fallbackNewsProviders.includes(provider.id)}
                                onChange={(event) => {
                                    const nextFallbacks = event.target.checked
                                        ? [...fallbackNewsProviders, provider.id]
                                        : fallbackNewsProviders.filter(id => id !== provider.id);
                                    setAppConfig({ ...appConfig, newsFallbackProviders: nextFallbacks });
                                }}
                                className="accent-cyan-500"
                            />
                            {provider.name}
                        </label>
                    ))}
                </div>
                <p className="text-[10px] text-gray-500 mt-2">
                    ترتیب جایگزین‌ها بر اساس فهرست بالا است. فقط تیتر واقعی RSS نمایش داده می‌شود؛ خبر نمونه و برچسب احساساتِ حدسی استفاده نمی‌شود.
                </p>
            </div>

            {/* Preset Market APIs */}
            <div>
                <label className="block text-xs font-bold text-gray-400 mb-2 flex items-center gap-2">
                    <Globe size={14}/>                     منابع بازار با جایگزینی خودکار
                </label>
                <div className="space-y-2">
                    {API_PROVIDERS.map((provider) => (
                        <div 
                            key={provider.id} 
                            onClick={() => handleSelectApi(provider.id, provider.url)}
                            className={`p-3 rounded-lg border cursor-pointer transition-all flex items-center justify-between ${appConfig.activeApiId === provider.id && !appConfig.customApiUrl ? 'bg-blue-600/10 border-blue-500' : 'bg-gray-800 border-gray-700 hover:border-gray-500'}`}
                        >
                            <div>
                                <div className="font-bold text-sm text-gray-200 flex items-center gap-2">
                                    {provider.name}
                                    {appConfig.activeApiId === provider.id && !appConfig.customApiUrl && <CheckCircle2 size={14} className="text-blue-500"/>}
                                </div>
                                <div className="text-[10px] text-gray-500">{provider.description}</div>
                                <div className="mt-1 text-[9px] font-mono text-gray-600 dir-ltr text-left">
                                    {new URL(provider.url).origin}
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button 
                                    onClick={(e) => { e.stopPropagation(); handleTestApi(provider.url); }}
                                    className="text-xs bg-gray-900 hover:bg-gray-700 text-gray-300 px-2 py-1 rounded border border-gray-600"
                                >
                                    <Wifi size={12}/> Ping
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
                <p className="mt-2 text-[10px] text-gray-500">
                    منبع انتخابی برای فهرست بازار اولویت دارد؛ در خطا یا محدودیت دسترسی، منابع بعدی خودکار امتحان می‌شوند.
                    تاریخچهٔ کندل از صرافی‌های پشتیبانی‌شده دریافت می‌شود و قیمت لحظه‌ای نمودار از وب‌سوکت Binance می‌آید.
                    CoinMarketCap قیمت تجمیعی بازار را می‌دهد و دسترسی ناشناس آن ممکن است محدود شود.
                </p>
            </div>
        </div>
    );
};

export default ApiSettings;
