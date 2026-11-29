import React from 'react';
import { Link } from 'react-router-dom';
import { BilingualText } from './BilingualText.jsx';
import { PLAN_BY_ID } from '../roadmap/plan.js';
import { getRegistryEntry, isPageBuilt } from '../registry.js';

const CALLOUT_META = {
  info: {
    icon: 'ℹ',
    en: 'Note',
    vi: 'Thông tin',
    className: 'callout callout-info',
    role: 'note',
  },
  warning: {
    icon: '▲',
    en: 'Warning',
    vi: 'Cảnh báo',
    className: 'callout callout-warning',
    role: 'note',
  },
  caution: {
    icon: '⛔',
    en: 'Caution — Hardware / Brick Risk',
    vi: 'Thận trọng — Nguy cơ hỏng mạch / brick chip',
    className: 'callout callout-caution',
    role: 'alert',
  },
  remember: {
    icon: '↺',
    en: 'Remember Earlier Concept',
    vi: 'Nhớ kiến thức bài trước',
    className: 'callout callout-remember',
    role: 'note',
  },
};

export function Callout({
  type = 'info',
  titleEn,
  titleVi,
  en,
  vi,
  lessonId,
  children,
}) {
  const meta = CALLOUT_META[type] || CALLOUT_META.info;
  const linkedPlan = lessonId ? PLAN_BY_ID[lessonId] : null;
  const linkedEntry = lessonId ? getRegistryEntry(lessonId) : null;
  const linkedBuilt = lessonId ? isPageBuilt(lessonId) : false;

  return (
    <aside className={meta.className} role={meta.role}>
      <div className="callout-header">
        <span aria-hidden="true">{meta.icon}</span>
        <BilingualText
          en={titleEn || meta.en}
          vi={titleVi || meta.vi}
          inline
        />
      </div>
      {(en || vi) && <BilingualText en={en || ''} vi={vi || ''} />}
      {children}
      {linkedPlan && (
        <div style={{ marginTop: 'var(--space-2)' }}>
          {linkedBuilt && linkedEntry ? (
            <Link to={linkedEntry.routePath}>
              <BilingualText
                en={`Review ${linkedPlan.id}: ${linkedPlan.title.en}`}
                vi={`Ôn lại ${linkedPlan.id}: ${linkedPlan.title.vi}`}
                inline
              />
            </Link>
          ) : (
            <span className="badge">
              {linkedPlan.id} ·{' '}
              <BilingualText en="Coming soon" vi="Sắp có" inline />
            </span>
          )}
        </div>
      )}
    </aside>
  );
}

export function BackgroundBox({ titleEn, titleVi, en, vi, children }) {
  return (
    <details className="disclosure-box">
      <summary>
        <span className="badge badge-info" style={{ marginRight: 'var(--space-2)' }}>
          <span aria-hidden="true">◈</span> Background
        </span>
        <BilingualText
          en={titleEn || 'Prerequisite background'}
          vi={titleVi || 'Kiến thức nền bổ sung (Background)'}
          inline
        />
      </summary>
      <div className="disclosure-box-body" style={{ paddingTop: 'var(--space-3)' }}>
        {(en || vi) && <BilingualText en={en || ''} vi={vi || ''} />}
        {children}
      </div>
    </details>
  );
}

export function DeepDiveBox({ titleEn, titleVi, en, vi, children }) {
  return (
    <details className="disclosure-box">
      <summary>
        <span className="badge" style={{ marginRight: 'var(--space-2)' }}>
          <span aria-hidden="true">⚙</span> Deep dive
        </span>
        <BilingualText
          en={titleEn || 'Deep dive: registers, timing, and edge cases'}
          vi={titleVi || 'Đào sâu (Deep dive): thanh ghi, thời gian và trường hợp biên'}
          inline
        />
      </summary>
      <div className="disclosure-box-body" style={{ paddingTop: 'var(--space-3)' }}>
        {(en || vi) && <BilingualText en={en || ''} vi={vi || ''} />}
        {children}
      </div>
    </details>
  );
}
