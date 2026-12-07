import { BookMarked, ChevronDown, ShieldAlert, ShieldCheck } from 'lucide-react';
import { getDataSourcesInfo } from '../core/engine';

export function SourcesDisclaimerSection() {
  const info = getDataSourcesInfo();

  return (
    <section
      id="sources-disclaimer"
      className="sources-section"
      aria-labelledby="sources-disclaimer-title"
    >
      <div className="sources-card classical-frame">
        <div className="sources-header">
          <div className="sources-title-wrap">
            <BookMarked size={17} color="var(--accent-primary)" />
            <h2 id="sources-disclaimer-title" className="sources-title">
              典籍来源与安全须知
            </h2>
          </div>
          <span className="meta-pill verified">
            <ShieldCheck size={12} /> {info.auditSummary.totalMeridians} 经 ·{' '}
            {info.auditSummary.totalAcupoints} 穴 · Astra 6.2 × Argon 双审
          </span>
        </div>

        <div className="disclaimer-panel" role="note" aria-label={info.disclaimerTitle}>
          <div className="disclaimer-head">
            <ShieldAlert size={15} color="var(--accent-gold)" />
            <h3>{info.disclaimerTitle}</h3>
          </div>
          <ul className="disclaimer-list">
            {info.disclaimers.map((line, idx) => (
              <li key={idx}>{line}</li>
            ))}
          </ul>
        </div>

        <details className="classical-disclosure" style={{ marginTop: 12 }}>
          <summary className="classical-disclosure-summary">
            <span className="disclosure-title">
              展开权威国标清单（GB/T 12346-2021 / GB/T 40997-2021 / WHO / 规划教材）与双审核正日志
            </span>
            <ChevronDown size={14} className="disclosure-chevron" />
          </summary>

          <div className="classical-disclosure-body">
            <p className="sources-intro">{info.intro}</p>

            <div className="sources-grid">
              {info.sources.map((src) => (
                <article key={src.id} className="source-item-card">
                  <div className="source-item-top">
                    <span className="source-badge">{src.badge}</span>
                    <span className="source-coverage">{src.coverage}</span>
                  </div>
                  <h3 className="source-item-title">{src.title}</h3>
                  <p className="source-item-detail">{src.detail}</p>
                </article>
              ))}
            </div>

            <div className="audit-panel" role="region" aria-label="双模型独立核验日志">
              <div className="disclaimer-head">
                <ShieldCheck size={15} color="var(--accent-celadon)" />
                <h3>
                  双模型独立调研交叉核验记录（{info.auditSummary.researchers.join(' × ')}）
                </h3>
              </div>
              <ul className="disclaimer-list">
                {info.auditSummary.keyReconciliations.map((line, idx) => (
                  <li key={idx}>{line}</li>
                ))}
              </ul>
            </div>
          </div>
        </details>
      </div>
    </section>
  );
}
