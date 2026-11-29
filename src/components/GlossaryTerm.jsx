import React, { useEffect, useId, useRef, useState } from 'react';
import { BilingualText } from './BilingualText.jsx';

export function GlossaryTerm({ term, enDef, viDef, children }) {
  const [open, setOpen] = useState(false);
  const popoverId = useId();
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const handleClickOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  return (
    <span
      ref={wrapRef}
      className="glossary-wrap"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className="glossary-trigger"
        aria-expanded={open}
        aria-describedby={open ? popoverId : undefined}
        onClick={() => setOpen((v) => !v)}
      >
        {children || term}
      </button>
      {open && (
        <span id={popoverId} role="tooltip" className="glossary-popover">
          <strong style={{ display: 'block', marginBottom: '0.25rem' }}>{term}</strong>
          <BilingualText en={enDef} vi={viDef} />
        </span>
      )}
    </span>
  );
}

export function KeyTermsList({ terms = [] }) {
  if (!terms.length) return null;
  return (
    <div className="data-table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>
              <BilingualText en="Term" vi="Thuật ngữ" inline />
            </th>
            <th>
              <BilingualText en="Definition" vi="Định nghĩa" inline />
            </th>
          </tr>
        </thead>
        <tbody>
          {terms.map((item) => (
            <tr key={item.term}>
              <td>
                <strong>{item.term}</strong>
              </td>
              <td>
                <BilingualText en={item.en} vi={item.vi} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
