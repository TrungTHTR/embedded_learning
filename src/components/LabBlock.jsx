import React, { useEffect, useState } from 'react';
import { BilingualText } from './BilingualText.jsx';
import { Callout } from './Callout.jsx';
import { Figure } from './Figure.jsx';
import { useApp } from '../context/AppContext.jsx';

export function LabBlock({
  lessonId,
  goal,
  parts = [],
  caution,
  wiringFigure,
  procedure = [],
  expectedObservations = [],
  failureSignatures = [],
}) {
  const { progress, saveLabNotes } = useApp();
  const savedNotes = progress.lessons[lessonId]?.labNotes || {
    observed: '',
    issues: '',
    verifiedDate: '',
    updatedAt: null,
  };

  const [observed, setObserved] = useState(savedNotes.observed || '');
  const [issues, setIssues] = useState(savedNotes.issues || '');
  const [verifiedDate, setVerifiedDate] = useState(savedNotes.verifiedDate || '');
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    setObserved(savedNotes.observed || '');
    setIssues(savedNotes.issues || '');
    setVerifiedDate(savedNotes.verifiedDate || '');
  }, [lessonId, savedNotes.observed, savedNotes.issues, savedNotes.verifiedDate]);

  const handleSave = (e) => {
    e.preventDefault();
    saveLabNotes(lessonId, { observed, issues, verifiedDate });
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 2000);
  };

  return (
    <div className="lab-block">
      <div className="callout callout-info" style={{ marginTop: 0 }}>
        <div className="callout-header">
          <span aria-hidden="true">🔧</span>
          <BilingualText
            en="Real Hardware Lab (Physical Bench Work)"
            vi="Thực hành Phần cứng Thật (Trên mạch thực tế)"
            inline
          />
        </div>
        <BilingualText
          en="The simulation-only banner does not apply to this section. Perform measurements on real hardware and record your own bench evidence below."
          vi="Biểu ngữ mô phỏng không áp dụng cho phần này. Hãy đo kiểm trực tiếp trên phần cứng thật và ghi lại kết quả thực tế của bạn ở cuối mục."
        />
      </div>

      {goal && (
        <div style={{ marginBottom: 'var(--space-3)' }}>
          <h3>
            <BilingualText en="Goal" vi="Mục tiêu thực hành" inline />
          </h3>
          <BilingualText en={goal.en} vi={goal.vi} />
        </div>
      )}

      {parts.length > 0 && (
        <div style={{ marginBottom: 'var(--space-3)' }}>
          <h3>
            <BilingualText en="Parts and Instruments" vi="Linh kiện và Dụng cụ đo" inline />
          </h3>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>
                    <BilingualText en="Item" vi="Thành phần" inline />
                  </th>
                  <th>
                    <BilingualText en="Notes / Rating" vi="Ghi chú / Thông số" inline />
                  </th>
                </tr>
              </thead>
              <tbody>
                {parts.map((part, idx) => (
                  <tr key={idx}>
                    <td>
                      <strong>{part.name}</strong>
                    </td>
                    <td>
                      <BilingualText en={part.en} vi={part.vi} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {caution && (
        <Callout
          type="caution"
          titleEn={caution.titleEn}
          titleVi={caution.titleVi}
          en={caution.en}
          vi={caution.vi}
        />
      )}

      {wiringFigure && (
        <Figure {...wiringFigure}>{wiringFigure.svg}</Figure>
      )}

      {procedure.length > 0 && (
        <div style={{ marginBottom: 'var(--space-3)' }}>
          <h3>
            <BilingualText en="Numbered Procedure" vi="Quy trình thực hiện từng bước" inline />
          </h3>
          <ol>
            {procedure.map((step, idx) => (
              <li key={idx} style={{ marginBottom: 'var(--space-2)' }}>
                <BilingualText en={step.en} vi={step.vi} />
              </li>
            ))}
          </ol>
        </div>
      )}

      {expectedObservations.length > 0 && (
        <div style={{ marginBottom: 'var(--space-3)' }}>
          <h3>
            <BilingualText en="What You Should Observe" vi="Điều cần quan sát được" inline />
          </h3>
          <ul>
            {expectedObservations.map((obs, idx) => (
              <li key={idx} style={{ marginBottom: 'var(--space-2)' }}>
                <BilingualText en={obs.en} vi={obs.vi} />
                {obs.sample && (
                  <pre className="code-lines" style={{ padding: 'var(--space-2)', marginTop: 'var(--space-1)' }}>
                    <code>{obs.sample}</code>
                  </pre>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {failureSignatures.length > 0 && (
        <div style={{ marginBottom: 'var(--space-4)' }}>
          <h3>
            <BilingualText
              en="Typical Failure Signatures and Meanings"
              vi="Dấu hiệu lỗi thường gặp và ý nghĩa"
              inline
            />
          </h3>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>
                    <BilingualText en="Observed Symptom" vi="Hiện tượng quan sát" inline />
                  </th>
                  <th>
                    <BilingualText en="Likely Root Cause & Fix" vi="Nguyên nhân gốc và Cách xử lý" inline />
                  </th>
                </tr>
              </thead>
              <tbody>
                {failureSignatures.map((sig, idx) => (
                  <tr key={idx}>
                    <td>
                      <BilingualText en={sig.symptomEn} vi={sig.symptomVi} />
                    </td>
                    <td>
                      <BilingualText en={sig.meaningEn} vi={sig.meaningVi} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <form onSubmit={handleSave} className="card" style={{ background: 'var(--bg-surface-alt)' }}>
        <h3 style={{ marginTop: 0 }}>
          <BilingualText
            en="Your Hardware Bench Log (Saved Locally)"
            vi="Nhật ký thực hành của bạn (Lưu cục bộ)"
            inline
          />
        </h3>
        <div style={{ marginBottom: 'var(--space-3)' }}>
          <label htmlFor={`lab-obs-${lessonId}`} style={{ fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>
            <BilingualText
              en="Observed waveform / terminal / current measurements"
              vi="Dạng sóng / log terminal / dòng điện thực tế đã đo"
              inline
            />
          </label>
          <textarea
            id={`lab-obs-${lessonId}`}
            className="textarea-field"
            value={observed}
            onChange={(e) => setObserved(e.target.value)}
            placeholder="Record exact clock speeds, voltage levels, logic analyzer capture paths, or terminal output..."
          />
        </div>

        <div style={{ marginBottom: 'var(--space-3)' }}>
          <label htmlFor={`lab-iss-${lessonId}`} style={{ fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>
            <BilingualText
              en="Anomalies, wiring fixes, or items to re-check"
              vi="Bất thường, sửa đấu dây hoặc điểm cần kiểm tra lại"
              inline
            />
          </label>
          <textarea
            id={`lab-iss-${lessonId}`}
            className="textarea-field"
            value={issues}
            onChange={(e) => setIssues(e.target.value)}
            placeholder="Note pull-up tweaks, jumper states, or compiler flags tested..."
          />
        </div>

        <div style={{ marginBottom: 'var(--space-3)', maxWidth: '16rem' }}>
          <label htmlFor={`lab-date-${lessonId}`} style={{ fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>
            <BilingualText en="Date verified" vi="Ngày kiểm chứng" inline />
          </label>
          <input
            id={`lab-date-${lessonId}`}
            type="date"
            className="input-field"
            value={verifiedDate}
            onChange={(e) => setVerifiedDate(e.target.value)}
          />
        </div>

        <div className="badge-row">
          <button type="submit" className="btn btn-primary">
            <BilingualText en="Save lab log" vi="Lưu nhật ký lab" inline />
          </button>
          {savedFlag && (
            <span className="badge badge-pass" role="status">
              ✓ <BilingualText en="Saved locally" vi="Đã lưu cục bộ" inline />
            </span>
          )}
          {savedNotes.updatedAt && (
            <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
              Last updated: {savedNotes.updatedAt.slice(0, 10)}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
