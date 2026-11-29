import React from 'react';
import { useApp } from '../context/AppContext.jsx';

export function BilingualText({
  en,
  vi,
  as = 'div',
  inline = false,
  className = '',
  enClassName = '',
  viClassName = '',
}) {
  const { langMode } = useApp();
  const showEn = langMode === 'en-vi' || langMode === 'en';
  const showVi = langMode === 'en-vi' || langMode === 'vi';

  if (inline) {
    return (
      <span className={className}>
        {showEn && <span lang="en">{en}</span>}
        {showEn && showVi && <span className="bilingual-inline-sep"> / </span>}
        {showVi && <span lang="vi">{vi}</span>}
      </span>
    );
  }

  const Wrapper = as;
  return (
    <Wrapper className={`bilingual-block ${className}`.trim()}>
      {showEn && (
        <span className={`bilingual-en ${enClassName}`.trim()} lang="en">
          {en}
        </span>
      )}
      {showVi && (
        <span className={`bilingual-vi ${viClassName}`.trim()} lang="vi">
          {vi}
        </span>
      )}
    </Wrapper>
  );
}
