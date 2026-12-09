
import React from 'react';
import { 
    Minus, PenTool, Type, Trash2, Lock, Eye, Ruler, 
    Crosshair, Magnet, Square, Circle
} from 'lucide-react';

interface Props {
    activeTool: string;
    onSelectTool: (tool: string) => void;
    onClearAll: () => void;
    magnetMode: boolean;
    setMagnetMode: (e: boolean) => void;
}

const DrawingTools: React.FC<Props> = ({ activeTool, onSelectTool, onClearAll, magnetMode, setMagnetMode }) => {
    const tools = [
        { id: 'cursor', icon: <Crosshair size={18} />, group: 'basic' },
        { id: 'trend', icon: <Minus size={18} className="-rotate-45" />, group: 'draw' }, // Trend Line
        { id: 'horizontal', icon: <Minus size={18} />, group: 'draw' }, // Horizontal
        { id: 'vertical', icon: <Minus size={18} className="rotate-90" />, group: 'draw' }, // Vertical
        { id: 'text', icon: <Type size={18} />, group: 'draw' },
        { id: 'measure', icon: <Ruler size={18} />, group: 'measure' },
    ];

    return (
        <div className="w-12 bg-gray-900 border-r border-gray-800 flex flex-col items-center py-2 gap-3 h-full z-20 overflow-y-auto hide-scrollbar">
            {tools.map(tool => (
                <button 
                    key={tool.id}
                    onClick={() => onSelectTool(tool.id)}
                    className={`p-2 rounded-lg transition-all relative group ${activeTool === tool.id ? 'text-blue-500 bg-gray-800 border border-blue-500/50 shadow-inner' : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/50'}`}
                    title={tool.id}
                >
                    {tool.icon}
                    <span className="absolute left-full ml-2 top-1/2 -translate-y-1/2 bg-gray-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 whitespace-nowrap pointer-events-none z-50 border border-gray-700 shadow-lg">
                        {tool.id.charAt(0).toUpperCase() + tool.id.slice(1)}
                    </span>
                </button>
            ))}
            
            <div className="w-8 h-px bg-gray-800 my-1"></div>

            <button 
                onClick={() => setMagnetMode(!magnetMode)}
                className={`p-2 rounded-lg transition-colors ${magnetMode ? 'text-purple-500 bg-purple-500/10' : 'text-gray-500 hover:bg-gray-800'}`}
                title="Magnet Mode"
            >
                <Magnet size={18} />
            </button>

            <button onClick={onClearAll} className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-500/10 rounded-lg mt-auto mb-2" title="Remove All Drawings">
                <Trash2 size={18} />
            </button>
        </div>
    );
};

export default DrawingTools;
