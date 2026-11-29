import React, { useId, useState } from 'react';
import { BilingualText } from './BilingualText.jsx';

const TARGET_LABELS = {
  host: { en: 'Host (PC)', vi: 'Host (PC)' },
  stm32f446re: { en: 'STM32F446RE', vi: 'STM32F446RE' },
  esp32s3: { en: 'ESP32-S3', vi: 'ESP32-S3' },
};

export function TargetTabs({ targets = [] }) {
  const baseId = useId();
  const [activeKey, setActiveKey] = useState(targets[0]?.target || '');

  if (!targets.length) {
    return (
      <BilingualText
        en="This concept is platform-independent; no target-specific tabs apply here."
        vi="Khái niệm này độc lập nền tảng; không có tab riêng cho từng đích ở phần này."
      />
    );
  }

  const activeTab = targets.find((t) => t.target === activeKey) || targets[0];

  const handleKeyDown = (e, idx) => {
    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % targets.length;
    if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + targets.length) % targets.length;
    if (e.key === 'Home') nextIdx = 0;
    if (e.key === 'End') nextIdx = targets.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      setActiveKey(targets[nextIdx].target);
      const btn = document.getElementById(`${baseId}-tab-${targets[nextIdx].target}`);
      if (btn) btn.focus();
    }
  };

  return (
    <div className="target-tabs">
      <div className="tablist" role="tablist" aria-label="Target platforms">
        {targets.map((tab, idx) => {
          const isSelected = tab.target === activeTab.target;
          const label = TARGET_LABELS[tab.target] || { en: tab.target, vi: tab.target };
          return (
            <button
              key={tab.target}
              id={`${baseId}-tab-${tab.target}`}
              role="tab"
              type="button"
              className="tab-btn"
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${tab.target}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setActiveKey(tab.target)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
            >
              {label.en}
              {!tab.supported ? ' (N/A)' : ''}
              {tab.hasWorkaround ? ' [Workaround]' : ''}
            </button>
          );
        })}
      </div>

      <div
        id={`${baseId}-panel-${activeTab.target}`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${activeTab.target}`}
        className="tabpanel"
      >
        <div className="badge-row" style={{ marginBottom: 'var(--space-3)' }}>
          {activeTab.board && <span className="badge badge-info">Board: {activeTab.board}</span>}
          {activeTab.level && <span className="badge">Level: {activeTab.level}</span>}
          {activeTab.sdk && <span className="badge">Toolchain/SDK: {activeTab.sdk}</span>}
          {activeTab.hasWorkaround && (
            <span className="badge badge-warn">
              <span aria-hidden="true">⚠</span>
              <BilingualText en="WORKAROUND" vi="GIẢI PHÁP THAY THẾ (WORKAROUND)" inline />
            </span>
          )}
        </div>

        {activeTab.supported === false ? (
          <div className="callout callout-warning">
            <div className="callout-header">
              <span aria-hidden="true">▲</span>
              <BilingualText
                en="Feature not present on this target"
                vi="Nền tảng này không có tính năng đó"
                inline
              />
            </div>
            <BilingualText en={activeTab.en} vi={activeTab.vi} />
          </div>
        ) : (
          <>
            <BilingualText en={activeTab.en} vi={activeTab.vi} />
            {activeTab.content}
          </>
        )}
      </div>
    </div>
  );
}
