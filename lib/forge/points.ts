// Health and damage use tenths in saves and whole points on screen.
// Round at the health ledger boundary, never individual AI estimates.
export const points=(n:number)=>Math.round(n*10);
export const tenths=(n:number)=>points(n)/10;
