import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Layers, RotateCcw, ShieldCheck } from 'lucide-react';
import {
  EXTREMOPHILE_STRAINS,
  concreteToCsv,
  createDefaultConcreteParams,
  simulateSelfHealingConcrete,
  type ConcreteSimParams,
  type StrainId,
} from '../models/concreteHealing';
import { ScientificPlot } from './ScientificPlot';
import { downloadTextFile, setupHiDpiCanvas, useElementWidth } from '../utils/ioUtils';

export function ConcreteHealingPanel() {
  const [params, setParams] = useState<ConcreteSimParams>(() => createDefaultConcreteParams());
  const result = useMemo(() => simulateSelfHealingConcrete(params), [params]);

  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useElementWidth(boxRef, 680);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const h = 230;
    const ctx = setupHiDpiCanvas(canvas, width, h);
    if (!ctx) return;

    ctx.fillStyle = '#060a12';
    ctx.fillRect(0, 0, width, h);

    // Concrete matrix blocks left and right of crack
    const center = width / 2;
    const maxGapPx = 95 * (params.initialCrackMm / 1.4);
    const remGapPx = maxGapPx * (result.finalCrackSelectedMm / params.initialCrackMm);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(24, 24, center - maxGapPx - 24, h - 48);
    ctx.fillRect(center + maxGapPx, 24, width - (center + maxGapPx) - 24, h - 48);

    // Precipitated CaCO3 calcite crystal bridge
    const healedPx = maxGapPx - remGapPx;
    if (healedPx > 1) {
      ctx.fillStyle = 'rgba(52, 211, 153, 0.36)';
      ctx.fillRect(center - maxGapPx, 28, healedPx, h - 56);
      ctx.fillRect(center + remGapPx, 28, healedPx, h - 56);

      // Crystal facets
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1.2;
      for (let y = 38; y < h - 40; y += 22) {
        ctx.strokeRect(center - maxGapPx + 4, y, Math.max(4, healedPx - 8), 14);
        ctx.strokeRect(center + remGapPx + 4, y, Math.max(4, healedPx - 8), 14);
      }
    }

    // Remaining open aperture
    ctx.fillStyle = '#090d16';
    ctx.fillRect(center - remGapPx, 24, remGapPx * 2, h - 48);

    // Labels
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Initial Crack: ${params.initialCrackMm.toFixed(2)} mm`, center, 16);
    ctx.fillStyle = '#34d399';
    ctx.fillText(
      `CaCO3 Sealed: ${result.healingEfficiencyPct.toFixed(1)}% (Remaining: ${result.finalCrackSelectedMm.toFixed(2)} mm)`,
      center,
      h - 8
    );
  }, [width, params, result]);

  return (
    <div className="module-grid">
      <aside className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <Layers size={17} />
              Biomineralization Controls
            </h2>
            <p className="panel-subtitle">Deep-mine brine extremophile concrete</p>
          </div>
        </div>

        <div className="control-group">
          <label className="control-label">Bacterial Strain / Consortium</label>
          <select
            value={params.strain}
            onChange={(e) => setParams((p) => ({ ...p, strain: e.target.value as StrainId }))}
          >
            {Object.values(EXTREMOPHILE_STRAINS).map((st) => (
              <option key={st.id} value={st.id}>
                {st.name}
              </option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Cement Pore pH</span>
            <span className="control-value">pH {params.porePh.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min={10.5}
            max={13.5}
            step={0.1}
            value={params.porePh}
            onChange={(e) => setParams((p) => ({ ...p, porePh: Number(e.target.value) }))}
          />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Initial Crack Aperture</span>
            <span className="control-value">{params.initialCrackMm.toFixed(2)} mm</span>
          </div>
          <input
            type="range"
            min={0.15}
            max={1.4}
            step={0.05}
            value={params.initialCrackMm}
            onChange={(e) => setParams((p) => ({ ...p, initialCrackMm: Number(e.target.value) }))}
          />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Subsurface Hydrostatic Pressure</span>
            <span className="control-value">{params.hydrostaticPressureMpa.toFixed(1)} MPa</span>
          </div>
          <input
            type="range"
            min={0.1}
            max={35}
            step={0.5}
            value={params.hydrostaticPressureMpa}
            onChange={(e) => setParams((p) => ({ ...p, hydrostaticPressureMpa: Number(e.target.value) }))}
          />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Pore Brine Salinity</span>
            <span className="control-value">{params.brineSalinityPct.toFixed(1)}% NaCl</span>
          </div>
          <input
            type="range"
            min={0}
            max={20}
            step={0.5}
            value={params.brineSalinityPct}
            onChange={(e) => setParams((p) => ({ ...p, brineSalinityPct: Number(e.target.value) }))}
          />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Curing Duration</span>
            <span className="control-value">{params.daysToSimulate} days</span>
          </div>
          <input
            type="range"
            min={14}
            max={90}
            step={2}
            value={params.daysToSimulate}
            onChange={(e) => setParams((p) => ({ ...p, daysToSimulate: Number(e.target.value) }))}
          />
        </div>

        <div className="btn-row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => downloadTextFile('extremophile_concrete_healing.csv', concreteToCsv(result))}
          >
            <Download size={14} />
            Export CSV
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setParams(createDefaultConcreteParams())}
          >
            <RotateCcw size={14} />
            Reset
          </button>
        </div>
      </aside>

      <section className="canvas-stack">
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Spore Viability</div>
            <div className="kpi-value">{result.sporeViabilityPct.toFixed(1)}%</div>
            <div className="kpi-sub">At pH {params.porePh.toFixed(1)} / {params.hydrostaticPressureMpa} MPa</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Crack Healing</div>
            <div className="kpi-value">{result.healingEfficiencyPct.toFixed(1)}%</div>
            <div className="kpi-sub">Final {result.finalCrackSelectedMm.toFixed(2)} mm</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Strength Recovery</div>
            <div className="kpi-value">{result.strengthRecoveryPct.toFixed(1)}%</div>
            <div className="kpi-sub">Calcite pore bridging</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Lifespan Extension</div>
            <div className="kpi-value">+{result.lifespanExtensionYears.toFixed(1)} yrs</div>
            <div className="kpi-sub">Deep-mine infrastructure</div>
          </div>
        </div>

        <div className="canvas-box">
          <div className="panel-header" style={{ marginBottom: '0.55rem' }}>
            <div>
              <h3 className="panel-title">
                <ShieldCheck size={16} />
                Concrete Crack Cross-Section &amp; Calcite Biomineralization Front
              </h3>
              <p className="panel-subtitle">
                Green crystal layers depict precipitated CaCO₃ sealing the crack aperture
              </p>
            </div>
            <span className="badge badge-ok">{EXTREMOPHILE_STRAINS[params.strain].origin}</span>
          </div>
          <div className="canvas-wrapper" ref={boxRef}>
            <canvas ref={canvasRef} style={{ height: '230px' }} />
          </div>
        </div>

        <ScientificPlot
          title="Crack Aperture Closure: Deep-Mine Extremophile vs. Surface Bacillus"
          subtitle="Kinetic crack width (mm) over curing days under extreme concrete pore chemistry"
          xLabel="Healing Time (days)"
          yLabel="Crack Width (mm)"
          exportFilename="crack_healing_kinetics.png"
          series={[
            {
              label: 'Selected Extremophile (mm)',
              x: result.days,
              y: result.crackWidthSelectedMm,
              color: '#34d399',
              lineWidth: 2.2,
            },
            {
              label: 'Surface Bacillus Control (mm)',
              x: result.days,
              y: result.crackWidthSurfaceMm,
              color: '#fb7185',
              dashed: true,
            },
          ]}
        />
      </section>
    </div>
  );
}
