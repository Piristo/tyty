/**
 * Простой роутер для SPA навигации
 */

const routes = {
  'dashboard': () => import('./modules/dashboard.js'),
  'shifts': () => import('./modules/shifts.js'),
  'engine-hours': () => import('./modules/engineHours.js'),
  'fuel': () => import('./modules/fuel.js'),
  'stations': () => import('./modules/stations.js'),
  'profile': () => import('./modules/profile.js'),
  'analytics': () => import('./modules/analytics.js')
};

let currentPage = null;

/**
 * Получить текущий хэш маршрута
 * @returns {string} Текущий маршрут
 */
function getCurrentRoute() {
  const hash = window.location.hash.slice(1) || 'dashboard';
  return hash.split('?')[0];
}

/**
 * Обновить активную навигацию
 * @param {string} page - Текущая страница
 */
function updateNavigation(page) {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
    if (item.dataset.page === page) {
      item.classList.add('active');
    }
  });
}

/**
 * Показать загрузчик
 */
function showLoader() {
  const main = document.getElementById('main-content');
  main.innerHTML = `
    <div class="empty-state">
      <div class="empty-state-icon">
        <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="2" class="animate-pulse">
          <circle cx="12" cy="12" r="10"></circle>
          <polyline points="12 6 12 12 16 14"></polyline>
        </svg>
      </div>
      <p class="empty-state-text">Загрузка...</p>
    </div>
  `;
}

/**
 * Показать ошибку
 * @param {string} message - Сообщение об ошибке
 */
function showError(message) {
  const main = document.getElementById('main-content');
  main.innerHTML = `
    <div class="empty-state">
      <div class="empty-state-icon">
        <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
      </div>
      <h3 class="empty-state-title">Ошибка загрузки</h3>
      <p class="empty-state-text">${message}</p>
      <button class="btn btn-primary" onclick="router.navigate('dashboard')">
        На главную
      </button>
    </div>
  `;
}

/**
 * Навигация к странице
 * @param {string} page - Название страницы
 */
export async function navigate(page) {
  if (!routes[page]) {
    page = 'dashboard';
  }
  
  if (currentPage === page) return;
  
  // Обновляем хэш
  window.location.hash = page;
  
  // Показываем загрузчик
  showLoader();
  updateNavigation(page);
  
  try {
    // Динамически загружаем модуль страницы
    const module = await routes[page]();
    
    // Рендерим страницу
    if (module.render) {
      const main = document.getElementById('main-content');
      main.innerHTML = '';
      main.className = 'main-content animate-fade-in';
      await module.render(main);
      currentPage = page;
      
      // Вызываем init если есть
      if (module.init) {
        await module.init();
      }
    }
  } catch (error) {
    console.error('Ошибка навигации:', error);
    showError('Не удалось загрузить страницу');
  }
}

/**
 * Инициализация роутера
 */
export function init() {
  // Обработка изменения хэша
  window.addEventListener('hashchange', () => {
    const page = getCurrentRoute();
    navigate(page);
  });
  
  // Первоначальная загрузка
  const initialPage = getCurrentRoute();
  navigate(initialPage);
}

// Экспортируем для глобального доступа
window.router = { navigate };
