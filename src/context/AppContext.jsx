import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  applyGateEvaluation,
  applyQuizAttempt,
  clearStoredProgress,
  isLocalStorageAvailable,
  loadProgress,
  saveProgress,
  validateAndNormalizeProgress,
} from '../store/progressStore.js';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [progress, setProgress] = useState(() => loadProgress());
  const [storageAvailable, setStorageAvailable] = useState(() => isLocalStorageAvailable());

  const commitProgress = useCallback((updater) => {
    setProgress((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      return saveProgress(next);
    });
    setStorageAvailable(isLocalStorageAvailable());
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (progress.themeMode === 'light' || progress.themeMode === 'dark') {
      root.dataset.theme = progress.themeMode;
    } else {
      delete root.dataset.theme;
    }
    root.lang = progress.langMode === 'vi' ? 'vi' : 'en';
  }, [progress.themeMode, progress.langMode]);

  const setLangMode = useCallback(
    (langMode) => {
      commitProgress((prev) => ({ ...prev, langMode }));
    },
    [commitProgress]
  );

  const setThemeMode = useCallback(
    (themeMode) => {
      commitProgress((prev) => ({ ...prev, themeMode }));
    },
    [commitProgress]
  );

  const setStartDate = useCallback(
    (startDate) => {
      commitProgress((prev) => ({ ...prev, startDate }));
    },
    [commitProgress]
  );

  const setLastVisited = useCallback(
    (id, path) => {
      commitProgress((prev) => {
        if (prev.lastVisited && prev.lastVisited.id === id && prev.lastVisited.path === path) {
          return prev;
        }
        return {
          ...prev,
          lastVisited: { id, path, timestamp: new Date().toISOString() },
        };
      });
    },
    [commitProgress]
  );

  const savePrediction = useCallback(
    (predictId, answer) => {
      commitProgress((prev) => ({
        ...prev,
        predictions: {
          ...prev.predictions,
          [predictId]: {
            committed: true,
            answer,
            timestamp: new Date().toISOString(),
          },
        },
      }));
    },
    [commitProgress]
  );

  const resetPrediction = useCallback(
    (predictId) => {
      commitProgress((prev) => {
        const nextPredictions = { ...prev.predictions };
        delete nextPredictions[predictId];
        return { ...prev, predictions: nextPredictions };
      });
    },
    [commitProgress]
  );

  const saveLabNotes = useCallback(
    (lessonId, labNotes) => {
      commitProgress((prev) => {
        const existing = prev.lessons[lessonId] || {
          completed: false,
          completedAt: null,
          bestScore: null,
          quizAttempts: [],
          labNotes: { observed: '', issues: '', verifiedDate: '', updatedAt: null },
        };
        return {
          ...prev,
          lessons: {
            ...prev.lessons,
            [lessonId]: {
              ...existing,
              labNotes: {
                ...existing.labNotes,
                ...labNotes,
                updatedAt: new Date().toISOString(),
              },
            },
          },
        };
      });
    },
    [commitProgress]
  );

  const recordQuizAttempt = useCallback(
    (lessonId, attempt) => {
      commitProgress((prev) => applyQuizAttempt(prev, lessonId, attempt));
    },
    [commitProgress]
  );

  const updateGateCriterion = useCallback(
    (gateId, index, patch) => {
      commitProgress((prev) => {
        const existing = prev.gates[gateId] || {
          status: 'not_started',
          attempts: 0,
          lastEvaluatedAt: null,
          checklist: {},
          selfReview: {},
          hintsRevealed: 0,
        };
        const key = String(index);
        const prevItem = existing.checklist[key] || { state: 'unknown', notes: '' };
        const nextItem = { ...prevItem, ...patch };
        const nextStatus =
          existing.status === 'passed' && nextItem.state !== 'pass' ? 'not_yet' : existing.status;

        return {
          ...prev,
          gates: {
            ...prev.gates,
            [gateId]: {
              ...existing,
              status: nextStatus,
              checklist: {
                ...existing.checklist,
                [key]: nextItem,
              },
            },
          },
        };
      });
    },
    [commitProgress]
  );

  const toggleGateSelfReview = useCallback(
    (gateId, index, checked) => {
      commitProgress((prev) => {
        const existing = prev.gates[gateId] || {
          status: 'not_started',
          attempts: 0,
          lastEvaluatedAt: null,
          checklist: {},
          selfReview: {},
          hintsRevealed: 0,
        };
        return {
          ...prev,
          gates: {
            ...prev.gates,
            [gateId]: {
              ...existing,
              selfReview: {
                ...existing.selfReview,
                [String(index)]: Boolean(checked),
              },
            },
          },
        };
      });
    },
    [commitProgress]
  );

  const revealNextGateHint = useCallback(
    (gateId, maxHints) => {
      commitProgress((prev) => {
        const existing = prev.gates[gateId] || {
          status: 'not_started',
          attempts: 0,
          lastEvaluatedAt: null,
          checklist: {},
          selfReview: {},
          hintsRevealed: 0,
        };
        const nextCount = Math.min(maxHints, (existing.hintsRevealed || 0) + 1);
        return {
          ...prev,
          gates: {
            ...prev.gates,
            [gateId]: {
              ...existing,
              hintsRevealed: nextCount,
            },
          },
        };
      });
    },
    [commitProgress]
  );

  const evaluateGate = useCallback(
    (gateId, totalCriteriaCount) => {
      commitProgress((prev) => applyGateEvaluation(prev, gateId, totalCriteriaCount));
    },
    [commitProgress]
  );

  const exportProgressJson = useCallback(() => JSON.stringify(progress, null, 2), [progress]);

  const importProgressJson = useCallback(
    (jsonText) => {
      const parsed = JSON.parse(jsonText);
      const normalized = validateAndNormalizeProgress(parsed);
      const saved = saveProgress(normalized);
      setProgress(saved);
      setStorageAvailable(isLocalStorageAvailable());
      return saved;
    },
    []
  );

  const resetAllProgress = useCallback(() => {
    const fresh = clearStoredProgress();
    setProgress(fresh);
    setStorageAvailable(isLocalStorageAvailable());
  }, []);

  const value = useMemo(
    () => ({
      progress,
      storageAvailable,
      langMode: progress.langMode,
      themeMode: progress.themeMode,
      setLangMode,
      setThemeMode,
      setStartDate,
      setLastVisited,
      savePrediction,
      resetPrediction,
      saveLabNotes,
      recordQuizAttempt,
      updateGateCriterion,
      toggleGateSelfReview,
      revealNextGateHint,
      evaluateGate,
      exportProgressJson,
      importProgressJson,
      resetAllProgress,
    }),
    [
      progress,
      storageAvailable,
      setLangMode,
      setThemeMode,
      setStartDate,
      setLastVisited,
      savePrediction,
      resetPrediction,
      saveLabNotes,
      recordQuizAttempt,
      updateGateCriterion,
      toggleGateSelfReview,
      revealNextGateHint,
      evaluateGate,
      exportProgressJson,
      importProgressJson,
      resetAllProgress,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider.');
  }
  return ctx;
}
