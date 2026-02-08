/**
 * Модуль для работы с localStorage
 * Поддержка многопользовательской системы
 */

// Ключи для пользователей и авторизации
const AUTH_KEYS = {
  USERS: 'jdsm_users',
  CURRENT_USER: 'jdsm_current_user'
};

// Ключи для данных пользователя
const getUserDataKeys = (userId) => ({
  SHIFTS: `jdsm_user_${userId}_shifts`,
  ENGINE_HOURS: `jdsm_user_${userId}_engine_hours`,
  FUEL: `jdsm_user_${userId}_fuel`,
  STATIONS: `jdsm_user_${userId}_stations`,
  PROFILE: `jdsm_user_${userId}_profile`,
  SETTINGS: `jdsm_user_${userId}_settings`
});

/**
 * Генерация UUID
 */
export function generateId() {
  return crypto.randomUUID ? crypto.randomUUID() : 
    `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Получить данные из хранилища
 */
export function getData(key) {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error(`Ошибка чтения [${key}]:`, error);
    return null;
  }
}

/**
 * Сохранить данные
 */
export function setData(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error(`Ошибка записи [${key}]:`, error);
    return false;
  }
}

/**
 * Удалить данные
 */
export function removeData(key) {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error(`Ошибка удаления [${key}]:`, error);
  }
}

// ==================== УПРАВЛЕНИЕ ПОЛЬЗОВАТЕЛЯМИ ====================

/**
 * Получить всех пользователей
 */
export function getAllUsers() {
  return getData(AUTH_KEYS.USERS) || [];
}

/**
 * Создать пользователя
 */
export function createUser(userData) {
  const users = getAllUsers();
  const newUser = {
    id: generateId(),
    name: userData.name,
    avatar: userData.avatar || '👤',
    pin: userData.pin,
    currency: userData.currency || 'RUB',
    createdAt: new Date().toISOString(),
    equipment: userData.equipment || {
      type: '',
      model: '',
      year: new Date().getFullYear(),
      hourlyRate: 0,
      fuelNorms: []
    }
  };
  
  users.push(newUser);
  setData(AUTH_KEYS.USERS, users);
  return newUser;
}

/**
 * Получить пользователя по ID
 */
export function getUserById(userId) {
  const users = getAllUsers();
  return users.find(u => u.id === userId) || null;
}

/**
 * Обновить пользователя
 */
export function updateUser(userId, updates) {
  const users = getAllUsers();
  const index = users.findIndex(u => u.id === userId);
  if (index === -1) return null;
  
  users[index] = { ...users[index], ...updates };
  setData(AUTH_KEYS.USERS, users);
  return users[index];
}

/**
 * Удалить пользователя
 */
export function deleteUser(userId) {
  const users = getAllUsers();
  const filtered = users.filter(u => u.id !== userId);
  if (filtered.length === users.length) return false;
  
  setData(AUTH_KEYS.USERS, filtered);
  
  // Очистить данные пользователя
  const keys = getUserDataKeys(userId);
  Object.values(keys).forEach(key => removeData(key));
  
  return true;
}

/**
 * Проверить PIN
 */
export function verifyPin(userId, pin) {
  const user = getUserById(userId);
  return user && user.pin === pin;
}

// ==================== ТЕКУЩИЙ ПОЛЬЗОВАТЕЛЬ ====================

/**
 * Получить текущего пользователя
 */
export function getCurrentUser() {
  const userId = getData(AUTH_KEYS.CURRENT_USER);
  if (!userId) return null;
  return getUserById(userId);
}

/**
 * Установить текущего пользователя
 */
export function setCurrentUser(userId) {
  return setData(AUTH_KEYS.CURRENT_USER, userId);
}

/**
 * Выйти
 */
export function logout() {
  removeData(AUTH_KEYS.CURRENT_USER);
}

// ==================== ДАННЫЕ ПОЛЬЗОВАТЕЛЯ ====================

/**
 * Получить ключи для текущего пользователя
 */
function getCurrentUserKeys() {
  const user = getCurrentUser();
  if (!user) throw new Error('Пользователь не авторизован');
  return getUserDataKeys(user.id);
}

/**
 * Получить все записи
 */
export function getAll(type) {
  const keys = getCurrentUserKeys();
  const key = keys[type.toUpperCase()];
  const data = getData(key);
  return data || [];
}

/**
 * Получить запись по ID
 */
export function getById(type, id) {
  const items = getAll(type);
  return items.find(item => item.id === id) || null;
}

/**
 * Создать запись
 */
export function create(type, data) {
  const items = getAll(type);
  const newItem = {
    id: generateId(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...data
  };
  
  items.push(newItem);
  
  const keys = getCurrentUserKeys();
  if (setData(keys[type.toUpperCase()], items)) {
    return newItem;
  }
  return null;
}

/**
 * Обновить запись
 */
export function update(type, id, updates) {
  const items = getAll(type);
  const index = items.findIndex(item => item.id === id);
  
  if (index === -1) return null;
  
  items[index] = {
    ...items[index],
    ...updates,
    updatedAt: new Date().toISOString()
  };
  
  const keys = getCurrentUserKeys();
  if (setData(keys[type.toUpperCase()], items)) {
    return items[index];
  }
  return null;
}

/**
 * Удалить запись
 */
export function remove(type, id) {
  const items = getAll(type);
  const filtered = items.filter(item => item.id !== id);
  
  if (filtered.length === items.length) return false;
  
  const keys = getCurrentUserKeys();
  return setData(keys[type.toUpperCase()], filtered);
}

/**
 * Фильтровать по дате
 */
export function filterByDate(type, startDate, endDate) {
  const items = getAll(type);
  return items.filter(item => {
    if (!item.date) return false;
    return item.date >= startDate && item.date <= endDate;
  });
}

/**
 * Получить записи за текущий месяц
 */
export function getCurrentMonth(type) {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const startDate = `${year}-${month}-01`;
  const endDate = `${year}-${month}-31`;
  
  return filterByDate(type, startDate, endDate);
}

/**
 * Экспорт данных пользователя
 */
export function exportUserData() {
  const user = getCurrentUser();
  if (!user) return null;
  
  return {
    user: user,
    shifts: getAll('shifts'),
    engineHours: getAll('engineHours'),
    fuel: getAll('fuel'),
    stations: getAll('stations'),
    exportedAt: new Date().toISOString()
  };
}

/**
 * Импорт данных пользователя
 */
export function importUserData(data) {
  if (!data.user || !data.user.id) return false;
  
  const keys = getUserDataKeys(data.user.id);
  
  try {
    if (data.shifts) setData(keys.SHIFTS, data.shifts);
    if (data.engineHours) setData(keys.ENGINE_HOURS, data.engineHours);
    if (data.fuel) setData(keys.FUEL, data.fuel);
    if (data.stations) setData(keys.STATIONS, data.stations);
    return true;
  } catch (error) {
    console.error('Ошибка импорта:', error);
    return false;
  }
}

/**
 * Миграция старых данных (один пользователь)
 */
export function migrateLegacyData() {
  const legacyKeys = {
    SHIFTS: 'jdsm_shifts',
    ENGINE_HOURS: 'jdsm_engine_hours',
    FUEL: 'jdsm_fuel',
    STATIONS: 'jdsm_stations',
    SETTINGS: 'jdsm_settings'
  };
  
  // Проверить есть ли старые данные
  const hasLegacyData = Object.values(legacyKeys).some(key => 
    localStorage.getItem(key) !== null
  );
  
  if (!hasLegacyData) return false;
  
  // Создать пользователя для миграции
  const user = createUser({
    name: 'Пользователь',
    avatar: '👤',
    pin: '0000',
    currency: 'RUB'
  });
  
  // Перенести данные
  const keys = getUserDataKeys(user.id);
  
  Object.entries(legacyKeys).forEach(([type, oldKey]) => {
    const data = getData(oldKey);
    if (data) {
      setData(keys[type], data);
      removeData(oldKey);
    }
  });
  
  // Установить текущим
  setCurrentUser(user.id);
  
  return true;
}

export { AUTH_KEYS, getUserDataKeys };
