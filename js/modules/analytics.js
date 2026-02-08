/**
 * Модуль аналитики и графиков
 */

import * as auth from '../auth.js';
import * as storage from '../storage.js';

// Chart.js будет загружен динамически
let Chart = null;

/**
 * Загрузить Chart.js
 */
async function loadChartJS() {
  if (Chart) return Chart;
  
  // Динамический импорт Chart.js
  const module = await import('https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js');
  Chart = module.default || window.Chart;
  
  // Настройка темы
  Chart.defaults.color = '#94A3B8';
  Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.1)';
  Chart.defaults.font.family = "'Fira Sans', sans-serif";
  
  return Chart;
}

/**
 * Рендер страницы аналитики
 */
export async function render(container) {
  const user = auth.getCurrentUser();
  if (!user) {
    container.innerHTML = '<div class="empty-state">Ошибка загрузки</div>';
    return;
  }
  
  // Загрузить Chart.js
  await loadChartJS();
  
  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Аналитика</h1>
    </div>
    
    ${renderPeriodSelector()}
    ${renderKpiCards()}
    ${renderCharts()}
  `;
  
  // Инициализировать графики
  setTimeout(() => {
    initCharts();
    attachEventListeners();
  }, 100);
}

/**
 * Рендер выбора периода
 */
function renderPeriodSelector() {
  return `
    <div class="period-selector">
      <button class="period-btn" data-period="3">3 мес</button>
      <button class="period-btn active" data-period="6">6 мес</button>
      <button class="period-btn" data-period="12">1 год</button>
      <button class="period-btn" data-period="all">Все</button>
    </div>
  `;
}

/**
 * Рендер KPI карточек
 */
function renderKpiCards() {
  const stats = calculateStats(6); // По умолчанию 6 месяцев
  const user = auth.getCurrentUser();
  
  return `
    <div class="stats-grid kpi-grid">
      <div class="stat-card kpi-card">
        <div class="kpi-value">${auth.formatCurrency(stats.totalEarnings, user.currency)}</div>
        <div class="kpi-label">Заработок</div>
      </div>
      <div class="stat-card kpi-card">
        <div class="kpi-value">${stats.totalHours}ч</div>
        <div class="kpi-label">Моточасы</div>
      </div>
      <div class="stat-card kpi-card">
        <div class="kpi-value">${stats.totalFuel}л</div>
        <div class="kpi-label">Топливо</div>
      </div>
      <div class="stat-card kpi-card">
        <div class="kpi-value">${stats.avgConsumption.toFixed(1)}</div>
        <div class="kpi-label">Л/моточас</div>
      </div>
    </div>
  `;
}

/**
 * Рендер контейнеров для графиков
 */
function renderCharts() {
  return `
    <div class="charts-container">
      <div class="chart-card">
        <div class="chart-header">
          <h3 class="chart-title">Заработок</h3>
          <span class="chart-subtitle">по месяцам</span>
        </div>
        <div class="chart-wrapper">
          <canvas id="earnings-chart"></canvas>
        </div>
      </div>
      
      <div class="chart-card">
        <div class="chart-header">
          <h3 class="chart-title">Моточасы</h3>
          <span class="chart-subtitle">динамика</span>
        </div>
        <div class="chart-wrapper">
          <canvas id="hours-chart"></canvas>
        </div>
      </div>
      
      <div class="chart-card">
        <div class="chart-header">
          <h3 class="chart-title">Расход топлива</h3>
          <span class="chart-subtitle">факт vs норматив</span>
        </div>
        <div class="chart-wrapper">
          <canvas id="fuel-chart"></canvas>
        </div>
      </div>
      
      <div class="chart-card">
        <div class="chart-header">
          <h3 class="chart-title">Распределение смен</h3>
          <span class="chart-subtitle">по типам</span>
        </div>
        <div class="chart-wrapper doughnut-wrapper">
          <canvas id="shifts-chart"></canvas>
        </div>
      </div>
    </div>
  `;
}

/**
 * Инициализировать графики
 */
function initCharts() {
  const period = 6; // По умолчанию
  
  initEarningsChart(period);
  initHoursChart(period);
  initFuelChart(period);
  initShiftsChart();
}

/**
 * График заработка
 */
function initEarningsChart(period) {
  const ctx = document.getElementById('earnings-chart');
  if (!ctx) return;
  
  const data = getMonthlyData(period);
  const user = auth.getCurrentUser();
  
  new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.labels,
      datasets: [{
        label: 'Заработок',
        data: data.earnings,
        borderColor: '#22C55E',
        backgroundColor: (context) => {
          const ctx = context.chart.ctx;
          const gradient = ctx.createLinearGradient(0, 0, 0, 200);
          gradient.addColorStop(0, 'rgba(34, 197, 94, 0.3)');
          gradient.addColorStop(1, 'rgba(34, 197, 94, 0)');
          return gradient;
        },
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#22C55E',
        pointBorderColor: '#000',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          titleColor: '#fff',
          bodyColor: '#fff',
          borderColor: 'rgba(255, 255, 255, 0.1)',
          borderWidth: 1,
          padding: 12,
          callbacks: {
            label: (context) => {
              return auth.formatCurrency(context.parsed.y, user.currency);
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false }
        },
        y: {
          beginAtZero: true,
          ticks: {
            callback: (value) => {
              return value >= 1000 ? (value/1000).toFixed(0) + 'k' : value;
            }
          }
        }
      }
    }
  });
}

/**
 * График моточасов
 */
function initHoursChart(period) {
  const ctx = document.getElementById('hours-chart');
  if (!ctx) return;
  
  const data = getMonthlyData(period);
  
  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: data.labels,
      datasets: [{
        label: 'Моточасы',
        data: data.hours,
        backgroundColor: '#3B82F6',
        borderRadius: 6,
        borderSkipped: false
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        x: {
          grid: { display: false }
        },
        y: {
          beginAtZero: true
        }
      }
    }
  });
}

/**
 * График топлива
 */
function initFuelChart(period) {
  const ctx = document.getElementById('fuel-chart');
  if (!ctx) return;
  
  const data = getMonthlyData(period);
  
  new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.labels,
      datasets: [
        {
          label: 'Факт',
          data: data.fuel,
          borderColor: '#EAB308',
          backgroundColor: 'rgba(234, 179, 8, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 3
        },
        {
          label: 'Норматив',
          data: data.fuelNorm,
          borderColor: '#64748B',
          borderWidth: 2,
          borderDash: [5, 5],
          fill: false,
          pointRadius: 0
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: {
            usePointStyle: true,
            boxWidth: 8
          }
        }
      },
      scales: {
        x: {
          grid: { display: false }
        },
        y: {
          beginAtZero: true
        }
      }
    }
  });
}

/**
 * График распределения смен
 */
function initShiftsChart() {
  const ctx = document.getElementById('shifts-chart');
  if (!ctx) return;
  
  const shifts = storage.getAll('shifts');
  const types = { day: 0, night: 0, holiday: 0, overtime: 0 };
  
  shifts.forEach(shift => {
    if (types[shift.type] !== undefined) {
      types[shift.type]++;
    }
  });
  
  const data = [types.day, types.night, types.holiday, types.overtime];
  const labels = ['Дневные', 'Ночные', 'Праздничные', 'Переработки'];
  const colors = ['#3B82F6', '#22C55E', '#EAB308', '#EF4444'];
  
  new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: colors,
        borderWidth: 0,
        hoverOffset: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            usePointStyle: true,
            padding: 20
          }
        }
      }
    }
  });
}

/**
 * Получить данные по месяцам
 */
function getMonthlyData(months) {
  const labels = [];
  const earnings = [];
  const hours = [];
  const fuel = [];
  const fuelNorm = [];
  
  const now = new Date();
  const user = auth.getCurrentUser();
  
  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = date.getFullYear();
    const month = date.getMonth();
    
    const monthNames = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
    labels.push(monthNames[month]);
    
    // Получить данные за месяц
    const startDate = `${year}-${String(month + 1).padStart(2, '0')}-01`;
    const endDate = `${year}-${String(month + 1).padStart(2, '0')}-31`;
    
    // Заработок
    const shifts = storage.filterByDate('shifts', startDate, endDate);
    const monthEarnings = shifts.reduce((sum, shift) => {
      return sum + auth.calculateShiftPayment(shift, user.equipment?.hourlyRate || 0);
    }, 0);
    earnings.push(monthEarnings);
    
    // Моточасы
    const engineHours = storage.filterByDate('engineHours', startDate, endDate);
    const monthHours = engineHours.reduce((sum, eh) => sum + (eh.worked || 0), 0);
    hours.push(monthHours);
    
    // Топливо
    const fuelRecords = storage.filterByDate('fuel', startDate, endDate);
    const monthFuel = fuelRecords.reduce((sum, f) => sum + (f.liters || 0), 0);
    fuel.push(monthFuel);
    
    // Норматив (рабочий расход)
    const currentNorm = auth.getCurrentFuelNorm(user);
    const normLiters = monthHours * (currentNorm?.working || 15);
    fuelNorm.push(normLiters);
  }
  
  return { labels, earnings, hours, fuel, fuelNorm };
}

/**
 * Рассчитать статистику
 */
function calculateStats(months) {
  const data = getMonthlyData(months);
  
  return {
    totalEarnings: data.earnings.reduce((a, b) => a + b, 0),
    totalHours: data.hours.reduce((a, b) => a + b, 0),
    totalFuel: data.fuel.reduce((a, b) => a + b, 0),
    avgConsumption: data.hours.reduce((a, b) => a + b, 0) > 0 
      ? data.fuel.reduce((a, b) => a + b, 0) / data.hours.reduce((a, b) => a + b, 0)
      : 0
  };
}

/**
 * Привязать обработчики
 */
function attachEventListeners() {
  document.querySelectorAll('.period-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const period = parseInt(btn.dataset.period) || 'all';
      // Обновить графики
      updateCharts(period);
    });
  });
}

/**
 * Обновить графики
 */
function updateCharts(period) {
  // Очистить старые графики
  Chart.getChart('earnings-chart')?.destroy();
  Chart.getChart('hours-chart')?.destroy();
  Chart.getChart('fuel-chart')?.destroy();
  Chart.getChart('shifts-chart')?.destroy();
  
  // Пересоздать
  const months = period === 'all' ? 12 : period;
  initCharts(months);
  
  // Обновить KPI
  const stats = calculateStats(months);
  const user = auth.getCurrentUser();
  
  document.querySelector('.kpi-value').textContent = auth.formatCurrency(stats.totalEarnings, user.currency);
}

/**
 * Инициализация
 */
export function init() {
  // Графики инициализируются при рендере
}

export default {
  render,
  init
};
