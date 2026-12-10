
import React from 'react';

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
    showSidebarLeft: boolean;
    showSidebarRight: boolean;
}

const AppLayout: React.FC<Props> = ({ 
    isMobile, leftSidebarOpen, setLeftSidebarOpen, rightSidebarOpen, setRightSidebarOpen,
    newsTicker, header, sidebarLeft, sidebarRight, toolbar, mainContent,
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
                    {toolbar}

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

            </div>
        </div>
    );
};

export default AppLayout;
