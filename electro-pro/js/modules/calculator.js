// js/modules/calculator.js
import { store } from '../store.js';
import {
  CABLE_AMPACITY,
  CLEARANCE_DISTANCES,
  PORTABLE_GROUNDING_SPECS,
  BREAKER_CURVES,
  RCD_PARAMETERS,
  WIRE_MARKING
} from '../data/engineeringData.js';

const STANDARD_BREAKERS = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250];

const REF_TABS = [
  { id: 'cables', label: 'Токи кабелей (ПУЭ)' },
  { id: 'clearances', label: 'Расстояния (ЭУ)' },
  { id: 'grounding', label: 'Заземления ПЗ' },
  { id: 'protection', label: 'Автоматы и УЗО' },
  { id: 'marking', label: 'Маркировка жил' }
];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class CalculatorModule {
  constructor(container, notifyToast) {
    this.container = container;
    this.notifyToast = notifyToast;
    this.activeRefTab = 'cables';
    this.searchQuery = '';
    this.form = {
      phases: '3',
      voltage: 400,
      inputMode: 'power',
      loadValue: 15,
      cosPhi: 0.92,
      material: 'cu',
      laying: 'air',
      length: 30
    };
    this.lastResult = null;
  }

  compute() {
    const phases = this.form.phases === '1' ? 1 : 3;
    const voltage = Math.max(12, Number(this.form.voltage) || (phases === 1 ? 230 : 400));
    const cosPhi = Math.min(1, Math.max(0.5, Number(this.form.cosPhi) || 0.92));
    const length = Math.max(1, Number(this.form.length) || 1);
    const loadValue = Math.max(0.01, Number(this.form.loadValue) || 1);

    let currentA = 0;
    let powerKw = 0;

    if (this.form.inputMode === 'power') {
      powerKw = loadValue;
      currentA = phases === 1
        ? (powerKw * 1000) / (voltage * cosPhi)
        : (powerKw * 1000) / (Math.sqrt(3) * voltage * cosPhi);
    } else {
      currentA = loadValue;
      powerKw = phases === 1
        ? (currentA * voltage * cosPhi) / 1000
        : (Math.sqrt(3) * voltage * currentA * cosPhi) / 1000;
    }

    const apparentKva = powerKw / cosPhi;
    const rho = this.form.material === 'cu' ? 0.0175 : 0.028;

    let selectedCable = null;
    for (const row of CABLE_AMPACITY) {
      let maxI = null;
      if (this.form.material === 'cu') {
        if (this.form.laying === 'ground') {
          maxI = row.cuGround;
        } else {
          maxI = phases === 1 ? row.cuAir1Phase : row.cuAir3Phase;
        }
      } else {
        if (this.form.laying === 'ground') {
          maxI = row.alAir3Phase ? Math.round(row.alAir3Phase * 1.25) : null;
        } else {
          maxI = phases === 1 ? row.alAir1Phase : row.alAir3Phase;
        }
      }

      if (!maxI || maxI < currentA * 1.05) {
        continue;
      }

      const deltaUVolts = phases === 1
        ? (2 * rho * length * currentA) / row.section
        : (Math.sqrt(3) * rho * length * currentA) / row.section;
      const deltaUPercent = (deltaUVolts / voltage) * 100;

      if (deltaUPercent <= 5.0) {
        selectedCable = {
          ...row,
          maxAllowedCurrent: maxI,
          deltaUVolts,
          deltaUPercent
        };
        break;
      }
    }

    if (!selectedCable) {
      const fallback = CABLE_AMPACITY[CABLE_AMPACITY.length - 1];
      const maxI = this.form.material === 'cu'
        ? (this.form.laying === 'ground' ? fallback.cuGround : (phases === 1 ? fallback.cuAir1Phase : fallback.cuAir3Phase))
        : (phases === 1 ? fallback.alAir1Phase : fallback.alAir3Phase);
      const deltaUVolts = phases === 1
        ? (2 * rho * length * currentA) / fallback.section
        : (Math.sqrt(3) * rho * length * currentA) / fallback.section;
      const deltaUPercent = (deltaUVolts / voltage) * 100;

      selectedCable = {
        ...fallback,
        maxAllowedCurrent: maxI || 260,
        deltaUVolts,
        deltaUPercent,
        overloadWarning: true
      };
    }

    const recommendedBreaker = STANDARD_BREAKERS.find(
      (b) => b >= currentA && b <= selectedCable.maxAllowedCurrent
    ) || STANDARD_BREAKERS.find((b) => b >= currentA) || 250;

    this.lastResult = {
      phases,
      voltage,
      powerKw,
      apparentKva,
      currentA,
      cosPhi,
      materialLabel: this.form.material === 'cu' ? 'Медь (Cu)' : 'Алюминий (Al)',
      layingLabel: this.form.laying === 'air' ? 'Воздух / лоток / труба' : 'В земле',
      length,
      selectedCable,
      recommendedBreaker
    };

    return this.lastResult;
  }

  render() {
    const res = this.compute();
    const state = store.getState();

    this.container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">Параметры и инженерный расчёт</h2>
          <p class="section-desc">Расчёт тока, мощности, сечения кабеля, потерь напряжения и справочник норм ПУЭ / ТКП</p>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Калькулятор линии (1Ф / 3Ф)</h3>
            <span class="badge badge-amber">ПУЭ / Расчёт</span>
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label class="form-label" for="calc-phases">Тип сети</label>
              <select id="calc-phases" class="select">
                <option value="3" ${this.form.phases === '3' ? 'selected' : ''}>3-фазная (400 / 380 В)</option>
                <option value="1" ${this.form.phases === '1' ? 'selected' : ''}>1-фазная (230 / 220 В)</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="calc-voltage">Напряжение U, В</label>
              <input id="calc-voltage" type="number" class="input mono" min="12" max="35000" step="1" value="${res.voltage}">
            </div>

            <div class="form-group">
              <label class="form-label" for="calc-input-mode">Исходная величина</label>
              <select id="calc-input-mode" class="select">
                <option value="power" ${this.form.inputMode === 'power' ? 'selected' : ''}>По мощности P (кВт)</option>
                <option value="current" ${this.form.inputMode === 'current' ? 'selected' : ''}>По току I (А)</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="calc-load-value">
                ${this.form.inputMode === 'power' ? 'Активная мощность P, кВт' : 'Расчётный ток I, А'}
              </label>
              <input id="calc-load-value" type="number" class="input mono" min="0.1" max="5000" step="0.1" value="${this.form.loadValue}">
            </div>

            <div class="form-group">
              <label class="form-label" for="calc-material">Материал жилы</label>
              <select id="calc-material" class="select">
                <option value="cu" ${this.form.material === 'cu' ? 'selected' : ''}>Медь (Cu)</option>
                <option value="al" ${this.form.material === 'al' ? 'selected' : ''}>Алюминий (Al)</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="calc-laying">Способ прокладки</label>
              <select id="calc-laying" class="select">
                <option value="air" ${this.form.laying === 'air' ? 'selected' : ''}>В воздухе / трубе / лотке</option>
                <option value="ground" ${this.form.laying === 'ground' ? 'selected' : ''}>В земле (траншее)</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="calc-length">Длина линии L, м</label>
              <input id="calc-length" type="number" class="input mono" min="1" max="5000" step="1" value="${this.form.length}">
            </div>

            <div class="form-group">
              <label class="form-label" for="calc-cosphi">Коэффициент мощности cos φ</label>
              <input id="calc-cosphi" type="number" class="input mono" min="0.5" max="1" step="0.01" value="${this.form.cosPhi}">
            </div>
          </div>
        </div>

        <div class="card ${res.selectedCable.deltaUPercent > 5 || res.selectedCable.overloadWarning ? 'card-critical' : 'card-success'}">
          <div class="card-header">
            <h3 class="card-title">Результат подбора</h3>
            <span class="badge ${res.selectedCable.deltaUPercent > 5 ? 'badge-red' : 'badge-green'}">
              ΔU = ${res.selectedCable.deltaUPercent.toFixed(2)}%
            </span>
          </div>

          <div class="grid-2 mb-2">
            <div class="answer-box" style="margin-top:0">
              <span class="form-label">Расчётный ток I</span>
              <div class="metric-value text-amber mono">${res.currentA.toFixed(1)} А</div>
              <span class="text-muted" style="font-size:0.8125rem">
                P = ${res.powerKw.toFixed(2)} кВт / S = ${res.apparentKva.toFixed(2)} кВА
              </span>
            </div>

            <div class="answer-box" style="margin-top:0">
              <span class="form-label">Сечение жилы (${res.materialLabel})</span>
              <div class="metric-value text-green mono">${res.selectedCable.section} мм²</div>
              <span class="text-muted" style="font-size:0.8125rem">
                Допустимый Iдд = ${res.selectedCable.maxAllowedCurrent} А
              </span>
            </div>
          </div>

          <ul class="checklist mb-2">
            <li class="checklist-item">
              <div class="checklist-body">
                <span class="checklist-text">
                  <strong>Автоматический выключатель:</strong> номинал <span class="mono text-amber">${res.recommendedBreaker} А</span>
                </span>
                <span class="checklist-note">Условие защиты: Iрасч (${res.currentA.toFixed(1)} А) ≤ In (${res.recommendedBreaker} А) ≤ Iдд (${res.selectedCable.maxAllowedCurrent} А)</span>
              </div>
            </li>
            <li class="checklist-item">
              <div class="checklist-body">
                <span class="checklist-text">
                  <strong>Потери напряжения на ${res.length} м:</strong> <span class="mono">${res.selectedCable.deltaUVolts.toFixed(2)} В (${res.selectedCable.deltaUPercent.toFixed(2)}%)</span>
                </span>
                <span class="checklist-note">
                  ${res.selectedCable.deltaUPercent > 5
                    ? 'Внимание: превышен предел 5%! Увеличьте сечение кабеля.'
                    : res.selectedCable.deltaUPercent > 3
                      ? 'В пределах нормы 5%, но выше 3% для осветительных сетей.'
                      : 'Отличный запас по падению напряжения (≤ 3%).'}
                </span>
              </div>
            </li>
          </ul>

          <div class="btn-group">
            <button type="button" id="btn-save-calc" class="btn btn-primary btn-sm">Сохранить в журнал расчётов</button>
          </div>

          ${state.calcHistory.length > 0 ? `
            <div class="mt-2">
              <div class="progress-meta">
                <span>Последние расчёты (${state.calcHistory.length})</span>
                <button type="button" id="btn-clear-calc" class="btn btn-secondary btn-sm">Очистить</button>
              </div>
              <div class="answer-box" style="margin-top:6px; padding:10px;">
                ${state.calcHistory.slice(0, 4).map((item) => `
                  <div style="font-size:0.8125rem; padding:4px 0; border-bottom:1px solid var(--border-color);">
                    <span class="text-muted">[${escapeHtml(item.createdAt)}]</span>
                    <strong>${escapeHtml(item.summary)}</strong>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      </div>

      <div class="card mt-2">
        <div class="card-header">
          <div>
            <h3 class="card-title">Справочник важных параметров электрика</h3>
            <p class="section-desc">Нормативные значения ПУЭ, ТКП 427-2022 и ПОТЭЭ</p>
          </div>
        </div>

        <div class="filter-bar" id="ref-tabs">
          ${REF_TABS.map((tab) => `
            <button type="button" class="filter-pill ${this.activeRefTab === tab.id ? 'is-active' : ''}" data-ref-tab="${tab.id}">
              ${escapeHtml(tab.label)}
            </button>
          `).join('')}
        </div>

        <div class="form-group mb-2">
          <input
            type="search"
            id="ref-search"
            class="input"
            placeholder="Поиск по сечению, напряжению, ПЗ 25 мм², УЗО, току..."
            value="${escapeHtml(this.searchQuery)}"
          >
        </div>

        <div id="ref-table-container">
          ${this.renderReferenceContent()}
        </div>
      </div>
    `;

    this.bindEvents();
  }

  renderReferenceContent() {
    const q = this.searchQuery.trim().toLowerCase();

    if (this.activeRefTab === 'cables') {
      const rows = CABLE_AMPACITY.filter((r) =>
        !q ||
        String(r.section).includes(q) ||
        r.recommendedBreaker.toLowerCase().includes(q) ||
        r.note.toLowerCase().includes(q)
      );
      return `
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Сечение, мм²</th>
                <th>Cu 1Ф (воздух), А</th>
                <th>Cu 3Ф (воздух), А</th>
                <th>Cu (земля), А</th>
                <th>Al 3Ф (воздух), А</th>
                <th>Автомат</th>
                <th>Примечание</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r) => `
                <tr>
                  <td class="mono"><strong>${r.section}</strong></td>
                  <td class="mono">${r.cuAir1Phase}</td>
                  <td class="mono">${r.cuAir3Phase}</td>
                  <td class="mono">${r.cuGround}</td>
                  <td class="mono">${r.alAir3Phase ?? '—'}</td>
                  <td><span class="badge badge-amber">${escapeHtml(r.recommendedBreaker)}</span></td>
                  <td class="text-muted">${escapeHtml(r.note)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    if (this.activeRefTab === 'clearances') {
      const rows = CLEARANCE_DISTANCES.filter((r) =>
        !q ||
        r.voltage.toLowerCase().includes(q) ||
        r.toPeopleAndTools.toLowerCase().includes(q) ||
        r.note.toLowerCase().includes(q)
      );
      return `
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Класс напряжения</th>
                <th>До людей и инструмента</th>
                <th>До механизмов и кранов</th>
                <th>Временное ограждение</th>
                <th>Примечание</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r) => `
                <tr>
                  <td><strong>${escapeHtml(r.voltage)}</strong></td>
                  <td class="mono text-amber"><strong>${escapeHtml(r.toPeopleAndTools)}</strong></td>
                  <td class="mono">${escapeHtml(r.toVehiclesAndCranes)}</td>
                  <td class="mono">${escapeHtml(r.temporaryBarrier)}</td>
                  <td class="text-muted">${escapeHtml(r.note)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    if (this.activeRefTab === 'grounding') {
      const rows = PORTABLE_GROUNDING_SPECS.filter((r) =>
        !q ||
        r.parameter.toLowerCase().includes(q) ||
        r.value.toLowerCase().includes(q) ||
        r.details.toLowerCase().includes(q)
      );
      return `
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Параметр ПЗ</th>
                <th>Норматив / Значение</th>
                <th>Документ</th>
                <th>Пояснение</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r) => `
                <tr>
                  <td><strong>${escapeHtml(r.parameter)}</strong></td>
                  <td><span class="badge ${r.critical ? 'badge-red' : 'badge-blue'} mono">${escapeHtml(r.value)}</span></td>
                  <td class="text-muted">${escapeHtml(r.standard)}</td>
                  <td>${escapeHtml(r.details)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    if (this.activeRefTab === 'protection') {
      return `
        <h4 class="mb-1">Время-токовые характеристики автоматических выключателей</h4>
        <div class="table-wrapper mb-2">
          <table class="data-table">
            <thead>
              <tr>
                <th>Кривая</th>
                <th>Тепловой расцепитель</th>
                <th>Электромагнитный расцепитель</th>
                <th>Область применения</th>
              </tr>
            </thead>
            <tbody>
              ${BREAKER_CURVES.map((b) => `
                <tr>
                  <td><span class="badge badge-amber mono">Тип ${escapeHtml(b.curve)}</span></td>
                  <td class="mono">${escapeHtml(b.thermalTrip)}</td>
                  <td class="mono"><strong>${escapeHtml(b.magneticTrip)}</strong></td>
                  <td>${escapeHtml(b.application)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <h4 class="mb-1">Параметры устройств защитного отключения (УЗО)</h4>
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Ток утечки IΔn</th>
                <th>Назначение</th>
                <th>Время при 1×IΔn</th>
                <th>Время при 5×IΔn</th>
                <th>Примечание</th>
              </tr>
            </thead>
            <tbody>
              ${RCD_PARAMETERS.map((rcd) => `
                <tr>
                  <td class="mono text-green"><strong>${escapeHtml(rcd.rating)}</strong></td>
                  <td>${escapeHtml(rcd.purpose)}</td>
                  <td class="mono">${escapeHtml(rcd.tripTime1x)}</td>
                  <td class="mono">${escapeHtml(rcd.tripTime5x)}</td>
                  <td class="text-muted">${escapeHtml(rcd.note)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    const rows = WIRE_MARKING.filter((r) =>
      !q ||
      r.conductor.toLowerCase().includes(q) ||
      r.colorName.toLowerCase().includes(q) ||
      r.system.toLowerCase().includes(q)
    );
    return `
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Проводник / Полюс</th>
              <th>Цветовая маркировка</th>
              <th>Система / Цепь</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((r) => `
              <tr>
                <td><strong>${escapeHtml(r.conductor)}</strong></td>
                <td>
                  <span class="color-swatch" style="background-color: ${escapeHtml(r.colorHex)}"></span>
                  ${escapeHtml(r.colorName)}
                </td>
                <td class="text-muted">${escapeHtml(r.system)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  bindEvents() {
    const phasesEl = this.container.querySelector('#calc-phases');
    const voltageEl = this.container.querySelector('#calc-voltage');
    const inputModeEl = this.container.querySelector('#calc-input-mode');
    const loadValueEl = this.container.querySelector('#calc-load-value');
    const materialEl = this.container.querySelector('#calc-material');
    const layingEl = this.container.querySelector('#calc-laying');
    const lengthEl = this.container.querySelector('#calc-length');
    const cosPhiEl = this.container.querySelector('#calc-cosphi');

    if (phasesEl) {
      phasesEl.addEventListener('change', (e) => {
        this.form.phases = e.target.value;
        this.form.voltage = this.form.phases === '1' ? 230 : 400;
        this.render();
      });
    }

    const bindNumeric = (el, key) => {
      if (!el) return;
      el.addEventListener('change', (e) => {
        this.form[key] = parseFloat(e.target.value) || this.form[key];
        this.render();
      });
    };

    bindNumeric(voltageEl, 'voltage');
    bindNumeric(loadValueEl, 'loadValue');
    bindNumeric(lengthEl, 'length');
    bindNumeric(cosPhiEl, 'cosPhi');

    if (inputModeEl) {
      inputModeEl.addEventListener('change', (e) => {
        this.form.inputMode = e.target.value;
        this.render();
      });
    }

    if (materialEl) {
      materialEl.addEventListener('change', (e) => {
        this.form.material = e.target.value;
        this.render();
      });
    }

    if (layingEl) {
      layingEl.addEventListener('change', (e) => {
        this.form.laying = e.target.value;
        this.render();
      });
    }

    const saveBtn = this.container.querySelector('#btn-save-calc');
    if (saveBtn && this.lastResult) {
      saveBtn.addEventListener('click', () => {
        const r = this.lastResult;
        store.addCalcHistory({
          summary: `${r.phases}Ф ${r.voltage}В | ${r.powerKw.toFixed(1)} кВт (${r.currentA.toFixed(1)} А) → ${r.selectedCable.section} мм² (${r.materialLabel}), АВ ${r.recommendedBreaker} А, ΔU ${r.selectedCable.deltaUPercent.toFixed(2)}%`
        });
        this.notifyToast('Расчёт сохранён в журнал', 'success');
        this.render();
      });
    }

    const clearBtn = this.container.querySelector('#btn-clear-calc');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        store.clearCalcHistory();
        this.render();
      });
    }

    const refTabs = this.container.querySelectorAll('[data-ref-tab]');
    refTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeRefTab = btn.getAttribute('data-ref-tab');
        this.render();
      });
    });

    const searchInput = this.container.querySelector('#ref-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value;
        const tableContainer = this.container.querySelector('#ref-table-container');
        if (tableContainer) {
          tableContainer.innerHTML = this.renderReferenceContent();
        }
      });
    }
  }
}
