export interface RiskPlanInput {
    balance: number;
    riskPercent: number;
    leverage: number;
    feePercent: number;
    slippagePercent: number;
    entryPrice: number;
    stopLoss: number;
    takeProfit: number;
    direction: 'LONG' | 'SHORT';
}

export interface RiskPlan {
    riskBudget: number;
    units: number;
    positionValue: number;
    marginRequired: number;
    riskAtStop: number;
    targetProfit: number;
    rewardRiskRatio: number;
    spotInvestment: number;
    spotUnits: number;
    spotRiskAtStop: number;
    spotTargetProfit: number;
    dcaEntries: number[];
    dcaAverageEntry: number;
    dcaTotalUnits: number;
    dcaMarginRequired: number;
    dcaRiskAtStop: number;
}

export const calculateNetTargetProfit = (
    units: number,
    entryPrice: number,
    targetPrice: number,
    feePercent: number,
    slippagePercent: number,
    direction: 'LONG' | 'SHORT'
): number | null => {
    if (
        !isPositiveFinite(units) ||
        !isPositiveFinite(entryPrice) ||
        !isPositiveFinite(targetPrice) ||
        !Number.isFinite(feePercent) || feePercent < 0 ||
        !Number.isFinite(slippagePercent) || slippagePercent < 0
    ) return null;

    const costRate = (feePercent + slippagePercent) / 100;
    const grossProfitPerUnit = direction === 'LONG'
        ? targetPrice - entryPrice
        : entryPrice - targetPrice;
    const costsPerUnit = (entryPrice + targetPrice) * costRate;
    const netProfit = units * (grossProfitPerUnit - costsPerUnit);
    return Number.isFinite(netProfit) ? netProfit : null;
};

const isPositiveFinite = (value: number): boolean =>
    Number.isFinite(value) && value > 0;

export const calculateRiskPlan = (input: RiskPlanInput): RiskPlan | null => {
    const {
        balance,
        riskPercent,
        leverage,
        feePercent,
        slippagePercent,
        entryPrice,
        stopLoss,
        takeProfit,
        direction
    } = input;

    if (
        !isPositiveFinite(balance) ||
        !isPositiveFinite(riskPercent) ||
        riskPercent > 5 ||
        !isPositiveFinite(leverage) ||
        leverage > 100 ||
        !isPositiveFinite(entryPrice) ||
        !isPositiveFinite(stopLoss) ||
        !isPositiveFinite(takeProfit) ||
        !Number.isFinite(feePercent) || feePercent < 0 ||
        !Number.isFinite(slippagePercent) || slippagePercent < 0
    ) {
        return null;
    }

    const isLong = direction === 'LONG';
    if (
        (isLong && !(stopLoss < entryPrice && takeProfit > entryPrice)) ||
        (!isLong && !(stopLoss > entryPrice && takeProfit < entryPrice))
    ) {
        return null;
    }

    const roundTripCostRate = (feePercent + slippagePercent) / 100;
    const riskBudget = balance * (riskPercent / 100);
    const stopCostPerUnit = Math.abs(entryPrice - stopLoss) +
        (entryPrice + stopLoss) * roundTripCostRate;

    if (!isPositiveFinite(stopCostPerUnit)) return null;

    const maxUnitsByMargin = (balance * leverage) / entryPrice;
    const units = Math.min(riskBudget / stopCostPerUnit, maxUnitsByMargin);
    const riskAtStop = units * stopCostPerUnit;
    const targetProfit = calculateNetTargetProfit(
        units, entryPrice, takeProfit, feePercent, slippagePercent, direction
    );
    if (targetProfit === null) return null;
    const positionValue = units * entryPrice;
    const spotEntryCostRate = (feePercent + slippagePercent) / 100;

    const spotUnits = Math.min(
        riskBudget / stopCostPerUnit,
        balance / (entryPrice * (1 + spotEntryCostRate))
    );
    const spotRiskAtStop = spotUnits * stopCostPerUnit;
    const spotTargetProfit = calculateNetTargetProfit(
        spotUnits, entryPrice, takeProfit, feePercent, slippagePercent, direction
    );
    if (spotTargetProfit === null) return null;

    const dcaEntries = [0, 1, 2].map(step =>
        entryPrice + ((stopLoss - entryPrice) * step) / 3
    );
    const dcaRiskPerUnit = dcaEntries.reduce((total, price) =>
        total + Math.abs(price - stopLoss) + (price + stopLoss) * roundTripCostRate, 0
    );
    const dcaValuePerUnit = dcaEntries.reduce((total, price) => total + price, 0);
    const dcaUnitsPerEntry = Math.min(
        riskBudget / dcaRiskPerUnit,
        (balance * leverage) / dcaValuePerUnit
    );
    const dcaTotalUnits = dcaUnitsPerEntry * dcaEntries.length;
    const dcaAverageEntry = dcaEntries.reduce((total, price) => total + price, 0) /
        dcaEntries.length;
    const dcaMarginRequired = (dcaUnitsPerEntry * dcaValuePerUnit) / leverage;
    const dcaRiskAtStop = dcaUnitsPerEntry * dcaRiskPerUnit;

    return {
        riskBudget,
        units,
        positionValue,
        marginRequired: positionValue / leverage,
        riskAtStop,
        targetProfit,
        rewardRiskRatio: riskAtStop > 0 ? targetProfit / riskAtStop : 0,
        spotInvestment: spotUnits * entryPrice,
        spotUnits,
        spotRiskAtStop,
        spotTargetProfit,
        dcaEntries,
        dcaAverageEntry,
        dcaTotalUnits,
        dcaMarginRequired,
        dcaRiskAtStop
    };
};
