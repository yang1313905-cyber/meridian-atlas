import { useEffect, useRef, useState } from 'react';
import { BookMarked, Compass, Moon, Search, Sparkles, Sun, X } from 'lucide-react';
import type { GlobalSearchResult, MeridianId } from '../core/types';
import { defaultAtlasEngine, formatAcupointDisplayCode } from '../core/engine';

export type BrowsePanelMode = 'acupoints' | 'symptoms';

interface HeaderBarProps {
  panelMode: BrowsePanelMode;
  onPanelModeChange: (mode: BrowsePanelMode) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  acupointCount: number;
  scenarioCount: number;
  isVerifiedReady: boolean;
  onSelectAcupoint: (code: string) => void;
  onSelectMeridian: (id: MeridianId) => void;
  onSelectSymptomScenario: (scenarioId: string) => void;
}

export function HeaderBar({
  panelMode,
  onPanelModeChange,
  theme,
  onToggleTheme,
  acupointCount,
  scenarioCount,
  isVerifiedReady,
  onSelectAcupoint,
  onSelectMeridian,
  onSelectSymptomScenario,
}: HeaderBarProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const results: GlobalSearchResult = query.trim()
    ? defaultAtlasEngine.searchCatalog(query)
    : { symptoms: [], acupoints: [], meridians: [] };

  const hasResults =
    results.symptoms.length > 0 ||
    results.acupoints.length > 0 ||
    results.meridians.length > 0;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="top-header">
      <div className="top-header-inner">
        <div className="brand-block">
          <div className="brand-seal-svg" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <g stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round">
                <path d="M4 4h24v24H4zM7 8h6v5H8v9m4-6v8m5-16h8m-5-2v7m-5 1h10m-8 3h6v6h-6z" />
                <path d="M7 25v-4m17-11v2" />
              </g>
            </svg>
          </div>
          <div>
            <h1 className="brand-title">经络图志</h1>
            <span className="brand-sub">
              {theme === 'light' ? '宋笺本 · 取穴手鉴' : '青璧本 · 夜览图录'}
            </span>
          </div>
        </div>

        <div className="mode-switch" role="tablist" aria-label="浏览模式切换">
          <button
            type="button"
            role="tab"
            aria-selected={panelMode === 'acupoints'}
            className={`mode-switch-btn ${panelMode === 'acupoints' ? 'active' : ''}`}
            onClick={() => onPanelModeChange('acupoints')}
          >
            <Compass size={14} />
            <span>点穴查法</span>
            <span className="mode-count-pill">{isVerifiedReady ? acupointCount : '待审'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={panelMode === 'symptoms'}
            className={`mode-switch-btn ${panelMode === 'symptoms' ? 'active' : ''}`}
            onClick={() => onPanelModeChange('symptoms')}
          >
            <Sparkles size={14} />
            <span>不适找穴</span>
            <span className="mode-count-pill">{isVerifiedReady ? scenarioCount : '待审'}</span>
          </button>
        </div>

        <div className="search-wrap" ref={wrapRef}>
          <div className="search-input-box">
            <Search size={15} color="var(--text-muted)" />
            <input
              type="text"
              className="search-input"
              placeholder={
                isVerifiedReady
                  ? '搜不适症状/穴位/代码（如 头痛、失眠、足三里、LI4）'
                  : '双源核验完成后启用症状与穴位检索...'
              }
              value={query}
              onFocus={() => setOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
              }}
              aria-label="搜索不适症状、穴位或经络"
            />
            {query && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => setQuery('')}
                aria-label="清空搜索"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {open && query.trim().length > 0 && (
            <div className="search-dropdown" role="listbox">
              {!isVerifiedReady ? (
                <div className="empty-state">
                  知识库正等待 Astra 6.2 恢复额度后与 Argon 完成双源交叉核验，通过前不展示未双审内容。
                </div>
              ) : !hasResults ? (
                <div className="empty-state">未找到与「{query}」匹配的症状、穴位或经络</div>
              ) : (
                <>
                  {results.symptoms.length > 0 && (
                    <div>
                      <div className="search-section-label">
                        常见不适反查配穴（{results.symptoms.length} 项）
                      </div>
                      {results.symptoms.slice(0, 5).map((sc) => (
                        <button
                          key={sc.id}
                          type="button"
                          className="search-item"
                          onClick={() => {
                            onSelectSymptomScenario(sc.id);
                            setOpen(false);
                          }}
                        >
                          <div>
                            <div className="search-item-title">{sc.title}</div>
                            <div className="search-item-sub">
                              主穴：{sc.primaryPointCodes.join(' · ')}
                            </div>
                          </div>
                          <span className="meta-pill">不适反查</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {results.acupoints.length > 0 && (
                    <div>
                      <div className="search-section-label">
                        经络穴位（{results.acupoints.length} 项）
                      </div>
                      {results.acupoints.slice(0, 6).map((pt) => (
                        <button
                          key={pt.code}
                          type="button"
                          className="search-item"
                          onClick={() => {
                            onSelectAcupoint(pt.code);
                            setOpen(false);
                          }}
                        >
                          <div>
                            <div className="search-item-title">
                              {pt.nameZh}{' '}
                              <span className="code-inline">{formatAcupointDisplayCode(pt)}</span>
                            </div>
                            <div className="search-item-sub">
                              {pt.bodyRegion} · {pt.indications.slice(0, 2).join('、')}
                            </div>
                          </div>
                          <span className="meta-pill">穴位</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {results.meridians.length > 0 && (
                    <div>
                      <div className="search-section-label">
                        所属经络（{results.meridians.length} 项）
                      </div>
                      {results.meridians.slice(0, 5).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          className="search-item"
                          onClick={() => {
                            onSelectMeridian(m.id);
                            setOpen(false);
                          }}
                        >
                          <div>
                            <div className="search-item-title">
                              {m.nameZh} ({m.code})
                            </div>
                            <div className="search-item-sub">{m.category}</div>
                          </div>
                          <span className="meta-pill">经络</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        <a
          href="#sources-disclaimer"
          className="sources-nav-pill"
          title="查看权威国标来源、双模型核验机制与免责声明"
        >
          <BookMarked size={14} />
          <span>标准与核验</span>
        </a>

        <button
          type="button"
          className="theme-toggle-pill"
          onClick={onToggleTheme}
          title={theme === 'dark' ? '切换为宋笺本（白天宣纸）' : '切换为青璧本（深青夜览）'}
          aria-label="切换宋笺本与青璧本主题"
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          <span>{theme === 'dark' ? '宋笺本' : '青璧本'}</span>
        </button>
      </div>
    </header>
  );
}
