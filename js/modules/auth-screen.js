/**
 * Модуль экрана авторизации
 * UI для входа с PIN-клавиатурой
 */

import * as auth from '../auth.js';
import * as storage from '../storage.js';

let currentScreen = 'select-user'; // select-user, enter-pin, register
let onSuccessCallback = null;

/**
 * Рендер экрана авторизации
 */
export function renderAuthScreen(container, onSuccess) {
  onSuccessCallback = onSuccess;
  currentScreen = auth.hasUsers() ? 'select-user' : 'register';
  
  container.innerHTML = `
    <div id="auth-container" class="auth-container">
      ${renderScreen()}
    </div>
  `;
  
  attachEventListeners();
}

/**
 * Рендер текущего экрана
 */
function renderScreen() {
  switch (currentScreen) {
    case 'select-user':
      return renderSelectUser();
    case 'enter-pin':
      return renderEnterPin();
    case 'register':
      return renderRegister();
    default:
      return renderSelectUser();
  }
}

/**
 * Рендер выбора пользователя
 */
function renderSelectUser() {
  const users = auth.getAllUsers();
  
  return `
    <div class="auth-screen">
      <div class="auth-header">
        <h1 class="auth-title">Добро пожаловать</h1>
        <p class="auth-subtitle">Выберите профиль</p>
      </div>
      
      <div class="users-grid">
        ${users.map(user => `
          <div class="user-card" data-user-id="${user.id}">
            <div class="user-avatar">${user.avatar}</div>
            <div class="user-name">${user.name}</div>
          </div>
        `).join('')}
        
        <div class="user-card add-user" id="add-user-btn">
          <div class="user-avatar add">+</div>
          <div class="user-name">Добавить</div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Рендер ввода PIN
 */
function renderEnterPin() {
  const user = auth.getSelectedUser();
  
  return `
    <div class="auth-screen">
      <div class="auth-header">
        <button class="auth-back" id="back-btn">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
        </button>
        <div class="user-avatar large">${user.avatar}</div>
        <h1 class="auth-title">${user.name}</h1>
        <p class="auth-subtitle">Введите PIN-код</p>
      </div>
      
      <div class="pin-display">
        <div class="pin-dots">
          <div class="pin-dot" data-index="0"></div>
          <div class="pin-dot" data-index="1"></div>
          <div class="pin-dot" data-index="2"></div>
          <div class="pin-dot" data-index="3"></div>
        </div>
      </div>
      
      <div class="pin-keyboard">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => `
          <button class="pin-key" data-digit="${num}">${num}</button>
        `).join('')}
        <button class="pin-key disabled" disabled></button>
        <button class="pin-key" data-digit="0">0</button>
        <button class="pin-key pin-backspace" id="backspace-btn">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/>
            <line x1="18" y1="9" x2="12" y2="15"/>
            <line x1="12" y1="9" x2="18" y2="15"/>
          </svg>
        </button>
      </div>
    </div>
  `;
}

/**
 * Рендер регистрации
 */
function renderRegister() {
  const avatars = auth.getDefaultAvatars();
  
  return `
    <div class="auth-screen">
      <div class="auth-header">
        <h1 class="auth-title">Создать профиль</h1>
        <p class="auth-subtitle">Заполните информацию</p>
      </div>
      
      <form class="register-form" id="register-form">
        <div class="form-group">
          <label class="form-label">Имя</label>
          <input type="text" class="form-input" id="reg-name" placeholder="Ваше имя" required>
        </div>
        
        <div class="form-group">
          <label class="form-label">PIN-код (4 цифры)</label>
          <input type="password" class="form-input pin-input" id="reg-pin" 
                 placeholder="0000" maxlength="4" pattern="[0-9]{4}" required>
        </div>
        
        <div class="form-group">
          <label class="form-label">Валюта</label>
          <select class="form-select" id="reg-currency">
            <option value="RUB">Рубль (₽)</option>
            <option value="USD">Доллар ($)</option>
            <option value="EUR">Евро (€)</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label">Аватар</label>
          <div class="avatar-selector">
            ${avatars.map((avatar, index) => `
              <div class="avatar-option ${index === 0 ? 'selected' : ''}" data-avatar="${avatar}">
                ${avatar}
              </div>
            `).join('')}
          </div>
        </div>
        
        <button type="submit" class="btn btn-primary btn-block">Создать профиль</button>
        
        ${auth.hasUsers() ? `
          <button type="button" class="btn btn-ghost btn-block" id="cancel-register">
            Отмена
          </button>
        ` : ''}
      </form>
    </div>
  `;
}

/**
 * Обновить отображение PIN точек
 */
function updatePinDots() {
  const pinLength = auth.getPinBuffer().length;
  document.querySelectorAll('.pin-dot').forEach((dot, index) => {
    dot.classList.toggle('filled', index < pinLength);
  });
}

/**
 * Показать ошибку PIN
 */
function showPinError() {
  const dots = document.querySelector('.pin-dots');
  dots.classList.add('error');
  
  setTimeout(() => {
    dots.classList.remove('error');
    auth.clearPinBuffer();
    updatePinDots();
  }, 500);
}

/**
 * Обработать ввод PIN
 */
function handlePinInput() {
  const pinLength = auth.getPinBuffer().length;
  updatePinDots();
  
  if (pinLength === 4) {
    setTimeout(() => {
      if (auth.verifyPin()) {
        onSuccessCallback();
      } else {
        showPinError();
      }
    }, 200);
  }
}

/**
 * Привязать обработчики событий
 */
function attachEventListeners() {
  const container = document.getElementById('auth-container');
  if (!container) return;
  
  // Выбор пользователя
  container.querySelectorAll('.user-card[data-user-id]').forEach(card => {
    card.addEventListener('click', () => {
      const userId = card.dataset.userId;
      auth.selectUser(userId);
      currentScreen = 'enter-pin';
      renderAuthScreen(container.parentElement, onSuccessCallback);
    });
  });
  
  // Добавить пользователя
  const addBtn = container.querySelector('#add-user-btn');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      currentScreen = 'register';
      renderAuthScreen(container.parentElement, onSuccessCallback);
    });
  }
  
  // Назад
  const backBtn = container.querySelector('#back-btn');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      currentScreen = 'select-user';
      auth.clearPinBuffer();
      renderAuthScreen(container.parentElement, onSuccessCallback);
    });
  }
  
  // PIN клавиатура
  container.querySelectorAll('.pin-key[data-digit]').forEach(key => {
    key.addEventListener('click', () => {
      const digit = key.dataset.digit;
      auth.addPinDigit(digit);
      handlePinInput();
    });
  });
  
  // Backspace
  const backspaceBtn = container.querySelector('#backspace-btn');
  if (backspaceBtn) {
    backspaceBtn.addEventListener('click', () => {
      auth.removePinDigit();
      updatePinDots();
    });
  }
  
  // Форма регистрации
  const form = container.querySelector('#register-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const name = document.getElementById('reg-name').value.trim();
      const pin = document.getElementById('reg-pin').value;
      const currency = document.getElementById('reg-currency').value;
      const selectedAvatar = container.querySelector('.avatar-option.selected');
      const avatar = selectedAvatar ? selectedAvatar.dataset.avatar : '👤';
      
      if (name && pin.length === 4) {
        const user = auth.createUser({
          name,
          pin,
          currency,
          avatar
        });
        
        if (user) {
          onSuccessCallback();
        }
      }
    });
    
    // Выбор аватара
    container.querySelectorAll('.avatar-option').forEach(option => {
      option.addEventListener('click', () => {
        container.querySelectorAll('.avatar-option').forEach(o => o.classList.remove('selected'));
        option.classList.add('selected');
      });
    });
    
    // Только цифры в PIN
    const pinInput = document.getElementById('reg-pin');
    if (pinInput) {
      pinInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/[^0-9]/g, '').slice(0, 4);
      });
    }
  }
  
  // Отмена регистрации
  const cancelBtn = container.querySelector('#cancel-register');
  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => {
      currentScreen = 'select-user';
      renderAuthScreen(container.parentElement, onSuccessCallback);
    });
  }
}

/**
 * Показать экран авторизации
 */
export function showAuthScreen(onSuccess) {
  const app = document.getElementById('app');
  if (!app) return;
  
  // Скрыть основное приложение
  app.style.display = 'none';
  
  // Создать контейнер для авторизации
  let authContainer = document.getElementById('auth-wrapper');
  if (!authContainer) {
    authContainer = document.createElement('div');
    authContainer.id = 'auth-wrapper';
    authContainer.className = 'auth-wrapper';
    document.body.appendChild(authContainer);
  }
  
  authContainer.style.display = 'block';
  
  renderAuthScreen(authContainer, () => {
    // Успешная авторизация
    authContainer.style.display = 'none';
    app.style.display = 'flex';
    if (onSuccess) onSuccess();
  });
}

/**
 * Скрыть экран авторизации
 */
export function hideAuthScreen() {
  const authContainer = document.getElementById('auth-wrapper');
  const app = document.getElementById('app');
  
  if (authContainer) authContainer.style.display = 'none';
  if (app) app.style.display = 'flex';
}

export default {
  renderAuthScreen,
  showAuthScreen,
  hideAuthScreen
};
