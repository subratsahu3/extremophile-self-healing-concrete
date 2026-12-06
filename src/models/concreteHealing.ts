export type StrainId = 'bacillus_surface' | 'halomonas_brine' | 'alkalibacterium_deep' | 'mine_consortium';

export interface ExtremophileStrainSpec {
  id: StrainId;
  name: string;
  origin: string;
  phOptimum: number;
  phToleranceHalfWidth: number;
  salinityOptimumPct: number;
  pressureToleranceMpa: number;
  maxCalciteRateMmPerDay: number;
}

export const EXTREMOPHILE_STRAINS: Record<StrainId, ExtremophileStrainSpec> = {
  bacillus_surface: {
    id: 'bacillus_surface',
    name: 'Bacillus pseudofirmus (Surface Control)',
    origin: 'Surface Soil / Standard Bio-Concrete',
    phOptimum: 10.2,
    phToleranceHalfWidth: 1.15,
    salinityOptimumPct: 2.0,
    pressureToleranceMpa: 6.0,
    maxCalciteRateMmPerDay: 0.032,
  },
  halomonas_brine: {
    id: 'halomonas_brine',
    name: 'Halomonas sulfidaeris (Deep Brine Isolate)',
    origin: '1.8 km Deep Mine Brine Pocket',
    phOptimum: 12.1,
    phToleranceHalfWidth: 1.45,
    salinityOptimumPct: 12.0,
    pressureToleranceMpa: 28.0,
    maxCalciteRateMmPerDay: 0.056,
  },
  alkalibacterium_deep: {
    id: 'alkalibacterium_deep',
    name: 'Alkalibacterium sp. (Hyper-Alkaliphile)',
    origin: '2.4 km Serpentinite Mine Seep',
    phOptimum: 12.8,
    phToleranceHalfWidth: 1.35,
    salinityOptimumPct: 8.5,
    pressureToleranceMpa: 34.0,
    maxCalciteRateMmPerDay: 0.064,
  },
  mine_consortium: {
    id: 'mine_consortium',
    name: 'Engineered Deep-Brine Biofilm Consortium',
    origin: 'Synthetic Urease + Carbonic Anhydrase Co-Culture',
    phOptimum: 12.6,
    phToleranceHalfWidth: 1.65,
    salinityOptimumPct: 10.0,
    pressureToleranceMpa: 38.0,
    maxCalciteRateMmPerDay: 0.078,
  },
};

export interface ConcreteSimParams {
  strain: StrainId;
  porePh: number; // 10.5..13.5
  initialCrackMm: number; // 0.15..1.4
  hydrostaticPressureMpa: number; // 0.1..35
  brineSalinityPct: number; // 0..20
  temperatureC: number; // 8..55
  daysToSimulate: number; // 14..90
}

export interface ConcreteSimResult {
  days: number[];
  crackWidthSelectedMm: number[];
  crackWidthSurfaceMm: number[];
  permeabilityRatioSelected: number[];
  sporeViabilityPct: number;
  finalCrackSelectedMm: number;
  finalCrackSurfaceMm: number;
  healingEfficiencyPct: number;
  lifespanExtensionYears: number;
  strengthRecoveryPct: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
}

export function createDefaultConcreteParams(): ConcreteSimParams {
  return {
    strain: 'mine_consortium',
    porePh: 12.7,
    initialCrackMm: 0.75,
    hydrostaticPressureMpa: 12.0,
    brineSalinityPct: 9.0,
    temperatureC: 28,
    daysToSimulate: 42,
  };
}

function computeViability(spec: ExtremophileStrainSpec, p: ConcreteSimParams): number {
  const phScore = Math.exp(-0.5 * Math.pow((p.porePh - spec.phOptimum) / spec.phToleranceHalfWidth, 2));
  const pressRatio = Math.max(0, (p.hydrostaticPressureMpa - spec.pressureToleranceMpa) / 10);
  const pressScore = Math.exp(-pressRatio * pressRatio);
  const salDiff = (p.brineSalinityPct - spec.salinityOptimumPct) / 9.0;
  const salScore = Math.exp(-0.5 * salDiff * salDiff);
  const tempDiff = (p.temperatureC - 30) / 18;
  const tempScore = Math.exp(-0.5 * tempDiff * tempDiff);
  return clamp(phScore * pressScore * salScore * tempScore, 0.02, 1.0);
}

export function simulateSelfHealingConcrete(raw: ConcreteSimParams): ConcreteSimResult {
  const spec = EXTREMOPHILE_STRAINS[raw.strain] ?? EXTREMOPHILE_STRAINS.mine_consortium;
  const surfaceSpec = EXTREMOPHILE_STRAINS.bacillus_surface;

  const p: ConcreteSimParams = {
    strain: spec.id,
    porePh: clamp(raw.porePh, 10.5, 13.5),
    initialCrackMm: clamp(raw.initialCrackMm, 0.15, 1.4),
    hydrostaticPressureMpa: clamp(raw.hydrostaticPressureMpa, 0.1, 35),
    brineSalinityPct: clamp(raw.brineSalinityPct, 0, 20),
    temperatureC: clamp(raw.temperatureC, 8, 55),
    daysToSimulate: Math.round(clamp(raw.daysToSimulate, 14, 90)),
  };

  const viabilitySel = computeViability(spec, p);
  const viabilitySurf = computeViability(surfaceSpec, p);

  const days: number[] = [];
  const crackWidthSelectedMm: number[] = [];
  const crackWidthSurfaceMm: number[] = [];
  const permeabilityRatioSelected: number[] = [];

  let wSel = p.initialCrackMm;
  let wSurf = p.initialCrackMm;

  for (let d = 0; d <= p.daysToSimulate; d++) {
    days.push(d);
    crackWidthSelectedMm.push(wSel);
    crackWidthSurfaceMm.push(wSurf);
    // Cubic law permeability k/k0 = (w/w0)^3
    permeabilityRatioSelected.push(Math.pow(wSel / p.initialCrackMm, 3) * 100);

    // Lag phase of 2 days for spore germination, then CaCO3 precipitation
    const lag = d < 2 ? 0.15 : 1.0;
    const rateSel = spec.maxCalciteRateMmPerDay * viabilitySel * lag * (0.4 + 0.6 * (wSel / p.initialCrackMm));
    const rateSurf = surfaceSpec.maxCalciteRateMmPerDay * viabilitySurf * lag * (0.4 + 0.6 * (wSurf / p.initialCrackMm));

    wSel = Math.max(0.01, wSel - rateSel);
    wSurf = Math.max(0.01, wSurf - rateSurf);
  }

  const finalSel = crackWidthSelectedMm[crackWidthSelectedMm.length - 1];
  const finalSurf = crackWidthSurfaceMm[crackWidthSurfaceMm.length - 1];
  const healingEfficiencyPct = clamp(((p.initialCrackMm - finalSel) / p.initialCrackMm) * 100, 0, 99.5);
  const strengthRecoveryPct = clamp(healingEfficiencyPct * 0.92, 0, 95);
  const lifespanExtensionYears = clamp((healingEfficiencyPct / 100) * 38 * viabilitySel, 0.5, 40);

  return {
    days,
    crackWidthSelectedMm,
    crackWidthSurfaceMm,
    permeabilityRatioSelected,
    sporeViabilityPct: viabilitySel * 100,
    finalCrackSelectedMm: finalSel,
    finalCrackSurfaceMm: finalSurf,
    healingEfficiencyPct,
    lifespanExtensionYears,
    strengthRecoveryPct,
  };
}

export function concreteToCsv(res: ConcreteSimResult): string {
  const lines = ['day,extremophile_crack_mm,surface_bacillus_crack_mm,permeability_remaining_pct'];
  for (let i = 0; i < res.days.length; i++) {
    lines.push(
      `${res.days[i]},${res.crackWidthSelectedMm[i].toFixed(4)},${res.crackWidthSurfaceMm[i].toFixed(4)},${res.permeabilityRatioSelected[i].toFixed(2)}`
    );
  }
  return lines.join('\n');
}
