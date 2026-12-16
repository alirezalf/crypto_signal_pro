
import React, { useState, useMemo, useEffect } from 'react';
import { X, Search, BookOpen, GraduationCap } from 'lucide-react';
import { GLOSSARY_DATA } from '../constants/glossary';
import { getCandlePatternLabel } from '../services/indicators/patternInfo';
import CandlestickIllustration from './glossary/CandlestickIllustration';
import ChartStructureIllustration from './glossary/ChartStructureIllustration';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialTerm?: string;
}

const GlossaryModal: React.FC<Props> = ({ isOpen, onClose, initialTerm }) => {
  const [search, setSearch] = useState(initialTerm ?? '');
  const isCandlePatternGuide = search.trim() === 'الگوهای کندلی';
  const isChartStructureGuide = search.trim() === 'الگوهای ساختاری';
  const isIllustratedGuide = isCandlePatternGuide || isChartStructureGuide;
  
  useEffect(() => {
      if (isOpen && initialTerm) {
          setSearch(initialTerm);
      } else if (!isOpen) {
          setSearch('');
      }
  }, [isOpen, initialTerm]);

  const filteredData = useMemo(() => {
      if (!search) return GLOSSARY_DATA;
      const lowerSearch = search.toLowerCase();
      return GLOSSARY_DATA.filter(item =>
          !(isChartStructureGuide && item.term === 'الگوهای ساختاری') &&
          (
              item.term.toLowerCase().includes(lowerSearch) ||
              item.fa.includes(search) ||
              item.desc.toLowerCase().includes(lowerSearch) ||
              item.cat.toLowerCase() === lowerSearch
          )
      ).sort((a,b) => {
          if (a.term.toLowerCase() === lowerSearch) return -1;
          if (b.term.toLowerCase() === lowerSearch) return 1;
          return 0;
      });
  }, [search, isChartStructureGuide]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 z-[120] flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in" dir="rtl">
      <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        
        <div className="flex justify-between items-center p-5 border-b border-gray-800 bg-gray-850">
            <h3 className="text-xl font-black flex items-center gap-3 text-white">
                <div className="p-2 bg-blue-600/20 rounded-lg text-blue-500">
                    <GraduationCap size={24} />
                </div>
                راهنمای اصطلاحات و ابزارها
            </h3>
            <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors p-1 hover:bg-gray-800 rounded">
                <X size={24} />
            </button>
        </div>

        <div className="p-4 bg-gray-900 border-b border-gray-800">
            <div className="relative">
                <input 
                    type="text" 
                    placeholder="جستجوی اصطلاح (مثلا: RSI، اهرم، ترس...)" 
                    className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg pr-10 pl-4 py-3 focus:outline-none focus:border-blue-500 transition-all"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    autoFocus
                />
                <div className="absolute right-3 top-3.5 text-gray-500 pointer-events-none">
                    <Search size={18} />
                </div>
            </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 bg-gray-950">
            {isCandlePatternGuide && (
                <div className="mb-4 rounded-xl border border-pink-900/50 bg-pink-950/20 p-4">
                    <h4 className="mb-1 font-bold text-pink-200">نتیجهٔ الگوهای مختلف</h4>
                    <p className="text-xs leading-relaxed text-gray-300">
                        شکل‌ها شماتیک‌اند. الگو فقط یک نشانهٔ احتمالی است؛ روند پیشین، بسته‌شدن کندل، حجم و واکنش قیمت را هم بررسی کنید.
                    </p>
                </div>
            )}
            {isChartStructureGuide && (
                <div className="mb-4 rounded-xl border border-amber-900/50 bg-amber-950/20 p-4">
                    <h4 className="mb-1 font-bold text-amber-200">نتیجهٔ الگوهای ساختاری</h4>
                    <p className="text-xs leading-relaxed text-gray-300">
                        شکل‌ها شماتیک‌اند. گرایش‌های رایج تضمین نیستند؛ شکست را با بسته‌شدن کندل بیرون از مرز الگو بسنجید.
                    </p>
                </div>
            )}
            {filteredData.length > 0 ? (
                <div className={`grid grid-cols-1 gap-4 ${isIllustratedGuide ? 'md:grid-cols-2' : ''}`}>
                    {filteredData.map((item, index) => (
                        <div key={index} className="bg-gray-900 border border-gray-800 rounded-xl p-4 hover:border-gray-600 transition-all group">
                            <div className="flex flex-col md:flex-row md:items-center gap-3 mb-2">
                                <div className="flex items-center gap-2 min-w-[200px]">
                                    <BookOpen size={16} className="text-blue-500"/>
                                    <span className="font-black text-lg text-white" dir={item.cat === 'الگوهای ساختاری' ? 'rtl' : 'auto'}>
                                        {item.candlePattern
                                            ? getCandlePatternLabel(item.candlePattern)
                                            : item.term}
                                    </span>
                                </div>
                                <div className="hidden md:block w-px h-4 bg-gray-700"></div>
                                <span className="text-sm font-bold text-yellow-400">{item.fa}</span>
                                <span className="text-[10px] px-2 py-0.5 rounded bg-gray-800 text-gray-500 border border-gray-700 mr-auto">
                                    {item.cat}
                                </span>
                                {item.source && (
                                    <a
                                        href={item.source}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-[10px] text-blue-400 hover:text-blue-300"
                                    >
                                        منبع
                                    </a>
                                )}
                            </div>
                            <div className={`mt-2 border-t border-gray-800 pt-3 opacity-90 group-hover:opacity-100 ${item.candlePattern || item.chartPattern ? 'flex flex-col items-center gap-3 sm:flex-row' : ''}`}>
                                {item.candlePattern && (
                                    <CandlestickIllustration
                                        pattern={item.candlePattern}
                                        label={getCandlePatternLabel(item.candlePattern)}
                                    />
                                )}
                                {item.chartPattern && (
                                    <ChartStructureIllustration
                                        pattern={item.chartPattern}
                                        label={item.term}
                                    />
                                )}
                                <p className="text-sm leading-relaxed text-gray-300">
                                    {item.desc}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center h-40 text-gray-500">
                    <Search size={32} className="mb-2 opacity-50"/>
                    <span>موردی برای "{search}" یافت نشد.</span>
                </div>
            )}
        </div>

        <div className="p-4 border-t border-gray-800 bg-gray-900 text-center text-[10px] text-gray-500">
            مقادیر شاخص‌ها از منابع مشخص‌شده دریافت می‌شوند؛ در صورت قطع منبع، مقدار ساختگی نمایش داده نمی‌شود.
        </div>

      </div>
    </div>
  );
};

export default GlossaryModal;
