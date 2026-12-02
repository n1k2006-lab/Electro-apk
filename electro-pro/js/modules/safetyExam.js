// js/modules/safetyExam.js
import { store } from '../store.js';
import { DEFAULT_TICKETS } from '../data/safetyTicket7Data.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class SafetyExamModule {
  constructor(container, notifyToast) {
    this.container = container;
    this.notifyToast = notifyToast;
    this.activeTicketId = 'ticket-7';
    this.mode = 'study'; // 'study' | 'quiz' | 'create'
    this.expandedQuestions = new Set(['t7-q1', 't7-q2', 't7-q3', 't7-q4', 't7-q5']);
    this.revealedIndividual = new Set();
  }

  getAllTickets(state) {
    return [...DEFAULT_TICKETS, ...(state.customTickets || [])];
  }

  getTicketStats(ticket, state) {
    let totalPoints = 0;
    let checkedPoints = 0;
    let totalQuizzes = 0;
    let correctQuizzes = 0;

    ticket.questions.forEach((q) => {
      if (Array.isArray(q.checklist)) {
        q.checklist.forEach((item) => {
          totalPoints += 1;
          if (state.examChecklist[item.id]) {
            checkedPoints += 1;
          }
        });
      }
      if (Array.isArray(q.quizzes)) {
        q.quizzes.forEach((qz) => {
          totalQuizzes += 1;
          const record = state.examQuizHistory[qz.id];
          if (record && record.isCorrect) {
            correctQuizzes += 1;
          }
        });
      }
    });

    const checklistPercent = totalPoints > 0 ? Math.round((checkedPoints / totalPoints) * 100) : 0;
    return {
      totalPoints,
      checkedPoints,
      checklistPercent,
      totalQuizzes,
      correctQuizzes
    };
  }

  render() {
    const state = store.getState();
    const tickets = this.getAllTickets(state);
    let activeTicket = tickets.find((t) => t.id === this.activeTicketId);
    if (!activeTicket) {
      activeTicket = tickets[0];
      this.activeTicketId = activeTicket.id;
    }

    const stats = this.getTicketStats(activeTicket, state);
    const isCustom = !DEFAULT_TICKETS.some((t) => t.id === activeTicket.id);

    this.container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">Экзамен по охране труда (ОТ и ПБ)</h2>
          <p class="section-desc">Конспект, чек-лист ключевых тезисов для устного ответа и проверочные тесты</p>
        </div>
        <div class="btn-group">
          <button type="button" id="btn-mode-create" class="btn btn-secondary btn-sm">
            + Добавить билет
          </button>
        </div>
      </div>

      <div class="filter-bar">
        ${tickets.map((t) => `
          <button
            type="button"
            class="filter-pill ${t.id === activeTicket.id && this.mode !== 'create' ? 'is-active' : ''}"
            data-select-ticket="${t.id}"
          >
            Билет № ${escapeHtml(String(t.number))}
          </button>
        `).join('')}
      </div>

      ${this.mode === 'create' ? this.renderCreateTicketForm() : `
        <div class="card mb-2">
          <div class="card-header">
            <div>
              <div class="btn-group mb-1">
                <span class="badge badge-amber">Билет № ${escapeHtml(String(activeTicket.number))}</span>
                <span class="badge badge-blue">${activeTicket.questions.length} вопросов</span>
                <span class="badge ${stats.checklistPercent === 100 ? 'badge-green' : 'badge-amber'}">
                  Тезисы: ${stats.checkedPoints}/${stats.totalPoints} (${stats.checklistPercent}%)
                </span>
                ${stats.totalQuizzes > 0 ? `
                  <span class="badge badge-green">Тест: ${stats.correctQuizzes}/${stats.totalQuizzes}</span>
                ` : ''}
              </div>
              <h3 class="card-title">${escapeHtml(activeTicket.title)}</h3>
              <p class="section-desc">${escapeHtml(activeTicket.description || '')}</p>
            </div>
            ${isCustom ? `
              <button type="button" class="btn btn-danger btn-sm" data-delete-ticket="${activeTicket.id}">
                Удалить билет
              </button>
            ` : ''}
          </div>

          <div class="mb-2">
            <div class="progress-meta">
              <span>Готовность по чек-листу экзаменационных тезисов</span>
              <span class="mono"><strong>${stats.checklistPercent}%</strong></span>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${stats.checklistPercent === 100 ? 'is-complete' : ''}" style="width: ${stats.checklistPercent}%"></div>
            </div>
          </div>

          <div class="btn-group">
            <button
              type="button"
              id="btn-tab-study"
              class="btn btn-sm ${this.mode === 'study' ? 'btn-primary' : 'btn-secondary'}"
            >
              Чек-лист и конспект (${stats.totalPoints})
            </button>
            <button
              type="button"
              id="btn-tab-quiz"
              class="btn btn-sm ${this.mode === 'quiz' ? 'btn-primary' : 'btn-secondary'}"
            >
              Тестирование (${stats.totalQuizzes})
            </button>
            <button
              type="button"
              id="btn-toggle-mask"
              class="btn btn-sm btn-secondary"
            >
              ${state.examHideAnswers ? 'Показать ответы' : 'Режим проверки (скрыть ответы)'}
            </button>
            <button
              type="button"
              id="btn-reset-ticket"
              class="btn btn-sm btn-danger"
            >
              Сбросить прогресс билета
            </button>
          </div>
        </div>

        ${this.mode === 'study'
          ? this.renderStudyQuestions(activeTicket, state)
          : this.renderQuizMode(activeTicket, state)}
      `}
    `;

    this.bindEvents(activeTicket);
  }

  renderStudyQuestions(ticket, state) {
    return `
      <div class="btn-group mb-2">
        <button type="button" id="btn-expand-all" class="btn btn-secondary btn-sm">Развернуть все вопросы</button>
        <button type="button" id="btn-collapse-all" class="btn btn-secondary btn-sm">Свернуть все</button>
      </div>

      ${ticket.questions.map((q) => {
        const isExpanded = this.expandedQuestions.has(q.id);
        const totalQ = q.checklist.length;
        const doneQ = q.checklist.filter((c) => Boolean(state.examChecklist[c.id])).length;
        const allQDone = doneQ === totalQ && totalQ > 0;
        const isMasked = state.examHideAnswers && !this.revealedIndividual.has(q.id);

        return `
          <div class="ticket-question">
            <div class="ticket-question-header" data-toggle-q="${q.id}">
              <div>
                <div class="btn-group mb-1">
                  <span class="badge ${allQDone ? 'badge-green' : 'badge-amber'}">Вопрос ${q.number}</span>
                  <span class="badge badge-blue">Чек-лист: ${doneQ}/${totalQ}</span>
                </div>
                <h4 class="ticket-question-title">${escapeHtml(q.title)}</h4>
              </div>
              <span class="mono text-muted" style="font-size:1.1rem">${isExpanded ? '▼' : '▶'}</span>
            </div>

            ${isExpanded ? `
              <div class="ticket-question-body">
                <div class="mt-2">
                  <div class="progress-meta">
                    <span><strong>Обязательные тезисы для ответа комиссии:</strong></span>
                    <button type="button" class="btn btn-secondary btn-sm" data-check-all-q="${q.id}">
                      ${allQDone ? 'Снять отметки' : 'Отметить все'}
                    </button>
                  </div>
                  <ul class="checklist">
                    ${q.checklist.map((item) => {
                      const checked = Boolean(state.examChecklist[item.id]);
                      return `
                        <li
                          class="checklist-item ${item.critical ? 'is-critical' : ''} ${checked ? 'is-checked' : ''}"
                          data-toggle-point="${item.id}"
                        >
                          <input type="checkbox" class="checklist-checkbox" ${checked ? 'checked' : ''}>
                          <div class="checklist-body">
                            <span class="checklist-text">${escapeHtml(item.text)}</span>
                          </div>
                        </li>
                      `;
                    }).join('')}
                  </ul>
                </div>

                <div class="mt-2">
                  <div class="progress-meta">
                    <span><strong>Полный нормативный ответ:</strong></span>
                    ${state.examHideAnswers ? `
                      <button type="button" class="btn btn-secondary btn-sm" data-reveal-q="${q.id}">
                        ${isMasked ? 'Подсмотреть ответ' : 'Скрыть ответ'}
                      </button>
                    ` : ''}
                  </div>
                  <div class="answer-box ${isMasked ? 'answer-masked' : ''}">
                    ${q.answerHtml}
                  </div>
                </div>
              </div>
            ` : ''}
          </div>
        `;
      }).join('')}
    `;
  }

  renderQuizMode(ticket, state) {
    const allQuizzes = [];
    ticket.questions.forEach((q) => {
      if (Array.isArray(q.quizzes)) {
        q.quizzes.forEach((qz) => {
          allQuizzes.push({
            ...qz,
            parentQuestionNumber: q.number,
            parentQuestionTitle: q.title
          });
        });
      }
    });

    if (allQuizzes.length === 0) {
      return `
        <div class="card">
          <p class="text-muted" style="margin:0">Для этого билета пока не добавлены тестовые вопросы.</p>
        </div>
      `;
    }

    return allQuizzes.map((qz, idx) => {
      const record = state.examQuizHistory[qz.id];
      const answered = Boolean(record);

      return `
        <div class="card">
          <div class="card-header">
            <div>
              <span class="badge badge-blue mb-1">Тест ${idx + 1} из ${allQuizzes.length} (к вопросу № ${qz.parentQuestionNumber})</span>
              <h4 class="card-title">${escapeHtml(qz.question)}</h4>
            </div>
            ${answered ? `
              <span class="badge ${record.isCorrect ? 'badge-green' : 'badge-red'}">
                ${record.isCorrect ? 'Верно' : 'Ошибка'}
              </span>
            ` : ''}
          </div>

          <div class="quiz-options">
            ${qz.options.map((opt, optIdx) => {
              let cls = 'quiz-option';
              if (answered) {
                if (optIdx === qz.correctIndex) {
                  cls += ' is-correct';
                } else if (optIdx === record.selectedIndex && !record.isCorrect) {
                  cls += ' is-wrong';
                }
              }
              return `
                <button
                  type="button"
                  class="${cls}"
                  data-quiz-id="${qz.id}"
                  data-option-index="${optIdx}"
                  data-correct-index="${qz.correctIndex}"
                >
                  ${escapeHtml(opt)}
                </button>
              `;
            }).join('')}
          </div>

          ${answered && qz.explanation ? `
            <div class="answer-box mt-2">
              <strong>Пояснение:</strong> ${escapeHtml(qz.explanation)}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  }

  renderCreateTicketForm() {
    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Добавить новый экзаменационный билет</h3>
            <p class="section-desc">Создайте карточку по вашему билету с чек-листом ключевых тезисов для повторения</p>
          </div>
          <button type="button" id="btn-cancel-create" class="btn btn-secondary btn-sm">Отмена</button>
        </div>

        <form id="custom-ticket-form">
          <div class="form-grid mb-2">
            <div class="form-group">
              <label class="form-label" for="ct-number">Номер билета</label>
              <input id="ct-number" type="number" class="input mono" min="1" max="200" value="8" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="ct-title">Название билета</label>
              <input id="ct-title" type="text" class="input" placeholder="Например: Билет № 8 — Работы на высоте и ВЛ" required>
            </div>
          </div>

          <div class="form-group mb-2">
            <label class="form-label" for="ct-q-title">Вопрос билета</label>
            <input id="ct-q-title" type="text" class="input" placeholder="Формулировка экзаменационного вопроса" required>
          </div>

          <div class="form-group mb-2">
            <label class="form-label" for="ct-q-checklist">Ключевые тезисы для чек-листа (каждый пункт с новой строки)</label>
            <textarea id="ct-q-checklist" class="textarea" placeholder="Например:&#10;Минимальная группа производителя работ — IV выше 1000 В&#10;Наложение ПЗ выполняется после проверки отсутствия напряжения" required></textarea>
          </div>

          <div class="form-group mb-2">
            <label class="form-label" for="ct-q-answer">Полный развёрнутый ответ (конспект)</label>
            <textarea id="ct-q-answer" class="textarea" placeholder="Подробный нормативный текст ответа..." required></textarea>
          </div>

          <div class="btn-group">
            <button type="submit" class="btn btn-primary">Сохранить билет в базу</button>
          </div>
        </form>
      </div>
    `;
  }

  bindEvents(activeTicket) {
    this.container.querySelectorAll('[data-select-ticket]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTicketId = btn.getAttribute('data-select-ticket');
        if (this.mode === 'create') {
          this.mode = 'study';
        }
        const tickets = this.getAllTickets(store.getState());
        const found = tickets.find((t) => t.id === this.activeTicketId);
        if (found) {
          found.questions.forEach((q) => this.expandedQuestions.add(q.id));
        }
        this.render();
      });
    });

    const createBtn = this.container.querySelector('#btn-mode-create');
    if (createBtn) {
      createBtn.addEventListener('click', () => {
        this.mode = 'create';
        this.render();
      });
    }

    const cancelCreateBtn = this.container.querySelector('#btn-cancel-create');
    if (cancelCreateBtn) {
      cancelCreateBtn.addEventListener('click', () => {
        this.mode = 'study';
        this.render();
      });
    }

    const customForm = this.container.querySelector('#custom-ticket-form');
    if (customForm) {
      customForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const num = Number(this.container.querySelector('#ct-number').value) || 1;
        const title = this.container.querySelector('#ct-title').value.trim();
        const qTitle = this.container.querySelector('#ct-q-title').value.trim();
        const checklistRaw = this.container.querySelector('#ct-q-checklist').value.trim();
        const answerRaw = this.container.querySelector('#ct-q-answer').value.trim();

        const ts = Date.now();
        const lines = checklistRaw
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean);

        const newTicket = {
          id: `custom-ticket-${ts}`,
          number: num,
          title,
          description: 'Пользовательский билет по охране труда',
          questions: [
            {
              id: `ct-q-${ts}`,
              number: 1,
              title: qTitle,
              answerHtml: `<p>${escapeHtml(answerRaw).replace(/\n/g, '<br>')}</p>`,
              checklist: lines.map((line, i) => ({
                id: `ct-c-${ts}-${i}`,
                text: line,
                critical: i === 0
              })),
              quizzes: []
            }
          ]
        };

        store.addCustomTicket(newTicket);
        this.activeTicketId = newTicket.id;
        this.expandedQuestions.add(newTicket.questions[0].id);
        this.mode = 'study';
        this.notifyToast(`Билет № ${num} добавлен`, 'success');
        this.render();
      });
    }

    const deleteTicketBtn = this.container.querySelector('[data-delete-ticket]');
    if (deleteTicketBtn) {
      deleteTicketBtn.addEventListener('click', () => {
        const tid = deleteTicketBtn.getAttribute('data-delete-ticket');
        store.deleteCustomTicket(tid);
        this.activeTicketId = 'ticket-7';
        this.notifyToast('Пользовательский билет удалён', 'info');
        this.render();
      });
    }

    const tabStudy = this.container.querySelector('#btn-tab-study');
    if (tabStudy) {
      tabStudy.addEventListener('click', () => {
        this.mode = 'study';
        this.render();
      });
    }

    const tabQuiz = this.container.querySelector('#btn-tab-quiz');
    if (tabQuiz) {
      tabQuiz.addEventListener('click', () => {
        this.mode = 'quiz';
        this.render();
      });
    }

    const toggleMaskBtn = this.container.querySelector('#btn-toggle-mask');
    if (toggleMaskBtn) {
      toggleMaskBtn.addEventListener('click', () => {
        const current = store.getState().examHideAnswers;
        this.revealedIndividual.clear();
        store.setExamHideAnswers(!current);
        this.render();
      });
    }

    const resetTicketBtn = this.container.querySelector('#btn-reset-ticket');
    if (resetTicketBtn && activeTicket) {
      resetTicketBtn.addEventListener('click', () => {
        const pIds = [];
        const qIds = [];
        activeTicket.questions.forEach((q) => {
          q.checklist.forEach((c) => pIds.push(c.id));
          if (Array.isArray(q.quizzes)) {
            q.quizzes.forEach((qz) => qIds.push(qz.id));
          }
        });
        store.resetExamProgress(pIds, qIds);
        this.notifyToast('Прогресс по билету сброшен', 'info');
        this.render();
      });
    }

    const expandAllBtn = this.container.querySelector('#btn-expand-all');
    if (expandAllBtn && activeTicket) {
      expandAllBtn.addEventListener('click', () => {
        activeTicket.questions.forEach((q) => this.expandedQuestions.add(q.id));
        this.render();
      });
    }

    const collapseAllBtn = this.container.querySelector('#btn-collapse-all');
    if (collapseAllBtn) {
      collapseAllBtn.addEventListener('click', () => {
        this.expandedQuestions.clear();
        this.render();
      });
    }

    this.container.querySelectorAll('[data-toggle-q]').forEach((hdr) => {
      hdr.addEventListener('click', () => {
        const qId = hdr.getAttribute('data-toggle-q');
        if (this.expandedQuestions.has(qId)) {
          this.expandedQuestions.delete(qId);
        } else {
          this.expandedQuestions.add(qId);
        }
        this.render();
      });
    });

    this.container.querySelectorAll('[data-toggle-point]').forEach((item) => {
      item.addEventListener('click', (e) => {
        if (e.target.tagName === 'INPUT') {
          e.preventDefault();
        }
        const pointId = item.getAttribute('data-toggle-point');
        store.toggleExamPoint(pointId);
        this.render();
      });
    });

    this.container.querySelectorAll('[data-check-all-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qId = btn.getAttribute('data-check-all-q');
        const question = activeTicket.questions.find((q) => q.id === qId);
        if (!question) return;
        const state = store.getState();
        const allDone = question.checklist.every((c) => Boolean(state.examChecklist[c.id]));
        store.setExamPointsBulk(
          question.checklist.map((c) => c.id),
          !allDone
        );
        this.render();
      });
    });

    this.container.querySelectorAll('[data-reveal-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qId = btn.getAttribute('data-reveal-q');
        if (this.revealedIndividual.has(qId)) {
          this.revealedIndividual.delete(qId);
        } else {
          this.revealedIndividual.add(qId);
        }
        this.render();
      });
    });

    this.container.querySelectorAll('[data-quiz-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qzId = btn.getAttribute('data-quiz-id');
        const optIdx = Number(btn.getAttribute('data-option-index'));
        const correctIdx = Number(btn.getAttribute('data-correct-index'));
        const isCorrect = optIdx === correctIdx;

        store.recordQuizAnswer(qzId, optIdx, isCorrect);
        this.notifyToast(
          isCorrect ? 'Верно! Отличный ответ.' : 'Неверно — изучите пояснение ниже.',
          isCorrect ? 'success' : 'warning'
        );
        this.render();
      });
    });
  }
}
