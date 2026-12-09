import React from 'react';
import { Eye, X } from 'lucide-react';
import { DashboardVisibility } from '../services/serverStorage';

interface Props {
    isOpen: boolean;
    visibility: DashboardVisibility;
    onChange: (visibility: DashboardVisibility) => void;
    onClose: () => void;
}

const viewOptions: Array<{ key: keyof DashboardVisibility; label: string; description: string }> = [
    { key: 'newsTicker', label: 'نوار خبرها', description: 'نوار اطلاعات بالای صفحه' },
    { key: 'marketSidebar', label: 'فهرست بازار', description: 'پنل انتخاب ارز در سمت چپ' },
    { key: 'signalPanel', label: 'پنل تحلیل و سیگنال', description: 'پنل سمت راست در صفحهٔ نمودار' },
    { key: 'strategyToolbar', label: 'نوار تنظیمات استراتژی', description: 'منبع داده و کنترل‌های استراتژی' },
    { key: 'chartHeader', label: 'هدر نمودار', description: 'نماد، تایم‌فریم و ابزارهای نمودار' },
    { key: 'mainContent', label: 'محتوای اصلی', description: 'نمودار یا نمای بازار' },
    { key: 'marketDepth', label: 'عمق بازار و معاملات', description: 'دفتر سفارش، نمودار عمق و معاملات اخیر' }
];

const DashboardViewModal: React.FC<Props> = ({ isOpen, visibility, onChange, onClose }) => {
    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-[160] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm"
            dir="rtl"
            onClick={onClose}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="dashboard-view-title"
                className="w-full max-w-lg overflow-hidden rounded-2xl border border-gray-700 bg-gray-950 shadow-2xl"
                onClick={event => event.stopPropagation()}
            >
                <header className="flex items-center justify-between border-b border-gray-800 bg-gray-900 p-4">
                    <div className="flex items-center gap-2">
                        <Eye size={18} className="text-blue-300" />
                        <div>
                            <h2 id="dashboard-view-title" className="text-sm font-bold text-white">تنظیم نمایش صفحه</h2>
                            <p className="mt-1 text-[10px] text-gray-400">بخش‌های خاموش‌شده فضا را آزاد می‌کنند؛ تنظیم در SQLite ذخیره می‌شود.</p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} aria-label="بستن" className="rounded-lg p-2 text-gray-400 hover:bg-gray-800 hover:text-white">
                        <X size={17} />
                    </button>
                </header>

                <div className="space-y-2 p-3">
                    {viewOptions.map(option => (
                        <label key={option.key} className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-gray-800 bg-gray-900/60 px-3 py-2 hover:border-gray-600">
                            <span>
                                <span className="block text-[11px] font-bold text-gray-200">{option.label}</span>
                                <span className="mt-0.5 block text-[9px] text-gray-500">{option.description}</span>
                            </span>
                            <input
                                type="checkbox"
                                checked={visibility[option.key]}
                                onChange={event => onChange({
                                    ...visibility,
                                    [option.key]: event.currentTarget.checked
                                })}
                                className="h-4 w-4 accent-blue-500"
                            />
                        </label>
                    ))}
                </div>
                <div className="border-t border-gray-800 p-3 text-[9px] leading-5 text-gray-500">
                    دکمهٔ View، تنظیمات، ورود و خروج همیشه در دسترس می‌مانند تا بتوانید بخش‌ها را دوباره روشن کنید.
                </div>
            </section>
        </div>
    );
};

export default DashboardViewModal;
