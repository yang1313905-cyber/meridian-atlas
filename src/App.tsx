import { useEffect, useMemo, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { defaultAtlasEngine } from './core/engine';
import type { AcupointStandardTier, BodyView, MeridianId } from './core/types';
import { HeaderBar, type BrowsePanelMode } from './components/HeaderBar';
import { MeridianBodyMap } from './components/MeridianBodyMap';
import { AcupointDetailPanel } from './components/AcupointDetailPanel';
import { SourcesDisclaimerSection } from './components/SourcesDisclaimerSection';

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [panelMode, setPanelMode] = useState<BrowsePanelMode>('acupoints');
  const [view, setView] = useState<BodyView>('front');
  const [selectedMeridianId, setSelectedMeridianId] = useState<MeridianId | 'ALL'>('ALL');
  const [selectedTier, setSelectedTier] = useState<AcupointStandardTier | 'ALL'>('ALL');
  const [selectedAcupointCode, setSelectedAcupointCode] = useState<string | null>(() => {
    const preferred = defaultAtlasEngine.getAcupointByCode('ST36');
    const first = preferred ?? defaultAtlasEngine.getAcupoints()[0];
    return first ? first.code : null;
  });
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [showBackTop, setShowBackTop] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const onScroll = () => {
      const visible = window.scrollY > 260;
      setShowBackTop((prev) => (prev === visible ? prev : visible));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const meridians = useMemo(() => defaultAtlasEngine.getMeridians(), []);
  const acupoints = useMemo(() => defaultAtlasEngine.getAcupoints(), []);
  const coords = useMemo(() => defaultAtlasEngine.getCoords(), []);
  const scenarios = useMemo(() => defaultAtlasEngine.getSymptomScenarios(), []);
  const stats = useMemo(() => defaultAtlasEngine.getStats(), []);

  const selectedAcupoint = useMemo(
    () => (selectedAcupointCode ? defaultAtlasEngine.getAcupointByCode(selectedAcupointCode) ?? null : null),
    [selectedAcupointCode],
  );

  const selectedMeridian = useMemo(
    () => (selectedAcupoint ? defaultAtlasEngine.getMeridianById(selectedAcupoint.meridianId) : undefined),
    [selectedAcupoint],
  );

  const relatedScenarios = useMemo(
    () => (selectedAcupoint ? defaultAtlasEngine.getScenariosForAcupoint(selectedAcupoint.code) : []),
    [selectedAcupoint],
  );

  const activeSymptomHighlight = useMemo(
    () => (activeScenarioId ? defaultAtlasEngine.getSymptomHighlightMap(activeScenarioId) : null),
    [activeScenarioId],
  );

  const handlePanelModeChange = (nextMode: BrowsePanelMode) => {
    setPanelMode(nextMode);
    if (nextMode === 'symptoms') {
      const targetId = activeScenarioId ?? scenarios[0]?.id ?? null;
      if (targetId) {
        const hm = defaultAtlasEngine.getSymptomHighlightMap(targetId);
        setActiveScenarioId(targetId);
        const firstPrimary = hm?.scenario.primaryPointCodes[0];
        if (firstPrimary) {
          const pt = defaultAtlasEngine.getAcupointByCode(firstPrimary);
          if (pt) {
            setSelectedAcupointCode(pt.code);
            setView(pt.primaryView);
          }
        }
      }
    }
  };

  const handleSelectAcupoint = (code: string) => {
    const pt = defaultAtlasEngine.getAcupointByCode(code);
    if (!pt) return;
    setSelectedAcupointCode(pt.code);
    setPanelMode('acupoints');
    setView(pt.primaryView);
    if (selectedMeridianId !== 'ALL' && pt.meridianId !== selectedMeridianId) {
      setSelectedMeridianId('ALL');
    }
    if (selectedTier !== 'ALL' && pt.standardTier !== selectedTier) {
      setSelectedTier('ALL');
    }
  };

  const handleSelectTier = (tier: AcupointStandardTier | 'ALL') => {
    setSelectedTier(tier);
    setActiveScenarioId(null);
    setPanelMode('acupoints');
    if (tier !== 'ALL') {
      const pts = defaultAtlasEngine.getAcupointsByStandardTier(tier);
      if (pts[0]) {
        setSelectedAcupointCode(pts[0].code);
        setView(pts[0].primaryView);
      }
    }
  };

  const handleSelectMeridian = (id: MeridianId | 'ALL') => {
    setSelectedMeridianId(id);
    setActiveScenarioId(null);
    setPanelMode('acupoints');
    if (id !== 'ALL') {
      const pts = defaultAtlasEngine.getAcupointsByMeridian(id);
      if (pts[0]) {
        setSelectedAcupointCode(pts[0].code);
        setView(pts[0].primaryView);
      }
    }
  };

  const handleSelectScenario = (scenarioId: string | null) => {
    if (!scenarioId) {
      setActiveScenarioId(null);
      return;
    }
    const hm = defaultAtlasEngine.getSymptomHighlightMap(scenarioId);
    if (!hm) return;
    setActiveScenarioId(scenarioId);
    setPanelMode('symptoms');
    const firstPrimary = hm.scenario.primaryPointCodes[0];
    if (firstPrimary) {
      const pt = defaultAtlasEngine.getAcupointByCode(firstPrimary);
      if (pt) {
        setSelectedAcupointCode(pt.code);
        setView(pt.primaryView);
      }
    }
  };

  return (
    <div className="app-shell">
      <HeaderBar
        panelMode={panelMode}
        onPanelModeChange={handlePanelModeChange}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        acupointCount={stats.acupointCount}
        scenarioCount={stats.scenarioCount}
        isVerifiedReady={stats.isVerifiedReady}
        onSelectAcupoint={(code) => {
          setActiveScenarioId(null);
          handleSelectAcupoint(code);
        }}
        onSelectMeridian={(id) => handleSelectMeridian(id)}
        onSelectSymptomScenario={handleSelectScenario}
      />

      <main className="workspace-main">
        <MeridianBodyMap
          view={view}
          onViewChange={setView}
          meridians={meridians}
          acupoints={acupoints}
          coords={coords}
          selectedAcupointCode={selectedAcupointCode}
          selectedMeridianId={selectedMeridianId}
          selectedTier={selectedTier}
          symptomHighlight={activeSymptomHighlight}
          isVerifiedReady={stats.isVerifiedReady}
          onSelectAcupoint={handleSelectAcupoint}
          onSelectMeridian={handleSelectMeridian}
          onSelectTier={handleSelectTier}
          onClearSymptomHighlight={() => setActiveScenarioId(null)}
        />

        <AcupointDetailPanel
          panelMode={panelMode}
          selectedAcupoint={selectedAcupoint}
          meridian={selectedMeridian}
          relatedScenarios={relatedScenarios}
          allScenarios={scenarios}
          activeScenarioId={activeScenarioId}
          isVerifiedReady={stats.isVerifiedReady}
          onSelectAcupoint={handleSelectAcupoint}
          onSelectScenario={handleSelectScenario}
        />
      </main>

      <SourcesDisclaimerSection />

      <button
        type="button"
        className={`back-to-top-fab ${showBackTop ? 'is-visible' : ''}`}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="回到顶部"
        title="回到顶部"
      >
        <ArrowUp size={18} strokeWidth={2.2} />
      </button>
    </div>
  );
}
