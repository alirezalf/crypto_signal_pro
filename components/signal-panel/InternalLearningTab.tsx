import React from 'react';
import { BrainCircuit, LockKeyhole, ToggleLeft, ToggleRight } from 'lucide-react';
import { InternalLearningState } from '../../types';

interface Props {
    state: InternalLearningState;
    onSetEnabled: (enabled: boolean) => void;
}

const InternalLearningTab: React.FC<Props> = ({ state, onSetEnabled }) => (
    <div className="space-y-3 p-2 text-right" dir="rtl">
        <section className="rounded-xl border border-purple-500/25 bg-gray-800/80 p-3">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-purple-200">
                        <BrainCircuit size={15} className="text-purple-400" />
                        یادگیری و مقایسهٔ داخلی
                    </div>
                    <p className="mt-1 text-[10px] leading-5 text-gray-400">
                        نتیجهٔ نهایی سیگنال‌های تب Active در SQLite محلی ذخیره می‌شود و برای تعدیل محافظه‌کارانهٔ امتیاز سیگنال‌های بعدی همان استراتژی و تایم‌فریم به‌کار می‌رود. نتیجه فقط با برخورد واقعی به هدف سوم یا حد ضرر ثبت می‌شود.
                    </p>
                </div>
                <button
                    type="button"
                    role="switch"
                    aria-checked={state.enabled}
                    onClick={() => onSetEnabled(!state.enabled)}
                    className={`flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold ${
                        state.enabled
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                            : 'border-gray-600 bg-gray-900 text-gray-400'
                    }`}
                >
                    {state.enabled ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                    {state.enabled ? 'روشن' : 'خاموش'}
                </button>
            </div>
            <div className="mt-2 flex items-center gap-1 border-t border-gray-700 pt-2 text-[9px] text-gray-500">
                <LockKeyhole size={10} />
                کاملاً محلی و بدون سرویس هوش خارجی؛ حداقل ۵ نتیجه لازم است و ضریب امتیاز بین ۰٫۸۵ تا ۱٫۱۵ محدود می‌ماند.
            </div>
            {!state.enabled && (
                <p className="mt-2 text-[9px] text-amber-300/80">
                    با خاموش‌بودن، تاریخچه همچنان ثبت می‌شود اما تعدیل یادگیری روی امتیاز سیگنال‌ها اعمال نمی‌شود.
                </p>
            )}
        </section>

        <section className="rounded-lg border border-gray-700 bg-gray-900/70 p-3">
            <div className="mb-2 flex items-center justify-between">
                <h3 className="text-[11px] font-bold text-gray-200">سناریوهای آزمایشیِ جدا از تحلیل اصلی</h3>
                <span className="text-[9px] text-gray-500">{state.experimentalScenarios.length} گروه</span>
            </div>
            {state.enabled && state.experimentalScenarios.length > 0 ? (
                <div className="space-y-2">
                    {state.experimentalScenarios.slice(0, 20).map(scenario => (
                        <div key={scenario.id} className="rounded border border-gray-800 bg-gray-950/70 p-2">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-bold text-gray-200">
                                    {scenario.symbol} · {scenario.strategy} · {scenario.timeFrame ?? '—'}
                                </span>
                                <span className={scenario.winRate >= 50 ? 'text-[10px] text-emerald-400' : 'text-[10px] text-rose-400'}>
                                    دقت مشاهده‌شده {scenario.winRate.toFixed(1)}٪
                                </span>
                            </div>
                            <div className="mt-1 grid grid-cols-3 gap-1 text-[9px] text-gray-500">
                                <span>نمونه: {scenario.sampleCount} ({scenario.wins} برد / {scenario.losses} باخت)</span>
                                <span>میانگین نتیجه: {scenario.averageR.toFixed(2)}R</span>
                                <span>ضریب آزمایشی: {scenario.confidenceAdjustment.toFixed(2)}x</span>
                            </div>
                            <div className="mt-1 text-[8px] text-amber-300/70">
                                مقایسهٔ این ارز؛ تعدیل فعال فقط از نتایج بسته‌شدهٔ تب Active و در سطح استراتژی/تایم‌فریم محاسبه می‌شود.
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="text-[10px] leading-5 text-gray-500">
                    {state.enabled
                        ? 'پس از ثبت نتیجهٔ نهایی سیگنال‌ها، مقایسهٔ آزمایشی برای ارز، استراتژی و تایم‌فریم ساخته می‌شود.'
                        : 'برای به‌روزرسانی سناریوهای آزمایشی، یادگیری را روشن کنید.'}
                </p>
            )}
        </section>

        <section className="rounded-lg border border-gray-800 bg-gray-900/70 p-3">
            <div className="mb-2 flex items-center justify-between">
                <h3 className="text-[11px] font-bold text-gray-200">سوابق سیگنال‌های بررسی‌شده</h3>
                <span className="text-[9px] text-gray-500">{state.reviewedSignals.length + state.history.length} مورد</span>
            </div>
            {state.reviewedSignals.length === 0 && state.history.length === 0 ? (
                <p className="text-[10px] text-gray-500">با بازکردن تب سیگنال، تحلیل معتبر همان ارز/استراتژی/تایم‌فریم برای مقایسه ثبت می‌شود.</p>
            ) : (
                <div className="max-h-64 space-y-1 overflow-y-auto">
                    {state.reviewedSignals.slice().sort((a, b) => b.reviewedAt - a.reviewedAt).slice(0, 50).map(record => (
                        <div key={record.id} className="grid grid-cols-[1fr_auto_auto] items-center gap-2 rounded bg-gray-950/70 px-2 py-1.5">
                            <div className="min-w-0">
                                <div className="truncate text-[10px] font-bold text-gray-200">
                                    {record.symbol} · {record.strategy} · {record.timeFrame ?? '—'}
                                </div>
                                <div className="text-[8px] text-gray-500">
                                    {new Date(record.reviewedAt).toLocaleString()} · امتیاز {record.score}
                                </div>
                            </div>
                            <span className={`text-[9px] font-bold ${
                                record.outcome === 'WIN' ? 'text-emerald-400' :
                                    record.outcome === 'LOSS' ? 'text-rose-400' : 'text-amber-300'
                            }`}>
                                {record.outcome === 'WIN'
                                    ? 'برد'
                                    : record.outcome === 'LOSS'
                                        ? 'باخت'
                                        : <span title="تا برخورد کندل واقعیِ بعد از زمان ثبت به هدف سوم یا حد ضرر در انتظار می‌ماند.">
                                            در انتظار هدف۳/حدضرر
                                        </span>}
                            </span>
                            <span className="font-mono text-[9px] text-gray-400">
                                {record.realizedR === undefined ? '—' : `${record.realizedR.toFixed(2)}R`}
                            </span>
                        </div>
                    ))}
                    {state.history.slice(0, 20).map(record => (
                        <div key={`tracked-${record.signalId}`} className="grid grid-cols-[1fr_auto_auto] items-center gap-2 rounded bg-gray-950/70 px-2 py-1.5">
                            <div className="min-w-0">
                                <div className="truncate text-[10px] font-bold text-gray-300">
                                    سیگنال پیگیری‌شده · {record.symbol} · {record.strategy}
                                </div>
                                <div className="text-[8px] text-gray-500">{new Date(record.closedAt).toLocaleString()}</div>
                            </div>
                            <span className={`text-[9px] font-bold ${record.outcome === 'WIN' ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {record.outcome === 'WIN' ? 'برد' : 'باخت'}
                            </span>
                            <span className="font-mono text-[9px] text-gray-400">{record.realizedR.toFixed(2)}R</span>
                        </div>
                    ))}
                </div>
            )}
        </section>
    </div>
);

export default InternalLearningTab;
