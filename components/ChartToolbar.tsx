import React from 'react';
import { Camera, Maximize, Eye, EyeOff, FileSpreadsheet, MousePointer2, RotateCcw } from 'lucide-react';
import { ChartSettings } from '../types';

interface Props {
  onScreenshot: () => void;
  settings: ChartSettings;
  onToggleHide: () => void;
  onToggleTooltip: () => void;
  onExport: () => void;
  onResetZoom: () => void;
}

const ChartToolbar: React.FC<Props> = ({ onScreenshot, settings, onToggleHide, onToggleTooltip, onExport, onResetZoom }) => {
  const toggleFullScreen = () => {
      const chartContainer = document.getElementById('chart-container-wrapper');
      if (!document.fullscreenElement) {
          if (chartContainer) {
              chartContainer.requestFullscreen().catch((err) => {
                  console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
              });
          } else {
             document.documentElement.requestFullscreen().catch((err) => {
                  console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
              });
          }
      } else {
          if (document.exitFullscreen) {
              document.exitFullscreen();
          }
      }
  };

  return (
    <div className="flex flex-row-reverse items-center gap-0.5 shrink-0">
        <button 
            onClick={onExport}
            className="p-1.5 text-green-400 hover:text-white hover:bg-green-600/20 rounded transition-colors" 
            title="Export Data to Excel"
            aria-label="Export data to Excel"
        >
            <FileSpreadsheet size={15} />
        </button>
        
        <div className="w-px h-4 bg-gray-700 mx-0.5"></div>
        
        <button 
            onClick={onToggleTooltip} 
            className={`p-1.5 rounded transition-colors ${settings.showTooltip ? 'text-blue-400 bg-blue-500/10' : 'text-gray-400 hover:text-white hover:bg-gray-700'}`} 
            title={settings.showTooltip ? "مخفی کردن جزئیات" : "نمایش جزئیات کندل"}
            aria-label={settings.showTooltip ? "مخفی کردن جزئیات" : "نمایش جزئیات کندل"}
        >
            <MousePointer2 size={15} />
        </button>

        <button onClick={onToggleHide} className={`p-1.5 rounded ${settings.hideAll ? 'text-blue-400' : 'text-gray-400 hover:text-white hover:bg-gray-700'}`} title={settings.hideAll ? 'نمایش اندیکاتورها' : 'مخفی کردن اندیکاتورها'} aria-label={settings.hideAll ? 'نمایش اندیکاتورها' : 'مخفی کردن اندیکاتورها'}>
            {settings.hideAll ? <Eye size={15} /> : <EyeOff size={15} />}
        </button>

        <div className="w-px h-4 bg-gray-700 mx-0.5"></div>

        <button onClick={onResetZoom} className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors" title="Reset Zoom" aria-label="Reset zoom">
            <RotateCcw size={15} />
        </button>

        <button onClick={onScreenshot} className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded" title="ذخیره عکس" aria-label="ذخیره عکس">
            <Camera size={15} />
        </button>
        <button onClick={toggleFullScreen} className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded" title="تمام صفحه" aria-label="تمام صفحه">
            <Maximize size={15} />
        </button>
    </div>
  );
};

export default ChartToolbar;
