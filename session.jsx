import React, { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import './session.css';

export function useSession() {
  const [user, setUser] = useState(null);
  const [sessionError, setSessionError] = useState('');
  const [checking, setChecking] = useState(true);

  function openLogin(role, replace = false) {
    const current = window.location;
    const fromFrontend = /\/frontend\/[^/]+$/.test(current.pathname);
    const url = new URL(fromFrontend ? './auth.html' : './frontend/auth.html', current.href);
    url.searchParams.set('returnTo', current.pathname + current.search + current.hash);
    if (role) {
      if (role !== 'any') url.searchParams.set('role', role);
      url.hash = 'login';
    }
    if (replace) current.replace(url);
    else current.assign(url);
  }

  useEffect(() => {
    const controller = new AbortController();
    function expire() {
      setUser(null);
      openLogin('any', true);
    }
    window.addEventListener('nova-session-expired', expire);
    api.me(controller.signal).then(setUser).catch(error => {
      if (error.name === 'AbortError') return;
      if (error.status === 401) openLogin(undefined, true);
      else setSessionError(error.message);
    }).finally(() => {
      if (!controller.signal.aborted) setChecking(false);
    });
    return () => {
      controller.abort();
      window.removeEventListener('nova-session-expired', expire);
    };
  }, []);

  async function signOut() {
    try {
      await api.logout();
    } catch (error) {
      if (error.status !== 401) {
        window.alert(error.message);
        return;
      }
    }
    setUser(null);
    openLogin(undefined, true);
  }

  return { user, checking, sessionError, signOut, openLogin: (role = 'any') => openLogin(role) };
}

export function ActionDialog({ open, onClose, children, title }) {
  const dialog = useRef(null);
  useEffect(() => {
    if (open && !dialog.current.open) dialog.current.showModal();
    if (!open && dialog.current.open) dialog.current.close();
  }, [open]);

  return (
    <dialog className="nova-dialog" ref={dialog} onCancel={event => { event.preventDefault(); onClose(); }} aria-label={title}>
      <h2>{title}</h2>
      {children}
    </dialog>
  );
}

