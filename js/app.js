/**
 * Главный файл приложения ЖДСМ Ассистент
 * С поддержкой авторизации пользователей
 */

import * as router from './router.js';
import * as storage from './storage.js';
import * as auth from './auth.js';
import authScreen from './modules/auth-screen.js';
import profileModule from './modules/profile.js';
import analyticsModule from './modules/analytics.js';

/**
 * Инициализация Service Worker
 */
function initServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js')
        .then((registration) => {
          console.log('SW зарегистрирован:', registration.scope);
        })
        .catch((error) => {
          console.log('Ошибка регистрации SW:', error);
        });
    });
  }
}

/**
 * Генерация частиц для фона
 */
function initParticles() {
  const container = document.getElementById('particles');
  if (!container) return;
  
  const particleCount = 30;
  
  for (let i = 0; i < particleCount; i++) {
    const particle = document.createElement('div');
    particle.className = 'particle';
    particle.style.left = Math.random() * 100 + '%';
    particle.style.animationDelay = Math.random() * 15 + 's';
    particle.style.animationDuration = (10 + Math.random() * 20) + 's';
    const size = 1 + Math.random() * 2;
    particle.style.width = size + 'px';
    particle.style.height = size + 'px';
    particle.style.opacity = 0.3 + Math.random() * 0.5;
    container.appendChild(particle);
  }
}

/**
 * Инициализация темы
 */
function initTheme() {
  document.documentElement.setAttribute('data-theme', 'dark');
  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.content = '#000000';
  }
}

/**
 * Предотвращение случайного закрытия
 */
function initBeforeUnload() {
  let isFormDirty = false;
  
  window.addEventListener('beforeunload', (e) => {
    if (isFormDirty) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
  
  document.addEventListener('input', (e) => {
    if (e.target.closest('form')) {
      isFormDirty = true;
    }
  });
  
  document.addEventListener('submit', () => {
    isFormDirty = false;
  });
}

/**
 * Проверка авторизации
 */
async function checkAuth() {
  // Инициализировать auth
  auth.init();
  
  // Проверить авторизован ли пользователь
  if (auth.isAuthenticated()) {
    // Показать приложение
    authScreen.hideAuthScreen();
    return true;
  } else {
    // Показать экран авторизации
    authScreen.showAuthScreen(() => {
      // После успешной авторизации
      authScreen.hideAuthScreen();
      // Перезагрузить роутер
      router.init();
    });
    return false;
  }
}

/**
 * Утилита для показа уведомлений
 */
window.showToast = function(message, type = 'success', duration = 3000) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  
  requestAnimationFrame(() => {
    toast.classList.add('active');
  });
  
  setTimeout(() => {
    toast.classList.remove('active');
    setTimeout(() => toast.remove(), 300);
  }, duration);
};

/**
 * Утилита для работы с модальными окнами
 */
window.modal = {
  open(content, options = {}) {
    const overlay = document.getElementById('modal-overlay');
    const existingModal = document.querySelector('.modal');
    if (existingModal) existingModal.remove();
    
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = content;
    document.body.appendChild(modal);
    
    const closeOnOverlay = options.closeOnOverlay !== false;
    overlay.onclick = closeOnOverlay ? () => this.close() : null;
    
    requestAnimationFrame(() => {
      overlay.classList.add('active');
      modal.classList.add('active');
    });
    
    return modal;
  },
  
  close() {
    const overlay = document.getElementById('modal-overlay');
    const modal = document.querySelector('.modal');
    
    if (modal) modal.classList.remove('active');
    if (overlay) overlay.classList.remove('active');
    
    setTimeout(() => {
      if (modal) modal.remove();
    }, 300);
  }
};

/**
 * Утилита для форматирования даты
 */
window.formatDate = function(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
};

/**
 * Утилита для форматирования времени
 */
window.formatTime = function(timeString) {
  if (!timeString) return '--:--';
  return timeString;
};

/**
 * Утилита для получения текущей даты
 */
window.getToday = function() {
  return new Date().toISOString().split('T')[0];
};

/**
 * Утилита для получения названия месяца
 */
window.getMonthName = function(monthIndex) {
  const months = [
    'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
  ];
  return months[monthIndex];
};

/**
 * Главная инициализация приложения
 */
async function init() {
  console.log('🚂 ЖДСМ Ассистент запускается...');
  
  // Инициализация компонентов
  initTheme();
  initServiceWorker();
  initBeforeUnload();
  initParticles();
  
  // Инициализация модулей
  profileModule.init();
  analyticsModule.init();
  
  // Проверка авторизации
  const isAuth = await checkAuth();
  
  if (isAuth) {
    // Инициализация роутера
    router.init();
    console.log('✅ Приложение готово к работе');
  }
}

// Запуск при загрузке DOM
document.addEventListener('DOMContentLoaded', init);

// Экспорт для других модулей
export { storage, auth };
