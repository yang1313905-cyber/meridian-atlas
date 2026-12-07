import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Compass,
  Hand,
  HeartPulse,
  MapPin,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  AcupointRecord,
  MeridianRecord,
  SymptomScenario,
} from '../core/types';
import {
  defaultAtlasEngine,
  formatAcupointDisplayCode,
  getAcupointLocationHeading,
  getRhythmPadPolicy,
} from '../core/engine';
import type { BrowsePanelMode } from './HeaderBar';
import { AcupointLocalDiagram } from './AcupointLocalDiagram';
import { AcupressureRhythmPad } from './AcupressureRhythmPad';

interface AcupointDetailPanelProps {
  panelMode: BrowsePanelMode;
  selectedAcupoint: AcupointRecord | null;
  meridian: MeridianRecord | undefined;
  relatedScenarios: SymptomScenario[];
  allScenarios: SymptomScenario[];
  activeScenarioId: string | null;
  isVerifiedReady: boolean;
  onSelectAcupoint: (code: string) => void;
  onSelectScenario: (scenarioId: string | null) => void;
}

export function AcupointDetailPanel({
  panelMode,
  selectedAcupoint,
  meridian,
  relatedScenarios,
  allScenarios,
  activeScenarioId,
  isVerifiedReady,
  onSelectAcupoint,
  onSelectScenario,
}: AcupointDetailPanelProps) {
  const [symptomFilter, setSymptomFilter] = useState('');

  const matchScenarios = (rawFilter: string) => {
    const q = rawFilter.trim().toLowerCase();
    if (!q) return allScenarios;
    return allScenarios.filter(
      (sc) =>
        sc.title.toLowerCase().includes(q) ||
        sc.bodyPart.toLowerCase().includes(q) ||
        sc.keywords.some((k) => k.toLowerCase().includes(q)),
    );
  };

  const filteredScenarios = useMemo(
    () => matchScenarios(symptomFilter),
    [allScenarios, symptomFilter],
  );

  // If a scenario is selected externally (e.g., from HeaderBar global search) while a stale inline filter hides it, clear the filter
  useEffect(() => {
    if (panelMode !== 'symptoms' || !activeScenarioId || !symptomFilter.trim()) return;
    if (!filteredScenarios.some((s) => s.id === activeScenarioId)) {
      setSymptomFilter('');
    }
  }, [panelMode, activeScenarioId, filteredScenarios, symptomFilter]);

  const handleSymptomFilterChange = (nextValue: string) => {
    setSymptomFilter(nextValue);
    const nextFiltered = matchScenarios(nextValue);
    if (nextFiltered.length === 0) {
      if (activeScenarioId !== null) onSelectScenario(null);
      return;
    }
    if (!nextFiltered.some((s) => s.id === activeScenarioId)) {
      onSelectScenario(nextFiltered[0].id);
    }
  };

  const siblingPoints = useMemo(() => {
    if (!selectedAcupoint) return [];
    return defaultAtlasEngine
      .getAcupointsByMeridian(selectedAcupoint.meridianId)
      .filter((pt) => pt.code !== selectedAcupoint.code);
  }, [selectedAcupoint]);

  if (!isVerifiedReady) {
    return (
      <section id="acupoint-detail-panel" className="detail-card classical-frame">
        <div className="empty-state">双模型独立核验尚未解锁。</div>
      </section>
    );
  }

  if (panelMode === 'symptoms') {
    const activeScenario =
      filteredScenarios.length === 0 || !activeScenarioId
        ? null
        : filteredScenarios.find((s) => s.id === activeScenarioId) ?? null;

    const resolvePoint = (code: string) => defaultAtlasEngine.getAcupointByCode(code);

    const resolvePointLabel = (code: string) => {
      const pt = resolvePoint(code);
      if (!pt) return code;
      const displayCode = formatAcupointDisplayCode(pt);
      const pregTag =
        pt.pregnancyLevel === 'forbidden'
          ? ' · 孕妇禁按'
          : pt.pregnancyLevel === 'caution'
            ? ' · 孕妇慎按'
            : '';
      return `${pt.nameZh}（${displayCode}）${pregTag}`;
    };

    const scenarioAllPoints = activeScenario
      ? [...activeScenario.primaryPointCodes, ...activeScenario.secondaryPointCodes]
          .map(resolvePoint)
          .filter((p): p is AcupointRecord => Boolean(p))
      : [];
    const scenarioForbidden = scenarioAllPoints.filter((p) => p.pregnancyLevel === 'forbidden');
    const scenarioCaution = scenarioAllPoints.filter((p) => p.pregnancyLevel === 'caution');

    return (
      <section
        id="acupoint-detail-panel"
        className="detail-card classical-frame"
        aria-label="不适症状反查配穴"
      >
        <div className="detail-hero">
          <div className="detail-breadcrumb">
            <span className="mode-tag">
              <Sparkles size={12} /> 不适寻穴
            </span>
            <span className="meta-pill verified">
              <ShieldCheck size={12} /> 双源共识配穴
            </span>
          </div>
          <h2 className="detail-title">按不适部位寻穴</h2>

          <div className="inline-symptom-search">
            <Search size={15} color="var(--text-muted)" />
            <input
              type="text"
              className="search-input"
              placeholder="搜症状（如 头痛、失眠、落枕、胃胀、晕车、痛经）"
              value={symptomFilter}
              onChange={(e) => handleSymptomFilterChange(e.target.value)}
              aria-label="筛选不适症状"
            />
          </div>
        </div>

        <div className="scenario-pill-grid">
          {filteredScenarios.length === 0 ? (
            <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
              未找到匹配「{symptomFilter}」的日常不适场景。
            </div>
          ) : (
            filteredScenarios.map((sc) => (
              <button
                key={sc.id}
                type="button"
                className={`scenario-pill-btn ${activeScenario?.id === sc.id ? 'active' : ''}`}
                onClick={() => onSelectScenario(sc.id)}
              >
                <span>{sc.title}</span>
                <small>{sc.bodyPart}</small>
              </button>
            ))
          )}
        </div>

        {!activeScenario && filteredScenarios.length > 0 && (
          <div className="empty-state" style={{ marginTop: 14 }}>
            请从上方选择一个日常不适场景，查看就医红旗与双源共识配穴。
          </div>
        )}

        {activeScenario && (
          <div className="scenario-detail-body">
            {/* Red flags MUST come BEFORE self-care tips & point recommendations */}
            {activeScenario.redFlags.length > 0 && (
              <div className="redflag-box" role="alert">
                <div className="section-mini-head">
                  <ShieldAlert size={16} color="var(--accent-primary)" />
                  <h4>出现以下症状请先立即就医（勿自行按压）</h4>
                </div>
                <ul className="plain-bullet-list">
                  {activeScenario.redFlags.map((rf, idx) => (
                    <li key={idx}>{rf}</li>
                  ))}
                </ul>
              </div>
            )}

            {(scenarioForbidden.length > 0 || scenarioCaution.length > 0) && (
              <div className="redflag-box" role="alert">
                <div className="section-mini-head">
                  <AlertTriangle size={16} color="var(--accent-primary)" />
                  <h4>妊娠期配穴警示</h4>
                </div>
                <ul className="plain-bullet-list">
                  {scenarioForbidden.length > 0 && (
                    <li>
                      <strong>孕妇严禁按压：</strong>
                      {scenarioForbidden
                        .map((p) => `${p.nameZh}（${formatAcupointDisplayCode(p)}）`)
                        .join('、')}
                    </li>
                  )}
                  {scenarioCaution.length > 0 && (
                    <li>
                      <strong>孕妇慎按：</strong>
                      {scenarioCaution
                        .map((p) => `${p.nameZh}（${formatAcupointDisplayCode(p)}）`)
                        .join('、')}
                    </li>
                  )}
                </ul>
              </div>
            )}

            <div className="info-section-card">
              <div className="section-mini-head">
                <Sparkles size={16} color="var(--accent-primary)" />
                <h3>{activeScenario.title} · 推荐配穴</h3>
              </div>

              <div className="point-chip-row">
                <span className="row-label role-text-primary">主穴：</span>
                {activeScenario.primaryPointCodes.map((code) => (
                  <button
                    key={code}
                    type="button"
                    className="point-jump-chip primary"
                    onClick={() => onSelectAcupoint(code)}
                  >
                    {resolvePointLabel(code)} →
                  </button>
                ))}
              </div>

              {activeScenario.secondaryPointCodes.length > 0 && (
                <div className="point-chip-row">
                  <span className="row-label role-text-secondary">配穴：</span>
                  {activeScenario.secondaryPointCodes.map((code) => (
                    <button
                      key={code}
                      type="button"
                      className="point-jump-chip secondary"
                      onClick={() => onSelectAcupoint(code)}
                    >
                      {resolvePointLabel(code)} →
                    </button>
                  ))}
                </div>
              )}

              <p className="scenario-rationale">{activeScenario.rationale}</p>
            </div>

            {activeScenario.selfCareTips.length > 0 && (
              <div className="info-section-card">
                <div className="section-mini-head">
                  <Hand size={16} color="var(--accent-celadon)" />
                  <h3>日常养护（仅限排除上述就医红旗后）</h3>
                </div>
                <ul className="plain-bullet-list">
                  {activeScenario.selfCareTips.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}

            <details className="classical-disclosure">
              <summary className="classical-disclosure-summary">
                <span className="disclosure-title">
                  <BookOpen size={14} /> 文献出处与双审说明
                </span>
                <ChevronDown size={14} className="disclosure-chevron" />
              </summary>
              <div className="classical-disclosure-body">
                {activeScenario.verification.reconciliationNote && (
                  <p className="reconcile-note-inline" style={{ marginTop: 0, marginBottom: 8 }}>
                    <CheckCircle2 size={13} color="var(--accent-celadon)" />
                    <span>{activeScenario.verification.reconciliationNote}</span>
                  </p>
                )}
                <ul className="source-cite-list">
                  {activeScenario.sources.map((src, idx) => (
                    <li key={idx}>{src}</li>
                  ))}
                </ul>
              </div>
            </details>
          </div>
        )}
      </section>
    );
  }

  if (!selectedAcupoint) {
    return (
      <section id="acupoint-detail-panel" className="detail-card classical-frame">
        <div className="empty-state">请点按左侧铜人图任意穴位。</div>
      </section>
    );
  }

  return (
    <section
      id="acupoint-detail-panel"
      className="detail-card classical-frame"
      aria-label="穴位详情与按压手法"
    >
      <div className="detail-hero">
        {/* Song-Jian distant ink mountains (light) & Qing-Bi suspended jade bi-disc (dark) */}
        <svg className="hero-ornament-light" viewBox="0 0 260 100" fill="none" aria-hidden="true">
          <g stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
            <g opacity="0.32" strokeWidth="0.8">
              <path d="m5 72 28-15 8 1 19-16 6 2 15-12 11 8 13-9 12 3 28-18 4 2 17-11 15 9 15-5 19 17 31 12" />
              <path d="m23 75 38-25 6 1 15-13m30 12 34-27 6 1 14-11 14 10m-23 2 8-7m-55 28 23-16m45-10 12-4 21 17 26 8" />
            </g>
            <path d="m0 90 25-8 14-2 18-11 7 1 24-17 7 1 17-14 7 1 18-15 5 3 14 9 8-2 12 10 13-9 8 3 17-11 15 6 14-10 21 11" />
          </g>
        </svg>
        <svg className="hero-ornament-dark" viewBox="0 0 170 120" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="jadeDiscGrad" x2="1" y2="0.85" gradientUnits="objectBoundingBox">
              <stop stopColor="#aed2b5" />
              <stop offset="0.35" stopColor="#78a796" />
              <stop offset="0.7" stopColor="#396b67" />
              <stop offset="1" stopColor="#8ba891" />
            </linearGradient>
          </defs>
          <g transform="rotate(14 101 56)" opacity="0.78">
            <path d="M100-14v25q0 7 5 13m-1-38v22q-1 9-6 15" stroke="#c3a878" strokeWidth="1.2" />
            <path
              d="M101 13a39 39 0 1 1-.1 78 39 39 0 0 1 .1-78zm0 26a13 13 0 1 0 .1 26 13 13 0 0 0-.1-26z"
              fill="url(#jadeDiscGrad)"
              fillRule="evenodd"
            />
            <circle cx="101" cy="52" r="36" stroke="#d7dcb8" strokeWidth="0.8" opacity="0.6" />
            <circle cx="101" cy="52" r="16" stroke="#d7dcb8" strokeWidth="0.8" opacity="0.6" />
          </g>
        </svg>

        <div className="detail-hero-row">
          <div>
            <div className="detail-breadcrumb">
              <span className={`tier-badge-pill tier-${selectedAcupoint.standardTier}`}>
                <i aria-hidden="true" />
                {selectedAcupoint.standardTier === 'meridian'
                  ? `十四正经 · ${meridian?.shortNameZh ?? selectedAcupoint.meridianId}`
                  : selectedAcupoint.standardTier === 'gb_extra'
                    ? '国标奇穴 · GB/T 40997-2021'
                    : '古籍传统奇穴（非国标码）'}
              </span>
              <span className="meta-pill">{selectedAcupoint.bodyRegion}</span>
              <span className="meta-pill verified">
                <ShieldCheck size={12} /> 双源核验
              </span>
            </div>

            <h2 className="detail-title">
              {selectedAcupoint.nameZh}{' '}
              {selectedAcupoint.standardTier !== 'traditional_extra' &&
                !selectedAcupoint.code.startsWith('GB-') && (
                  <span className="detail-code-tag">{selectedAcupoint.code}</span>
                )}
            </h2>
            <p className="detail-pinyin">
              {selectedAcupoint.pinyin}
              {selectedAcupoint.aliases.length > 0 &&
                ` · 别称：${selectedAcupoint.aliases.join('、')}`}
              {selectedAcupoint.altCodes.length > 0 &&
                ` · 别码：${selectedAcupoint.altCodes.join(' / ')}`}
            </p>
          </div>

          <div className={`acupoint-stamp-seal tier-${selectedAcupoint.standardTier}`} aria-hidden="true">
            <span>{selectedAcupoint.nameZh.slice(0, 2)}</span>
          </div>
        </div>

        {selectedAcupoint.specialPointTags.length > 0 && (
          <div className="tag-row">
            {selectedAcupoint.specialPointTags.map((tag) => (
              <span key={tag} className="special-tag">
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {selectedAcupoint.pregnancyLevel === 'forbidden' && (
        <div className="redflag-box" role="alert">
          <div className="section-mini-head">
            <AlertTriangle size={16} color="var(--accent-primary)" />
            <h4>孕妇严禁按压此穴</h4>
          </div>
        </div>
      )}

      {selectedAcupoint.pregnancyLevel === 'caution' && (
        <div className="info-section-card caution-card" role="alert">
          <div className="section-mini-head">
            <AlertTriangle size={16} color="var(--accent-gold)" />
            <h4>孕妇慎按 · 避免强力或长时间刺激</h4>
          </div>
        </div>
      )}

      {/* Location + Local Close-up Diagram with Hand Reference */}
      <div className="info-section-card">
        <div className="section-mini-head">
          <MapPin size={16} color="var(--accent-celadon)" />
          <h3>精准取穴与局部细节</h3>
        </div>

        <AcupointLocalDiagram
          acupoint={selectedAcupoint}
          onSelectAcupoint={onSelectAcupoint}
        />

        <p className="location-quick">
          <strong>简便取穴：</strong>
          {selectedAcupoint.quickFindGuide}
        </p>
        <p className="location-standard">
          <strong>{getAcupointLocationHeading(selectedAcupoint)}</strong>
          {selectedAcupoint.standardLocation}
        </p>
      </div>

      {/* Efficacy / Indications */}
      <div className="info-section-card">
        <div className="section-mini-head">
          <HeartPulse size={16} color="var(--accent-primary)" />
          <h3>功效与传统主治</h3>
        </div>
        <div className="indication-pill-list">
          {selectedAcupoint.indications.map((item, idx) => (
            <span key={idx} className="indication-pill">
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Acupressure Technique + Tactile Interactive Rhythm Pad */}
      <div className="info-section-card">
        <div className="section-mini-head">
          <Hand size={16} color="var(--accent-gold)" />
          <h3>按压手法 · {selectedAcupoint.acupressure.method}</h3>
        </div>
        <div className="technique-grid">
          <div>
            <strong>步骤：</strong>
            <p>{selectedAcupoint.acupressure.postureAndSteps}</p>
          </div>
          <div className="technique-meta-row">
            <span>
              <strong>力度：</strong>
              {selectedAcupoint.acupressure.intensity}
            </span>
            <span>
              <strong>时长：</strong>
              {selectedAcupoint.acupressure.duration}
            </span>
          </div>
        </div>

        <AcupressureRhythmPad
          acupointName={selectedAcupoint.nameZh}
          acupointCode={selectedAcupoint.code}
          disabledNote={getRhythmPadPolicy(selectedAcupoint).disabledReason}
        />
      </div>

      {/* Cautions (Always visible for safety) */}
      {selectedAcupoint.cautions.length > 0 && (
        <div className="info-section-card caution-card">
          <div className="section-mini-head">
            <ShieldAlert size={16} color="var(--accent-gold)" />
            <h3>禁忌与注意</h3>
          </div>
          <ul className="plain-bullet-list">
            {selectedAcupoint.cautions.map((c, idx) => (
              <li key={idx}>{c}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Related discomfort scenarios */}
      {relatedScenarios.length > 0 && (
        <div className="info-section-card">
          <div className="section-mini-head">
            <Sparkles size={16} color="var(--accent-primary)" />
            <h3>常用不适场景</h3>
          </div>
          <div className="point-chip-row" style={{ margin: 0 }}>
            {relatedScenarios.map((sc) => (
              <button
                key={sc.id}
                type="button"
                className="point-jump-chip primary"
                onClick={() => onSelectScenario(sc.id)}
              >
                {sc.title} ↗
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Collapsible Secondary Reference (keeps everyday UI clean & serene) */}
      {meridian && (
        <details className="classical-disclosure">
          <summary className="classical-disclosure-summary">
            <span className="disclosure-title">
              <Compass size={14} /> 所属经络（{meridian.nameZh}）与同经穴位
            </span>
            <ChevronDown size={14} className="disclosure-chevron" />
          </summary>
          <div className="classical-disclosure-body">
            <p className="location-quick" style={{ marginBottom: 8 }}>
              <strong>循行：</strong>
              {meridian.pathwaySummary}
            </p>
            {siblingPoints.length > 0 && (
              <div className="point-chip-row" style={{ margin: 0 }}>
                <span className="row-label">同经穴：</span>
                {siblingPoints.map((sp) => (
                  <button
                    key={sp.code}
                    type="button"
                    className="point-jump-chip secondary"
                    onClick={() => onSelectAcupoint(sp.code)}
                  >
                    {sp.nameZh}（{formatAcupointDisplayCode(sp)}）
                  </button>
                ))}
              </div>
            )}
          </div>
        </details>
      )}

      <details className="classical-disclosure">
        <summary className="classical-disclosure-summary">
          <span className="disclosure-title">
            <BookOpen size={14} /> 权威出处与双审核正记录
          </span>
          <ChevronDown size={14} className="disclosure-chevron" />
        </summary>
        <div className="classical-disclosure-body">
          {selectedAcupoint.verification.reconciliationNote && (
            <p className="reconcile-note-inline" style={{ marginTop: 0, marginBottom: 8 }}>
              <CheckCircle2 size={13} color="var(--accent-celadon)" />
              <span>{selectedAcupoint.verification.reconciliationNote}</span>
            </p>
          )}
          <ul className="source-cite-list">
            {selectedAcupoint.sources.map((src, idx) => (
              <li key={idx}>{src}</li>
            ))}
          </ul>
        </div>
      </details>
    </section>
  );
}
