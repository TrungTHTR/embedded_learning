import React from 'react';
import { BilingualText } from './BilingualText.jsx';
import { SourceTag } from './SourceTag.jsx';

const DEFAULT_LEGEND = [
  {
    colorVar: 'var(--wire-power)',
    dashed: false,
    en: 'Power (VCC / 3.3 V / 5 V)',
    vi: 'Nguồn (VCC / 3,3 V / 5 V)',
  },
  {
    colorVar: 'var(--wire-ground)',
    dashed: false,
    en: 'Ground (GND)',
    vi: 'Mass (GND)',
  },
  {
    colorVar: 'var(--wire-signal)',
    dashed: false,
    en: 'Data / Signal',
    vi: 'Tín hiệu / Dữ liệu',
  },
  {
    colorVar: 'var(--wire-clock)',
    dashed: true,
    en: 'Clock (SCK / SCL)',
    vi: 'Xung nhịp (SCK / SCL)',
  },
];

export function Figure({
  number,
  titleEn,
  titleVi,
  captionEn,
  captionVi,
  altEn,
  altVi,
  notToScale = true,
  legend = DEFAULT_LEGEND,
  photoPlaceholder,
  source,
  children,
}) {
  const ariaLabel = [altEn || titleEn, altVi || titleVi].filter(Boolean).join(' / ');

  return (
    <figure className="figure-card">
      <div className="figure-header">
        <div>
          {number && (
            <span className="section-part-badge" style={{ marginRight: 'var(--space-2)' }}>
              {number}
            </span>
          )}
          <BilingualText en={titleEn} vi={titleVi} inline />
        </div>
        <div className="badge-row">
          {notToScale && (
            <span className="badge">
              <span aria-hidden="true">↔</span>
              <BilingualText
                en="Illustrative, not to scale"
                vi="Minh họa, không theo tỉ lệ"
                inline
              />
            </span>
          )}
          {source && <SourceTag {...source} />}
        </div>
      </div>

      <div className="figure-canvas" role="img" aria-label={ariaLabel}>
        {children}
      </div>

      {legend && legend.length > 0 && (
        <div className="figure-legend" aria-label="Diagram legend">
          {legend.map((entry, idx) => (
            <span key={idx} className="legend-item">
              <span
                className="legend-swatch"
                style={{
                  background: entry.dashed ? 'transparent' : entry.colorVar,
                  borderTop: entry.dashed ? `3px dashed ${entry.colorVar}` : 'none',
                }}
                aria-hidden="true"
              />
              <BilingualText en={entry.en} vi={entry.vi} inline />
            </span>
          ))}
        </div>
      )}

      {photoPlaceholder && (
        <div className="photo-placeholder">
          <div style={{ fontWeight: 700, marginBottom: 'var(--space-1)' }}>
            <BilingualText
              en="Reference Photo Placeholder (Offline-safe)"
              vi="Khung mô tả ảnh tham chiếu thật (An toàn offline)"
              inline
            />
          </div>
          <BilingualText en={photoPlaceholder.en} vi={photoPlaceholder.vi} />
          {photoPlaceholder.url && (
            <div style={{ marginTop: 'var(--space-2)' }}>
              <a href={photoPlaceholder.url} target="_blank" rel="noopener noreferrer">
                <BilingualText
                  en={photoPlaceholder.linkEn || 'Official manufacturer page'}
                  vi={photoPlaceholder.linkVi || 'Trang chính thức của nhà sản xuất'}
                  inline
                />
              </a>
            </div>
          )}
        </div>
      )}

      {(captionEn || captionVi) && (
        <figcaption className="figure-caption">
          <BilingualText en={captionEn || ''} vi={captionVi || ''} />
        </figcaption>
      )}
    </figure>
  );
}
