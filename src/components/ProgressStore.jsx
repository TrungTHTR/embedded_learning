import React, { useRef, useState } from 'react';
import { BilingualText } from './BilingualText.jsx';
import { useApp } from '../context/AppContext.jsx';

export function ProgressStore({ compact = false }) {
  const {
    storageAvailable,
    exportProgressJson,
    importProgressJson,
    resetAllProgress,
  } = useApp();

  const fileInputRef = useRef(null);
  const [feedback, setFeedback] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExport = () => {
    try {
      const jsonText = exportProgressJson();
      const blob = new Blob([jsonText], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `embedded-roadmap-progress-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setFeedback({
        type: 'pass',
        en: 'Exported progress JSON file.',
        vi: 'Đã xuất tệp JSON tiến độ.',
      });
    } catch (err) {
      setFeedback({
        type: 'danger',
        en: `Export failed: ${err.message}`,
        vi: `Xuất tệp thất bại: ${err.message}`,
      });
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importProgressJson(text);
      setFeedback({
        type: 'pass',
        en: 'Imported and validated progress JSON.',
        vi: 'Đã nhập và kiểm tra hợp lệ tệp tiến độ JSON.',
      });
    } catch (err) {
      setFeedback({
        type: 'danger',
        en: `Invalid progress JSON: ${err.message}`,
        vi: `Tệp tiến độ JSON không hợp lệ: ${err.message}`,
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmReset = () => {
    resetAllProgress();
    setConfirmReset(false);
    setFeedback({
      type: 'warn',
      en: 'All local progress has been reset.',
      vi: 'Toàn bộ tiến độ cục bộ đã được đặt lại.',
    });
  };

  return (
    <div className={compact ? '' : 'card'}>
      {!compact && (
        <h3 style={{ marginTop: 0 }}>
          <BilingualText
            en="Progress Backup & Storage (Local Only)"
            vi="Sao lưu & Lưu trữ Tiến độ (Chỉ lưu cục bộ)"
            inline
          />
        </h3>
      )}

      {!storageAvailable && (
        <div className="callout callout-warning">
          <BilingualText
            en="Browser localStorage is blocked or unavailable. Changes stay in memory during this session; export JSON before closing the tab."
            vi="Trình duyệt đang chặn hoặc không hỗ trợ localStorage. Thay đổi chỉ giữ trong bộ nhớ phiên hiện tại; hãy xuất JSON trước khi đóng thẻ."
          />
        </div>
      )}

      <div className="badge-row">
        <button type="button" className="btn btn-primary btn-sm" onClick={handleExport}>
          <BilingualText en="Export progress (JSON)" vi="Xuất tiến độ (JSON)" inline />
        </button>

        <button
          type="button"
          className="btn btn-sm"
          onClick={() => fileInputRef.current?.click()}
        >
          <BilingualText en="Import progress (JSON)" vi="Nhập tiến độ (JSON)" inline />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          onChange={handleImportFile}
          aria-label="Import progress JSON file"
        />

        {!confirmReset ? (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => setConfirmReset(true)}
          >
            <BilingualText en="Reset" vi="Đặt lại" inline />
          </button>
        ) : (
          <div className="badge-row">
            <button type="button" className="btn btn-danger btn-sm" onClick={handleConfirmReset}>
              <BilingualText en="Confirm reset" vi="Xác nhận đặt lại" inline />
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setConfirmReset(false)}
            >
              <BilingualText en="Cancel" vi="Hủy" inline />
            </button>
          </div>
        )}
      </div>

      {feedback && (
        <div style={{ marginTop: 'var(--space-2)' }} role="status">
          <span className={`badge badge-${feedback.type}`}>
            <BilingualText en={feedback.en} vi={feedback.vi} inline />
          </span>
        </div>
      )}
    </div>
  );
}
