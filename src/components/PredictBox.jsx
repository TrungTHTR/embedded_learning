import React, { useState } from 'react';
import { BilingualText } from './BilingualText.jsx';
import { useApp } from '../context/AppContext.jsx';

export function PredictBox({
  id,
  promptEn,
  promptVi,
  mode = 'choice',
  options = [],
  revealEn,
  revealVi,
  children,
}) {
  const { progress, savePrediction, resetPrediction } = useApp();
  const saved = progress.predictions[id];
  const [draftAnswer, setDraftAnswer] = useState(saved ? saved.answer : '');

  const isCommitted = Boolean(saved && saved.committed);
  const canCommit = draftAnswer.trim().length > 0;

  const handleCommit = (e) => {
    e.preventDefault();
    if (!canCommit) return;
    savePrediction(id, draftAnswer.trim());
  };

  const handleReset = () => {
    setDraftAnswer('');
    resetPrediction(id);
  };

  return (
    <div className="predict-box">
      <div className="callout-header" style={{ color: 'var(--accent-text)' }}>
        <span aria-hidden="true">?</span>
        <BilingualText en="Think first — Predict before reveal" vi="Hãy nghĩ trước — Dự đoán trước khi xem đáp án" inline />
      </div>

      <BilingualText en={promptEn} vi={promptVi} />

      <form onSubmit={handleCommit} style={{ marginTop: 'var(--space-3)' }}>
        {mode === 'choice' && options.length > 0 ? (
          <div className="predict-options" role="radiogroup" aria-label="Prediction choices">
            {options.map((opt) => (
              <label key={opt.id} className="predict-option">
                <input
                  type="radio"
                  name={`predict-${id}`}
                  value={opt.id}
                  checked={draftAnswer === opt.id}
                  disabled={isCommitted}
                  onChange={(e) => setDraftAnswer(e.target.value)}
                />
                <BilingualText en={opt.en} vi={opt.vi} />
              </label>
            ))}
          </div>
        ) : (
          <div style={{ margin: 'var(--space-3) 0' }}>
            <label htmlFor={`predict-input-${id}`} className="sr-only">
              Your prediction
            </label>
            <textarea
              id={`predict-input-${id}`}
              className="textarea-field"
              value={draftAnswer}
              disabled={isCommitted}
              onChange={(e) => setDraftAnswer(e.target.value)}
              placeholder="Write your prediction before checking..."
            />
          </div>
        )}

        <div className="badge-row">
          {!isCommitted ? (
            <button type="submit" className="btn btn-primary" disabled={!canCommit}>
              <BilingualText en="Commit prediction & reveal" vi="Chốt dự đoán & xem giải thích" inline />
            </button>
          ) : (
            <button type="button" className="btn btn-sm" onClick={handleReset}>
              <BilingualText en="Reset prediction" vi="Đặt lại dự đoán" inline />
            </button>
          )}
        </div>
      </form>

      {isCommitted && (
        <div className="predict-reveal" aria-live="polite">
          <div style={{ fontWeight: 700, marginBottom: 'var(--space-2)' }}>
            <BilingualText en="Explanation" vi="Giải thích" inline />
          </div>
          {(revealEn || revealVi) && <BilingualText en={revealEn || ''} vi={revealVi || ''} />}
          {children}
        </div>
      )}
    </div>
  );
}
