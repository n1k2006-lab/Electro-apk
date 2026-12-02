// js/modules/skillsChecklist.js
import { store } from '../store.js';
import { SKILLS_CATEGORIES, SKILLS_LIST } from '../data/skillsData.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class SkillsChecklistModule {
  constructor(container, notifyToast) {
    this.container = container;
    this.notifyToast = notifyToast;
    this.activeCategory = 'all';
    this.onlyUnchecked = false;
  }

  getOverallStats(state) {
    let totalSteps = 0;
    let completedSteps = 0;

    SKILLS_LIST.forEach((skill) => {
      skill.steps.forEach((step) => {
        totalSteps += 1;
        if (state.skillChecklist[step.id]) {
          completedSteps += 1;
        }
      });
    });

    const percent = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;
    return { totalSteps, completedSteps, percent };
  }

  render() {
    const state = store.getState();
    const stats = this.getOverallStats(state);

    const filteredSkills = SKILLS_LIST.filter((skill) => {
      if (this.activeCategory !== 'all' && skill.category !== this.activeCategory) {
        return false;
      }
      if (this.onlyUnchecked) {
        const allDone = skill.steps.every((s) => Boolean(state.skillChecklist[s.id]));
        if (allDone) return false;
      }
      return true;
    });

    this.container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">Оперативные и практические навыки</h2>
          <p class="section-desc">Пошаговые чек-листы безопасного выполнения переключений, наложения ПЗ и допуска бригад</p>
        </div>
        <div class="btn-group">
          <button type="button" id="btn-toggle-unchecked-skills" class="btn btn-secondary btn-sm">
            ${this.onlyUnchecked ? 'Показать все алгоритмы' : 'Только незавершённые'}
          </button>
          <button type="button" id="btn-reset-all-skills" class="btn btn-danger btn-sm">
            Сбросить все чек-листы
          </button>
        </div>
      </div>

      <div class="card mb-2">
        <div class="progress-meta">
          <span>Общая отработка алгоритмов: <strong>${stats.completedSteps} из ${stats.totalSteps}</strong> шагов</span>
          <span class="mono"><strong>${stats.percent}%</strong></span>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${stats.percent === 100 ? 'is-complete' : ''}" style="width: ${stats.percent}%"></div>
        </div>
      </div>

      <div class="filter-bar">
        ${SKILLS_CATEGORIES.map((cat) => `
          <button
            type="button"
            class="filter-pill ${this.activeCategory === cat.id ? 'is-active' : ''}"
            data-skill-cat="${cat.id}"
          >
            ${escapeHtml(cat.label)}
          </button>
        `).join('')}
      </div>

      ${filteredSkills.length === 0 ? `
        <div class="card">
          <p class="text-muted" style="margin:0">По выбранному фильтру нет незавершённых алгоритмов.</p>
        </div>
      ` : filteredSkills.map((skill) => this.renderSkillCard(skill, state)).join('')}
    `;

    this.bindEvents();
  }

  renderSkillCard(skill, state) {
    const total = skill.steps.length;
    const done = skill.steps.filter((s) => Boolean(state.skillChecklist[s.id])).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const isComplete = done === total && total > 0;
    const savedNote = state.skillNotes[skill.id] || '';

    return `
      <article class="card ${isComplete ? 'card-success' : 'card-warning'}">
        <div class="card-header">
          <div>
            <div class="btn-group mb-1">
              <span class="badge badge-blue">${escapeHtml(skill.voltageLevel)}</span>
              <span class="badge badge-amber">${escapeHtml(skill.standardRef)}</span>
              ${isComplete ? '<span class="badge badge-green">Алгоритм выполнен</span>' : ''}
            </div>
            <h3 class="card-title">${escapeHtml(skill.title)}</h3>
            <p class="section-desc">${escapeHtml(skill.summary)}</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-reset-skill="${skill.id}">
            Сброс
          </button>
        </div>

        <div class="mb-2">
          <div class="progress-meta">
            <span>Выполнено шагов: <strong>${done} / ${total}</strong></span>
            <span class="mono">${pct}%</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill ${isComplete ? 'is-complete' : ''}" style="width: ${pct}%"></div>
          </div>
        </div>

        <ul class="checklist">
          ${skill.steps.map((step, idx) => {
            const checked = Boolean(state.skillChecklist[step.id]);
            return `
              <li
                class="checklist-item ${step.critical ? 'is-critical' : ''} ${checked ? 'is-checked' : ''}"
                data-toggle-step="${step.id}"
                data-skill-id="${skill.id}"
                data-step-index="${idx}"
              >
                <input
                  type="checkbox"
                  class="checklist-checkbox"
                  ${checked ? 'checked' : ''}
                  aria-label="Шаг ${idx + 1}"
                >
                <div class="checklist-body">
                  <span class="checklist-text">
                    <strong>${idx + 1}.</strong> ${escapeHtml(step.text)}
                  </span>
                  ${step.note ? `<span class="checklist-note">⚠ ${escapeHtml(step.note)}</span>` : ''}
                </div>
              </li>
            `;
          }).join('')}
        </ul>

        <div class="mt-2">
          <label class="form-label" for="note-${skill.id}">Оперативная заметка по объекту / ячейкам:</label>
          <div style="display:flex; gap:8px; margin-top:6px;">
            <input
              type="text"
              id="note-${skill.id}"
              class="input"
              placeholder="Например: ПС-110/10 кВ, яч. № 14 ЛР-10, ПЗ-10 № 4..."
              value="${escapeHtml(savedNote)}"
            >
            <button type="button" class="btn btn-secondary btn-sm" data-save-note="${skill.id}">
              Сохранить
            </button>
          </div>
        </div>
      </article>
    `;
  }

  bindEvents() {
    this.container.querySelectorAll('[data-skill-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeCategory = btn.getAttribute('data-skill-cat');
        this.render();
      });
    });

    const toggleUncheckedBtn = this.container.querySelector('#btn-toggle-unchecked-skills');
    if (toggleUncheckedBtn) {
      toggleUncheckedBtn.addEventListener('click', () => {
        this.onlyUnchecked = !this.onlyUnchecked;
        this.render();
      });
    }

    const resetAllBtn = this.container.querySelector('#btn-reset-all-skills');
    if (resetAllBtn) {
      resetAllBtn.addEventListener('click', () => {
        store.resetSkillSteps();
        this.notifyToast('Все чек-листы навыков сброшены для новой смены', 'info');
        this.render();
      });
    }

    this.container.querySelectorAll('[data-reset-skill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const skillId = btn.getAttribute('data-reset-skill');
        const skill = SKILLS_LIST.find((s) => s.id === skillId);
        if (!skill) return;
        store.resetSkillSteps(skill.steps.map((s) => s.id));
        this.notifyToast('Чек-лист алгоритма сброшен', 'info');
        this.render();
      });
    });

    this.container.querySelectorAll('[data-toggle-step]').forEach((item) => {
      item.addEventListener('click', (e) => {
        if (e.target.tagName === 'INPUT') {
          e.preventDefault();
        }
        const stepId = item.getAttribute('data-toggle-step');
        const skillId = item.getAttribute('data-skill-id');
        const stepIdx = Number(item.getAttribute('data-step-index'));

        const stateBefore = store.getState();
        const wasChecked = Boolean(stateBefore.skillChecklist[stepId]);

        if (!wasChecked && stepIdx > 0) {
          const skill = SKILLS_LIST.find((s) => s.id === skillId);
          if (skill) {
            const skippedCritical = skill.steps
              .slice(0, stepIdx)
              .find((prev) => prev.critical && !stateBefore.skillChecklist[prev.id]);
            if (skippedCritical) {
              this.notifyToast('Внимание: нарушена последовательность — пропущен предыдущий критический шаг!', 'warning');
            }
          }
        }

        store.toggleSkillStep(stepId);
        this.render();
      });
    });

    this.container.querySelectorAll('[data-save-note]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const skillId = btn.getAttribute('data-save-note');
        const input = this.container.querySelector(`#note-${skillId}`);
        if (!input) return;
        store.setSkillNote(skillId, input.value);
        this.notifyToast('Оперативная заметка сохранена', 'success');
      });
    });
  }
}
