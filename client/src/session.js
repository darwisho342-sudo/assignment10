const storageKey = 'reading-list-session';

function restoreSession() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey));
    if (typeof value?.token === 'string' && value.user?.id) {
      return { token: value.token, user: value.user };
    }
  } catch {
    // A missing or unreadable session is treated as signed out.
  }
  return null;
}

let session = restoreSession();

export function getSession() {
  return session;
}

export function saveSession(value) {
  session = value;
  try {
    if (value) localStorage.setItem(storageKey, JSON.stringify(value));
    else localStorage.removeItem(storageKey);
  } catch {
    // The session still works in memory when storage is unavailable.
  }
}
