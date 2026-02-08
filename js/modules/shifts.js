/**
 * Модуль управления рабочими сменами
 */

import * as storage from '../storage.js';

let currentDate = new Date();
let selectedDate = null;

/**
 * Получить метку типа смены
 * @param {string} type - Тип смены
 * @returns {string} HTML метка
 */
function getShiftBadge(type) {
  const labels = {
    'day': 'Дневная',
    'night': 'Ночная',
    'holiday': 'Праздничная',
    'off': 'Выходной',
    'overtime': 'Переработка'
  };
  return `<span class="badge badge-${getBadgeType(type)}">${labels[type] || type}</span>`;
}

/**
 * Получить тип бейджа по смене
 * @param {string} type - Тип смены
 * @returns {string} Тип бейджа
 */
function getBadgeType(type) {
  const map = {
    'day': 'info',
    'night': 'primary',
    'holiday': 'warning',
    'off': 'secondary',
    'overtime': 'danger'
  };
  return map[type] || 'secondary';
}

/**
 * Получить коэффициент оплаты
 * @param {string} type - Тип смены
 * @returns {number} Коэффициент
 */
function getRateMultiplier(type) {
  const rates = {
    'day': 1.0,
    'night': 1.5,
    'holiday': 2.0,
    'off': 0,
    'overtime': 1.5
  };
  return rates[type] || 1.0;
}

/**
 * Получить смену за конкретную дату
 * @param {string} date - Дата
 * @returns {Object|null} Смена или null
 */
function getShiftByDate(date) {
  const shifts = storage.getAll('shifts');
  return shifts.find(s => s.date === date) || null;
}

/**
 * Рендер календаря
 * @returns {string} HTML календаря
 */
function renderCalendar() {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startingDay = firstDay.getDay() || 7;
  
  const monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  
  let daysHtml = '';
  
  // Пустые ячейки перед началом месяца
  for (let i = 1; i < startingDay; i++) {
    daysHtml += `<div class="calendar-day other-month"></div>`;
  }
  
  // Дни месяца
  const today = getToday();
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const shift = getShiftByDate(dateStr);
    const isToday = dateStr === today;
    const hasShift = shift !== null;
    
    daysHtml += `
      <div class="calendar-day ${isToday ? 'today' : ''} ${hasShift ? 'has-shift' : ''}"
           data-date="${dateStr}"
           onclick="window.shiftsModule.selectDate('${dateStr}')">
        ${day}
      </div>
    `;
  }
  
  return `
    <div class="calendar">
      <div class="calendar-header">
        <button onclick="window.shiftsModule.prevMonth()">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
        <span class="calendar-month">${monthNames[month]} ${year}</span>
        <button onclick="window.shiftsModule.nextMonth()">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="9 18 15 12 9 6"></polyline>
          </svg>
        </button>
      </div>
      <div class="calendar-grid">
        <div class="calendar-day-header">Пн</div>
        <div class="calendar-day-header">Вт</div>
        <div class="calendar-day-header">Ср</div>
        <div class="calendar-day-header">Чт</div>
        <div class="calendar-day-header">Пт</div>
        <div class="calendar-day-header">Сб</div>
        <div class="calendar-day-header">Вс</div>
        ${daysHtml}
      </div>
    </div>
  `;
}

/**
 * Рендер списка смен за месяц
 * @returns {string} HTML списка
 */
function renderShiftsList() {
  const year = currentDate.getFullYear();
  const month = String(currentDate.getMonth() + 1).padStart(2, '0');
  const shifts = storage.filterByDate('shifts', `${year}-${month}-01`, `${year}-${month}-31`)
    .sort((a, b) => b.date.localeCompare(a.date));
  
  if (shifts.length === 0) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">
          <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="4" width="18" height="18" rx="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
        </div>
        <h3 class="empty-state-title">Нет записей</h3>
        <p class="empty-state-text">Нажмите на день в календаре, чтобы добавить смену</p>
      </div>
    `;
  }
  
  return `
    <div class="list">
      ${shifts.map(shift => `
        <div class="list-item">
          <div class="list-item-content">
            <div class="list-item-title">${formatDate(shift.date)}</div>
            <div class="list-item-subtitle">
              ${getShiftBadge(shift.type)} 
              <span style="margin-left: 0.5rem;">${shift.hours}ч</span>
            </div>
          </div>
          <div class="list-item-actions">
            <button class="btn btn-ghost btn-icon btn-sm" onclick="window.shiftsModule.editShift('${shift.id}')">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
              </svg>
            </button>
            <button class="btn btn-ghost btn-icon btn-sm" onclick="window.shiftsModule.deleteShift('${shift.id}')">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
            </button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

/**
 * Показать модальное окно добавления/редактирования смены
 * @param {string} date - Дата
 * @param {Object|null} existingShift - Существующая смена для редактирования
 */
function showShiftModal(date, existingShift = null) {
  const isEdit = existingShift !== null;
  const title = isEdit ? 'Редактировать смену' : 'Добавить смену';
  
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
      <form id="shift-form">
        <div class="form-group">
          <label class="form-label">Дата</label>
          <input type="date" class="form-input" id="shift-date" value="${date}" required>
        </div>
        <div class="form-group">
          <label class="form-label">Тип смены</label>
          <select class="form-select" id="shift-type" required>
            <option value="day" ${isEdit && existingShift.type === 'day' ? 'selected' : ''}>Дневная (1x)</option>
            <option value="night" ${isEdit && existingShift.type === 'night' ? 'selected' : ''}>Ночная (1.5x)</option>
            <option value="holiday" ${isEdit && existingShift.type === 'holiday' ? 'selected' : ''}>Праздничная (2x)</option>
            <option value="overtime" ${isEdit && existingShift.type === 'overtime' ? 'selected' : ''}>Переработка (1.5x)</option>
            <option value="off" ${isEdit && existingShift.type === 'off' ? 'selected' : ''}>Выходной</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Количество часов</label>
          <input type="number" class="form-input" id="shift-hours" 
                 value="${isEdit ? existingShift.hours : '8'}" 
                 min="0" max="24" step="0.5" required>
        </div>
        <div class="form-group">
          <label class="form-label">Примечания</label>
          <textarea class="form-textarea" id="shift-notes" rows="3">${isEdit ? existingShift.notes || '' : ''}</textarea>
        </div>
      </form>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="modal.close()">Отмена</button>
      <button class="btn btn-primary" onclick="window.shiftsModule.saveShift('${isEdit ? existingShift.id : ''}')">
        ${isEdit ? 'Сохранить' : 'Добавить'}
      </button>
    </div>
  `;
  
  modal.open(content);
}

/**
 * Выбрать дату
 * @param {string} date - Дата
 */
export function selectDate(date) {
  selectedDate = date;
  const existingShift = getShiftByDate(date);
  showShiftModal(date, existingShift);
}

/**
 * Предыдущий месяц
 */
export function prevMonth() {
  currentDate.setMonth(currentDate.getMonth() - 1);
  refresh();
}

/**
 * Следующий месяц
 */
export function nextMonth() {
  currentDate.setMonth(currentDate.getMonth() + 1);
  refresh();
}

/**
 * Сохранить смену
 * @param {string} shiftId - ID смены (пусто для новой)
 */
export function saveShift(shiftId = '') {
  const date = document.getElementById('shift-date').value;
  const type = document.getElementById('shift-type').value;
  const hours = parseFloat(document.getElementById('shift-hours').value) || 0;
  const notes = document.getElementById('shift-notes').value;
  
  const data = {
    date,
    type,
    hours,
    rate: getRateMultiplier(type),
    notes
  };
  
  if (shiftId) {
    storage.update('shifts', shiftId, data);
    showToast('Смена обновлена');
  } else {
    storage.create('shifts', data);
    showToast('Смена добавлена');
  }
  
  modal.close();
  refresh();
}

/**
 * Редактировать смену
 * @param {string} shiftId - ID смены
 */
export function editShift(shiftId) {
  const shift = storage.getById('shifts', shiftId);
  if (shift) {
    showShiftModal(shift.date, shift);
  }
}

/**
 * Удалить смену
 * @param {string} shiftId - ID смены
 */
export function deleteShift(shiftId) {
  if (confirm('Удалить эту смену?')) {
    storage.remove('shifts', shiftId);
    showToast('Смена удалена');
    refresh();
  }
}

/**
 * Обновить отображение
 */
function refresh() {
  const calendarEl = document.querySelector('.calendar');
  const listEl = document.querySelector('.card:last-child .list, .card:last-child .empty-state');
  
  if (calendarEl) {
    calendarEl.outerHTML = renderCalendar();
  }
  if (listEl) {
    const container = listEl.parentElement;
    container.innerHTML = renderShiftsList();
  }
}

/**
 * Рендер страницы смен
 * @param {HTMLElement} container - Контейнер
 */
export function render(container) {
  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Рабочие смены</h1>
      <p class="page-subtitle">Календарь и учёт рабочего времени</p>
    </div>
    
    ${renderCalendar()}
    
    <div class="card">
      <div class="card-header">
        <span class="card-title">Список смен</span>
      </div>
      ${renderShiftsList()}
    </div>
  `;
}

/**
 * Инициализация
 */
export function init() {
  // Экспортируем функции для глобального доступа
  window.shiftsModule = {
    selectDate,
    prevMonth,
    nextMonth,
    saveShift,
    editShift,
    deleteShift
  };
}
