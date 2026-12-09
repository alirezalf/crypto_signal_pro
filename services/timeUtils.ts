
export const calculateSessionStatus = (startHour: number, endHour: number) => {
    const now = new Date();
    const currentH = now.getHours();
    const currentM = now.getMinutes();
    
    const currentTotalMinutes = currentH * 60 + currentM;
    const startTotalMinutes = startHour * 60;
    const endTotalMinutes = endHour * 60;

    let isOpen = false;
    let diffMinutes = 0;
    let label = "";
    
    const isOvernight = startHour > endHour;

    if (isOvernight) {
        isOpen = currentTotalMinutes >= startTotalMinutes || currentTotalMinutes < endTotalMinutes;
    } else {
        isOpen = currentTotalMinutes >= startTotalMinutes && currentTotalMinutes < endTotalMinutes;
    }

    if (isOpen) {
        let minutesUntilClose = 0;
        if (isOvernight) {
            if (currentTotalMinutes >= startTotalMinutes) {
                minutesUntilClose = (24 * 60 - currentTotalMinutes) + endTotalMinutes;
            } else {
                minutesUntilClose = endTotalMinutes - currentTotalMinutes;
            }
        } else {
            minutesUntilClose = endTotalMinutes - currentTotalMinutes;
        }
        diffMinutes = minutesUntilClose;
        label = "CLOSES IN";
    } else {
        let minutesUntilOpen = 0;
        if (isOvernight) {
            minutesUntilOpen = startTotalMinutes - currentTotalMinutes;
        } else {
            if (currentTotalMinutes < startTotalMinutes) {
                minutesUntilOpen = startTotalMinutes - currentTotalMinutes;
            } else {
                minutesUntilOpen = (24 * 60 - currentTotalMinutes) + startTotalMinutes;
            }
        }
        diffMinutes = minutesUntilOpen;
        label = "OPENS IN";
    }

    const h = Math.floor(diffMinutes / 60);
    const m = diffMinutes % 60;
    const timeString = `${h}h ${m}m`;

    return { isOpen, label, timeString };
};

export const MARKET_SESSIONS = [
    { name: 'London', start: 10, end: 19 },
    { name: 'New York', start: 16, end: 1 }, 
    { name: 'Tokyo', start: 3, end: 11 }
];
