
import React from 'react';
import { LogOut, AlertTriangle } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const LogoutModal: React.FC<Props> = ({ isOpen, onClose, onConfirm }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 z-[200] flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-sm shadow-2xl overflow-hidden flex flex-col">
        
        <div className="p-6 flex flex-col items-center text-center gap-4">
            <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center border border-red-500/20">
                <LogOut size={32} className="text-red-500" />
            </div>
            
            <h3 className="text-xl font-bold text-white">خروج از حساب کاربری</h3>
            <p className="text-gray-400 text-sm">
                آیا مطمئن هستید که می‌خواهید از حساب کاربری خود خارج شوید؟
                <br/>
                اطلاعات ذخیره نشده ممکن است از دست بروند.
            </p>
        </div>

        <div className="p-4 border-t border-gray-800 bg-gray-850 flex gap-3">
            <button 
                onClick={onClose} 
                className="flex-1 py-2.5 rounded-lg text-sm font-bold text-gray-300 hover:text-white hover:bg-gray-800 transition-colors border border-gray-700"
            >
                انصراف
            </button>
            <button 
                onClick={onConfirm} 
                className="flex-1 py-2.5 rounded-lg text-sm font-bold bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-900/20 transition-colors flex items-center justify-center gap-2"
            >
                <LogOut size={16} />
                خروج
            </button>
        </div>

      </div>
    </div>
  );
};

export default LogoutModal;
