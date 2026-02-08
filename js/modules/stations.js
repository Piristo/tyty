/**
 * Модуль учёта станций и маршрутов
 */

import * as storage from '../storage.js';

let currentRoute = null;

/**
 * Расчёт статистики
 * @returns {Object} Статистика
 */
function calculateStats() {
  const routes = storage.getAll('stations');
  const uniqueStations = new Set();
  let totalStops = 0;
  
  routes.forEach(route => {
    if (route.stations) {
      route.stations.forEach(station => {
        if (station.name) {
          uniqueStations.add(station.name);
          totalStops++;
        }
      });
    }
  });
  
  return {
    totalRoutes: routes.length,
    uniqueStations: uniqueStations.size,
    totalStops
  };
}

/**
 * Рендер статистики
 * @returns {string} HTML статистики
 */
function renderStats() {
  const stats = calculateStats();
  
  return `
    <div class="stats-grid" style="grid-template-columns: repeat(3, 1fr);">
      <div class="stat-card">
        <div class="stat-value">${stats.totalRoutes}</div>
        <div class="stat-label">Маршрутов</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${stats.uniqueStations}</div>
        <div class="stat-label">Станций</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${stats.totalStops}</div>
        <div class="stat-label">Остановок</div>
      </div>
    </div>
  `;
}

/**
 * Рендер списка маршрутов
 * @returns {string} HTML списка
 */
function renderRoutesList() {
  const routes = storage.getAll('stations')
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  
  if (routes.length === 0) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">
          <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M5 17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-1"></path>
            <polygon points="12 15 17 21 7 21 12 15"></polygon>
          </svg>
        </div>
        <h3 class="empty-state-title">Нет маршрутов</h3>
        <p class="empty-state-text">Добавьте первый маршрут</p>
      </div>
    `;
  }
  
  return `
    <div class="list">
      ${routes.map(route => {
        const stations = route.stations || [];
        const stationNames = stations.map(s => s.name).filter(Boolean).join(' → ');
        const firstStation = stations[0];
        const lastStation = stations[stations.length - 1];
        
        return `
          <div class="list-item" style="flex-direction: column; align-items: flex-start; gap: 0.5rem;">
            <div style="display: flex; justify-content: space-between; width: 100%; align-items: center;">
              <div>
                <span class="badge badge-primary">${formatDate(route.date)}</span>
                <span style="margin-left: 0.5rem; color: var(--color-text-secondary); font-size: 0.875rem;">
                  ${stations.length} станций
                </span>
              </div>
              <div class="list-item-actions">
                <button class="btn btn-ghost btn-icon btn-sm" onclick="window.stationsModule.viewRoute('${route.id}')">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                </button>
                <button class="btn btn-ghost btn-icon btn-sm" onclick="window.stationsModule.editRoute('${route.id}')">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                  </svg>
                </button>
                <button class="btn btn-ghost btn-icon btn-sm" onclick="window.stationsModule.deleteRoute('${route.id}')">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  </svg>
                </button>
              </div>
            </div>
            <div style="color: var(--color-text-secondary); font-size: 0.875rem;">
              ${stationNames || 'Нет данных о станциях'}
            </div>
            ${firstStation && lastStation ? `
              <div style="font-size: 0.75rem; color: var(--color-text-muted);">
                ${firstStation.departure || '--:--'} → ${lastStation.arrival || '--:--'}
              </div>
            ` : ''}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

/**
 * Показать детали маршрута
 * @param {string} routeId - ID маршрута
 */
export function viewRoute(routeId) {
  const route = storage.getById('stations', routeId);
  if (!route) return;
  
  const stations = route.stations || [];
  
  const content = `
    <div class="modal-header">
      <h2 class="modal-title">Маршрут ${formatDate(route.date)}</h2>
      <button class="modal-close" onclick="modal.close()">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>
    <div class="modal-body">
      <div class="timeline">
        ${stations.map((station, index) => `
          <div class="timeline-item">
            <div class="timeline-time">${station.name || 'Неизвестная станция'}</div>
            <div class="timeline-content">
              <div style="display: flex; justify-content: space-between; font-size: 0.875rem;">
                <span>Прибытие: <strong>${station.arrival || '--:--'}</strong></span>
                <span>Убытие: <strong>${station.departure || '--:--'}</strong></span>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="modal.close()">Закрыть</button>
      <button class="btn btn-primary" onclick="modal.close(); window.stationsModule.editRoute('${routeId}')">Редактировать</button>
    </div>
  `;
  
  modal.open(content);
}

/**
 * Показать модальное окно добавления/редактирования маршрута
 * @param {Object|null} existingRoute - Существующий маршрут
 */
function showRouteModal(existingRoute = null) {
  const isEdit = existingRoute !== null;
  const title = isEdit ? 'Редактировать маршрут' : 'Новый маршрут';
  
  currentRoute = isEdit ? { ...existingRoute } : {
    date: getToday(),
    stations: []
  };
  
  if (!isEdit) {
    // Добавляем пустые станции для нового маршрута
    currentRoute.stations = [
      { name: '', arrival: '', departure: '' },
      { name: '', arrival: '', departure: '' },
      { name: '', arrival: '', departure: '' }
    ];
  }
  
  const renderStationsForm = () => {
    return currentRoute.stations.map((station, index) => `
      <div class="card" style="margin-bottom: 0.75rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
          <span style="font-weight: 600; font-size: 0.875rem;">Станция ${index + 1}</span>
          ${currentRoute.stations.length > 1 ? `
            <button type="button" class="btn btn-ghost btn-sm" onclick="window.stationsModule.removeStation(${index})">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          ` : ''}
        </div>
        <div class="form-group" style="margin-bottom: 0.5rem;">
          <input type="text" class="form-input form-input-sm" 
                 placeholder="Название станции" 
                 value="${station.name}"
                 onchange="window.stationsModule.updateStation(${index}, 'name', this.value)"
                 style="height: 2.5rem;">
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;">
          <div class="form-group" style="margin-bottom: 0;">
            <input type="time" class="form-input" 
                   value="${station.arrival}"
                   onchange="window.stationsModule.updateStation(${index}, 'arrival', this.value)"
                   style="height: 2.5rem;">
            <label style="font-size: 0.75rem; color: var(--color-text-muted); margin-top: 0.25rem;">Прибытие</label>
          </div>
          <div class="form-group" style="margin-bottom: 0;">
            <input type="time" class="form-input" 
                   value="${station.departure}"
                   onchange="window.stationsModule.updateStation(${index}, 'departure', this.value)"
                   style="height: 2.5rem;">
            <label style="font-size: 0.75rem; color: var(--color-text-muted); margin-top: 0.25rem;">Убытие</label>
          </div>
        </div>
      </div>
    `).join('');
  };
  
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
      <form id="route-form">
        <div class="form-group">
          <label class="form-label">Дата</label>
          <input type="date" class="form-input" id="route-date" 
                 value="${currentRoute.date}" required
                 onchange="window.stationsModule.updateRouteDate(this.value)">
        </div>
        
        <div class="form-group">
          <label class="form-label">Станции маршрута</label>
          <div id="stations-container">
            ${renderStationsForm()}
          </div>
          <button type="button" class="btn btn-secondary btn-block" onclick="window.stationsModule.addStation()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 0.5rem;">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            Добавить станцию
          </button>
        </div>
      </form>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="modal.close()">Отмена</button>
      <button class="btn btn-primary" onclick="window.stationsModule.saveRoute('${isEdit ? existingRoute.id : ''}')">
        ${isEdit ? 'Сохранить' : 'Добавить'}
      </button>
    </div>
  `;
  
  modal.open(content);
}

/**
 * Обновить дату маршрута
 * @param {string} date - Дата
 */
export function updateRouteDate(date) {
  if (currentRoute) {
    currentRoute.date = date;
  }
}

/**
 * Обновить данные станции
 * @param {number} index - Индекс станции
 * @param {string} field - Поле
 * @param {string} value - Значение
 */
export function updateStation(index, field, value) {
  if (currentRoute && currentRoute.stations[index]) {
    currentRoute.stations[index][field] = value;
  }
}

/**
 * Добавить станцию
 */
export function addStation() {
  if (currentRoute) {
    currentRoute.stations.push({ name: '', arrival: '', departure: '' });
    refreshStationsForm();
  }
}

/**
 * Удалить станцию
 * @param {number} index - Индекс
 */
export function removeStation(index) {
  if (currentRoute && currentRoute.stations.length > 1) {
    currentRoute.stations.splice(index, 1);
    refreshStationsForm();
  }
}

/**
 * Обновить форму станций
 */
function refreshStationsForm() {
  const container = document.getElementById('stations-container');
  if (container && currentRoute) {
    container.innerHTML = currentRoute.stations.map((station, index) => `
      <div class="card" style="margin-bottom: 0.75rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
          <span style="font-weight: 600; font-size: 0.875rem;">Станция ${index + 1}</span>
          ${currentRoute.stations.length > 1 ? `
            <button type="button" class="btn btn-ghost btn-sm" onclick="window.stationsModule.removeStation(${index})">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          ` : ''}
        </div>
        <div class="form-group" style="margin-bottom: 0.5rem;">
          <input type="text" class="form-input form-input-sm" 
                 placeholder="Название станции" 
                 value="${station.name}"
                 onchange="window.stationsModule.updateStation(${index}, 'name', this.value)"
                 style="height: 2.5rem;">
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;">
          <div class="form-group" style="margin-bottom: 0;">
            <input type="time" class="form-input" 
                   value="${station.arrival}"
                   onchange="window.stationsModule.updateStation(${index}, 'arrival', this.value)"
                   style="height: 2.5rem;">
            <label style="font-size: 0.75rem; color: var(--color-text-muted); margin-top: 0.25rem;">Прибытие</label>
          </div>
          <div class="form-group" style="margin-bottom: 0;">
            <input type="time" class="form-input" 
                   value="${station.departure}"
                   onchange="window.stationsModule.updateStation(${index}, 'departure', this.value)"
                   style="height: 2.5rem;">
            <label style="font-size: 0.75rem; color: var(--color-text-muted); margin-top: 0.25rem;">Убытие</label>
          </div>
        </div>
      </div>
    `).join('');
  }
}

/**
 * Открыть FAB
 */
export function openAddModal() {
  showRouteModal();
}

/**
 * Сохранить маршрут
 * @param {string} routeId - ID маршрута
 */
export function saveRoute(routeId = '') {
  if (!currentRoute) return;
  
  // Фильтруем пустые станции
  const validStations = currentRoute.stations.filter(s => s.name.trim() !== '');
  
  if (validStations.length === 0) {
    showToast('Добавьте хотя бы одну станцию', 'error');
    return;
  }
  
  const data = {
    date: currentRoute.date,
    stations: validStations
  };
  
  if (routeId) {
    storage.update('stations', routeId, data);
    showToast('Маршрут обновлён');
  } else {
    storage.create('stations', data);
    showToast('Маршрут добавлен');
  }
  
  modal.close();
  refresh();
}

/**
 * Редактировать маршрут
 * @param {string} routeId - ID маршрута
 */
export function editRoute(routeId) {
  const route = storage.getById('stations', routeId);
  if (route) {
    showRouteModal(route);
  }
}

/**
 * Удалить маршрут
 * @param {string} routeId - ID маршрута
 */
export function deleteRoute(routeId) {
  if (confirm('Удалить этот маршрут?')) {
    storage.remove('stations', routeId);
    showToast('Маршрут удалён');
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
    container.innerHTML = renderRoutesList();
  }
}

/**
 * Рендер страницы станций
 * @param {HTMLElement} container - Контейнер
 */
export function render(container) {
  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Станции</h1>
      <p class="page-subtitle">Маршруты и остановки</p>
    </div>
    
    ${renderStats()}
    
    <div class="card">
      <div class="card-header">
        <span class="card-title">История маршрутов</span>
      </div>
      ${renderRoutesList()}
    </div>
    
    <button class="fab" onclick="window.stationsModule.openAddModal()">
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
  window.stationsModule = {
    openAddModal,
    viewRoute,
    editRoute,
    deleteRoute,
    saveRoute,
    updateRouteDate,
    updateStation,
    addStation,
    removeStation
  };
}
