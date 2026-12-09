
import React from 'react';
import { Search, X } from 'lucide-react';

interface Props {
    value: string;
    onChange: (val: string) => void;
    placeholder?: string;
    className?: string;
}

const SearchInput: React.FC<Props> = ({ value, onChange, placeholder = "Search...", className = "" }) => {
    return (
        <div className={`relative w-full ${className}`}>
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none">
               <Search size={14} className={`transition-opacity ${value ? 'opacity-0' : 'opacity-100'}`} />
            </div>
            
            <input 
                type="text" 
                placeholder={placeholder}
                className="w-full bg-gray-800 text-gray-200 text-xs rounded-lg pl-9 pr-7 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500 border border-gray-700 dir-ltr text-left transition-all" 
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onClick={(e) => e.stopPropagation()} 
            />
            
            {value && (
                <button 
                    onClick={() => onChange('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white p-0.5 rounded-full hover:bg-gray-700 transition-all"
                >
                    <X size={14}/>
                </button>
            )}
        </div>
    );
};

export default SearchInput;
