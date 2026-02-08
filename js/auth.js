/**
 * Модуль авторизации
 * Управление пользователями и PIN-кодами
 */

import * as storage from './storage.js';

// Состояние авторизации
let currentUser = null;
let pinBuffer = '';
let selectedUserId = null;

/**
 * Инициализация авторизации
 */
export function init() {
  // Проверить миграцию старых данных
  storage.migrateLegacyData();
  
  // Проверить текущего пользователя
  currentUser = storage.getCurrentUser();
  return currentUser !== null;
}

/**
 * Проверить авторизацию
 */
export function isAuthenticated() {
  return currentUser !== null;
}

/**
 * Получить текущего пользователя
 */
export function getCurrentUser() {
  return currentUser;
}

/**
 * Выбрать пользователя
 */
export function selectUser(userId) {
  selectedUserId = userId;
  pinBuffer = '';
}

/**
 * Получить выбранного пользователя
 */
export function getSelectedUser() {
  if (!selectedUserId) return null;
  return storage.getUserById(selectedUserId);
}

/**
 * Добавить цифру в PIN
 */
export function addPinDigit(digit) {
  if (pinBuffer.length < 4) {
    pinBuffer += digit;
    return pinBuffer.length;
  }
  return 4;
}

/**
 * Удалить последнюю цифру PIN
 */
export function removePinDigit() {
  pinBuffer = pinBuffer.slice(0, -1);
  return pinBuffer.length;
}

/**
 * Получить текущий PIN буфер
 */
export function getPinBuffer() {
  return pinBuffer;
}

/**
 * Очистить PIN буфер
 */
export function clearPinBuffer() {
  pinBuffer = '';
}

/**
 * Проверить PIN
 */
export function verifyPin() {
  if (!selectedUserId || pinBuffer.length !== 4) {
    return false;
  }
  
  const isValid = storage.verifyPin(selectedUserId, pinBuffer);
  
  if (isValid) {
    storage.setCurrentUser(selectedUserId);
    currentUser = storage.getUserById(selectedUserId);
    pinBuffer = '';
    return true;
  }
  
  return false;
}

/**
 * Создать нового пользователя
 */
export function createUser(userData) {
  const user = storage.createUser(userData);
  if (user) {
    storage.setCurrentUser(user.id);
    currentUser = user;
  }
  return user;
}

/**
 * Выход
 */
export function logout() {
  storage.logout();
  currentUser = null;
  selectedUserId = null;
  pinBuffer = '';
}

/**
 * Обновить профиль
 */
export function updateProfile(updates) {
  if (!currentUser) return null;
  const updated = storage.updateUser(currentUser.id, updates);
  if (updated) {
    currentUser = updated;
  }
  return updated;
}

/**
 * Удалить пользователя
 */
export function deleteUser(userId) {
  const result = storage.deleteUser(userId);
  if (result && currentUser && currentUser.id === userId) {
    logout();
  }
  return result;
}

/**
 * Получить всех пользователей
 */
export function getAllUsers() {
  return storage.getAllUsers();
}

/**
 * Проверить существует ли пользователь
 */
export function hasUsers() {
  const users = storage.getAllUsers();
  return users.length > 0;
}

/**
 * Получить аватар по умолчанию
 */
export function getDefaultAvatars() {
  return ['👷', '🚂', '👨‍✈️', '🔧', '⚡', '🛤️', '📊', '💼'];
}

/**
 * Форматировать валюту
 */
export function formatCurrency(amount, currency = 'RUB') {
  const symbols = {
    'RUB': '₽',
    'USD': '$',
    'EUR': '€'
  };
  
  const symbol = symbols[currency] || currency;
  
  if (currency === 'RUB') {
    return `${amount.toLocaleString('ru-RU')} ${symbol}`;
  }
  
  return `${symbol}${amount.toLocaleString()}`;
}

/**
 * Расчет зарплаты за смену
 */
export function calculateShiftPayment(shift, hourlyRate) {
  if (!hourlyRate || shift.type === 'off') return 0;
  
  const rates = {
    'day': 1.0,
    'night': 1.5,
    'holiday': 2.0,
    'overtime': 1.5
  };
  
  const rate = rates[shift.type] || 1.0;
  return shift.hours * hourlyRate * rate;
}

/**
 * Получить текущий норматив топлива
 * Возвращает объект с рабочим и холостым расходом
 */
export function getCurrentFuelNorm(user = null) {
  const u = user || currentUser;
  if (!u || !u.equipment || !u.equipment.fuelNorms) return null;

  const now = new Date();
  const currentDate = now.toISOString().split('T')[0];

  // Найти активный норматив
  const norm = u.equipment.fuelNorms.find(n =>
    currentDate >= n.startDate && currentDate <= n.endDate
  );

  if (!norm) return null;

  // Возвращаем объект с обоими значениями
  return {
    working: norm.summer,
    idle: norm.winter
  };
}

/**
 * Получить рабочий норматив топлива
 */
export function getWorkingFuelNorm(user = null) {
  const norms = getCurrentFuelNorm(user);
  return norms?.working || null;
}

export default {
  init,
  isAuthenticated,
  getCurrentUser,
  selectUser,
  getSelectedUser,
  addPinDigit,
  removePinDigit,
  getPinBuffer,
  clearPinBuffer,
  verifyPin,
  createUser,
  logout,
  updateProfile,
  deleteUser,
  getAllUsers,
  hasUsers,
  getDefaultAvatars,
  formatCurrency,
  calculateShiftPayment,
  getCurrentFuelNorm
};
