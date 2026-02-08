/**
 * Модуль профиля пользователя
 * Управление данными и техникой
 */

import * as auth from '../auth.js';
import * as storage from '../storage.js';

let currentUser = null;

/**
 * Рендер страницы профиля
 */
export function render(container) {
  currentUser = auth.getCurrentUser();
  if (!currentUser) {
    container.innerHTML = '<div class="empty-state">Ошибка загрузки профиля</div>';
    return;
  }
  
  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Профиль</h1>
    </div>
    
    ${renderProfileCard()}
    ${renderEquipmentCard()}
    ${renderFuelNormsCard()}
    ${renderSettingsCard()}
    ${renderDangerZone()}
  `;
  
  attachEventListeners(container);
}

/**
 * Рендер карточки профиля
 */
function renderProfileCard() {
  return `
    <div class="card profile-card">
      <div class="profile-header">
        <div class="profile-avatar" id="edit-avatar">${currentUser.avatar}</div>
        <div class="profile-info">
          <h2 class="profile-name" id="edit-name">${currentUser.name}</h2>
          <p class="profile-subtitle">Нажмите для редактирования</p>
        </div>
      </div>
    </div>
  `;
}

/**
 * Рендер карточки техники
 */
function renderEquipmentCard() {
  const eq = currentUser.equipment || {};
  
  return `
    <div class="card">
      <div class="card-header">
        <span class="card-title">Моя техника</span>
        <button class="btn btn-ghost btn-sm" id="edit-equipment">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
      </div>
      
      <div class="equipment-info">
        <div class="info-row">
          <span class="info-label">Тип</span>
          <span class="info-value">${eq.type || 'Не указано'}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Модель</span>
          <span class="info-value">${eq.model || 'Не указано'}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Год выпуска</span>
          <span class="info-value">${eq.year || 'Не указано'}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Ставка/час</span>
          <span class="info-value">${eq.hourlyRate ? auth.formatCurrency(eq.hourlyRate, currentUser.currency) : 'Не указано'}</span>
        </div>
      </div>
    </div>
  `;
}

/**
 * Рендер нормативов топлива
 */
function renderFuelNormsCard() {
  const norms = currentUser.equipment?.fuelNorms || [];
  
  return `
    <div class="card">
      <div class="card-header">
        <span class="card-title">Нормы расхода топлива</span>
        <button class="btn btn-primary btn-sm" id="add-norm">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Добавить
        </button>
      </div>
      
      ${norms.length === 0 ? `
        <div class="empty-state-small">
          <p>Нет нормативов</p>
          <p class="text-muted">Добавьте первый период</p>
        </div>
      ` : `
        <div class="norms-list">
          ${norms.map((norm, index) => `
            <div class="norm-item" data-index="${index}">
              <div class="norm-period">
                ${formatDate(norm.startDate)} - ${formatDate(norm.endDate)}
              </div>
              <div class="norm-values">
                ${norm.summer ? `<span class="norm-badge summer">Раб: ${norm.summer} л/ч</span>` : ''}
                ${norm.winter ? `<span class="norm-badge winter">Хол: ${norm.winter} л/ч</span>` : ''}
              </div>
              <button class="btn btn-ghost btn-icon btn-sm delete-norm" data-index="${index}">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
              </button>
            </div>
          `).join('')}
        </div>
      `}
    </div>
  `;
}

/**
 * Рендер настроек
 */
function renderSettingsCard() {
  return `
    <div class="card">
      <div class="card-header">
        <span class="card-title">Настройки</span>
      </div>
      
      <div class="settings-list">
        <div class="setting-item">
          <div class="setting-info">
            <span class="setting-label">Валюта</span>
            <span class="setting-value" id="current-currency">${getCurrencyName(currentUser.currency)}</span>
          </div>
          <select class="form-select currency-select" id="change-currency">
            <option value="RUB" ${currentUser.currency === 'RUB' ? 'selected' : ''}>₽ Рубль</option>
            <option value="USD" ${currentUser.currency === 'USD' ? 'selected' : ''}>$ Доллар</option>
            <option value="EUR" ${currentUser.currency === 'EUR' ? 'selected' : ''}>€ Евро</option>
          </select>
        </div>
        
        <div class="setting-item" id="change-pin-item">
          <div class="setting-info">
            <span class="setting-label">PIN-код</span>
            <span class="setting-value">Изменить</span>
          </div>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="9 18 15 12 9 6"/>
          </svg>
        </div>
      </div>
    </div>
  `;
}

/**
 * Рендер опасной зоны
 */
function renderDangerZone() {
  return `
    <div class="card danger-card">
      <div class="card-header">
        <span class="card-title">Опасная зона</span>
      </div>
      
      <button class="btn btn-danger btn-block" id="logout-btn">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
          <polyline points="16 17 21 12 16 7"/>
          <line x1="21" y1="12" x2="9" y2="12"/>
        </svg>
        Выйти из профиля
      </button>
    </div>
  `;
}

/**
 * Привязать обработчики
 */
function attachEventListeners(container) {
  // Редактирование имени
  const editName = container.querySelector('#edit-name');
  if (editName) {
    editName.addEventListener('click', () => showEditNameModal());
  }
  
  // Редактирование аватара
  const editAvatar = container.querySelector('#edit-avatar');
  if (editAvatar) {
    editAvatar.addEventListener('click', () => showEditAvatarModal());
  }
  
  // Редактирование техники
  const editEquipment = container.querySelector('#edit-equipment');
  if (editEquipment) {
    editEquipment.addEventListener('click', () => showEditEquipmentModal());
  }
  
  // Добавить норматив
  const addNorm = container.querySelector('#add-norm');
  if (addNorm) {
    addNorm.addEventListener('click', () => showAddNormModal());
  }
  
  // Удалить норматив
  container.querySelectorAll('.delete-norm').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const index = parseInt(btn.dataset.index);
      deleteNorm(index);
    });
  });
  
  // Изменение валюты
  const currencySelect = container.querySelector('#change-currency');
  if (currencySelect) {
    currencySelect.addEventListener('change', (e) => {
      auth.updateProfile({ currency: e.target.value });
      currentUser = auth.getCurrentUser();
      render(container);
      showToast('Валюта изменена');
    });
  }
  
  // Изменить PIN
  const changePin = container.querySelector('#change-pin-item');
  if (changePin) {
    changePin.addEventListener('click', () => showChangePinModal());
  }
  
  // Выйти
  const logoutBtn = container.querySelector('#logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      if (confirm('Выйти из профиля?')) {
        auth.logout();
        window.location.reload();
      }
    });
  }
}

/**
 * Показать модалку редактирования имени
 */
function showEditNameModal() {
  const content = `
    <div class="modal-header">
      <h2 class="modal-title">Изменить имя</h2>
      <button class="modal-close" onclick="modal.close()">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"/>
          <line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </div>
    <div class="modal-body">
      <div class="form-group">
        <label class="form-label">Имя</label>
        <input type="text" class="form-input" id="new-name" value="${currentUser.name}" maxlength="20">
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="modal.close()">Отмена</button>
      <button class="btn btn-primary" onclick="window.profileModule.saveName()">Сохранить</button>
    </div>
  `;
  
  modal.open(content);
}

/**
 * Сохранить имя
 */
export function saveName() {
  const name = document.getElementById('new-name').value.trim();
  if (name) {
    auth.updateProfile({ name });
    modal.close();
    render(document.getElementById('main-content'));
    showToast('Имя изменено');
  }
}

/**
 * Показать модалку редактирования аватара
 */
function showEditAvatarModal() {
  const avatars = auth.getDefaultAvatars();
  
  const content = `
    <div class="modal-header">
      <h2 class="modal-title">Выбрать аватар</h2>
      <button class="modal-close" onclick="modal.close()">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"/>
          <line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </div>
    <div class="modal-body">
      <div class="avatar-grid">
        ${avatars.map(avatar => `
          <div class="avatar-option-large ${avatar === currentUser.avatar ? 'selected' : ''}" 
               data-avatar="${avatar}" onclick="window.profileModule.selectAvatar('${avatar}')">
            ${avatar}
          </div>
        `).join('')}
      </div>
    </div>
  `;
  
  modal.open(content);
}

/**
 * Выбрать аватар
 */
export function selectAvatar(avatar) {
  auth.updateProfile({ avatar });
  modal.close();
  render(document.getElementById('main-content'));
  showToast('Аватар изменен');
}

/**
 * Показать модалку редактирования техники
 */
function showEditEquipmentModal() {
  const eq = currentUser.equipment || {};
  
  const content = `
    <div class="modal-header">
      <h2 class="modal-title">Моя техника</h2>
      <button class="modal-close" onclick="modal.close()">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"/>
          <line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </div>
    <div class="modal-body">
      <div class="form-group">
        <label class="form-label">Тип техники</label>
        <input type="text" class="form-input" id="eq-type" value="${eq.type || ''}" placeholder="Например: Электробалластёр">
      </div>
      <div class="form-group">
        <label class="form-label">Модель</label>
        <input type="text" class="form-input" id="eq-model" value="${eq.model || ''}" placeholder="Например: БП-30">
      </div>
      <div class="form-group">
        <label class="form-label">Год выпуска</label>
        <input type="number" class="form-input" id="eq-year" value="${eq.year || ''}" min="1950" max="${new Date().getFullYear()}">
      </div>
      <div class="form-group">
        <label class="form-label">Ставка оплаты (в час)</label>
        <input type="number" class="form-input" id="eq-rate" value="${eq.hourlyRate || ''}" min="0" step="0.01">
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="modal.close()">Отмена</button>
      <button class="btn btn-primary" onclick="window.profileModule.saveEquipment()">Сохранить</button>
    </div>
  `;
  
  modal.open(content);
}

/**
 * Сохранить технику
 */
export function saveEquipment() {
  const equipment = {
    type: document.getElementById('eq-type').value.trim(),
    model: document.getElementById('eq-model').value.trim(),
    year: parseInt(document.getElementById('eq-year').value) || null,
    hourlyRate: parseFloat(document.getElementById('eq-rate').value) || 0,
    fuelNorms: currentUser.equipment?.fuelNorms || []
  };
  
  auth.updateProfile({ equipment });
  modal.close();
  render(document.getElementById('main-content'));
  showToast('Данные техники сохранены');
}

/**
 * Показать модалку добавления норматива
 */
function showAddNormModal() {
  const today = new Date().toISOString().split('T')[0];
  
  const content = `
    <div class="modal-header">
      <h2 class="modal-title">Новый норматив</h2>
      <button class="modal-close" onclick="modal.close()">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"/>
          <line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </div>
    <div class="modal-body">
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Начало периода</label>
          <input type="date" class="form-input" id="norm-start" value="${today}">
        </div>
        <div class="form-group">
          <label class="form-label">Конец периода</label>
          <input type="date" class="form-input" id="norm-end" value="${today}">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Рабочий расход (л/ч)</label>
          <input type="number" class="form-input" id="norm-summer" step="0.1" min="0" placeholder="15.5">
        </div>
        <div class="form-group">
          <label class="form-label">Холостой расход (л/ч)</label>
          <input type="number" class="form-input" id="norm-winter" step="0.1" min="0" placeholder="18.2">
        </div>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="modal.close()">Отмена</button>
      <button class="btn btn-primary" onclick="window.profileModule.saveNorm()">Добавить</button>
    </div>
  `;
  
  modal.open(content);
}

/**
 * Сохранить норматив
 */
export function saveNorm() {
  const startDate = document.getElementById('norm-start').value;
  const endDate = document.getElementById('norm-end').value;
  const summer = parseFloat(document.getElementById('norm-summer').value) || null;
  const winter = parseFloat(document.getElementById('norm-winter').value) || null;
  
  if (!startDate || !endDate) {
    showToast('Укажите даты периода', 'error');
    return;
  }
  
  if (!summer && !winter) {
    showToast('Укажите хотя бы одну норму', 'error');
    return;
  }
  
  const fuelNorms = [...(currentUser.equipment?.fuelNorms || [])];
  fuelNorms.push({ startDate, endDate, summer, winter });
  
  const equipment = {
    ...currentUser.equipment,
    fuelNorms
  };
  
  auth.updateProfile({ equipment });
  modal.close();
  render(document.getElementById('main-content'));
  showToast('Норматив добавлен');
}

/**
 * Удалить норматив
 */
function deleteNorm(index) {
  if (!confirm('Удалить этот норматив?')) return;
  
  const fuelNorms = [...(currentUser.equipment?.fuelNorms || [])];
  fuelNorms.splice(index, 1);
  
  const equipment = {
    ...currentUser.equipment,
    fuelNorms
  };
  
  auth.updateProfile({ equipment });
  render(document.getElementById('main-content'));
  showToast('Норматив удален');
}

/**
 * Показать модалку смены PIN
 */
function showChangePinModal() {
  const content = `
    <div class="modal-header">
      <h2 class="modal-title">Изменить PIN</h2>
      <button class="modal-close" onclick="modal.close()">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"/>
          <line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </div>
    <div class="modal-body">
      <div class="form-group">
        <label class="form-label">Новый PIN (4 цифры)</label>
        <input type="password" class="form-input pin-input" id="new-pin" maxlength="4" pattern="[0-9]*" inputmode="numeric">
      </div>
      <div class="form-group">
        <label class="form-label">Подтвердите PIN</label>
        <input type="password" class="form-input pin-input" id="confirm-pin" maxlength="4" pattern="[0-9]*" inputmode="numeric">
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="modal.close()">Отмена</button>
      <button class="btn btn-primary" onclick="window.profileModule.savePin()">Сохранить</button>
    </div>
  `;
  
  modal.open(content);
  
  // Только цифры
  setTimeout(() => {
    document.querySelectorAll('.pin-input').forEach(input => {
      input.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/[^0-9]/g, '').slice(0, 4);
      });
    });
  }, 100);
}

/**
 * Сохранить PIN
 */
export function savePin() {
  const newPin = document.getElementById('new-pin').value;
  const confirmPin = document.getElementById('confirm-pin').value;
  
  if (newPin.length !== 4) {
    showToast('PIN должен содержать 4 цифры', 'error');
    return;
  }
  
  if (newPin !== confirmPin) {
    showToast('PIN-коды не совпадают', 'error');
    return;
  }
  
  auth.updateProfile({ pin: newPin });
  modal.close();
  showToast('PIN изменен');
}

/**
 * Форматировать дату
 */
function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

/**
 * Получить название валюты
 */
function getCurrencyName(currency) {
  const names = {
    'RUB': '₽ Рубль',
    'USD': '$ Доллар',
    'EUR': '€ Евро'
  };
  return names[currency] || currency;
}

/**
 * Инициализация
 */
export function init() {
  window.profileModule = {
    saveName,
    selectAvatar,
    saveEquipment,
    saveNorm,
    savePin
  };
}

export default {
  render,
  init
};
