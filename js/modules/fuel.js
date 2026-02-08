/**
 * Модуль учёта топлива
 */

import * as storage from '../storage.js';

/**
 * Расчёт статистики топлива
 * @returns {Object} Статистика
 */
function calculateStats() {
  const records = storage.getAll('fuel');
  const totalLiters = records.reduce((sum, r) => sum + (r.liters || 0), 0);
  
  const monthRecords = storage.getCurrentMonth('fuel');
  const monthLiters = monthRecords.reduce((sum, r) => sum + (r.liters || 0), 0);
  
  // Средний расход за месяц
  const engineHours = storage.getCurrentMonth('engineHours')
    .reduce((sum, r) => sum + (r.worked || 0), 0);
  const avgConsumption = engineHours > 0 ? (monthLiters / engineHours).toFixed(1) : 0;
  
  return {
    totalLiters,
    monthLiters,
    totalRefuels: records.length,
    avgConsumption
  };
}

/**
 * Рендер статистики
 * @returns {string} HTML статистики
 */
function renderStats() {
  const stats = calculateStats();
  
  return `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-value">${stats.monthLiters}</div>
        <div class="stat-label">Литров за месяц</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${stats.avgConsumption}</div>
        <div class="stat-label">Л/моточас</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${stats.totalRefuels}</div>
        <div class="stat-label">Всего заправок</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${stats.totalLiters}</div>
        <div class="stat-label">Всего литров</div>
      </div>
    </div>
  `;
}

/**
 * Рендер списка заправок
 * @returns {string} HTML списка
 */
function renderRefuelsList() {
  const records = storage.getAll('fuel')
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  
  if (records.length === 0) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">
          <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 22v-7a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v7"></path>
            <path d="M14 14v-3a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v3"></path>
          </svg>
        </div>
        <h3 class="empty-state-title">Нет записей</h3>
        <p class="empty-state-text">Добавьте первую заправку</p>
      </div>
    `;
  }
  
  return `
    <div class="list">
      ${records.map(record => {
        const fuelTypeLabels = {
          'diesel': 'Дизель',
          'gasoline': 'Бензин',
          'other': 'Другое'
        };
        return `
          <div class="list-item">
            <div class="list-item-content">
              <div class="list-item-title" style="display: flex; align-items: center; gap: 0.5rem;">
                <span style="font-size: 1.25rem; font-weight: 700; color: var(--color-primary);">${record.liters}л</span>
                <span class="badge badge-secondary">${fuelTypeLabels[record.fuelType] || record.fuelType}</span>
              </div>
              <div class="list-item-subtitle">
                ${formatDate(record.date)} · Моточасы: ${record.engineHoursAtRefuel || '--'}
              </div>
              ${record.notes ? `<div style="font-size: 0.75rem; color: var(--color-text-muted); margin-top: 0.25rem;">${record.notes}</div>` : ''}
            </div>
            <div class="list-item-actions">
              <button class="btn btn-ghost btn-icon btn-sm" onclick="window.fuelModule.editRecord('${record.id}')">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </button>
              <button class="btn btn-ghost btn-icon btn-sm" onclick="window.fuelModule.deleteRecord('${record.id}')">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
              </button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

/**
 * Получить последние показания моточасов
 * @returns {number} Показания
 */
function getLastEngineHours() {
  const records = storage.getAll('engineHours');
  if (records.length === 0) return '';
  return Math.max(...records.map(r => r.totalOdometer || 0));
}

/**
 * Показать модальное окно добавления/редактирования заправки
 * @param {Object|null} existingRecord - Существующая запись
 */
function showRecordModal(existingRecord = null) {
  const isEdit = existingRecord !== null;
  const title = isEdit ? 'Редактировать заправку' : 'Добавить заправку';
  const lastEngineHours = getLastEngineHours();
  
  const content = `
    <div class="modal-header">
      <h2 class="modal-title">${title}</h2>
      <button class="modal-close" onclick="modal.close()">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>
    <div class="modal-body">
      <form id="fuel-form">
        <div class="form-group">
          <label class="form-label">Дата</label>
          <input type="date" class="form-input" id="fuel-date" value="${isEdit ? existingRecord.date : getToday()}" required>
        </div>
        <div class="form-group">
          <label class="form-label">Объём (литров)</label>
          <input type="number" class="form-input" id="fuel-liters" 
                 value="${isEdit ? existingRecord.liters : ''}" 
                 min="0" step="1" required>
        </div>
        <div class="form-group">
          <label class="form-label">Тип топлива</label>
          <select class="form-select" id="fuel-type" required>
            <option value="diesel" ${isEdit && existingRecord.fuelType === 'diesel' ? 'selected' : ''}>Дизель</option>
            <option value="gasoline" ${isEdit && existingRecord.fuelType === 'gasoline' ? 'selected' : ''}>Бензин</option>
            <option value="other" ${isEdit && existingRecord.fuelType === 'other' ? 'selected' : ''}>Другое</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Моточасы при заправке</label>
          <input type="number" class="form-input" id="fuel-engine-hours" 
                 value="${isEdit ? existingRecord.engineHoursAtRefuel : lastEngineHours}" 
                 min="0" step="0.1">
        </div>
        <div class="form-group">
          <label class="form-label">Место заправки / Примечания</label>
          <input type="text" class="form-input" id="fuel-notes" 
                 value="${isEdit ? existingRecord.notes || '' : ''}" 
                 placeholder="Например: Нефтебаза №3">
        </div>
      </form>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="modal.close()">Отмена</button>
      <button class="btn btn-primary" onclick="window.fuelModule.saveRecord('${isEdit ? existingRecord.id : ''}')">
        ${isEdit ? 'Сохранить' : 'Добавить'}
      </button>
    </div>
  `;
  
  modal.open(content);
}

/**
 * Открыть FAB
 */
export function openAddModal() {
  showRecordModal();
}

/**
 * Сохранить запись
 * @param {string} recordId - ID записи
 */
export function saveRecord(recordId = '') {
  const date = document.getElementById('fuel-date').value;
  const liters = parseFloat(document.getElementById('fuel-liters').value) || 0;
  const fuelType = document.getElementById('fuel-type').value;
  const engineHoursAtRefuel = parseFloat(document.getElementById('fuel-engine-hours').value) || null;
  const notes = document.getElementById('fuel-notes').value;
  
  if (liters <= 0) {
    showToast('Укажите объём топлива', 'error');
    return;
  }
  
  const data = {
    date,
    liters,
    fuelType,
    engineHoursAtRefuel,
    notes
  };
  
  if (recordId) {
    storage.update('fuel', recordId, data);
    showToast('Заправка обновлена');
  } else {
    storage.create('fuel', data);
    showToast('Заправка добавлена');
  }
  
  modal.close();
  refresh();
}

/**
 * Редактировать запись
 * @param {string} recordId - ID записи
 */
export function editRecord(recordId) {
  const record = storage.getById('fuel', recordId);
  if (record) {
    showRecordModal(record);
  }
}

/**
 * Удалить запись
 * @param {string} recordId - ID записи
 */
export function deleteRecord(recordId) {
  if (confirm('Удалить эту заправку?')) {
    storage.remove('fuel', recordId);
    showToast('Заправка удалена');
    refresh();
  }
}

/**
 * Обновить отображение
 */
function refresh() {
  const statsEl = document.querySelector('.stats-grid');
  if (statsEl) {
    statsEl.outerHTML = renderStats();
  }
  
  const listEl = document.querySelector('.list, .empty-state');
  if (listEl) {
    const container = listEl.parentElement;
    container.innerHTML = renderRefuelsList();
  }
}

/**
 * Рендер страницы топлива
 * @param {HTMLElement} container - Контейнер
 */
export function render(container) {
  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Топливо</h1>
      <p class="page-subtitle">Учёт заправок и расхода</p>
    </div>
    
    ${renderStats()}
    
    <div class="card">
      <div class="card-header">
        <span class="card-title">История заправок</span>
      </div>
      ${renderRefuelsList()}
    </div>
    
    <button class="fab" onclick="window.fuelModule.openAddModal()">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="12" y1="5" x2="12" y2="19"></line>
        <line x1="5" y1="12" x2="19" y2="12"></line>
      </svg>
    </button>
  `;
}

/**
 * Инициализация
 */
export function init() {
  window.fuelModule = {
    openAddModal,
    saveRecord,
    editRecord,
    deleteRecord
  };
}
