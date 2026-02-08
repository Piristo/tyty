/**
 * Модуль дашборда - главная страница
 */

import * as storage from '../storage.js';
import * as auth from '../auth.js';

/**
 * Расчёт статистики за месяц
 * @returns {Object} Статистика
 */
function calculateStats() {
  const shifts = storage.getCurrentMonth('shifts');
  const engineHours = storage.getCurrentMonth('engineHours');
  const fuel = storage.getCurrentMonth('fuel');
  const stations = storage.getCurrentMonth('stations');
  
  // Смены
  const workedDays = shifts.filter(s => s.type !== 'off').length;
  const totalHours = shifts.reduce((sum, s) => sum + (s.hours || 0), 0);
  const overtimeHours = shifts
    .filter(s => s.type === 'overtime')
    .reduce((sum, s) => sum + (s.hours || 0), 0);
  
  // Моточасы
  const monthEngineHours = engineHours.reduce((sum, eh) => sum + (eh.worked || 0), 0);
  const totalOdometer = engineHours.length > 0 
    ? Math.max(...engineHours.map(eh => eh.totalOdometer || 0))
    : 0;
  
  // Топливо
  const totalFuel = fuel.reduce((sum, f) => sum + (f.liters || 0), 0);
  const avgConsumption = monthEngineHours > 0 
    ? (totalFuel / monthEngineHours).toFixed(1)
    : 0;
  
  // Станции
  const uniqueStations = new Set();
  stations.forEach(route => {
    if (route.stations) {
      route.stations.forEach(station => {
        if (station.name) uniqueStations.add(station.name);
      });
    }
  });
  
  return {
    workedDays,
    totalHours,
    overtimeHours,
    monthEngineHours,
    totalOdometer,
    totalFuel,
    avgConsumption,
    stationsVisited: uniqueStations.size
  };
}

/**
 * Рендер дашборда
 * @param {HTMLElement} container - Контейнер для рендера
 */
export function render(container) {
  const stats = calculateStats();
  const now = new Date();
  const user = auth.getCurrentUser();
  const equipment = user?.equipment || {};
  
  container.innerHTML = `
    <div class="dashboard-header-modern">
      <div class="equipment-info-header">
        <div class="equipment-icon">${user?.avatar || '🚂'}</div>
        <div class="equipment-details">
          <h1 class="equipment-name">${equipment.type || 'Моя техника'}</h1>
          ${equipment.model ? `<p class="equipment-model">${equipment.model} ${equipment.year ? '• ' + equipment.year : ''}</p>` : ''}
          <p class="dashboard-period">${getMonthName(now.getMonth())} ${now.getFullYear()}</p>
        </div>
      </div>
      ${equipment.hourlyRate ? `
        <div class="rate-badge">
          <span class="rate-value">${auth.formatCurrency(equipment.hourlyRate, user?.currency)}/ч</span>
        </div>
      ` : ''}
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-value">${stats.workedDays}</div>
        <div class="stat-label">Рабочих дней</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${stats.totalHours}ч</div>
        <div class="stat-label">Отработано</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${stats.monthEngineHours}</div>
        <div class="stat-label">Моточасов</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${stats.totalFuel}</div>
        <div class="stat-label">Литров топлива</div>
      </div>
    </div>

    <section class="section">
      <h2 class="section-title">Быстрые действия</h2>
      <div class="quick-actions">
        <div class="quick-action-card" onclick="router.navigate('shifts')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="4" width="18" height="18" rx="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
          <span>Добавить смену</span>
        </div>
        <div class="quick-action-card" onclick="router.navigate('engine-hours')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
          <span>Записать моточасы</span>
        </div>
        <div class="quick-action-card" onclick="router.navigate('fuel')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 22v-7a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v7"></path>
            <path d="M14 14v-3a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v3"></path>
            <path d="M9 13V8a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v5"></path>
          </svg>
          <span>Заправка</span>
        </div>
        <div class="quick-action-card" onclick="router.navigate('stations')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M5 17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-1"></path>
            <polygon points="12 15 17 21 7 21 12 15"></polygon>
          </svg>
          <span>Маршрут</span>
        </div>
      </div>
    </section>

    <section class="section">
      <h2 class="section-title">Детальная статистика</h2>
      <div class="card">
        <div class="list">
          <div class="list-item">
            <div class="list-item-content">
              <div class="list-item-title">Общий счётчик моточасов</div>
              <div class="list-item-subtitle">Наработка техники</div>
            </div>
            <span class="stat-value" style="font-size: 1.25rem;">${stats.totalOdometer}</span>
          </div>
          <div class="list-item">
            <div class="list-item-content">
              <div class="list-item-title">Средний расход топлива</div>
              <div class="list-item-subtitle">Литров на моточас</div>
            </div>
            <span class="stat-value" style="font-size: 1.25rem;">${stats.avgConsumption}</span>
          </div>
          <div class="list-item">
            <div class="list-item-content">
              <div class="list-item-title">Переработки</div>
              <div class="list-item-subtitle">За текущий месяц</div>
            </div>
            <span class="badge badge-warning">${stats.overtimeHours}ч</span>
          </div>
          <div class="list-item">
            <div class="list-item-content">
              <div class="list-item-title">Посещено станций</div>
              <div class="list-item-subtitle">Уникальных</div>
            </div>
            <span class="stat-value" style="font-size: 1.25rem;">${stats.stationsVisited}</span>
          </div>
        </div>
      </div>
    </section>
  `;
}

/**
 * Инициализация модуля
 */
export function init() {
  console.log('Дашборд инициализирован');
}
