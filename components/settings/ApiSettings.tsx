import React from 'react';
import { Link as LinkIcon, Globe, CheckCircle2, Wifi, CalendarClock, Database } from 'lucide-react';
import { StrategyConfig } from '../../types';
import { API_PROVIDERS } from '../../constants';

interface Props {
    appConfig: StrategyConfig;
    setAppConfig: (config: StrategyConfig) => void;
    handleTestApi: (url: string) => void;
    handleSelectApi: (id: string, url: string) => void;
    handleTestDatabase: () => void;
}

const ApiSettings: React.FC<Props> = ({ appConfig, setAppConfig, handleTestApi, handleSelectApi, handleTestDatabase }) => {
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

            {/* Economic Calendar API - NEW */}
            <div className="bg-gray-800/50 p-3 rounded-lg border border-gray-700">
                <label className="block text-xs font-bold text-gray-300 mb-2 flex items-center gap-2">
                    <CalendarClock size={14} className="text-orange-400"/> منبع رویدادهای اقتصادی (Upcoming Events)
                </label>
                <div className="flex gap-2">
                    <input 
                        type="text" 
                        value={appConfig.calendarApiUrl || ''}
                        onChange={(e) => setAppConfig({...appConfig, calendarApiUrl: e.target.value})}
                        className="flex-1 bg-gray-900 border border-gray-600 rounded p-2 text-xs font-mono text-white dir-ltr text-left focus:border-orange-500 outline-none"
                        placeholder="https://nfs.faireconomy.media/ff_calendar_thisweek.json"
                    />
                    <button 
                        onClick={() => handleTestApi(appConfig.calendarApiUrl || '')}
                        disabled={!appConfig.calendarApiUrl}
                        className="bg-orange-600 hover:bg-orange-500 text-white px-3 py-1 rounded text-xs disabled:opacity-50"
                    >
                        تست
                    </button>
                </div>
                <p className="text-[10px] text-gray-500 mt-1">
                    پیش‌فرض فید عمومی هفتگی Forex Factory و دادهٔ شخص ثالث است. دریافت آن از API هم‌مبدأ برنامه انجام می‌شود و هاست باید دسترسی خروجی HTTPS داشته باشد؛ URL سفارشی ممکن است به CORS نیاز داشته باشد.
                </p>
            </div>

            {/* Preset Market APIs */}
            <div>
                <label className="block text-xs font-bold text-gray-400 mb-2 flex items-center gap-2">
                    <Globe size={14}/> منابع عمومی بازار (بدون کلید API)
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
                    این منبع برای فهرست بازار و اولویت دریافت کندل‌هاست؛ اگر تاریخچه در منبع انتخابی موجود نباشد،
                    صرافی‌های عمومی دیگر امتحان می‌شوند. قیمت لحظه‌ای نمودار فعلاً از وب‌سوکت Binance می‌آید.
                    CoinMarketCap قیمت تجمیعی بازار را ارائه می‌کند، نه قیمت یک صرافی مشخص.
                </p>
            </div>
        </div>
    );
};

export default ApiSettings;
