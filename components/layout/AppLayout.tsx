
import React from 'react';
import { PanelRightOpen, PanelRightClose, PanelLeftClose, PanelLeftOpen } from 'lucide-react';

interface Props {
    isMobile: boolean;
    leftSidebarOpen: boolean;
    setLeftSidebarOpen: (v: boolean) => void;
    rightSidebarOpen: boolean;
    setRightSidebarOpen: (v: boolean) => void;
    
    // Slots
    newsTicker: React.ReactNode;
    header: React.ReactNode;
    sidebarLeft: React.ReactNode;
    sidebarRight: React.ReactNode;
    toolbar: React.ReactNode;
    mainContent: React.ReactNode;
    isOverview: boolean;
    showSidebarLeft: boolean;
    showSidebarRight: boolean;
}

const AppLayout: React.FC<Props> = ({ 
    isMobile, leftSidebarOpen, setLeftSidebarOpen, rightSidebarOpen, setRightSidebarOpen,
    newsTicker, header, sidebarLeft, sidebarRight, toolbar, mainContent, isOverview,
    showSidebarLeft, showSidebarRight
}) => {
    return (
        <div className="flex flex-col h-screen w-screen bg-gray-950 text-gray-100 font-sans overflow-hidden" dir="ltr">
            
            {/* Top Section */}
            <div className="shrink-0 z-50 flex flex-col border-b border-gray-800 bg-gray-900 shadow-md">
                {newsTicker}
                {header}
            </div>

            <div className="flex-1 flex overflow-hidden relative w-full">
                
                {/* Mobile Backdrop Left */}
                {isMobile && showSidebarLeft && leftSidebarOpen && (
                    <div className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm" onClick={() => setLeftSidebarOpen(false)} />
                )}
                
                {/* Left Sidebar */}
                {showSidebarLeft && (
                    <div 
                        className={`
                          bg-gray-900 border-r border-gray-800 flex flex-col shrink-0 h-full transition-all duration-300 ease-in-out z-50
                          ${isMobile ? 'fixed inset-y-0 left-0 shadow-2xl' : 'relative'}
                          ${leftSidebarOpen ? 'w-[280px] translate-x-0' : 'w-0 -translate-x-full lg:w-0 lg:translate-x-0 lg:border-none overflow-hidden'}
                        `}
                    >
                         {sidebarLeft}
                    </div>
                )}

                {/* Center Content */}
                <div className="flex-1 flex flex-col min-w-0 bg-gray-950 relative overflow-hidden z-0">
                    {(!isOverview || showSidebarRight) && (
                        <div className="shrink-0 border-b border-gray-800 bg-gray-900 flex items-center justify-between px-2 py-1 z-20 gap-2">
                             {!isOverview && showSidebarLeft && (
                                 <button onClick={() => setLeftSidebarOpen(!leftSidebarOpen)} className="hidden lg:flex p-1.5 hover:bg-gray-800 rounded text-gray-400 shrink-0">
                                     {leftSidebarOpen ? <PanelLeftClose size={18}/> : <PanelLeftOpen size={18}/>}
                                 </button>
                             )}
                             
                             {/* Toolbar Slot */}
                             {isOverview
                                 ? <span className="flex-1 text-center text-[10px] text-gray-500">پنل تحلیل و پایش بازار</span>
                                 : toolbar}

                             {showSidebarRight && (
                                 <button
                                     onClick={() => setRightSidebarOpen(!rightSidebarOpen)}
                                     className="hidden lg:flex p-1.5 hover:bg-gray-800 rounded text-gray-400 shrink-0"
                                     aria-label={rightSidebarOpen ? 'بستن پنل تحلیل' : 'باز کردن پنل تحلیل'}
                                     title={rightSidebarOpen ? 'بستن پنل تحلیل' : 'باز کردن پنل تحلیل'}
                                 >
                                     {rightSidebarOpen ? <PanelRightClose size={18}/> : <PanelRightOpen size={18}/>}
                                 </button>
                             )}
                        </div>
                    )}

                    {mainContent}
                </div>

                {/* Mobile Backdrop Right */}
                {isMobile && showSidebarRight && rightSidebarOpen && (
                    <div className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm" onClick={() => setRightSidebarOpen(false)} />
                )}

                {/* Right Sidebar (Signal Panel) */}
                {showSidebarRight && (
                    <div 
                        className={`
                          bg-gray-900 border-l border-gray-800 flex flex-col shrink-0 h-full transition-all duration-300 ease-in-out z-50
                          ${isMobile ? 'fixed inset-y-0 right-0 shadow-2xl' : 'relative'}
                          ${rightSidebarOpen ? 'w-80 translate-x-0' : 'w-0 translate-x-full lg:w-0 lg:translate-x-0 lg:border-none overflow-hidden'}
                        `}
                    >
                        {sidebarRight}
                    </div>
                )}

                {/* Mobile Right Toggle Button */}
                {isMobile && showSidebarRight && !rightSidebarOpen && (
                     <button 
                        onClick={() => setRightSidebarOpen(true)}
                        className="fixed bottom-20 right-4 z-30 bg-blue-600 text-white p-3 rounded-full shadow-lg lg:hidden"
                        aria-label="باز کردن پنل تحلیل"
                     >
                        <PanelRightOpen size={24} />
                     </button>
                )}
            </div>
        </div>
    );
};

export default AppLayout;
