import React, { useEffect, useState } from 'react';
import { BilingualText } from './BilingualText.jsx';
import { useApp } from '../context/AppContext.jsx';

function arraysEqual(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  return a.every((val, i) => val === b[i]);
}

function normalizeTextAnswer(val) {
  return String(val ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
}

function isQuestionAnswered(q, ans) {
  if (q.type === 'ordering') {
    return Array.isArray(ans) && ans.length === q.items.length;
  }
  if (q.type === 'short' || q.type === 'numeric') {
    return typeof ans === 'string' && ans.trim().length > 0;
  }
  return typeof ans === 'string' && ans.length > 0;
}

function evaluateQuestion(q, ans) {
  if (q.type === 'ordering') {
    return arraysEqual(ans, q.correctOrder);
  }
  if (q.type === 'short' || q.type === 'numeric') {
    const norm = normalizeTextAnswer(ans);
    const accepted = Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers : [q.correctAnswer];
    return accepted.some((cand) => normalizeTextAnswer(cand) === norm);
  }
  return ans === q.correctOptionId;
}

export function PredictionQuiz({ lessonId, questions = [] }) {
  const { progress, recordQuizAttempt } = useApp();
  const lessonState = progress.lessons[lessonId];

  const [activeIds, setActiveIds] = useState(() => questions.map((q) => q.id));
  const [answers, setAnswers] = useState(() => {
    const initial = {};
    for (const q of questions) {
      if (q.type === 'ordering') {
        initial[q.id] = q.initialOrder ? [...q.initialOrder] : q.items.map((it) => it.id);
      }
    }
    return initial;
  });
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setActiveIds(questions.map((q) => q.id));
    const initial = {};
    for (const q of questions) {
      if (q.type === 'ordering') {
        initial[q.id] = q.initialOrder ? [...q.initialOrder] : q.items.map((it) => it.id);
      }
    }
    setAnswers(initial);
    setChecked(false);
  }, [lessonId, questions]);

  const activeQuestions = questions.filter((q) => activeIds.includes(q.id));
  const answeredCount = activeQuestions.filter((q) => isQuestionAnswered(q, answers[q.id])).length;
  const allAnswered = activeQuestions.length > 0 && answeredCount === activeQuestions.length;

  const setAnswer = (qId, val) => {
    if (checked) return;
    setAnswers((prev) => ({ ...prev, [qId]: val }));
  };

  const moveOrderItem = (qId, idx, delta) => {
    if (checked) return;
    setAnswers((prev) => {
      const list = [...(prev[qId] || [])];
      const nextIdx = idx + delta;
      if (nextIdx < 0 || nextIdx >= list.length) return prev;
      [list[idx], list[nextIdx]] = [list[nextIdx], list[idx]];
      return { ...prev, [qId]: list };
    });
  };

  const handleCheck = () => {
    if (!allAnswered) return;
    const fullScore = questions.reduce(
      (acc, q) => (evaluateQuestion(q, answers[q.id]) ? acc + 1 : acc),
      0
    );
    recordQuizAttempt(lessonId, {
      score: fullScore,
      total: questions.length,
      answers,
    });
    setChecked(true);
  };

  const missedIds = checked
    ? activeQuestions.filter((q) => !evaluateQuestion(q, answers[q.id])).map((q) => q.id)
    : [];

  const handleRetryMissed = () => {
    if (missedIds.length === 0) return;
    setActiveIds(missedIds);
    setAnswers((prev) => {
      const next = { ...prev };
      for (const q of questions) {
        if (missedIds.includes(q.id)) {
          if (q.type === 'ordering') {
            next[q.id] = q.initialOrder ? [...q.initialOrder] : q.items.map((it) => it.id);
          } else {
            delete next[q.id];
          }
        }
      }
      return next;
    });
    setChecked(false);
  };

  const handleRetryAll = () => {
    setActiveIds(questions.map((q) => q.id));
    const fresh = {};
    for (const q of questions) {
      if (q.type === 'ordering') {
        fresh[q.id] = q.initialOrder ? [...q.initialOrder] : q.items.map((it) => it.id);
      }
    }
    setAnswers(fresh);
    setChecked(false);
  };

  if (!questions.length) {
    return (
      <BilingualText
        en="No quiz items loaded."
        vi="Chưa có câu hỏi kiểm tra nào."
      />
    );
  }

  const activeScore = checked
    ? activeQuestions.reduce((acc, q) => (evaluateQuestion(q, answers[q.id]) ? acc + 1 : acc), 0)
    : 0;

  return (
    <div>
      <div className="badge-row" style={{ marginBottom: 'var(--space-3)', justifyContent: 'space-between' }}>
        <div className="badge badge-info">
          <BilingualText
            en={`Answered: ${answeredCount} / ${activeQuestions.length}`}
            vi={`Đã trả lời: ${answeredCount} / ${activeQuestions.length}`}
            inline
          />
        </div>
        {lessonState && lessonState.quizAttempts.length > 0 && (
          <div className="badge badge-pass">
            ✓{' '}
            <BilingualText
              en={`Completed · Best: ${lessonState.bestScore}/${questions.length} · Attempts: ${lessonState.quizAttempts.length}`}
              vi={`Đã hoàn thành · Cao nhất: ${lessonState.bestScore}/${questions.length} · Số lần làm: ${lessonState.quizAttempts.length}`}
              inline
            />
          </div>
        )}
      </div>

      {activeQuestions.map((q, index) => {
        const userAns = answers[q.id];
        const correct = checked ? evaluateQuestion(q, userAns) : false;

        let wrongDetail = null;
        if (checked && !correct) {
          if ((q.type === 'mcq' || q.type === 'waveform') && q.options) {
            const chosenOpt = q.options.find((o) => o.id === userAns);
            wrongDetail = chosenOpt?.misconception || q.fallbackMisconception;
          } else {
            wrongDetail = q.fallbackMisconception;
          }
        }

        return (
          <div key={q.id} className="quiz-question-card">
            <div className="badge-row" style={{ marginBottom: 'var(--space-2)' }}>
              <span className="section-part-badge">Q{index + 1}</span>
              {q.reusesLessonId && (
                <span className="badge">
                  <BilingualText
                    en={`Reuses ${q.reusesLessonId}`}
                    vi={`Dùng lại bài ${q.reusesLessonId}`}
                    inline
                  />
                </span>
              )}
            </div>

            <BilingualText en={q.promptEn} vi={q.promptVi} />

            {q.codeSnippet && (
              <pre className="code-lines" style={{ padding: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
                <code>{q.codeSnippet}</code>
              </pre>
            )}

            {(q.type === 'mcq' || q.type === 'waveform') && (
              <div className="predict-options" role="radiogroup" aria-label={`Question ${index + 1}`}>
                {q.options.map((opt) => (
                  <label key={opt.id} className="predict-option" style={{ flexDirection: 'column' }}>
                    <span style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', width: '100%' }}>
                      <input
                        type="radio"
                        name={`quiz-${q.id}`}
                        value={opt.id}
                        checked={userAns === opt.id}
                        disabled={checked}
                        onChange={(e) => setAnswer(q.id, e.target.value)}
                      />
                      <BilingualText en={opt.en} vi={opt.vi} />
                    </span>
                    {opt.svg && (
                      <div style={{ marginTop: 'var(--space-2)', width: '100%' }}>
                        {opt.svg}
                      </div>
                    )}
                  </label>
                ))}
              </div>
            )}

            {(q.type === 'short' || q.type === 'numeric') && (
              <div style={{ marginTop: 'var(--space-3)' }}>
                <label htmlFor={`quiz-input-${q.id}`} className="sr-only">
                  Answer for question {index + 1}
                </label>
                <input
                  id={`quiz-input-${q.id}`}
                  type="text"
                  className="input-field"
                  value={userAns || ''}
                  disabled={checked}
                  onChange={(e) => setAnswer(q.id, e.target.value)}
                  placeholder={q.placeholder || 'Enter your answer...'}
                />
              </div>
            )}

            {q.type === 'ordering' && (
              <div style={{ marginTop: 'var(--space-3)' }}>
                {(userAns || []).map((itemId, pos) => {
                  const itemObj = q.items.find((it) => it.id === itemId);
                  if (!itemObj) return null;
                  return (
                    <div key={itemId} className="quiz-order-item">
                      <div>
                        <strong style={{ marginRight: '0.5rem' }}>{pos + 1}.</strong>
                        <BilingualText en={itemObj.en} vi={itemObj.vi} inline />
                      </div>
                      <div className="badge-row">
                        <button
                          type="button"
                          className="btn btn-sm"
                          disabled={checked || pos === 0}
                          onClick={() => moveOrderItem(q.id, pos, -1)}
                          aria-label={`Move step ${pos + 1} up`}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          disabled={checked || pos === (userAns || []).length - 1}
                          onClick={() => moveOrderItem(q.id, pos, 1)}
                          aria-label={`Move step ${pos + 1} down`}
                        >
                          ↓
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {checked && (
              <div className={`quiz-feedback ${correct ? 'is-correct' : 'is-wrong'}`} aria-live="polite">
                {correct ? (
                  <>
                    <div style={{ fontWeight: 700, color: 'var(--status-pass)', marginBottom: '0.25rem' }}>
                      ✓ <BilingualText en="Correct" vi="Chính xác" inline />
                    </div>
                    <BilingualText en={q.whyCorrectEn} vi={q.whyCorrectVi} />
                  </>
                ) : (
                  <>
                    <div style={{ fontWeight: 700, color: 'var(--status-danger)', marginBottom: '0.25rem' }}>
                      ✕ <BilingualText en="Not quite" vi="Chưa đúng" inline />
                    </div>
                    {q.correctDisplay && (
                      <div style={{ marginBottom: 'var(--space-2)' }}>
                        <strong>
                          <BilingualText en="Correct answer:" vi="Đáp án đúng:" inline />
                        </strong>{' '}
                        <BilingualText en={q.correctDisplay.en} vi={q.correctDisplay.vi} inline />
                      </div>
                    )}
                    {wrongDetail && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                        <div>
                          <strong>
                            <BilingualText
                              en="(a) Misconception revealed:"
                              vi="(a) Hiểu lầm thể hiện qua lựa chọn này:"
                              inline
                            />
                          </strong>
                          <BilingualText en={wrongDetail.misconceptionEn} vi={wrongDetail.misconceptionVi} />
                        </div>
                        <div>
                          <strong>
                            <BilingualText
                              en="(b) Why that reasoning fails:"
                              vi="(b) Vì sao cách lập luận đó sai:"
                              inline
                            />
                          </strong>
                          <BilingualText en={wrongDetail.whyFailsEn} vi={wrongDetail.whyFailsVi} />
                        </div>
                      </div>
                    )}
                    {q.sectionAnchor && (
                      <div style={{ marginTop: 'var(--space-2)' }}>
                        <a href={`#${q.sectionAnchor}`} onClick={(e) => {
                          e.preventDefault();
                          const el = document.getElementById(q.sectionAnchor);
                          if (el) el.scrollIntoView({ behavior: 'smooth' });
                        }}>
                          <BilingualText
                            en={`(c) Re-read section: ${q.sectionLabelEn || q.sectionAnchor}`}
                            vi={`(c) Đọc lại phần: ${q.sectionLabelVi || q.sectionAnchor}`}
                            inline
                          />
                        </a>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}

      <div className="badge-row" style={{ marginTop: 'var(--space-3)' }}>
        {!checked ? (
          <button
            type="button"
            className="btn btn-primary"
            disabled={!allAnswered}
            onClick={handleCheck}
          >
            <BilingualText en="Check my answers" vi="Kiểm tra đáp án" inline />
          </button>
        ) : (
          <>
            <span className="badge badge-info">
              <BilingualText
                en={`Score: ${activeScore} / ${activeQuestions.length}`}
                vi={`Điểm: ${activeScore} / ${activeQuestions.length}`}
                inline
              />
            </span>
            {missedIds.length > 0 && (
              <button type="button" className="btn btn-primary" onClick={handleRetryMissed}>
                <BilingualText
                  en={`Retry missed questions only (${missedIds.length})`}
                  vi={`Làm lại chỉ các câu sai (${missedIds.length})`}
                  inline
                />
              </button>
            )}
            <button type="button" className="btn" onClick={handleRetryAll}>
              <BilingualText en="Retry all questions" vi="Làm lại toàn bộ" inline />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
