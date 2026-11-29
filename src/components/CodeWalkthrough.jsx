import React, { useMemo, useState } from 'react';
import { BilingualText } from './BilingualText.jsx';

export function CodeWalkthrough({
  titleEn,
  titleVi,
  language = 'C11',
  toolchain = 'version not verified',
  level,
  code = '',
  annotations = [],
}) {
  const lines = useMemo(() => code.replace(/\r\n/g, '\n').split('\n'), [code]);

  const annotationByLine = useMemo(() => {
    const map = new Map();
    for (const ann of annotations) {
      const start = ann.line;
      const end = ann.endLine || ann.line;
      for (let ln = start; ln <= end; ln += 1) {
        map.set(ln, ann);
      }
    }
    return map;
  }, [annotations]);

  const firstAnnotated = annotations.length > 0 ? annotations[0].line : null;
  const [selectedLine, setSelectedLine] = useState(firstAnnotated);
  const [copied, setCopied] = useState(false);

  const activeAnnotation = selectedLine ? annotationByLine.get(selectedLine) : null;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="code-walkthrough">
      <div className="code-toolbar">
        <div>
          {(titleEn || titleVi) && (
            <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>
              <BilingualText en={titleEn || ''} vi={titleVi || ''} inline />
            </div>
          )}
          <div className="badge-row">
            <span className="badge badge-info">Lang: {language}</span>
            <span className="badge">Toolchain/SDK: {toolchain}</span>
            {level && <span className="badge badge-warn">Level: {level}</span>}
          </div>
        </div>
        <button type="button" className="btn btn-sm" onClick={handleCopy}>
          {copied ? (
            <BilingualText en="Copied" vi="Đã chép" inline />
          ) : (
            <BilingualText en="Copy code" vi="Chép mã" inline />
          )}
        </button>
      </div>

      <div className="code-grid">
        <div className="code-lines" role="region" aria-label="Code listing">
          {lines.map((text, idx) => {
            const lineNum = idx + 1;
            const ann = annotationByLine.get(lineNum);
            const isSelected = Boolean(
              activeAnnotation &&
                lineNum >= activeAnnotation.line &&
                lineNum <= (activeAnnotation.endLine || activeAnnotation.line)
            );

            if (ann) {
              return (
                <button
                  key={lineNum}
                  type="button"
                  className={`code-line-btn ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => setSelectedLine(lineNum)}
                  aria-pressed={isSelected}
                >
                  <span className="code-lineno">{lineNum}</span>
                  <span>{text || ' '}</span>
                </button>
              );
            }

            return (
              <div key={lineNum} className="code-line-static">
                <span className="code-lineno">{lineNum}</span>
                <span>{text || ' '}</span>
              </div>
            );
          })}
        </div>

        <div className="code-inspector" aria-live="polite">
          <div style={{ fontWeight: 700, marginBottom: 'var(--space-2)' }}>
            <BilingualText
              en="Line-by-line walkthrough"
              vi="Giải thích từng đoạn mã"
              inline
            />
          </div>
          {activeAnnotation ? (
            <div>
              <div className="badge badge-info" style={{ marginBottom: 'var(--space-2)' }}>
                Line{' '}
                {activeAnnotation.endLine && activeAnnotation.endLine !== activeAnnotation.line
                  ? `${activeAnnotation.line}–${activeAnnotation.endLine}`
                  : activeAnnotation.line}
              </div>
              <BilingualText en={activeAnnotation.en} vi={activeAnnotation.vi} />
            </div>
          ) : (
            <BilingualText
              en="Select any highlighted line in the code block to inspect why it is written that way."
              vi="Chọn một dòng có thể bấm trong khối mã để xem giải thích chi tiết."
            />
          )}
        </div>
      </div>
    </div>
  );
}
