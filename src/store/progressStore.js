export const STORAGE_KEY = 'efw_roadmap_progress_v1';
export const SCHEMA_VERSION = 1;

let memoryFallback = null;

export function createInitialProgress() {
  return {
    schemaVersion: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    langMode: 'en-vi',
    themeMode: 'system',
    startDate: '',
    lastVisited: null,
    lessons: {},
    gates: {},
    predictions: {},
  };
}

export function isLocalStorageAvailable() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    const probeKey = `${STORAGE_KEY}__probe`;
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

export function validateAndNormalizeProgress(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Progress payload must be a JSON object.');
  }
  if (raw.schemaVersion !== undefined && raw.schemaVersion !== SCHEMA_VERSION) {
    throw new Error(`Unsupported schemaVersion: ${String(raw.schemaVersion)}`);
  }

  const base = createInitialProgress();
  const langMode =
    raw.langMode === 'en' || raw.langMode === 'vi' || raw.langMode === 'en-vi'
      ? raw.langMode
      : base.langMode;
  const themeMode =
    raw.themeMode === 'light' || raw.themeMode === 'dark' || raw.themeMode === 'system'
      ? raw.themeMode
      : base.themeMode;
  const startDate =
    typeof raw.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.startDate)
      ? raw.startDate
      : '';
  const lastVisited =
    raw.lastVisited &&
    typeof raw.lastVisited === 'object' &&
    typeof raw.lastVisited.id === 'string' &&
    typeof raw.lastVisited.path === 'string'
      ? {
          id: raw.lastVisited.id,
          path: raw.lastVisited.path,
          timestamp:
            typeof raw.lastVisited.timestamp === 'string'
              ? raw.lastVisited.timestamp
              : new Date().toISOString(),
        }
      : null;

  const lessons = {};
  if (raw.lessons && typeof raw.lessons === 'object' && !Array.isArray(raw.lessons)) {
    for (const [id, entry] of Object.entries(raw.lessons)) {
      if (!entry || typeof entry !== 'object') continue;
      const attempts = Array.isArray(entry.quizAttempts) ? entry.quizAttempts : [];
      const labNotes =
        entry.labNotes && typeof entry.labNotes === 'object'
          ? {
              observed: typeof entry.labNotes.observed === 'string' ? entry.labNotes.observed : '',
              issues: typeof entry.labNotes.issues === 'string' ? entry.labNotes.issues : '',
              verifiedDate:
                typeof entry.labNotes.verifiedDate === 'string' ? entry.labNotes.verifiedDate : '',
              updatedAt:
                typeof entry.labNotes.updatedAt === 'string' ? entry.labNotes.updatedAt : null,
            }
          : { observed: '', issues: '', verifiedDate: '', updatedAt: null };
      lessons[id] = {
        completed: Boolean(entry.completed) && attempts.length > 0,
        completedAt: typeof entry.completedAt === 'string' ? entry.completedAt : null,
        bestScore: typeof entry.bestScore === 'number' ? entry.bestScore : null,
        quizAttempts: attempts,
        labNotes,
      };
    }
  }

  const gates = {};
  if (raw.gates && typeof raw.gates === 'object' && !Array.isArray(raw.gates)) {
    for (const [id, entry] of Object.entries(raw.gates)) {
      if (!entry || typeof entry !== 'object') continue;
      const checklist = {};
      if (entry.checklist && typeof entry.checklist === 'object') {
        for (const [idx, item] of Object.entries(entry.checklist)) {
          if (!item || typeof item !== 'object') continue;
          const state =
            item.state === 'pass' || item.state === 'not_yet' || item.state === 'unknown'
              ? item.state
              : 'unknown';
          checklist[idx] = {
            state,
            notes: typeof item.notes === 'string' ? item.notes : '',
          };
        }
      }
      const selfReview = {};
      if (entry.selfReview && typeof entry.selfReview === 'object') {
        for (const [idx, val] of Object.entries(entry.selfReview)) {
          selfReview[idx] = Boolean(val);
        }
      }
      const status =
        entry.status === 'passed' || entry.status === 'not_yet' || entry.status === 'not_started'
          ? entry.status
          : 'not_started';
      gates[id] = {
        status,
        attempts: typeof entry.attempts === 'number' && entry.attempts >= 0 ? entry.attempts : 0,
        lastEvaluatedAt:
          typeof entry.lastEvaluatedAt === 'string' ? entry.lastEvaluatedAt : null,
        checklist,
        selfReview,
        hintsRevealed:
          typeof entry.hintsRevealed === 'number' && entry.hintsRevealed >= 0
            ? entry.hintsRevealed
            : 0,
      };
    }
  }

  const predictions = {};
  if (raw.predictions && typeof raw.predictions === 'object' && !Array.isArray(raw.predictions)) {
    for (const [id, entry] of Object.entries(raw.predictions)) {
      if (!entry || typeof entry !== 'object') continue;
      predictions[id] = {
        committed: Boolean(entry.committed),
        answer: typeof entry.answer === 'string' ? entry.answer : '',
        timestamp:
          typeof entry.timestamp === 'string' ? entry.timestamp : new Date().toISOString(),
      };
    }
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    langMode,
    themeMode,
    startDate,
    lastVisited,
    lessons,
    gates,
    predictions,
  };
}

export function loadProgress() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const rawText = window.localStorage.getItem(STORAGE_KEY);
      if (rawText) {
        const parsed = JSON.parse(rawText);
        const normalized = validateAndNormalizeProgress(parsed);
        memoryFallback = normalized;
        return normalized;
      }
    }
  } catch {
    if (memoryFallback) {
      return memoryFallback;
    }
  }
  const initial = memoryFallback || createInitialProgress();
  memoryFallback = initial;
  return initial;
}

export function saveProgress(nextState) {
  const stamped = {
    ...nextState,
    schemaVersion: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
  };
  memoryFallback = stamped;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stamped));
    }
  } catch {
    // Storage unavailable (private mode or quota limit); keep in-memory copy.
  }
  return stamped;
}

export function clearStoredProgress() {
  const fresh = createInitialProgress();
  memoryFallback = fresh;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage removal failures when storage is blocked.
  }
  return fresh;
}

export function applyQuizAttempt(progress, lessonId, { score, total, answers }) {
  const prevLesson = progress.lessons[lessonId] || {
    completed: false,
    completedAt: null,
    bestScore: null,
    quizAttempts: [],
    labNotes: { observed: '', issues: '', verifiedDate: '', updatedAt: null },
  };
  const now = new Date().toISOString();
  const nextAttempts = [
    ...prevLesson.quizAttempts,
    {
      timestamp: now,
      score,
      total,
      answers,
    },
  ];
  const prevBest = typeof prevLesson.bestScore === 'number' ? prevLesson.bestScore : -1;
  return {
    ...progress,
    lessons: {
      ...progress.lessons,
      [lessonId]: {
        ...prevLesson,
        completed: true,
        completedAt: prevLesson.completedAt || now,
        bestScore: Math.max(prevBest, score),
        quizAttempts: nextAttempts,
      },
    },
  };
}

export function applyGateEvaluation(progress, gateId, totalCriteriaCount) {
  const prevGate = progress.gates[gateId] || {
    status: 'not_started',
    attempts: 0,
    lastEvaluatedAt: null,
    checklist: {},
    selfReview: {},
    hintsRevealed: 0,
  };
  let allPassed = totalCriteriaCount > 0;
  for (let i = 0; i < totalCriteriaCount; i += 1) {
    const item = prevGate.checklist[String(i)];
    if (!item || item.state !== 'pass') {
      allPassed = false;
      break;
    }
  }
  const now = new Date().toISOString();
  return {
    ...progress,
    gates: {
      ...progress.gates,
      [gateId]: {
        ...prevGate,
        status: allPassed ? 'passed' : 'not_yet',
        attempts: prevGate.attempts + 1,
        lastEvaluatedAt: now,
      },
    },
  };
}
