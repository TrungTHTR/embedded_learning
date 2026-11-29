import React from 'react';
import { BilingualText } from './BilingualText.jsx';

export function SourceTag({ docId, title, section, status = 'Verify', url = '' }) {
  const isCited = status === 'Cited';
  const badgeClass = isCited ? 'badge badge-pass' : 'badge badge-warn';
  const symbol = isCited ? '✓' : '?';
  const statusLabel = isCited ? 'Cited' : 'Verify';
  const label = `[${docId} - ${title}${section ? ` - ${section}` : ''}]`;

  return (
    <span className={badgeClass} title={label}>
      <span aria-hidden="true">{symbol}</span>
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer">
          {label}
        </a>
      ) : (
        <span>{label}</span>
      )}
      <span>· {statusLabel}</span>
    </span>
  );
}

export function SourcesSection({ sources = [], itemsToVerify = [] }) {
  return (
    <section className="section-block" aria-labelledby="sources-heading">
      <h2 id="sources-heading" className="section-heading">
        <span className="section-part-badge">13</span>
        <BilingualText
          en="Sources and Items to Verify"
          vi="Nguồn tham khảo và Danh sách cần kiểm chứng"
          inline
        />
      </h2>

      {sources.length > 0 ? (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Doc ID</th>
                <th>
                  <BilingualText en="Title & Section" vi="Tên tài liệu & Mục" inline />
                </th>
                <th>
                  <BilingualText en="Status" vi="Trạng thái" inline />
                </th>
                <th>
                  <BilingualText en="Official Landing Page" vi="Trang chủ chính thức" inline />
                </th>
              </tr>
            </thead>
            <tbody>
              {sources.map((src, idx) => (
                <tr key={`${src.docId}-${idx}`}>
                  <td>
                    <code>{src.docId}</code>
                  </td>
                  <td>
                    <strong>{src.title}</strong>
                    {src.section ? <div>{src.section}</div> : null}
                  </td>
                  <td>
                    <SourceTag
                      docId={src.docId}
                      title={src.title}
                      section={src.section}
                      status={src.status}
                    />
                  </td>
                  <td>
                    {src.url ? (
                      <a href={src.url} target="_blank" rel="noopener noreferrer">
                        {src.url}
                      </a>
                    ) : (
                      <span>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <BilingualText
          en="No primary hardware sources attached to this item yet."
          vi="Chưa có nguồn tài liệu phần cứng gốc nào được gắn cho mục này."
        />
      )}

      <div style={{ marginTop: 'var(--space-4)' }}>
        <h3>
          <BilingualText en="Items to Verify" vi="Danh sách cần kiểm chứng" inline />
        </h3>
        {itemsToVerify.length > 0 ? (
          <ul>
            {itemsToVerify.map((item, idx) => (
              <li key={idx} style={{ marginBottom: 'var(--space-2)' }}>
                <BilingualText en={item.en} vi={item.vi} />
              </li>
            ))}
          </ul>
        ) : (
          <BilingualText
            en="All numerical hardware claims should be checked against the official manufacturer documents listed above."
            vi="Mọi thông số phần cứng dạng số cần được đối chiếu lại với tài liệu chính thức của nhà sản xuất liệt kê ở trên."
          />
        )}
      </div>
    </section>
  );
}
