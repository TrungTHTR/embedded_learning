import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { BilingualText } from './BilingualText.jsx';
import { ProgressStore } from './ProgressStore.jsx';
import { COURSE_META, PHASES, PLAN_BY_ID } from '../roadmap/plan.js';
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
            <svg width="24" height="24" viewBox="0 0 32 32" aria-hidden="true">
              <rect x="7" y="7" width="18" height="18" rx="3" fill="var(--accent-primary)" />
              <rect x="11" y="11" width="10" height="10" rx="1.5" fill="var(--bg-surface)" />
              <path
                d="M11 3v4M16 3v4M21 3v4M11 25v4M16 25v4M21 25v4M3 11h4M3 16h4M3 21h4M25 11h4M25 16h4M25 21h4"
                stroke="var(--accent-primary)"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <span className="brand-text">
              <BilingualText
                en="Embedded Firmware Roadmap"
                vi="Lộ trình Firmware Nhúng"
                inline
              />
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
