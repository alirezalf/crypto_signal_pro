
import React from 'react';
import { Info, Settings, Send, User, Loader2, CheckCircle2, Users, Bell } from 'lucide-react';
import { TelegramConfig } from '../../types';

interface Props {
    config: TelegramConfig;
    setConfig: (config: TelegramConfig) => void;
    testing: boolean;
    handleTestTelegram: () => void;
}

const TelegramSettings: React.FC<Props> = ({ config, setConfig, testing, handleTestTelegram }) => {
    const priceAlertsEnabled = config.priceAlertsEnabled === true;
    return (
        <div className="space-y-4 animate-fade-in">
            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded p-3 text-xs text-yellow-200">
                <p className="flex items-center gap-2 font-bold mb-1"><Info size={14}/> نکته مهم برای ارسال به کانال:</p>
                <p className="opacity-80 leading-relaxed">
                    اگر می‌خواهید پیام‌ها برای همه ارسال شود، ابتدا ربات را در کانال خود <b>Administrator</b> کنید. سپس در قسمت "آیدی کانال"، آیدی کانال خود را با @ وارد کنید (مثال: @MySignalChannel).
                </p>
                <div className="mt-2 pt-2 border-t border-yellow-500/20 text-[10px] text-yellow-100/70">
                    <p className="font-bold text-yellow-100 mb-1">رفع خطای "Bad Request: chat not found":</p>
                    <ul className="list-disc list-inside space-y-1">
                        <li>مطمئن شوید ربات عضو کانال است.</li>
                        <li>مطمئن شوید ربات دسترسی <b>Admin</b> دارد.</li>
                        <li>اگر کانال خصوصی است، باید از ID عددی (مثل -100123456) استفاده کنید.</li>
                        <li>برای کانال عمومی حتما @ را اول آیدی بگذارید.</li>
                    </ul>
                </div>
            </div>
            
            <div>
                <label className="block text-xs text-gray-400 mb-1 flex items-center gap-1"><Settings size={12}/> توکن ربات (Bot Token)</label>
                <input 
                    type="text" 
                    value={config.botToken}
                    onChange={(e) => setConfig({...config, botToken: e.target.value, isVerified: false})}
                    className={`w-full bg-gray-800 border rounded p-2 text-sm text-white transition-all dir-ltr text-left font-mono h-10 outline-none focus:ring-1 focus:ring-blue-500 ${config.isVerified ? 'border-green-500/50' : 'border-gray-700 hover:border-blue-500'}`}
                    placeholder="123456789:ABCdef..."
                />
            </div>

            <div>
                <label className="block text-xs text-gray-400 mb-1 flex items-center gap-1"><Users size={12}/> آیدی کانال یا کاربر (Channel/Chat ID)</label>
                <input 
                    type="text" 
                    value={config.chatId}
                    onChange={(e) => setConfig({...config, chatId: e.target.value, isVerified: false})}
                    className={`w-full bg-gray-800 border rounded p-2 text-sm text-white transition-all dir-ltr text-left font-mono h-10 outline-none focus:ring-1 focus:ring-blue-500 ${config.isVerified ? 'border-green-500/50' : 'border-gray-700 hover:border-blue-500'}`}
                    placeholder="@MyChannel OR -10012345678"
                />
            </div>

            <div className="rounded-lg border border-gray-700 bg-gray-800/60 p-3">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-gray-200">
                    <input
                        type="checkbox"
                        checked={priceAlertsEnabled}
                        onChange={event => setConfig({
                            ...config,
                            priceAlertsEnabled: event.target.checked
                        })}
                        className="accent-blue-500"
                    />
                    هشدار تغییر قیمت به تلگرام
                </label>
                <p className="mt-1 text-[10px] leading-5 text-gray-400">
                    با عبور تغییر ۲۴ساعته از آستانه، پیام به تلگرام ارسال می‌شود. برای کار در زمان خروج، سرور Node باید روشن بماند؛ ذخیره‌کردن تنظیمات لازم است.
                </p>
                {priceAlertsEnabled && (
                    <label className="mt-3 flex items-center justify-between gap-3 text-xs text-gray-300">
                        آستانهٔ تغییر ۲۴ساعته (%)
                        <input
                            type="number"
                            min="0.1"
                            max="100"
                            step="0.1"
                            value={config.priceAlertThresholdPercent ?? 5}
                            onChange={event => {
                                const value = Number(event.target.value);
                                setConfig({
                                    ...config,
                                    priceAlertThresholdPercent: Number.isFinite(value)
                                        ? Math.max(0.1, Math.min(100, value))
                                        : 5
                                });
                            }}
                            className="w-24 rounded border border-gray-600 bg-gray-900 px-2 py-1 text-left font-mono text-white"
                        />
                    </label>
                )}
            </div>

            <div className="pt-2 grid grid-cols-2 gap-2">
                <button 
                    onClick={handleTestTelegram}
                    disabled={testing}
                    className={`w-full py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all ${config.isVerified ? 'bg-gray-800 text-green-500' : 'bg-gray-800 hover:bg-gray-700 text-blue-400 border border-dashed border-gray-600'}`}
                >
                    {testing ? <Loader2 size={16} className="animate-spin"/> : config.isVerified ? <CheckCircle2 size={16}/> : <Send size={16}/>}
                    {testing ? 'در حال بررسی...' : config.isVerified ? 'اتصال تایید شده' : 'تست اتصال ربات'}
                </button>

                <button 
                    onClick={() => window.dispatchEvent(new CustomEvent('trigger-test-alert'))}
                    className="w-full py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all bg-gray-800 hover:bg-gray-700 text-yellow-400 border border-dashed border-gray-600"
                >
                    <Bell size={16}/> تست آلارم داخلی
                </button>
            </div>
        </div>
    );
};

export default TelegramSettings;
