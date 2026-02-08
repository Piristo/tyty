/**
 * Модуль учёта моточасов
 */

import * as storage from '../storage.js';

/**
 * Получить последние показания моточасов
 * @returns {number} Последние показания
 */
function getLastOdometer() {
  const records = storage.getAll('engineHours');
  if (records.length === 0) return 0;
  return Math.max(...records.map(r => r.totalOdometer || 0));
}

/**
 * Рендер счётчика моточасов
 * @returns {string} HTML счётчика
 */
function renderCounter() {
  const totalOdometer = getLastOdometer();
  const monthHours = storage.getCurrentMonth('engineHours')
    .reduce((sum, r) => sum + (r.worked || 0), 0);
  
  return `
    <div class="counter-display">
      <div class="counter-value">${totalOdometer.toLocaleString()}</div>
      <div class="counter-label">Общий счётчик моточасов</div>
    </div>
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-value">${monthHours}</div>
        <div class="stat-label">За месяц</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${storage.getAll('engineHours').length}</div>
        <div class="stat-label">Записей</div>
      </div>
    </div>
  `;
}

/**
 * Рендер списка записей моточасов
 * @returns {string} HTML списка
 */
function renderRecordsList() {
  const records = storage.getAll('engineHours')
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  
  if (records.length === 0) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">
          <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
        </div>
        <h3 class="empty-state-title">Нет записей</h3>
        <p class="empty-state-text">Добавьте первую запись моточасов</p>
      </div>
    `;
  }
  
  return `
    <div class="timeline">
      ${records.map(record => `
        <div class="timeline-item">
          <div class="timeline-time">${formatDate(record.date)}</div>
          <div class="timeline-content">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <div>
                <div style="font-weight: 500; margin-bottom: 0.25rem;">
                  Начало: ${record.hoursStart}ч → Конец: ${record.hoursEnd}ч
                </div>
                <div style="font-size: 0.875rem; color: var(--color-text-secondary);">
                  Наработано: <span style="color: var(--color-primary); font-weight: 600;">${record.worked}ч</span>
                </div>
                ${record.notes ? `<div style="font-size: 0.75rem; color: var(--color-text-muted); margin-top: 0.5rem;">${record.notes}</div>` : ''}
              </div>
              <div style="display: flex; gap: 0.5rem;">
                <button class="btn btn-ghost btn-icon btn-sm" onclick="window.engineHoursModule.editRecord('${record.id}')">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                  </svg>
                </button>
                <button class="btn btn-ghost btn-icon btn-sm" onclick="window.engineHoursModule.deleteRecord('${record.id}')">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

/**
 * Показать модальное окно добавления/редактирования записи
 * @param {Object|null} existingRecord - Существующая запись
 */
function showRecordModal(existingRecord = null) {
  const isEdit = existingRecord !== null;
  const title = isEdit ? 'Редактировать запись' : 'Добавить запись';
  
  const lastOdometer = getLastOdometer();
  const hoursStart = isEdit ? existingRecord.hoursStart : lastOdometer;
  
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
      <form id="engine-hours-form">
        <div class="form-group">
          <label class="form-label">Дата</label>
          <input type="date" class="form-input" id="eh-date" value="${isEdit ? existingRecord.date : getToday()}" required>
        </div>
        <div class="form-group">
          <label class="form-label">Показания на начало (ч)</label>
          <input type="number" class="form-input" id="eh-start" 
                 value="${hoursStart}" 
                 min="0" step="0.1" required>
        </div>
        <div class="form-group">
          <label class="form-label">Показания на конец (ч)</label>
          <input type="number" class="form-input" id="eh-end" 
                 value="${isEdit ? existingRecord.hoursEnd : ''}" 
                 min="0" step="0.1" required>
        </div>
        <div class="form-group">
          <label class="form-label">Примечания</label>
          <textarea class="form-textarea" id="eh-notes" rows="2">${isEdit ? existingRecord.notes || '' : ''}</textarea>
        </div>
      </form>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="modal.close()">Отмена</button>
      <button class="btn btn-primary" onclick="window.engineHoursModule.saveRecord('${isEdit ? existingRecord.id : ''}')">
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
  const date = document.getElementById('eh-date').value;
  const hoursStart = parseFloat(document.getElementById('eh-start').value) || 0;
  const hoursEnd = parseFloat(document.getElementById('eh-end').value) || 0;
  const notes = document.getElementById('eh-notes').value;
  
  if (hoursEnd < hoursStart) {
    showToast('Конечные показания не могут быть меньше начальных', 'error');
    return;
  }
  
  const worked = parseFloat((hoursEnd - hoursStart).toFixed(1));
  const totalOdometer = hoursEnd;
  
  const data = {
    date,
    hoursStart,
    hoursEnd,
    worked,
    totalOdometer,
    notes
  };
  
  if (recordId) {
    storage.update('engineHours', recordId, data);
    showToast('Запись обновлена');
  } else {
    storage.create('engineHours', data);
    showToast('Запись добавлена');
  }
  
  modal.close();
  refresh();
}

/**
 * Редактировать запись
 * @param {string} recordId - ID записи
 */
export function editRecord(recordId) {
  const record = storage.getById('engineHours', recordId);
  if (record) {
    showRecordModal(record);
  }
}

/**
 * Удалить запись
 * @param {string} recordId - ID записи
 */
export function deleteRecord(recordId) {
  if (confirm('Удалить эту запись?')) {
    storage.remove('engineHours', recordId);
    showToast('Запись удалена');
    refresh();
  }
}

/**
 * Обновить отображение
 */
function refresh() {
  const counterEl = document.querySelector('.counter-display');
  if (counterEl) {
    counterEl.parentElement.innerHTML = renderCounter();
  }
  
  const listEl = document.querySelector('.timeline, .empty-state');
  if (listEl) {
    const container = listEl.parentElement;
    container.innerHTML = renderRecordsList();
  }
}

/**
 * Рендер страницы моточасов
 * @param {HTMLElement} container - Контейнер
 */
export function render(container) {
  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Моточасы</h1>
      <p class="page-subtitle">Учёт наработки техники</p>
    </div>
    
    ${renderCounter()}
    
    <div class="card">
      <div class="card-header">
        <span class="card-title">История записей</span>
      </div>
      ${renderRecordsList()}
    </div>
    
    <button class="fab" onclick="window.engineHoursModule.openAddModal()">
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
  window.engineHoursModule = {
    openAddModal,
    saveRecord,
    editRecord,
    deleteRecord
  };
}
