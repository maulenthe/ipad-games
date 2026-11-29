import { CONFIG } from '../config.js';

export function weeklyOverhead(state) {
  const E = CONFIG.economy;
  return state.profile === 'classic' ? E.overheadPerWeek : E.overheadBase + state.planes.length * E.overheadPerPlane;
}

export function loanPayment(balance) {
  if (!balance) return { principal: 0, interest: 0 };
  const loan = CONFIG.economy.loan;
  return {
    principal: Math.min(balance, Math.ceil(loan.amount / loan.termWeeks)),
    interest: Math.round(balance * loan.interestPerWeek),
  };
}

export function bankruptcyForecast(state) {
  if (state.over) return null;
  const grace = CONFIG.economy.bankruptWeeks;
  if (state.cash < 0) return Math.max(1, grace - state.negativeWeeks);
  if (!state.lastWeek) return null;
  const { profit, loanInterest = 0 } = state.lastWeek;
  const payment = loanPayment(state.loanBalance);
  // Keep the last operating result, but forecast the next scheduled credit payment.
  const loss = payment.principal + payment.interest - (profit + loanInterest);
  return loss > 0 ? Math.floor(state.cash / loss) + grace : null;
}
