import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ChevronDown,
  ChevronUp,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BODY_LANDMARKS,
  BODY_SILHOUETTE_PATH,
  BODY_VIEWBOX,
  mirrorX,
} from '../anatomy/bodyGeometry';
import { computeSafePinHitRadii, formatAcupointDisplayCode } from '../core/engine';
import type {
  AcupointMapCoord,
  AcupointRecord,
  AcupointStandardTier,
  BodyRegion,
  BodyView,
  MeridianId,
  MeridianRecord,
  SymptomHighlightMap,
} from '../core/types';

interface MeridianBodyMapProps {
  view: BodyView;
  onViewChange: (view: BodyView) => void;
  meridians: MeridianRecord[];
  acupoints: AcupointRecord[];
  coords: AcupointMapCoord[];
  selectedAcupointCode: string | null;
  selectedMeridianId: MeridianId | 'ALL';
  selectedTier: AcupointStandardTier | 'ALL';
  symptomHighlight: SymptomHighlightMap | null;
  isVerifiedReady: boolean;
  onSelectAcupoint: (code: string) => void;
  onSelectMeridian: (id: MeridianId | 'ALL') => void;
  onSelectTier: (tier: AcupointStandardTier | 'ALL') => void;
  onClearSymptomHighlight: () => void;
}

const ZOOM_STEPS = [1, 1.35, 1.75] as const;
const BODY_REGIONS: BodyRegion[] = [
  '头面部',
  '颈肩部',
  '胸腹部',
  '腰背部',
  '上肢部',
  '下肢部',
];

function pulseHaptic(ms = 10) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(ms);
    } catch {
      // Ignore unsupported environments
    }
  }
}

export function MeridianBodyMap({
  view,
  onViewChange,
  meridians,
  acupoints,
  coords,
  selectedAcupointCode,
  selectedMeridianId,
  selectedTier,
  symptomHighlight,
  isVerifiedReady,
  onSelectAcupoint,
  onSelectMeridian,
  onSelectTier,
  onClearSymptomHighlight,
}: MeridianBodyMapProps) {
  const [zoomIdx, setZoomIdx] = useState(0);
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);
  const [meridianDrawerOpen, setMeridianDrawerOpen] = useState(false);
  const [quickPickerOpen, setQuickPickerOpen] = useState(false);
  const [activeRegionTab, setActiveRegionTab] = useState<BodyRegion>('头面部');
  const [clickBurst, setClickBurst] = useState<{ code: string; seq: number } | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 640 : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 640px)');
    const onChange = (e: MediaQueryListEvent) => setIsMobileViewport(e.matches);
    setIsMobileViewport(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const acupointMap = useMemo(
    () => new Map(acupoints.map((pt) => [pt.code, pt])),
    [acupoints],
  );
  const meridianMap = useMemo(
    () => new Map(meridians.map((m) => [m.id, m])),
    [meridians],
  );
  const coordMap = useMemo(
    () => new Map(coords.map((c) => [c.code, c])),
    [coords],
  );

  const visibleCoords = useMemo(() => {
    return coords.filter((c) => {
      if (c.view !== view) return false;
      if (symptomHighlight) return true;
      const pt = acupointMap.get(c.code);
      if (!pt) return false;
      if (selectedTier !== 'ALL' && pt.standardTier !== selectedTier) return false;
      if (selectedMeridianId !== 'ALL' && pt.meridianId !== selectedMeridianId) return false;
      return true;
    });
  }, [coords, view, symptomHighlight, selectedMeridianId, selectedTier, acupointMap]);

  const safeHitRadii = useMemo(
    () => computeSafePinHitRadii(visibleCoords, view),
    [visibleCoords, view],
  );

  const otherViewHighlightCount = useMemo(() => {
    if (!symptomHighlight) return 0;
    const otherView: BodyView = view === 'front' ? 'back' : 'front';
    return Object.keys(symptomHighlight.roles).filter((code) => {
      const c = coordMap.get(code);
      return c?.view === otherView;
    }).length;
  }, [symptomHighlight, view, coordMap]);

  const hoveredPoint = hoveredCode ? acupointMap.get(hoveredCode) : null;
  const hoveredCoord = hoveredCode ? coordMap.get(hoveredCode) : null;
  const selectedPoint = selectedAcupointCode ? acupointMap.get(selectedAcupointCode) : null;
  const activeMeridian =
    selectedMeridianId === 'ALL' ? null : meridianMap.get(selectedMeridianId) ?? null;

  const regionAcupoints = useMemo(
    () => acupoints.filter((pt) => pt.bodyRegion === activeRegionTab),
    [acupoints, activeRegionTab],
  );

  const zoom = ZOOM_STEPS[zoomIdx];
  const baseW = isMobileViewport ? 228 : 300;
  const baseH = isMobileViewport ? 456 : 600;
  const svgWidth = Math.round(baseW * zoom);
  const svgHeight = Math.round(baseH * zoom);

  const handlePinSelect = (code: string) => {
    pulseHaptic(12);
    setClickBurst((prev) => ({ code, seq: (prev?.seq ?? 0) + 1 }));
    onSelectAcupoint(code);
  };

  const scrollToDetail = () => {
    document
      .getElementById('acupoint-detail-panel')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section className="anatomy-card classical-frame" aria-label="交互式中医经络与穴位人体图">
      <div className="stage-guide">
        <span className="stage-guide-bar" aria-hidden="true" />
        <div className="stage-guide-copy">
          <div className="stage-guide-kicker">
            <span className="stage-guide-dot" aria-hidden="true" />
            <span>铜人骨度图谱</span>
          </div>
          <h2 className="stage-guide-title">
            点按<span className="stage-guide-em">经穴</span> · 观形取法
          </h2>
        </div>
      </div>

      <div className="stage-toolbar">
        <div className="view-tabs" role="tablist" aria-label="正背面视角切换">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'front'}
            className={`view-tab-btn ${view === 'front' ? 'active' : ''}`}
            onClick={() => {
              pulseHaptic(8);
              onViewChange('front');
            }}
          >
            正面 ({coords.filter((c) => c.view === 'front').length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'back'}
            className={`view-tab-btn ${view === 'back' ? 'active' : ''}`}
            onClick={() => {
              pulseHaptic(8);
              onViewChange('back');
            }}
          >
            背面 ({coords.filter((c) => c.view === 'back').length})
          </button>
        </div>

        <div className="zoom-group">
          <button
            type="button"
            className="zoom-btn"
            onClick={() => {
              pulseHaptic(8);
              onViewChange(view === 'front' ? 'back' : 'front');
            }}
            title="翻转正背面"
          >
            <RotateCw size={13} />
            <span>翻转</span>
          </button>
          <button
            type="button"
            className="zoom-btn"
            onClick={() => setZoomIdx((i) => Math.max(0, i - 1))}
            disabled={zoomIdx === 0}
            aria-label="缩小人体图"
            title="缩小"
          >
            <ZoomOut size={13} />
          </button>
          <button
            type="button"
            className="zoom-btn"
            onClick={() => setZoomIdx((i) => Math.min(ZOOM_STEPS.length - 1, i + 1))}
            disabled={zoomIdx === ZOOM_STEPS.length - 1}
            aria-label="放大人体图"
            title="放大"
          >
            <ZoomIn size={13} />
            <span>{zoom}x</span>
          </button>
        </div>
      </div>

      {/* Collapsible Meridian & Tier Filter Bar */}
      {meridians.length > 0 && (
        <div className="collapsible-filter-box">
          <div className="collapsible-filter-bar">
            <button
              type="button"
              className="collapsible-filter-trigger"
              onClick={() => {
                pulseHaptic(8);
                setMeridianDrawerOpen((o) => !o);
              }}
              aria-expanded={meridianDrawerOpen}
            >
              <span className="collapsible-filter-left">
                <SlidersHorizontal size={13} />
                <span>经络与奇穴筛选</span>
                <span className="filter-current-pill">
                  {selectedTier !== 'ALL'
                    ? selectedTier === 'meridian'
                      ? '十四正经'
                      : selectedTier === 'gb_extra'
                        ? '国标奇穴'
                        : '古籍奇穴'
                    : activeMeridian
                      ? `${activeMeridian.shortNameZh} · ${activeMeridian.code}`
                      : `全部 ${acupoints.length} 穴`}
                </span>
              </span>
              {meridianDrawerOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            {(activeMeridian || selectedTier !== 'ALL') && (
              <button
                type="button"
                className="filter-reset-btn"
                onClick={() => {
                  pulseHaptic(8);
                  onSelectMeridian('ALL');
                  onSelectTier('ALL');
                }}
                aria-label="清除筛选"
                title="显示全部穴位"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {meridianDrawerOpen && (
            <div className="meridian-filter-strip" role="region" aria-label="按权威层级或十四经脉筛选">
              <div className="tier-filter-row">
                {[
                  { id: 'ALL' as const, label: `全部 (${acupoints.length})`, cls: '' },
                  {
                    id: 'meridian' as const,
                    label: `十四正经 (${acupoints.filter((p) => p.standardTier === 'meridian').length})`,
                    cls: 'tier-meridian',
                  },
                  {
                    id: 'gb_extra' as const,
                    label: `国标奇穴 (${acupoints.filter((p) => p.standardTier === 'gb_extra').length})`,
                    cls: 'tier-gb',
                  },
                  {
                    id: 'traditional_extra' as const,
                    label: `古籍奇穴 (${acupoints.filter((p) => p.standardTier === 'traditional_extra').length})`,
                    cls: 'tier-classic',
                  },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`tier-filter-btn ${t.cls} ${selectedTier === t.id ? 'active' : ''}`}
                    onClick={() => {
                      pulseHaptic(8);
                      onSelectTier(t.id);
                      if (t.id !== 'ALL') onSelectMeridian('ALL');
                      setMeridianDrawerOpen(false);
                    }}
                  >
                    <i aria-hidden="true" />
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
              <div className="meridian-chip-divider" />
              <button
                type="button"
                className={`meridian-chip ${selectedMeridianId === 'ALL' && selectedTier === 'ALL' ? 'active' : ''}`}
                onClick={() => {
                  pulseHaptic(8);
                  onSelectMeridian('ALL');
                  onSelectTier('ALL');
                  setMeridianDrawerOpen(false);
                }}
              >
                全部经络
              </button>
              {meridians.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`meridian-chip polarity-${m.polarity} ${
                    selectedMeridianId === m.id ? 'active' : ''
                  }`}
                  onClick={() => {
                    pulseHaptic(10);
                    onSelectTier('ALL');
                    onSelectMeridian(m.id);
                    setMeridianDrawerOpen(false);
                  }}
                  title={`${m.nameZh} (${m.code})`}
                >
                  <span>{m.shortNameZh}</span>
                  <small>{m.code}</small>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="tier-legend-inline" aria-label="穴位分类图例">
        <span className="tier-legend-item is-meridian">
          <i aria-hidden="true" /> 十四正经
        </span>
        <span className="tier-legend-item is-gb">
          <i aria-hidden="true" /> 国标奇穴 GB/T 40997
        </span>
        <span className="tier-legend-item is-classic">
          <i aria-hidden="true" /> 古籍奇穴
        </span>
      </div>

      {symptomHighlight && (
        <div
          className="symptom-banner"
          role="region"
          aria-label={`不适症状反查：${symptomHighlight.scenario.title}`}
        >
          <div className="symptom-banner-top">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={14} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
              <span>
                <strong>{symptomHighlight.scenario.title}</strong>
              </span>
            </div>
            <button
              type="button"
              className="symptom-exit-btn"
              onClick={onClearSymptomHighlight}
            >
              退出
            </button>
          </div>
          <div className="symptom-banner-points">
            <span>
              <strong className="role-text-primary">主穴：</strong>
              {symptomHighlight.scenario.primaryPointCodes
                .map((c) => acupointMap.get(c)?.nameZh ?? c)
                .join('、')}
            </span>
            {otherViewHighlightCount > 0 && (
              <button
                type="button"
                className="flip-hint-link"
                onClick={() => onViewChange(view === 'front' ? 'back' : 'front')}
              >
                {view === 'front' ? '背面' : '正面'} +{otherViewHighlightCount} 穴 ↻
              </button>
            )}
          </div>
        </div>
      )}

      <div className="svg-viewport">
        <div className="anatomy-stage-box" style={{ width: svgWidth, height: svgHeight }}>
          <svg
            className="anatomy-svg"
            width={svgWidth}
            height={svgHeight}
            viewBox={`0 0 ${BODY_VIEWBOX.width} ${BODY_VIEWBOX.height}`}
            role="group"
            aria-label={`人体${view === 'front' ? '正面' : '背面'}经络与穴位交互图`}
          >
            {/* Base human silhouette */}
            <g aria-hidden="true">
              <path
                d={BODY_SILHOUETTE_PATH}
                fill="var(--body-silhouette-fill)"
                stroke="var(--body-silhouette-stroke)"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </g>

            {/* Anatomical bone-measure reference landmarks */}
            <g
              aria-hidden="true"
              fill="none"
              stroke="var(--body-landmark-stroke)"
              strokeWidth="1.15"
              strokeLinecap="round"
              pointerEvents="none"
            >
              {BODY_LANDMARKS[view].map((d, idx) => (
                <path key={idx} d={d} />
              ))}
            </g>

            {/* Verified clickable acupoint pins */}
            <g>
              {visibleCoords.map((coord) => {
                const pt = acupointMap.get(coord.code);
                if (!pt) return null;
                const meridian = meridianMap.get(pt.meridianId);
                const isSelected = selectedAcupointCode === pt.code;
                const isHovered = hoveredCode === pt.code;
                const symptomRole = symptomHighlight?.roles[pt.code];
                const isDimmed = Boolean(symptomHighlight && !symptomRole);
                const burstSeq = clickBurst?.code === pt.code ? clickBurst.seq : null;

                const pinClass = [
                  'acupoint-pin',
                  `polarity-${meridian?.polarity ?? 'extra'}`,
                  `tier-${pt.standardTier}`,
                  isSelected ? 'is-selected' : '',
                  isHovered ? 'is-hovered' : '',
                  symptomRole ? `symptom-${symptomRole}` : '',
                  isDimmed ? 'is-dimmed' : '',
                ]
                  .filter(Boolean)
                  .join(' ');

                // Special 4-point cluster rendering for 四神聪 (EX-HN1)
                if (coord.clusterOffsets && coord.clusterOffsets.length > 0) {
                  const clusterHitR = safeHitRadii.get(coord.code) ?? 4.6;
                  return (
                    <g
                      key={coord.code}
                      className={pinClass}
                      role="button"
                      tabIndex={0}
                      aria-label={`${pt.nameZh}（${formatAcupointDisplayCode(pt)}） · 四穴组合`}
                      aria-pressed={isSelected}
                      onMouseEnter={() => setHoveredCode(pt.code)}
                      onMouseLeave={() =>
                        setHoveredCode((prev) => (prev === pt.code ? null : prev))
                      }
                      onFocus={() => setHoveredCode(pt.code)}
                      onBlur={() =>
                        setHoveredCode((prev) => (prev === pt.code ? null : prev))
                      }
                      onClick={() => handlePinSelect(pt.code)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handlePinSelect(pt.code);
                        }
                      }}
                    >
                      {coord.clusterOffsets.map(([dx, dy], idx) => (
                        <g key={idx}>
                          <circle
                            className="acupoint-hit-area"
                            cx={coord.x + dx}
                            cy={coord.y + dy}
                            r={clusterHitR}
                          />
                          <circle
                            className="acupoint-dot"
                            cx={coord.x + dx}
                            cy={coord.y + dy}
                            r={isSelected || symptomRole ? 3.4 : 2.8}
                          />
                        </g>
                      ))}
                      {(isSelected || symptomRole === 'primary') && (
                        <circle
                          className="acupoint-pulse-ring"
                          cx={coord.x}
                          cy={coord.y}
                          r={13}
                        />
                      )}
                    </g>
                  );
                }

                const positions = coord.bilateral
                  ? [
                      { x: coord.x, y: coord.y, side: 'L' },
                      { x: mirrorX(coord.x), y: coord.y, side: 'R' },
                    ]
                  : [{ x: coord.x, y: coord.y, side: 'C' }];

                const pinHitR = safeHitRadii.get(coord.code) ?? 6.5;
                return positions.map((pos) => (
                  <g
                    key={`${coord.code}_${pos.side}`}
                    className={pinClass}
                    role="button"
                    tabIndex={0}
                    aria-label={`${pt.nameZh}（${formatAcupointDisplayCode(pt)}） · ${meridian?.nameZh ?? pt.meridianId}`}
                    aria-pressed={isSelected}
                    onMouseEnter={() => setHoveredCode(pt.code)}
                    onMouseLeave={() =>
                      setHoveredCode((prev) => (prev === pt.code ? null : prev))
                    }
                    onFocus={() => setHoveredCode(pt.code)}
                    onBlur={() =>
                      setHoveredCode((prev) => (prev === pt.code ? null : prev))
                    }
                    onClick={() => handlePinSelect(pt.code)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handlePinSelect(pt.code);
                      }
                    }}
                  >
                    <circle
                      className="acupoint-hit-area"
                      cx={pos.x}
                      cy={pos.y}
                      r={pinHitR}
                    />
                    {burstSeq && (
                      <circle
                        key={`burst_${burstSeq}`}
                        className="acupoint-ink-burst"
                        cx={pos.x}
                        cy={pos.y}
                        r={5}
                      />
                    )}
                    {(isSelected || symptomRole === 'primary') && (
                      <circle className="acupoint-pulse-ring" cx={pos.x} cy={pos.y} r={9} />
                    )}
                    <circle
                      className="acupoint-dot"
                      cx={pos.x}
                      cy={pos.y}
                      r={isSelected || symptomRole === 'primary' ? 5.1 : 3.9}
                    />
                  </g>
                ));
              })}
            </g>

            {/* Crisp callout label for the active selected acupoint on this view */}
            {selectedPoint &&
              (() => {
                const c = coordMap.get(selectedPoint.code);
                if (!c || c.view !== view) return null;
                const labelX =
                  c.x < 180 ? Math.max(46, c.x - 14) : c.x === 180 ? 180 : Math.min(314, c.x + 14);
                const labelY = Math.max(16, c.y - 12);
                const textAnchor = c.x < 180 ? 'end' : c.x === 180 ? 'middle' : 'start';
                return (
                  <g aria-hidden="true" pointerEvents="none">
                    <text
                      x={labelX}
                      y={labelY}
                      textAnchor={textAnchor}
                      className="svg-selected-label-halo"
                    >
                      {selectedPoint.nameZh}
                    </text>
                    <text
                      x={labelX}
                      y={labelY}
                      textAnchor={textAnchor}
                      className="svg-selected-label"
                    >
                      {selectedPoint.nameZh}
                    </text>
                  </g>
                );
              })()}
          </svg>
        </div>

        {hoveredPoint && (
          <div className="svg-floating-tooltip" aria-live="polite">
            <span>
              {hoveredPoint.nameZh} · {formatAcupointDisplayCode(hoveredPoint)}
            </span>
            <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
              {meridianMap.get(hoveredPoint.meridianId)?.shortNameZh ?? hoveredPoint.meridianId}
              {hoveredCoord?.surfaceHint ? ` · ${hoveredCoord.surfaceHint}` : ''}
            </span>
          </div>
        )}
      </div>

      <div className="svg-legend">
        <div className="legend-items">
          <span>
            <i className="legend-dot" style={{ background: 'var(--accent-primary)' }} />
            阳经 / 主穴
          </span>
          <span>
            <i className="legend-dot" style={{ background: 'var(--accent-celadon)' }} />
            阴经
          </span>
          <span>
            <i className="legend-dot" style={{ background: 'var(--accent-gold)' }} />
            任督 / 奇穴
          </span>
        </div>
        <span>{visibleCoords.length} 穴</span>
      </div>

      {isVerifiedReady && selectedPoint && (
        <button type="button" className="mobile-jump-btn" onClick={scrollToDetail}>
          <span>
            {selectedPoint.nameZh}（{formatAcupointDisplayCode(selectedPoint)}）
          </span>
          <span className="mobile-jump-action">
            详参取穴 <ArrowDown size={13} />
          </span>
        </button>
      )}

      {isVerifiedReady && (
        <div className="quick-picker-wrap">
          <button
            type="button"
            className="quick-picker-toggle"
            onClick={() => {
              pulseHaptic(8);
              setQuickPickerOpen((o) => !o);
            }}
            aria-expanded={quickPickerOpen}
          >
            <span>按部位点选（6 大部 · {acupoints.length} 穴）</span>
            {quickPickerOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>

          {quickPickerOpen && (
            <div className="quick-picker-body">
              <div className="region-tabs" role="tablist" aria-label="按部位分组">
                {BODY_REGIONS.map((region) => (
                  <button
                    key={region}
                    type="button"
                    role="tab"
                    aria-selected={activeRegionTab === region}
                    className={`region-tab-btn ${activeRegionTab === region ? 'active' : ''}`}
                    onClick={() => setActiveRegionTab(region)}
                  >
                    {region}
                  </button>
                ))}
              </div>
              <div className="quick-point-grid">
                {regionAcupoints.map((pt) => (
                  <button
                    key={pt.code}
                    type="button"
                    className={`quick-point-btn ${
                      selectedAcupointCode === pt.code ? 'active' : ''
                    }`}
                    onClick={() => handlePinSelect(pt.code)}
                  >
                    <strong>
                      <i className={`mini-tier-dot tier-${pt.standardTier}`} aria-hidden="true" />
                      {pt.nameZh}
                    </strong>
                    <small>{formatAcupointDisplayCode(pt)}</small>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
