import React from 'react';
import { Link } from 'react-router-dom';
import { BilingualText } from './BilingualText.jsx';
import { PLAN_BY_ID } from '../roadmap/plan.js';
import { getRegistryEntry, isPageBuilt } from '../registry.js';
import { useApp } from '../context/AppContext.jsx';

export function LessonLinks({ mode = 'buildsOn', links = [] }) {
  const { progress } = useApp();

  if (!links || links.length === 0) {
    return (
      <BilingualText
        en={
          mode === 'buildsOn'
            ? 'No prerequisite lessons in this roadmap—this page starts from zero.'
            : mode === 'reusedIn'
              ? 'Final extension node in this track.'
              : 'No linked items.'
        }
        vi={
          mode === 'buildsOn'
            ? 'Không có bài tiên quyết trong lộ trình — bài này bắt đầu từ nền tảng ban đầu.'
            : mode === 'reusedIn'
              ? 'Mục cuối cùng của nhánh lộ trình này.'
              : 'Không có mục liên kết.'
        }
      />
    );
  }

  return (
    <div className="links-grid">
      {links.map((entry, idx) => {
        const id = typeof entry === 'string' ? entry : entry.id;
        const plan = PLAN_BY_ID[id];
        const reg = getRegistryEntry(id);
        const built = isPageBuilt(id);

        if (!plan || !reg) {
          return null;
        }

        const isCompleted =
          plan.type === 'lesson'
            ? Boolean(progress.lessons[id]?.completed)
            : progress.gates[id]?.status === 'passed';

        const statusBadge = !built ? (
          <span className="badge">
            ◷ <BilingualText en="Coming soon" vi="Sắp có" inline />
          </span>
        ) : isCompleted ? (
          <span className="badge badge-pass">
            ✓ <BilingualText en="Completed" vi="Đã xong" inline />
          </span>
        ) : (
          <span className="badge badge-info">
            → <BilingualText en="Ready" vi="Sẵn sàng" inline />
          </span>
        );

        return (
          <div key={`${id}-${idx}`} className="link-card">
            <div className="badge-row" style={{ justifyContent: 'space-between' }}>
              <span className="section-part-badge">{id}</span>
              {statusBadge}
            </div>

            <div style={{ fontWeight: 700 }}>
              {built ? (
                <Link to={reg.routePath}>
                  <BilingualText en={plan.title.en} vi={plan.title.vi} />
                </Link>
              ) : (
                <BilingualText en={plan.title.en} vi={plan.title.vi} />
              )}
            </div>

            {typeof entry === 'object' && entry.concept && (
              <div style={{ fontSize: '0.875rem' }}>
                <strong>
                  <BilingualText en="Concept:" vi="Khái niệm:" inline />
                </strong>{' '}
                <BilingualText en={entry.concept.en} vi={entry.concept.vi} />
              </div>
            )}

            {typeof entry === 'object' && entry.reason && (
              <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                <strong>
                  <BilingualText en="Why needed:" vi="Vì sao cần:" inline />
                </strong>{' '}
                <BilingualText en={entry.reason.en} vi={entry.reason.vi} />
              </div>
            )}

            {typeof entry === 'object' && entry.how && (
              <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                <strong>
                  <BilingualText en="How reused:" vi="Cách dùng lại:" inline />
                </strong>{' '}
                <BilingualText en={entry.how.en} vi={entry.how.vi} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
