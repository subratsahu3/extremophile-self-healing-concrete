import { describe, expect, it } from 'vitest';
import {
  concreteToCsv,
  createDefaultConcreteParams,
  simulateSelfHealingConcrete,
} from './concreteHealing';

describe('extremophile self-healing concrete model', () => {
  it('outperforms surface Bacillus in hyper-alkaline high-pressure concrete pores', () => {
    const res = simulateSelfHealingConcrete(createDefaultConcreteParams());
    expect(res.finalCrackSelectedMm).toBeLessThan(res.finalCrackSurfaceMm);
    expect(res.healingEfficiencyPct).toBeGreaterThan(60);
    expect(res.lifespanExtensionYears).toBeGreaterThan(10);
  });

  it('exports valid CSV healing curve', () => {
    const res = simulateSelfHealingConcrete(createDefaultConcreteParams());
    const csv = concreteToCsv(res);
    expect(csv.trim().split('\n').length).toBe(res.days.length + 1);
  });
});
