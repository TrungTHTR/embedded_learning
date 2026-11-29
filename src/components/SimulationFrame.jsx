import React from 'react';
import { BilingualText } from './BilingualText.jsx';
import { PredictBox } from './PredictBox.jsx';

export function SimulationFrame({
  titleEn,
  titleVi,
  simplifiedHere = [],
  onReset,
  predict,
  children,
}) {
  return (
    <div className="sim-frame">
      <div className="sim-banner" role="note">
        <div className="sim-banner-title">
          <span aria-hidden="true">⚠</span>
          <BilingualText
            en="SIMULATION ONLY: a simplified model for understanding. Real hardware differs."
            vi="CHỈ LÀ MÔ PHỎNG: mô hình rút gọn để hiểu bản chất. Phần cứng thực tế sẽ khác."
          />
        </div>
        {simplifiedHere.length > 0 && (
          <div style={{ marginTop: 'var(--space-2)', fontSize: '0.875rem' }}>
            <strong>
              <BilingualText en="Simplified here:" vi="Đã lược giản ở đây:" inline />
            </strong>{' '}
            <ul style={{ margin: '0.25rem 0 0 1.2rem', padding: 0 }}>
              {simplifiedHere.map((item, idx) => (
                <li key={idx}>
                  <BilingualText en={item.en} vi={item.vi} inline />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="sim-header">
        <div style={{ fontWeight: 700 }}>
          <BilingualText en={titleEn} vi={titleVi} />
        </div>
        {onReset && (
          <button type="button" className="btn btn-sm" onClick={onReset}>
            <BilingualText en="Reset" vi="Đặt lại" inline />
          </button>
        )}
      </div>

      <div className="sim-body">
        {predict && <PredictBox {...predict} />}
        {children}
      </div>
    </div>
  );
}
