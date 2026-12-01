import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { BilingualText } from './BilingualText.jsx';
import { ProgressStore } from './ProgressStore.jsx';
import { COURSE_META, PHASES, PLAN_BY_ID, PLAN_ITEMS } from '../roadmap/plan.js';
import { getRegistryEntry, isPageBuilt } from '../registry.js';
import { useApp } from '../context/AppContext.jsx';

function getSidebarBadge(item, progress) {
  if (!isPageBuilt(item.id)) {
    return { icon: '◷', text: 'Soon' };
  }
  if (item.type === 'lesson') {
    return progress.lessons[item.id]?.completed
      ? { icon: '✓', text: 'Done' }
      : { icon: '→', text: 'Open' };
  }
  const st = progress.gates[item.id]?.status;
  if (st === 'passed') return { icon: '✓', text: 'Pass' };
  if (st === 'not_yet') return { icon: '↻', text: 'Retry' };
  return { icon: '→', text: 'Open' };
}

export function Layout({ children }) {
  const { langMode, setLangMode, themeMode, setThemeMode, progress } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!progressModalOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setProgressModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [progressModalOpen]);

  const builtCount = PLAN_ITEMS.filter((i) => isPageBuilt(i.id)).length;
  const lessonItems = PLAN_ITEMS.filter((i) => i.type === 'lesson');
  const doneCount = lessonItems.filter((l) => progress.lessons[l.id]?.completed).length;

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content / Chuyển tới nội dung chính
      </a>

      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="btn btn-sm menu-toggle-btn"
            aria-expanded={sidebarOpen}
            aria-controls="course-sidebar"
            onClick={() => setSidebarOpen((v) => !v)}
          >
            <span aria-hidden="true">☰</span>
            <BilingualText en="Curriculum" vi="Mục lục" inline />
          </button>

          <Link to="/" className="brand-link">
            <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
              <rect x="1" y="1" width="30" height="30" rx="6" fill="var(--bg-code)" stroke="var(--accent-primary)" strokeWidth="1.5" />
              <rect x="8" y="8" width="16" height="16" rx="3" fill="var(--bg-surface)" stroke="var(--accent-primary)" strokeWidth="1.75" />
              <rect x="12" y="12" width="8" height="8" rx="1.5" fill="var(--accent-primary)" />
              <path
                d="M12 4v4M16 4v4M20 4v4M12 24v4M16 24v4M20 24v4M4 12h4M4 16h4M4 20h4M24 12h4M24 16h4M24 20h4"
                stroke="var(--wire-clock)"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
            <span className="brand-stack">
              <span className="brand-text">
                <BilingualText
                  en="Embedded Firmware Roadmap"
                  vi="Lộ trình Firmware Nhúng"
                  inline
                />
              </span>
              <span className="brand-sub">ORBITAL TELEMETRY // C11 · STM32 · ESP32</span>
            </span>
          </Link>
        </div>

        <div className="topbar-controls">
          <div className="segmented-group" role="group" aria-label="Language mode">
            {[
              { id: 'en-vi', label: 'EN+VI' },
              { id: 'en', label: 'EN' },
              { id: 'vi', label: 'VI' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="segmented-btn"
                aria-pressed={langMode === opt.id}
                onClick={() => setLangMode(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="segmented-group" role="group" aria-label="Color theme">
            {[
              { id: 'system', label: 'Auto' },
              { id: 'light', label: 'Light' },
              { id: 'dark', label: 'Dark' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="segmented-btn"
                aria-pressed={themeMode === opt.id}
                onClick={() => setThemeMode(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setProgressModalOpen(true)}
          >
            <BilingualText en="Progress" vi="Tiến độ" inline />
          </button>
        </div>
      </header>

      <div className="shell-body">
        <div
          className={`sidebar-backdrop ${sidebarOpen ? 'is-open' : ''}`}
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />

        <nav
          id="course-sidebar"
          className={`sidebar ${sidebarOpen ? 'is-open' : ''}`}
          aria-label="Course navigation"
        >
          <div className="sidebar-telemetry" aria-label="Course telemetry summary">
            <span>BUILT: {builtCount}/{PLAN_ITEMS.length}</span>
            <span>DONE: {doneCount}/{lessonItems.length}</span>
          </div>

          <div style={{ marginBottom: 'var(--space-3)' }}>
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `sidebar-item-link ${isActive ? 'is-active' : ''}`
              }
            >
              <span>
                <span aria-hidden="true">◈ </span>
                <BilingualText en="Roadmap Overview" vi="Tổng quan Lộ trình" inline />
              </span>
            </NavLink>
          </div>

          {PHASES.map((phase) => (
            <details key={phase.id} className="sidebar-phase" open>
              <summary className="sidebar-phase-summary">
                {phase.id} · {phase.plannedLabel.en}
              </summary>
              <ul className="sidebar-list">
                {phase.items.map((id) => {
                  const item = PLAN_BY_ID[id];
                  const reg = getRegistryEntry(id);
                  const built = isPageBuilt(id);
                  const badge = getSidebarBadge(item, progress);
                  if (!item || !reg) return null;

                  const labelText = `${item.id}${item.hw ? ' [HW]' : ''}${item.supporting ? ' (+)' : ''}`;

                  if (!built) {
                    return (
                      <li key={id}>
                        <span className="sidebar-item-soon" title="Coming soon">
                          <span>
                            <span className="sidebar-item-id">{labelText}</span>
                            <span>{item.title.en}</span>
                          </span>
                          <span className="badge" aria-label="Coming soon">
                            {badge.icon} {badge.text}
                          </span>
                        </span>
                      </li>
                    );
                  }

                  return (
                    <li key={id}>
                      <NavLink
                        to={reg.routePath}
                        className={({ isActive }) =>
                          `sidebar-item-link ${isActive ? 'is-active' : ''}`
                        }
                      >
                        <span>
                          <span className="sidebar-item-id">{labelText}</span>
                          <span>{item.title.en}</span>
                        </span>
                        <span className="badge">{badge.icon}</span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </details>
          ))}
        </nav>

        <main id="main-content" className="main-column">
          <div className="page-container">{children}</div>
        </main>
      </div>

      <footer className="site-footer">
        <div className="footer-inner">
          <BilingualText
            en={`${COURSE_META.title.en} — Offline-first static site. Progress is saved locally in your browser.`}
            vi={`${COURSE_META.title.vi} — Website tĩnh chạy offline. Tiến độ được lưu cục bộ trên trình duyệt của bạn.`}
          />
          <div>
            <strong>Legend / Chú thích:</strong> <code>[HW]</code> = Real hardware lab / Thực hành phần cứng thật ·{' '}
            <code>(+)</code> = Supporting lesson / Bài hỗ trợ cho Gate ·{' '}
            <code>G1–G4</code> = Mastery gates / Cổng kiểm tra · <code>C1</code> = Capstone
          </div>
        </div>
      </footer>

      {progressModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="progress-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setProgressModalOpen(false);
          }}
        >
          <div className="modal-panel">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 'var(--space-3)',
              }}
            >
              <h2 id="progress-modal-title" style={{ margin: 0 }}>
                <BilingualText en="Manage Local Progress" vi="Quản lý Tiến độ Cục bộ" inline />
              </h2>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setProgressModalOpen(false)}
              >
                <BilingualText en="Close" vi="Đóng" inline />
              </button>
            </div>
            <ProgressStore compact />
          </div>
        </div>
      )}
    </div>
  );
}
