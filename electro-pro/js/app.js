// js/app.js
import { store } from './store.js';
import { DEFAULT_TICKETS } from './data/safetyTicket7Data.js';
import { SKILLS_LIST } from './data/skillsData.js';
import { CalculatorModule } from './modules/calculator.js';
import { SkillsChecklistModule } from './modules/skillsChecklist.js';
import { SafetyExamModule } from './modules/safetyExam.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

class ElectroProApp {
  constructor() {
    this.views = {
      dashboard: document.getElementById('view-dashboard'),
      exam: document.getElementById('view-exam'),
      skills: document.getElementById('view-skills'),
      params: document.getElementById('view-params')
    };

    this.toastContainer = document.getElementById('toast-container');
    this.networkPill = document.getElementById('network-status');

    this.notifyToast = this.showToast.bind(this);

    this.examModule = new SafetyExamModule(this.views.exam, this.notifyToast);
    this.skillsModule = new SkillsChecklistModule(this.views.skills, this.notifyToast);
    this.calculatorModule = new CalculatorModule(this.views.params, this.notifyToast);

    this.init();
  }

  init() {
    this.bindNavigation();
    this.initNetworkMonitor();
    this.registerServiceWorker();

    const state = store.getState();
    this.switchView(state.activeView || 'dashboard', false);
  }

  showToast(message, type = 'info') {
    if (!this.toastContainer) return;
    const el = document.createElement('div');
    el.className = `toast ${type === 'warning' ? 'toast-warning' : type === 'success' ? 'toast-success' : ''}`;
    el.textContent = message;
    this.toastContainer.appendChild(el);

    setTimeout(() => {
      el.remove();
    }, 3200);
  }

  bindNavigation() {
    const navButtons = document.querySelectorAll('#nav-tabs .nav-btn');
    navButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.getAttribute('data-view');
        this.switchView(view, true);
      });
    });
  }

  switchView(viewName, persist = true) {
    const allowed = ['dashboard', 'exam', 'skills', 'params'];
    const targetView = allowed.includes(viewName) ? viewName : 'dashboard';

    if (persist) {
      store.setActiveView(targetView);
    }

    document.querySelectorAll('#nav-tabs .nav-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-view') === targetView);
    });

    Object.entries(this.views).forEach(([key, sectionEl]) => {
      if (sectionEl) {
        sectionEl.classList.toggle('is-active', key === targetView);
      }
    });

    if (targetView === 'dashboard') {
      this.renderDashboard();
    } else if (targetView === 'exam') {
      this.examModule.render();
    } else if (targetView === 'skills') {
      this.skillsModule.render();
    } else if (targetView === 'params') {
      this.calculatorModule.render();
    }
  }

  computeDashboardMetrics(state) {
    const tickets = [...DEFAULT_TICKETS, ...(state.customTickets || [])];
    let examTotal = 0;
    let examDone = 0;
    let quizTotal = 0;
    let quizCorrect = 0;

    tickets.forEach((t) => {
      t.questions.forEach((q) => {
        q.checklist.forEach((c) => {
          examTotal += 1;
          if (state.examChecklist[c.id]) examDone += 1;
        });
        if (Array.isArray(q.quizzes)) {
          q.quizzes.forEach((qz) => {
            quizTotal += 1;
            if (state.examQuizHistory[qz.id] && state.examQuizHistory[qz.id].isCorrect) {
              quizCorrect += 1;
            }
          });
        }
      });
    });

    let skillsTotal = 0;
    let skillsDone = 0;
    SKILLS_LIST.forEach((skill) => {
      skill.steps.forEach((step) => {
        skillsTotal += 1;
        if (state.skillChecklist[step.id]) skillsDone += 1;
      });
    });

    return {
      examTotal,
      examDone,
      examPct: examTotal > 0 ? Math.round((examDone / examTotal) * 100) : 0,
      quizTotal,
      quizCorrect,
      skillsTotal,
      skillsDone,
      skillsPct: skillsTotal > 0 ? Math.round((skillsDone / skillsTotal) * 100) : 0
    };
  }

  renderDashboard() {
    const state = store.getState();
    const m = this.computeDashboardMetrics(state);

    this.views.dashboard.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">Рабочий стол электрика</h2>
          <p class="section-desc">Сводка готовности к экзамену по охране труда, контроль навыков и быстрый доступ к нормам</p>
        </div>
      </div>

      <div class="grid-3 mb-2">
        <div class="card ${m.examPct === 100 ? 'card-success' : 'card-warning'}">
          <div class="card-header">
            <h3 class="card-title">Экзамен по Охране Труда</h3>
            <span class="badge badge-amber">Билет № 7</span>
          </div>
          <div class="metric-value text-amber mono mb-1">${m.examPct}%</div>
          <p class="text-muted" style="font-size:0.875rem; margin:0 0 12px;">
            Усвоено тезисов: <strong>${m.examDone} из ${m.examTotal}</strong><br>
            Пройдено тестов: <strong>${m.quizCorrect} из ${m.quizTotal}</strong>
          </p>
          <div class="progress-track mb-2">
            <div class="progress-fill ${m.examPct === 100 ? 'is-complete' : ''}" style="width: ${m.examPct}%"></div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-goto-view="exam">
            Открыть Билет № 7
          </button>
        </div>

        <div class="card ${m.skillsPct === 100 ? 'card-success' : ''}">
          <div class="card-header">
            <h3 class="card-title">Оперативные навыки</h3>
            <span class="badge badge-blue">5 алгоритмов</span>
          </div>
          <div class="metric-value text-green mono mb-1">${m.skillsPct}%</div>
          <p class="text-muted" style="font-size:0.875rem; margin:0 0 12px;">
            Выполнено шагов: <strong>${m.skillsDone} из ${m.skillsTotal}</strong><br>
            Переключения, ПЗ, ЛР, фазировка
          </p>
          <div class="progress-track mb-2">
            <div class="progress-fill ${m.skillsPct === 100 ? 'is-complete' : ''}" style="width: ${m.skillsPct}%"></div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-goto-view="skills">
            Перейти к чек-листам
          </button>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Параметры и расчёт</h3>
            <span class="badge badge-green">ПУЭ / ТКП</span>
          </div>
          <div class="metric-value mono mb-1" style="font-size:1.35rem;">1Ф / 3Ф Калькулятор</div>
          <p class="text-muted" style="font-size:0.875rem; margin:0 0 12px;">
            Токи кабелей, автоматы B/C/D, УЗО 10/30/300 мА, расстояния до 330 кВ
          </p>
          <div class="progress-track mb-2">
            <div class="progress-fill is-complete" style="width: 100%"></div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-goto-view="params">
            Открыть справочник
          </button>
        </div>
      </div>

      <div class="card card-critical mb-2">
        <div class="card-header">
          <h3 class="card-title">Ключевые цифры на экзамен и смену (Шпаргалка)</h3>
          <span class="badge badge-red">Обязательно знать</span>
        </div>
        <div class="grid-2">
          <ul class="checklist">
            <li class="checklist-item is-critical">
              <div class="checklist-body">
                <span class="checklist-text"><strong>Наблюдающий в ЭУ:</strong> группа по ЭБ <strong>не ниже III</strong> (электротехнический персонал). Совмещать надзор с другой работой <strong>запрещено</strong>.</span>
              </div>
            </li>
            <li class="checklist-item is-critical">
              <div class="checklist-body">
                <span class="checklist-text"><strong>Неотложные работы по распоряжению:</strong> продолжительность <strong>не более 1 часа</strong> (без учёта времени на подготовку рабочего места), бригада <strong>не более 3 человек</strong>.</span>
              </div>
            </li>
            <li class="checklist-item is-critical">
              <div class="checklist-body">
                <span class="checklist-text"><strong>Состав бригады по наряду:</strong> не менее <strong>2 человек</strong>; на каждого с гр. III — один с гр. II (всего с гр. II <strong>не более 3 человек</strong>).</span>
              </div>
            </li>
          </ul>
          <ul class="checklist">
            <li class="checklist-item is-critical">
              <div class="checklist-body">
                <span class="checklist-text"><strong>Переносное заземление (ПЗ):</strong> сечение меди <strong>≥ 25 мм²</strong> выше 1000 В и <strong>≥ 16 мм²</strong> до 1000 В. Осмотр перед каждым применением и раз в 3 месяца.</span>
              </div>
            </li>
            <li class="checklist-item is-critical">
              <div class="checklist-body">
                <span class="checklist-text"><strong>Огнетушители в ЭУ:</strong> ОУ — до <strong>10 кВ</strong> (дистанция <strong>≥ 1 м</strong>, не браться за раструб −70 °C); ОП — до <strong>1000 В</strong>; ОВП/ОВ — <strong>запрещены</strong>.</span>
              </div>
            </li>
            <li class="checklist-item is-critical">
              <div class="checklist-body">
                <span class="checklist-text"><strong>Обморожение и тепловой удар:</strong> при обморожении — только <strong>сухая теплоизолирующая повязка</strong> (медленное согревание изнутри), не растирать снегом.</span>
              </div>
            </li>
          </ul>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Профиль смены и резервное копирование</h3>
            <p class="section-desc">Все отметки сохраняются автоматически в памяти устройства (офлайн)</p>
          </div>
        </div>

        <div class="form-grid mb-2">
          <div class="form-group">
            <label class="form-label" for="meta-operator">ФИО / Должность</label>
            <input id="meta-operator" type="text" class="input" placeholder="Электромонтёр по ремонту и обслуживанию ЭО" value="${escapeHtml(state.shiftMetadata.operatorName)}">
          </div>
          <div class="form-group">
            <label class="form-label" for="meta-substation">Объект / Подстанция / Цех</label>
            <input id="meta-substation" type="text" class="input" placeholder="Например: ПС 110/10 кВ / РУ-0.4 кВ" value="${escapeHtml(state.shiftMetadata.substation)}">
          </div>
        </div>

        <div class="btn-group">
          <button type="button" id="btn-save-meta" class="btn btn-secondary btn-sm">Сохранить данные профиля</button>
          <button type="button" id="btn-export-json" class="btn btn-primary btn-sm">Экспорт прогресса (JSON)</button>
          <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
            Импорт JSON
            <input type="file" id="input-import-json" accept=".json,application/json" class="hidden">
          </label>
        </div>
      </div>
    `;

    this.bindDashboardEvents();
  }

  bindDashboardEvents() {
    this.views.dashboard.querySelectorAll('[data-goto-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-goto-view');
        this.switchView(target, true);
      });
    });

    const saveMetaBtn = this.views.dashboard.querySelector('#btn-save-meta');
    if (saveMetaBtn) {
      saveMetaBtn.addEventListener('click', () => {
        const operatorName = this.views.dashboard.querySelector('#meta-operator').value.trim();
        const substation = this.views.dashboard.querySelector('#meta-substation').value.trim();
        store.updateShiftMetadata({ operatorName, substation });
        this.showToast('Данные профиля сохранены', 'success');
      });
    }

    const exportBtn = this.views.dashboard.querySelector('#btn-export-json');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        const jsonStr = store.exportJSON();
        const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const dateTag = new Date().toISOString().slice(0, 10);
        a.href = url;
        a.download = `electro-pro-backup-${dateTag}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        this.showToast('Резервная копия выгружена', 'success');
      });
    }

    const importInput = this.views.dashboard.querySelector('#input-import-json');
    if (importInput) {
      importInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            store.importJSON(String(reader.result || ''));
            this.showToast('Прогресс успешно восстановлен из JSON', 'success');
            this.renderDashboard();
          } catch (err) {
            this.showToast(err.message || 'Ошибка импорта файла', 'warning');
          }
        };
        reader.readAsText(file, 'utf-8');
      });
    }
  }

  initNetworkMonitor() {
    const updateBadge = () => {
      if (!this.networkPill) return;
      const online = navigator.onLine;
      this.networkPill.textContent = online ? 'Онлайн' : 'Офлайн (Кеш)';
      this.networkPill.classList.toggle('status-online', online);
      this.networkPill.classList.toggle('status-offline', !online);
    };

    updateBadge();
    window.addEventListener('online', () => {
      updateBadge();
      this.showToast('Подключение к сети восстановлено', 'success');
    });
    window.addEventListener('offline', () => {
      updateBadge();
      this.showToast('Нет сети — включён автономный офлайн-режим', 'info');
    });
  }

  registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch((err) => {
          console.warn('[PWA] Service Worker не зарегистрирован (нормально при открытии через file://):', err.message);
        });
      });
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.electroProApp = new ElectroProApp();
});
