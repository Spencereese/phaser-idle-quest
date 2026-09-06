/**
 * Softcap click income/damage for heavy clickers (3cps+).
 * At or below capCps → full strength. Excess CPS contributes at `factor` weight.
 * scale = effectiveCps / cps where effectiveCps = cap + (cps - cap) * factor
 */
export function clickIncomeScale(
  cps: number,
  capCps: number,
  factor: number
): number {
  if (!(cps > 0) || !(capCps > 0) || cps <= capCps) return 1;
  const f = Math.max(0, Math.min(1, factor));
  const effective = capCps + (cps - capCps) * f;
  return Math.max(0.05, effective / cps);
}
