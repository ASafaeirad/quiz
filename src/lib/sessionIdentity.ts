const GUEST_KEY_STORAGE_KEY = 'quiz:guest-key';
const GUEST_NAME_STORAGE_KEY = 'quiz:guest-name';

function canUseStorage() {
  return (
    typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
  );
}

export function getOrCreateGuestKey() {
  if (!canUseStorage()) {
    return crypto.randomUUID();
  }

  const existing = window.localStorage.getItem(GUEST_KEY_STORAGE_KEY);

  if (existing) {
    return existing;
  }

  const next = crypto.randomUUID();
  window.localStorage.setItem(GUEST_KEY_STORAGE_KEY, next);
  return next;
}

export function getStoredGuestName() {
  if (!canUseStorage()) {
    return '';
  }

  return window.localStorage.getItem(GUEST_NAME_STORAGE_KEY) ?? '';
}

export function storeGuestName(value: string) {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.setItem(GUEST_NAME_STORAGE_KEY, value);
}
