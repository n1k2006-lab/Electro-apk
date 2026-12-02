// js/store.js
const STORAGE_KEY = 'electro_pro_state_v1';

const DEFAULT_STATE = {
  version: 1,
  activeView: 'dashboard',
  examChecklist: {},
  examQuizHistory: {},
  examHideAnswers: false,
  customTickets: [],
  skillChecklist: {},
  skillNotes: {},
  calcHistory: [],
  shiftMetadata: {
    operatorName: '',
    substation: '',
    lastUpdated: null
  }
};

function cloneData(data) {
  return JSON.parse(JSON.stringify(data));
}

function mergeWithDefaults(parsed) {
  const base = cloneData(DEFAULT_STATE);
  if (!parsed || typeof parsed !== 'object') {
    return base;
  }

  return {
    version: 1,
    activeView: typeof parsed.activeView === 'string' ? parsed.activeView : base.activeView,
    examChecklist: parsed.examChecklist && typeof parsed.examChecklist === 'object' ? { ...parsed.examChecklist } : {},
    examQuizHistory: parsed.examQuizHistory && typeof parsed.examQuizHistory === 'object' ? { ...parsed.examQuizHistory } : {},
    examHideAnswers: Boolean(parsed.examHideAnswers),
    customTickets: Array.isArray(parsed.customTickets) ? parsed.customTickets : [],
    skillChecklist: parsed.skillChecklist && typeof parsed.skillChecklist === 'object' ? { ...parsed.skillChecklist } : {},
    skillNotes: parsed.skillNotes && typeof parsed.skillNotes === 'object' ? { ...parsed.skillNotes } : {},
    calcHistory: Array.isArray(parsed.calcHistory) ? parsed.calcHistory.slice(0, 15) : [],
    shiftMetadata: {
      operatorName: parsed.shiftMetadata && typeof parsed.shiftMetadata.operatorName === 'string'
        ? parsed.shiftMetadata.operatorName
        : '',
      substation: parsed.shiftMetadata && typeof parsed.shiftMetadata.substation === 'string'
        ? parsed.shiftMetadata.substation
        : '',
      lastUpdated: parsed.shiftMetadata && parsed.shiftMetadata.lastUpdated
        ? parsed.shiftMetadata.lastUpdated
        : null
    }
  };
}

class AppStore {
  constructor() {
    this.listeners = new Set();
    this.state = this.loadFromStorage();
  }

  loadFromStorage() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return cloneData(DEFAULT_STATE);
      }
      const parsed = JSON.parse(raw);
      return mergeWithDefaults(parsed);
    } catch (error) {
      console.warn('[Store] Не удалось прочитать localStorage, используется состояние по умолчанию:', error);
      return cloneData(DEFAULT_STATE);
    }
  }

  saveToStorage() {
    try {
      this.state.shiftMetadata.lastUpdated = new Date().toISOString();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (error) {
      console.error('[Store] Ошибка сохранения в localStorage:', error);
    }
  }

  getState() {
    return cloneData(this.state);
  }

  subscribe(listener) {
    if (typeof listener !== 'function') {
      return () => {};
    }
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  notify(changeType = 'update') {
    this.saveToStorage();
    const snapshot = this.getState();
    this.listeners.forEach((listener) => {
      try {
        listener(snapshot, changeType);
      } catch (err) {
        console.error('[Store] Ошибка в подписчике:', err);
      }
    });
  }

  setActiveView(viewName) {
    const allowedViews = ['dashboard', 'exam', 'skills', 'params'];
    if (!allowedViews.includes(viewName)) {
      return;
    }
    this.state.activeView = viewName;
    this.notify('view');
  }

  toggleExamPoint(pointId) {
    if (!pointId) return false;
    const nextValue = !this.state.examChecklist[pointId];
    if (nextValue) {
      this.state.examChecklist[pointId] = true;
    } else {
      delete this.state.examChecklist[pointId];
    }
    this.notify('examChecklist');
    return nextValue;
  }

  setExamPointsBulk(pointIds, checked) {
    if (!Array.isArray(pointIds)) return;
    pointIds.forEach((id) => {
      if (checked) {
        this.state.examChecklist[id] = true;
      } else {
        delete this.state.examChecklist[id];
      }
    });
    this.notify('examChecklist');
  }

  recordQuizAnswer(questionId, selectedIndex, isCorrect) {
    if (!questionId) return;
    this.state.examQuizHistory[questionId] = {
      selectedIndex,
      isCorrect: Boolean(isCorrect),
      timestamp: Date.now()
    };
    this.notify('examQuiz');
  }

  resetExamProgress(pointIds = [], questionIds = []) {
    if (pointIds.length === 0 && questionIds.length === 0) {
      this.state.examChecklist = {};
      this.state.examQuizHistory = {};
    } else {
      pointIds.forEach((id) => delete this.state.examChecklist[id]);
      questionIds.forEach((id) => delete this.state.examQuizHistory[id]);
    }
    this.notify('examReset');
  }

  setExamHideAnswers(hidden) {
    this.state.examHideAnswers = Boolean(hidden);
    this.notify('examSettings');
  }

  addCustomTicket(ticket) {
    if (!ticket || !ticket.title || !Array.isArray(ticket.questions) || ticket.questions.length === 0) {
      throw new Error('Некорректная структура билета');
    }
    this.state.customTickets.push(cloneData(ticket));
    this.notify('customTickets');
  }

  deleteCustomTicket(ticketId) {
    const target = this.state.customTickets.find((t) => t.id === ticketId);
    if (!target) return;

    target.questions.forEach((q) => {
      if (Array.isArray(q.checklist)) {
        q.checklist.forEach((item) => delete this.state.examChecklist[item.id]);
      }
      if (Array.isArray(q.quizzes)) {
        q.quizzes.forEach((qz) => delete this.state.examQuizHistory[qz.id]);
      }
    });

    this.state.customTickets = this.state.customTickets.filter((t) => t.id !== ticketId);
    this.notify('customTickets');
  }

  toggleSkillStep(stepId) {
    if (!stepId) return false;
    const nextValue = !this.state.skillChecklist[stepId];
    if (nextValue) {
      this.state.skillChecklist[stepId] = true;
    } else {
      delete this.state.skillChecklist[stepId];
    }
    this.notify('skillChecklist');
    return nextValue;
  }

  resetSkillSteps(stepIds = []) {
    if (!Array.isArray(stepIds) || stepIds.length === 0) {
      this.state.skillChecklist = {};
    } else {
      stepIds.forEach((id) => delete this.state.skillChecklist[id]);
    }
    this.notify('skillReset');
  }

  setSkillNote(skillId, noteText) {
    if (!skillId) return;
    const trimmed = String(noteText || '').trim();
    if (trimmed) {
      this.state.skillNotes[skillId] = trimmed;
    } else {
      delete this.state.skillNotes[skillId];
    }
    this.notify('skillNotes');
  }

  addCalcHistory(entry) {
    if (!entry) return;
    const record = {
      id: `calc_${Date.now()}`,
      createdAt: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
      ...entry
    };
    this.state.calcHistory = [record, ...this.state.calcHistory].slice(0, 12);
    this.notify('calcHistory');
  }

  clearCalcHistory() {
    this.state.calcHistory = [];
    this.notify('calcHistory');
  }

  updateShiftMetadata(patch) {
    if (!patch || typeof patch !== 'object') return;
    this.state.shiftMetadata = {
      ...this.state.shiftMetadata,
      ...patch
    };
    this.notify('shiftMetadata');
  }

  exportJSON() {
    const payload = {
      app: 'ElectroPro',
      exportedAt: new Date().toISOString(),
      data: this.getState()
    };
    return JSON.stringify(payload, null, 2);
  }

  importJSON(rawString) {
    let parsed;
    try {
      parsed = JSON.parse(rawString);
    } catch (error) {
      throw new Error('Файл не является корректным JSON');
    }

    const candidate = parsed && parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
    if (!candidate || typeof candidate !== 'object' || typeof candidate.version !== 'number') {
      throw new Error('Неверный формат резервной копии ElectroPro');
    }

    this.state = mergeWithDefaults(candidate);
    this.notify('import');
    return this.getState();
  }
}

export const store = new AppStore();
