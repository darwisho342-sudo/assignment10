import { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react';
import * as api from './api/auth.js';
import { setUnauthorizedHandler } from './api/request.js';
import { getSession, saveSession } from './session.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(getSession);
  const [checking, setChecking] = useState(() => Boolean(getSession()));
  const [notice, setNotice] = useState('');
  const [checkError, setCheckError] = useState(null);

  function changeSession(value) {
    saveSession(value);
    setSession(value);
  }

  useLayoutEffect(() => {
    setUnauthorizedHandler(() => {
      changeSession(null);
      setChecking(false);
      setCheckError(null);
      setNotice('Your session has expired. Please sign in again.');
    });
    return () => setUnauthorizedHandler(undefined);
  }, []);

  useEffect(() => {
    const stored = getSession();
    if (!stored) return;
    const controller = new AbortController();
    api.getMe(controller.signal).then((user) => {
      if (!controller.signal.aborted && getSession()?.token === stored.token) {
        changeSession({ token: stored.token, user });
      }
    }).catch((error) => {
      if (!controller.signal.aborted && error.status !== 401) setCheckError(error);
    }).finally(() => {
      if (!controller.signal.aborted) setChecking(false);
    });
    return () => controller.abort();
  }, []);

  async function login(email, password) {
    changeSession(await api.login(email, password));
    setNotice('');
    setCheckError(null);
  }

  function logout() {
    changeSession(null);
    setNotice('');
    setCheckError(null);
  }

  return (
    <AuthContext.Provider value={{
      user: session?.user,
      token: session?.token,
      checking,
      notice,
      checkError,
      login,
      register: api.register,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
