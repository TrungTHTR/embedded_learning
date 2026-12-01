import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BilingualText,
  ProgressStore,
  RoadmapGraph,
} from '../components/index.js';
import {
  COURSE_META,
  PHASES,
  PLAN_BY_ID,
  PLAN_ITEMS,
  computePlannedDates,
} from '../roadmap/plan.js';
import { getRegistryEntry, isPageBuilt } from '../registry.js';
import { useApp } from '../context/AppContext.jsx';

export function RoadmapHome() {
  const { progress, setStartDate } = useApp();
  const [filter, setFilter] = useState('all');

  const stats = useMemo(() => {
    const lessons = PLAN_ITEMS.filter((i) => i.type === 'lesson');
    const gates = PLAN_ITEMS.filter((i) => i.type === 'gate');
    const completedLessons = lessons.filter((l) => progress.lessons[l.id]?.completed).length;
    const passedGates = gates.filter((g) => progress.gates[g.id]?.status === 'passed').length;
    const capstoneStatus = progress.gates.C1?.status || 'not_started';
    const builtCount = PLAN_ITEMS.filter((i) => isPageBuilt(i.id)).length;
    return {
      totalLessons: lessons.length,
      completedLessons,
      totalGates: gates.length,
      passedGates,
      capstoneStatus,
      builtCount,
      totalItems: PLAN_ITEMS.length,
    };
  }, [progress]);

  const lastVisitedItem = progress.lastVisited
    ? PLAN_BY_ID[progress.lastVisited.id]
    : null;

  const completionPct = Math.round((stats.completedLessons / stats.totalLessons) * 100);

  return (
    <div>
      <section className="section-block hero-panel">
        <div className="badge-row" style={{ marginBottom: 'var(--space-2)' }}>
          <span className="badge badge-info">13-Month Core + Extension</span>
          <span className="badge">{COURSE_META.hoursPerWeek} hrs / week</span>
          <span className="badge">{COURSE_META.bufferWeeksPerGate} wk buffer / gate</span>
          <span className="badge">
            {stats.builtCount} / {stats.totalItems} pages built
          </span>
        </div>

        <h1 style={{ margin: '0 0 var(--space-2) 0' }}>
          <BilingualText en={COURSE_META.title.en} vi={COURSE_META.title.vi} />
        </h1>

        <BilingualText
          en="Production-depth interactive roadmap from zero prior embedded knowledge to bare-metal STM32F446RE, FreeRTOS, ESP32-S3, CAN bus, fail-safe bootloader, and dual-MCU OTA."
          vi="Lộ trình học tương tác ở độ sâu sản phẩm thực tế, đi từ con số 0 tới STM32F446RE thanh ghi trần, FreeRTOS, ESP32-S3, mạng CAN, bootloader an toàn lỗi và OTA hai vi điều khiển."
        />

        <div style={{ marginTop: 'var(--space-3)' }}>
          <div className="badge-row" style={{ justifyContent: 'space-between', fontSize: '0.8125rem' }}>
            <strong>
              <BilingualText
                en={`Mission Completion: ${stats.completedLessons}/${stats.totalLessons} lessons (${completionPct}%)`}
                vi={`Tiến độ hoàn thành: ${stats.completedLessons}/${stats.totalLessons} bài (${completionPct}%)`}
                inline
              />
            </strong>
            <span className="badge">
              {stats.builtCount}/{stats.totalItems} <BilingualText en="built" vi="đã dựng" inline />
            </span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuenow={completionPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Course completion percentage"
          >
            <div className="progress-fill" style={{ width: `${completionPct}%` }} />
          </div>
        </div>

        <div className="stats-grid" style={{ marginTop: 'var(--space-4)' }}>
          <div className="stat-card">
            <div className="stat-value">
              {stats.completedLessons} / {stats.totalLessons}
            </div>
            <BilingualText en="Lessons completed" vi="Bài học đã xong" />
          </div>
          <div className="stat-card">
            <div className="stat-value">
              {stats.passedGates} / {stats.totalGates}
            </div>
            <BilingualText en="Gates passed" vi="Cổng kiểm tra đạt" />
          </div>
          <div className="stat-card">
            <div className="stat-value">
              {stats.capstoneStatus === 'passed'
                ? '✓ Pass'
                : stats.capstoneStatus === 'not_yet'
                  ? '↻ Retry'
                  : '○ Pending'}
            </div>
            <BilingualText en="Capstone (C1)" vi="Đồ án Capstone (C1)" />
          </div>
          <div className="stat-card">
            <div className="stat-value">
              {COURSE_META.hoursPerWeek}h × {COURSE_META.coreWeeks}w
            </div>
            <BilingualText
              en="Core effort (incl. 4 buffer wks)"
              vi="Tổng khung giờ cốt lõi (gồm 4 tuần đệm)"
            />
          </div>
        </div>

        <div
          className="card"
          style={{
            background: 'var(--bg-surface-alt)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--space-3)',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ minWidth: '15rem', flex: '1 1 16rem' }}>
            <label
              htmlFor="roadmap-start-date"
              style={{ display: 'block', fontWeight: 700, marginBottom: '0.25rem' }}
            >
              <BilingualText
                en="Optional cohort / personal start date (stored locally)"
                vi="Ngày bắt đầu dự kiến tùy chọn (lưu cục bộ)"
                inline
              />
            </label>
            <input
              id="roadmap-start-date"
              type="date"
              className="input-field"
              value={progress.startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          {progress.startDate && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setStartDate('')}
            >
              <BilingualText en="Clear start date" vi="Xóa ngày bắt đầu" inline />
            </button>
          )}

          {lastVisitedItem && isPageBuilt(lastVisitedItem.id) && (
            <div>
              <Link to={progress.lastVisited.path} className="btn btn-primary btn-sm">
                <BilingualText
                  en={`Resume ${lastVisitedItem.id}`}
                  vi={`Học tiếp ${lastVisitedItem.id}`}
                  inline
                />
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="section-block" aria-labelledby="roadmap-flowchart-title">
        <h2 id="roadmap-flowchart-title" className="section-heading">
          <BilingualText
            en="Interactive Roadmap Flowchart"
            vi="Sơ đồ Lưu đồ Lộ trình Tương tác"
            inline
          />
        </h2>
        <RoadmapGraph />
      </section>

      <section className="section-block" aria-labelledby="schedule-list-title">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 'var(--space-2)',
            marginBottom: 'var(--space-3)',
          }}
        >
          <h2 id="schedule-list-title" style={{ margin: 0 }}>
            <BilingualText
              en="Phase-by-Phase Curriculum (39 Items)"
              vi="Chương trình theo từng Chặng (39 mục)"
              inline
            />
          </h2>
          <div className="segmented-group" role="group" aria-label="Filter curriculum items">
            {[
              { id: 'all', label: 'All (39)' },
              { id: 'hw', label: '[HW] Only' },
              { id: 'gates', label: 'Gates + C1' },
              { id: 'built', label: 'Built' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="segmented-btn"
                aria-pressed={filter === opt.id}
                onClick={() => setFilter(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {PHASES.map((phase) => {
          const phaseItems = phase.items
            .map((id) => PLAN_BY_ID[id])
            .filter((item) => {
              if (!item) return false;
              if (filter === 'hw') return item.hw;
              if (filter === 'gates') return item.type !== 'lesson';
              if (filter === 'built') return isPageBuilt(item.id);
              return true;
            });

          if (phaseItems.length === 0) return null;

          const phaseDates = computePlannedDates(
            progress.startDate,
            phase.startWeek,
            phase.endWeek
          );

          return (
            <div key={phase.id} className="card" style={{ marginBottom: 'var(--space-3)' }}>
              <div className="badge-row" style={{ marginBottom: 'var(--space-2)' }}>
                <span className="section-part-badge">{phase.id}</span>
                <span className="badge">
                  <BilingualText
                    en={phase.plannedLabel.en}
                    vi={phase.plannedLabel.vi}
                    inline
                  />
                </span>
                {phase.bufferWeeks && (
                  <span className="badge badge-info">
                    +{phase.bufferWeeks} wk gate buffer
                  </span>
                )}
                {phaseDates && (
                  <span className="badge badge-pass">
                    {phaseDates.start} → {phaseDates.end}
                  </span>
                )}
              </div>

              <h3 style={{ marginTop: 0 }}>
                <BilingualText en={phase.title.en} vi={phase.title.vi} />
              </h3>

              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>
                        <BilingualText en="Title" vi="Tên bài / Gate" inline />
                      </th>
                      <th>
                        <BilingualText en="Schedule" vi="Lịch dự kiến" inline />
                      </th>
                      <th>
                        <BilingualText en="Status" vi="Trạng thái" inline />
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {phaseItems.map((item) => {
                      const reg = getRegistryEntry(item.id);
                      const built = isPageBuilt(item.id);
                      const dates = computePlannedDates(
                        progress.startDate,
                        item.startWeek,
                        item.endWeek
                      );
                      const done =
                        item.type === 'lesson'
                          ? Boolean(progress.lessons[item.id]?.completed)
                          : progress.gates[item.id]?.status === 'passed';

                      return (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.id}</strong>
                            {item.hw && <div className="badge badge-warn">[HW]</div>}
                            {item.supporting && <div className="badge">(+)</div>}
                          </td>
                          <td>
                            {built ? (
                              <Link to={reg.routePath}>
                                <BilingualText en={item.title.en} vi={item.title.vi} />
                              </Link>
                            ) : (
                              <div>
                                <BilingualText en={item.title.en} vi={item.title.vi} />
                                <Link
                                  to={reg.routePath}
                                  style={{ fontSize: '0.8125rem' }}
                                >
                                  <BilingualText
                                    en="Inspect shell placeholder"
                                    vi="Xem khung chờ"
                                    inline
                                  />
                                </Link>
                              </div>
                            )}
                          </td>
                          <td>
                            <BilingualText
                              en={item.plannedLabel.en}
                              vi={item.plannedLabel.vi}
                            />
                            {dates && (
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                <code>{dates.start}</code> → <code>{dates.end}</code>
                              </div>
                            )}
                          </td>
                          <td>
                            {!built ? (
                              <span className="badge">
                                ◷ <BilingualText en="Coming soon" vi="Sắp có" inline />
                              </span>
                            ) : done ? (
                              <span className="badge badge-pass">
                                ✓ <BilingualText en="Done" vi="Xong" inline />
                              </span>
                            ) : (
                              <span className="badge badge-info">
                                → <BilingualText en="Ready" vi="Sẵn sàng" inline />
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </section>

      <section className="section-block" aria-labelledby="specs-heading">
        <h2 id="specs-heading" className="section-heading">
          <BilingualText
            en="Course Hardware Targets & Strict C11 Discipline"
            vi="Phần cứng đích & Bộ quy tắc C11 kỷ luật thép"
            inline
          />
        </h2>

        <details className="disclosure-box" open>
          <summary>
            <BilingualText
              en="Boards, Host & Measurement Instruments"
              vi="Mạch đích, Máy chủ Host & Dụng cụ đo kiểm"
              inline
            />
          </summary>
          <div className="disclosure-box-body" style={{ paddingTop: 'var(--space-3)' }}>
            <ul>
              <li>
                <strong>{COURSE_META.boards.stm32.name}</strong> ({COURSE_META.boards.stm32.mcu})
                <BilingualText
                  en={COURSE_META.boards.stm32.notes.en}
                  vi={COURSE_META.boards.stm32.notes.vi}
                />
              </li>
              <li>
                <strong>{COURSE_META.boards.esp32.name}</strong> ({COURSE_META.boards.esp32.mcu})
                <BilingualText
                  en={COURSE_META.boards.esp32.notes.en}
                  vi={COURSE_META.boards.esp32.notes.vi}
                />
              </li>
              <li>
                <strong>{COURSE_META.boards.host.name}</strong>
                <BilingualText
                  en={COURSE_META.boards.host.notes.en}
                  vi={COURSE_META.boards.host.notes.vi}
                />
              </li>
              {COURSE_META.instruments.map((inst) => (
                <li key={inst.name}>
                  <strong>{inst.name}</strong>
                  <BilingualText en={inst.purpose.en} vi={inst.purpose.vi} />
                </li>
              ))}
            </ul>
          </div>
        </details>

        <details className="disclosure-box">
          <summary>
            <BilingualText
              en="Strict C11 Coding Discipline (Applied to All Samples)"
              vi="Bộ quy tắc C11 kỷ luật thép (Áp dụng cho mọi ví dụ mã)"
              inline
            />
          </summary>
          <div className="disclosure-box-body" style={{ paddingTop: 'var(--space-3)' }}>
            <ol>
              {COURSE_META.codingDiscipline.map((rule, idx) => (
                <li key={idx} style={{ marginBottom: 'var(--space-2)' }}>
                  <BilingualText en={rule.en} vi={rule.vi} />
                </li>
              ))}
            </ol>
          </div>
        </details>
      </section>

      <ProgressStore />
    </div>
  );
}
