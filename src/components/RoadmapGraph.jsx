import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BilingualText } from './BilingualText.jsx';
import { PHASES, PLAN_BY_ID, computePlannedDates } from '../roadmap/plan.js';
import { getRegistryEntry, isPageBuilt } from '../registry.js';
import { useApp } from '../context/AppContext.jsx';

function getItemStatus(item, progress) {
  const built = isPageBuilt(item.id);
  if (!built) {
    return {
      key: 'soon',
      icon: '◷',
      en: 'Coming soon',
      vi: 'Sắp có',
      stroke: 'var(--border-strong)',
      fill: 'var(--svg-node-bg)',
      badgeClass: 'badge',
    };
  }
  if (item.type === 'lesson') {
    const done = Boolean(progress.lessons[item.id]?.completed);
    if (done) {
      return {
        key: 'done',
        icon: '✓',
        en: 'Completed',
        vi: 'Đã xong',
        stroke: 'var(--status-pass)',
        fill: 'var(--status-pass-bg)',
        badgeClass: 'badge badge-pass',
      };
    }
    return {
      key: 'ready',
      icon: '→',
      en: 'Ready',
      vi: 'Sẵn sàng',
      stroke: 'var(--status-info)',
      fill: 'var(--status-info-bg)',
      badgeClass: 'badge badge-info',
    };
  }

  const gateState = progress.gates[item.id];
  if (gateState?.status === 'passed') {
    return {
      key: 'done',
      icon: '✓',
      en: 'Passed',
      vi: 'Đạt',
      stroke: 'var(--status-pass)',
      fill: 'var(--status-pass-bg)',
      badgeClass: 'badge badge-pass',
    };
  }
  if (gateState?.status === 'not_yet') {
    return {
      key: 'retry',
      icon: '↻',
      en: 'Not yet',
      vi: 'Chưa đạt',
      stroke: 'var(--status-warn)',
      fill: 'var(--status-warn-bg)',
      badgeClass: 'badge badge-warn',
    };
  }
  return {
    key: 'ready',
    icon: '→',
    en: 'Ready',
    vi: 'Sẵn sàng',
    stroke: 'var(--accent-primary)',
    fill: 'var(--accent-soft)',
    badgeClass: 'badge badge-info',
  };
}

export function RoadmapGraph() {
  const { progress } = useApp();
  const [selectedId, setSelectedId] = useState('L01');

  const layout = useMemo(() => {
    const rowHeight = 112;
    const nodeW = 132;
    const nodeH = 68;
    const gapX = 16;
    const leftPad = 18;
    const maxCols = Math.max(...PHASES.map((p) => p.items.length));
    const width = leftPad * 2 + maxCols * nodeW + (maxCols - 1) * gapX;
    const height = 28 + PHASES.length * rowHeight;

    const rows = PHASES.map((phase, rIdx) => {
      const yBase = 20 + rIdx * rowHeight;
      const nodes = phase.items.map((id, cIdx) => ({
        id,
        x: leftPad + cIdx * (nodeW + gapX),
        y: yBase + 26,
        w: nodeW,
        h: nodeH,
      }));
      return { phase, yBase, nodes };
    });

    return { width, height, rows };
  }, []);

  const selectedItem = PLAN_BY_ID[selectedId] || PLAN_BY_ID.L01;
  const selectedReg = getRegistryEntry(selectedItem.id);
  const selectedStatus = getItemStatus(selectedItem, progress);
  const selectedDates = computePlannedDates(
    progress.startDate,
    selectedItem.startWeek,
    selectedItem.endWeek
  );

  return (
    <div>
      <div className="badge-row" style={{ marginBottom: 'var(--space-3)' }}>
        <span className="badge badge-pass">✓ Completed / Passed</span>
        <span className="badge badge-warn">↻ Not yet (Gate retry)</span>
        <span className="badge badge-info">→ Ready to study</span>
        <span className="badge">◷ Coming soon (Phase 2)</span>
      </div>

      <div className="roadmap-svg-wrap">
        <svg
          width={layout.width}
          height={layout.height}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          role="img"
          aria-label="Interactive 13-month Embedded Firmware Roadmap Flowchart"
        >
          {layout.rows.map((row, rIdx) => (
            <g key={row.phase.id}>
              <text
                x={18}
                y={row.yBase + 16}
                fill="var(--text-primary)"
                fontSize="12"
                fontWeight="700"
              >
                {row.phase.title.en} ({row.phase.plannedLabel.en})
              </text>

              {rIdx < layout.rows.length - 1 && (
                <line
                  x1={84}
                  y1={row.yBase + 94}
                  x2={84}
                  y2={row.yBase + 110}
                  stroke="var(--border-strong)"
                  strokeWidth="2"
                  strokeDasharray={row.phase.id === 'P6' ? '4 4' : undefined}
                />
              )}

              {row.nodes.map((node, nIdx) => {
                const item = PLAN_BY_ID[node.id];
                const st = getItemStatus(item, progress);
                const isSelected = selectedId === node.id;
                const isGate = item.type === 'gate' || item.type === 'capstone';
                const nextNode = row.nodes[nIdx + 1];

                return (
                  <g key={node.id}>
                    {nextNode && (
                      <line
                        x1={node.x + node.w}
                        y1={node.y + node.h / 2}
                        x2={nextNode.x}
                        y2={nextNode.y + nextNode.h / 2}
                        stroke="var(--border-strong)"
                        strokeWidth="2"
                      />
                    )}
                    <g
                      role="button"
                      tabIndex={0}
                      className="roadmap-node-btn"
                      aria-pressed={isSelected}
                      aria-label={`${item.id}: ${item.title.en} (${st.en}, ${item.plannedLabel.en})`}
                      onClick={() => setSelectedId(item.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedId(item.id);
                        }
                      }}
                    >
                      <rect
                        x={node.x}
                        y={node.y}
                        width={node.w}
                        height={node.h}
                        rx={isGate ? 12 : 6}
                        fill={st.fill}
                        stroke={isSelected ? 'var(--accent-primary)' : st.stroke}
                        strokeWidth={isSelected ? 3 : 1.75}
                        strokeDasharray={st.key === 'soon' ? '5 3' : undefined}
                      />
                      <text
                        x={node.x + 8}
                        y={node.y + 18}
                        fill="var(--text-primary)"
                        fontSize="12"
                        fontWeight="800"
                      >
                        {item.id}
                        {item.hw ? ' [HW]' : ''}
                        {item.supporting ? ' (+)' : ''}
                      </text>
                      <text
                        x={node.x + 8}
                        y={node.y + 34}
                        fill="var(--text-secondary)"
                        fontSize="10"
                      >
                        {item.plannedLabel.en.slice(0, 20)}
                      </text>
                      <text
                        x={node.x + 8}
                        y={node.y + 53}
                        fill="var(--text-primary)"
                        fontSize="11"
                        fontWeight="700"
                      >
                        {st.icon} {st.en}
                      </text>
                    </g>
                  </g>
                );
              })}
            </g>
          ))}
        </svg>
      </div>

      <div className="card" style={{ marginTop: 'var(--space-3)', background: 'var(--bg-surface-alt)' }}>
        <div className="badge-row" style={{ marginBottom: 'var(--space-2)' }}>
          <span className="section-part-badge">{selectedItem.id}</span>
          <span className={selectedStatus.badgeClass}>
            {selectedStatus.icon}{' '}
            <BilingualText en={selectedStatus.en} vi={selectedStatus.vi} inline />
          </span>
          <span className="badge">
            <BilingualText
              en={selectedItem.plannedLabel.en}
              vi={selectedItem.plannedLabel.vi}
              inline
            />
          </span>
          {selectedItem.hw && <span className="badge badge-warn">[HW] Hardware Lab</span>}
          {selectedItem.supporting && <span className="badge">(+) Supporting Lesson</span>}
        </div>

        <h3 style={{ margin: '0 0 var(--space-2) 0' }}>
          <BilingualText en={selectedItem.title.en} vi={selectedItem.title.vi} />
        </h3>

        {selectedDates && (
          <p style={{ margin: '0 0 var(--space-2) 0', fontSize: '0.875rem' }}>
            <strong>
              <BilingualText en="Planned calendar window:" vi="Khoảng thời gian dự kiến:" inline />
            </strong>{' '}
            <code>{selectedDates.start}</code> → <code>{selectedDates.end}</code>
          </p>
        )}

        <div className="badge-row">
          {selectedReg && isPageBuilt(selectedItem.id) ? (
            <Link to={selectedReg.routePath} className="btn btn-primary btn-sm">
              <BilingualText en={`Open ${selectedItem.id}`} vi={`Mở ${selectedItem.id}`} inline />
            </Link>
          ) : (
            <Link to={selectedReg.routePath} className="btn btn-sm">
              <BilingualText
                en={`Preview ${selectedItem.id} shell (Coming soon)`}
                vi={`Xem khung ${selectedItem.id} (Sắp có)`}
                inline
              />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
