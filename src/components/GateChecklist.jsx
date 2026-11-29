import React from 'react';
import { BilingualText } from './BilingualText.jsx';
import { LessonLinks } from './LessonLinks.jsx';
import { useApp } from '../context/AppContext.jsx';

export function HintLadder({ gateId, hints = [] }) {
  const { progress, revealNextGateHint } = useApp();
  const revealedCount = progress.gates[gateId]?.hintsRevealed || 0;

  return (
    <div>
      {hints.length === 0 ? (
        <BilingualText
          en="No hints configured yet."
          vi="Chưa có gợi ý nào được cấu hình."
        />
      ) : (
        <>
          <ol style={{ paddingLeft: '1.25rem' }}>
            {hints.slice(0, revealedCount).map((hint, idx) => (
              <li key={idx} style={{ marginBottom: 'var(--space-3)' }}>
                <div className="badge badge-info" style={{ marginBottom: '0.25rem' }}>
                  <BilingualText
                    en={hint.levelEn || `Hint ${idx + 1}`}
                    vi={hint.levelVi || `Gợi ý ${idx + 1}`}
                    inline
                  />
                </div>
                <BilingualText en={hint.en} vi={hint.vi} />
              </li>
            ))}
          </ol>

          {revealedCount < hints.length ? (
            <button
              type="button"
              className="btn"
              onClick={() => revealNextGateHint(gateId, hints.length)}
            >
              <BilingualText
                en={`Reveal next Socratic hint (${revealedCount}/${hints.length})`}
                vi={`Hiện gợi ý Socratic tiếp theo (${revealedCount}/${hints.length})`}
                inline
              />
            </button>
          ) : (
            <span className="badge">
              <BilingualText
                en="All Socratic hints revealed (design sketch reached; implement the code yourself)."
                vi="Đã mở toàn bộ gợi ý Socratic (đến mức phác thảo thiết kế; bạn tự viết mã hoàn chỉnh)."
                inline
              />
            </span>
          )}
        </>
      )}
    </div>
  );
}

export function GateChecklist({
  gateId,
  passCriteria = [],
  goBackTo = [],
  selfReviewPrompts = [],
  mode = 'criteria',
}) {
  const {
    progress,
    updateGateCriterion,
    toggleGateSelfReview,
    evaluateGate,
  } = useApp();

  const gateState = progress.gates[gateId] || {
    status: 'not_started',
    attempts: 0,
    lastEvaluatedAt: null,
    checklist: {},
    selfReview: {},
    hintsRevealed: 0,
  };

  if (mode === 'selfReview') {
    return (
      <div>
        {selfReviewPrompts.map((prompt, idx) => {
          const checked = Boolean(gateState.selfReview[String(idx)]);
          return (
            <label
              key={idx}
              className="predict-option"
              style={{ marginBottom: 'var(--space-2)' }}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => toggleGateSelfReview(gateId, idx, e.target.checked)}
              />
              <BilingualText en={prompt.en} vi={prompt.vi} />
            </label>
          );
        })}
      </div>
    );
  }

  if (mode === 'result') {
    const statusBadge =
      gateState.status === 'passed' ? (
        <span className="badge badge-pass">
          ✓ <BilingualText en="Passed" vi="Đạt" inline />
        </span>
      ) : gateState.status === 'not_yet' ? (
        <span className="badge badge-warn">
          ↻ <BilingualText en="Not yet" vi="Chưa đạt" inline />
        </span>
      ) : (
        <span className="badge">
          ○ <BilingualText en="Not evaluated yet" vi="Chưa đánh giá" inline />
        </span>
      );

    return (
      <div>
        <div className="badge-row" style={{ marginBottom: 'var(--space-3)' }}>
          {statusBadge}
          <span className="badge">
            <BilingualText
              en={`Attempts: ${gateState.attempts}`}
              vi={`Số lần thử: ${gateState.attempts}`}
              inline
            />
          </span>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => evaluateGate(gateId, passCriteria.length)}
        >
          <BilingualText en="Evaluate gate result" vi="Đánh giá kết quả Gate" inline />
        </button>

        {gateState.status === 'not_yet' && (
          <div style={{ marginTop: 'var(--space-4)' }}>
            <div className="callout callout-warning">
              <BilingualText
                en="Every pass criterion must be marked Pass before this gate passes. Review the recommended lessons below and try again."
                vi="Mọi tiêu chí đạt đều phải được đánh dấu Đạt trước khi vượt qua gate này. Hãy ôn lại các bài gợi ý bên dưới rồi thử lại."
              />
            </div>
            <h3 style={{ marginBottom: 'var(--space-2)' }}>
              <BilingualText en="If not passed, go back to:" vi="Chưa đạt thì quay lại học:" inline />
            </h3>
            <LessonLinks mode="required" links={goBackTo} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      {passCriteria.map((crit, idx) => {
        const entry = gateState.checklist[String(idx)] || { state: 'unknown', notes: '' };
        return (
          <div key={idx} className="criterion-card">
            <div style={{ marginBottom: 'var(--space-2)' }}>
              <span className="section-part-badge" style={{ marginRight: 'var(--space-2)' }}>
                C{idx + 1}
              </span>
              <BilingualText en={crit.en} vi={crit.vi} />
            </div>

            <div className="badge-row" style={{ marginBottom: 'var(--space-2)' }}>
              <div className="segmented-group" role="group" aria-label={`Criterion ${idx + 1} status`}>
                <button
                  type="button"
                  className="segmented-btn"
                  aria-pressed={entry.state === 'pass'}
                  onClick={() => updateGateCriterion(gateId, idx, { state: 'pass' })}
                >
                  ✓ <BilingualText en="Pass" vi="Đạt" inline />
                </button>
                <button
                  type="button"
                  className="segmented-btn"
                  aria-pressed={entry.state === 'not_yet'}
                  onClick={() => updateGateCriterion(gateId, idx, { state: 'not_yet' })}
                >
                  ✕ <BilingualText en="Not yet" vi="Chưa" inline />
                </button>
                <button
                  type="button"
                  className="segmented-btn"
                  aria-pressed={entry.state === 'unknown'}
                  onClick={() => updateGateCriterion(gateId, idx, { state: 'unknown' })}
                >
                  ? <BilingualText en="Unknown" vi="Chưa rõ" inline />
                </button>
              </div>
            </div>

            <label
              htmlFor={`gate-${gateId}-note-${idx}`}
              style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, marginBottom: '0.25rem' }}
            >
              <BilingualText
                en="Evidence notes (commit hash, test output, logic capture, or .map numbers)"
                vi="Ghi chú bằng chứng (mã commit, kết quả test, ảnh chụp xung hoặc số liệu .map)"
                inline
              />
            </label>
            <textarea
              id={`gate-${gateId}-note-${idx}`}
              className="textarea-field"
              style={{ minHeight: '3.75rem' }}
              value={entry.notes}
              onChange={(e) => updateGateCriterion(gateId, idx, { notes: e.target.value })}
              placeholder="Record verification evidence for this criterion..."
            />
          </div>
        );
      })}
    </div>
  );
}
