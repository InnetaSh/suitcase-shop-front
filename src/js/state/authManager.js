import { showToast } from '../utils/toast.js';
import { confirmAction } from '../utils/confirmAction.js';

const API_AUTH_URL = 'http://localhost:5000/api/auth';
const TOKEN_KEY = 'auth_token';
const REFRESH_TOKEN_KEY = 'auth_refresh_token';
const USER_KEY = 'auth_user';

const FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(',');

let isRegisterMode = false;
let previousFocusElement = null;
let modalKeydownHandler = null;

export function isAuthenticated() {
    return Boolean(getCurrentUser() || getAuthToken());
}

export function openLoginModal() {
    setAuthMode(false);
    openModal();
}

export function getAuthToken() {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

export function getRefreshToken() {
    return localStorage.getItem(REFRESH_TOKEN_KEY) || sessionStorage.getItem(REFRESH_TOKEN_KEY);
}

export function getCurrentUser() {
    const storages = [localStorage, sessionStorage];

    for (const storage of storages) {
        const raw = storage.getItem(USER_KEY);
        if (!raw) continue;

        try {
            return JSON.parse(raw);
        } catch {
            storage.removeItem(USER_KEY);
        }
    }

    return null;
}

function getUserDisplayName(user) {
    return user?.fullName || user?.name || user?.email || 'Account';
}

export async function logoutUser() {
    const token = getAuthToken();

    try {
        await fetch(`${API_AUTH_URL}/logout`, {
            method: 'POST',
            credentials: 'include',
            headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
    } catch (error) {
        console.warn('Logout request failed:', error);
    }

    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    updateHeaderAuthUI(null);
}

function saveSession(responseJson, rememberMe, fallbackUser) {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);

    const payload = responseJson?.data ?? responseJson ?? {};
    const accessToken = payload.accessToken || payload.token || null;
    const refreshToken = payload.refreshToken || null;
    const user =
        payload.user ||
        (payload.email || payload.id ? payload : null) ||
        fallbackUser ||
        null;

    const storage = rememberMe ? localStorage : sessionStorage;
    if (accessToken) storage.setItem(TOKEN_KEY, accessToken);
    if (refreshToken) storage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    if (user) storage.setItem(USER_KEY, JSON.stringify(user));

    return { accessToken, refreshToken, user };
}

export function restoreAuthOnStart() {
    const token = getAuthToken();
    const user = getCurrentUser();

    if (token || user) {
        updateHeaderAuthUI(user || { email: 'Account' });
        return user;
    }

    updateHeaderAuthUI(null);
    return null;
}

function updateHeaderAuthUI(user) {
    const openBtns = document.querySelectorAll('.auth-modal-open');
    const adminPageLink = document.getElementById('adminPageLink');

    const normalizedRole = String(user?.role || '').toUpperCase().replace(/\s+/g, '_');
    const isAdmin = normalizedRole === 'ADMIN' || normalizedRole === 'STORE_ADMIN';

    if (adminPageLink) {
        adminPageLink.classList.toggle('visually-hidden', !isAdmin);
    }

    openBtns.forEach((btn) => {
        const img = btn.querySelector('img');
        const nameEl = btn.querySelector('.header__account-name');

        if (user) {
            const displayName = getUserDisplayName(user);

            btn.setAttribute('title', `${displayName} (Log out)`);
            btn.classList.add('is-authenticated');

            if (img) {
                const logoutIcon = img.dataset.logoutIcon || '/assets/icons/ui/logout.svg';
                img.src = logoutIcon;
                img.alt = 'Log out icon';
            }

            if (nameEl) {
                nameEl.textContent = displayName;
            }
        } else {
            btn.removeAttribute('title');
            btn.classList.remove('is-authenticated');

            if (img) {
                const defaultIcon = img.dataset.defaultIcon || '/assets/icons/ui/user.svg';
                img.src = defaultIcon;
                img.alt = 'User account icon';
            }
            const isMobile = window.matchMedia('(max-width: 1024px)').matches;
            if (nameEl) {
                nameEl.textContent = isMobile ? 'Login/Sign In' : '';
            }
        }
    });
}

function getFocusableElements(container) {
    return [...container.querySelectorAll(FOCUSABLE_SELECTOR)].filter((el) => {
        if (el.closest('.visually-hidden') || el.closest('.is-hidden')) return false;
        const style = window.getComputedStyle(el);
        return style.display !== 'none' && style.visibility !== 'hidden';
    });
}

function attachModalFocusTrap(modal) {
    detachModalFocusTrap();

    modalKeydownHandler = (event) => {
        if (!modal.classList.contains('is-open')) return;

        if (event.key === 'Escape') {
            event.preventDefault();
            closeModal();
            return;
        }

        if (event.key !== 'Tab') return;

        const focusables = getFocusableElements(modal);
        if (!focusables.length) {
            event.preventDefault();
            modal.focus();
            return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (event.shiftKey) {
            if (active === first || !modal.contains(active)) {
                event.preventDefault();
                last.focus();
            }
        } else if (active === last || !modal.contains(active)) {
            event.preventDefault();
            first.focus();
        }
    };

    document.addEventListener('keydown', modalKeydownHandler);
}

function detachModalFocusTrap() {
    if (modalKeydownHandler) {
        document.removeEventListener('keydown', modalKeydownHandler);
        modalKeydownHandler = null;
    }
}

function openModal() {
    const modal = document.getElementById('authModal');
    const nav = document.querySelector('.header__nav');
    const burger = document.querySelector('.header__burger');

    if (!modal) return;

    const activeEl = document.activeElement;
    previousFocusElement =
        activeEl instanceof HTMLElement && !activeEl.closest('.header__nav')
            ? activeEl
            : document.querySelector('.auth-modal-open');

    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    if (!modal.hasAttribute('tabindex')) {
        modal.setAttribute('tabindex', '-1');
    }

    const heading = modal.querySelector('h1, h2, [data-modal-title]');
    if (heading) {
        if (!heading.id) heading.id = 'authModalTitle';
        modal.setAttribute('aria-labelledby', heading.id);
    }

    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';

    if (nav) nav.classList.remove('is-open');
    if (burger) burger.classList.remove('is-active');

    attachModalFocusTrap(modal);

    requestAnimationFrame(() => {
        const focusables = getFocusableElements(modal);
        const preferred = modal.querySelector('#email') || focusables[0] || modal;
        preferred.focus();
    });
}

function closeModal() {
    const modal = document.getElementById('authModal');
    if (!modal) return;

    detachModalFocusTrap();

    modal.classList.remove('is-open');
    document.body.style.overflow = '';

    const form = modal.querySelector('form');
    if (form) form.reset();

    modal.querySelectorAll('#password, #confirm-password').forEach((input) => {
        input.type = 'password';
    });

    modal.querySelectorAll('.password-wrapper .form__btn').forEach((btn) => {
        btn.setAttribute('aria-pressed', 'false');
        btn.setAttribute('aria-label', 'Show password');
    });

    setAuthMode(false);

    if (previousFocusElement?.isConnected) {
        previousFocusElement.focus();
    }
    previousFocusElement = null;
}

function setAuthMode(registerMode) {
    isRegisterMode = registerMode;

    const form = document.querySelector('.form__login');
    const nameInput = document.getElementById('name');
    const confirmInput = document.getElementById('confirm-password');
    const switchBtn = document.getElementById('register-link');
    const switchText = document.getElementById('auth-switch-text');
    const submitBtn = form?.querySelector('button[type="submit"]');

    if (!form || !nameInput || !confirmInput) return;

    const nameField = nameInput.closest('.form__field');
    const confirmField = confirmInput.closest('.form__field');

    nameField?.classList.toggle('visually-hidden', !isRegisterMode);
    confirmField?.classList.toggle('visually-hidden', !isRegisterMode);

    nameInput.required = isRegisterMode;
    confirmInput.required = isRegisterMode;

    if (switchText) {
        switchText.textContent = isRegisterMode ? 'Already have an account?' : "Don't have an account?";
    }
    if (switchBtn) {
        switchBtn.textContent = isRegisterMode ? 'Log in' : 'Sign up';
    }
    if (submitBtn) {
        submitBtn.textContent = isRegisterMode ? 'SIGN UP' : 'LOG IN';
    }
}

function initPasswordToggles(modal) {
    modal.querySelectorAll('.password-wrapper').forEach((wrapper) => {
        const input = wrapper.querySelector('input');
        const btn = wrapper.querySelector('.form__btn');

        if (!input || !btn) return;

        if (btn.tagName === 'BUTTON' && !btn.hasAttribute('type')) {
            btn.type = 'button';
        }
        btn.setAttribute('aria-pressed', 'false');
        btn.setAttribute('aria-label', 'Show password');

        btn.addEventListener('click', () => {
            const isHidden = input.type === 'password';
            input.type = isHidden ? 'text' : 'password';
            btn.setAttribute('aria-pressed', String(isHidden));
            btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
        });
    });
}

async function postJson(url, body) {
    const response = await fetch(url, {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json; charset=UTF-8',
        },
        body: JSON.stringify(body),
    });

    const rawText = await response.text();
    let json = null;

    if (rawText) {
        try {
            json = JSON.parse(rawText);
        } catch {
            json = null;
        }
    }

    if (!response.ok) {
        const message =
            json?.message ||
            `Authentication failed (HTTP ${response.status}).`;
        throw new Error(message);
    }

    return json ?? {};
}

export function initAuth() {
    const modal = document.getElementById('authModal');
    if (!modal) return;

    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    if (!modal.hasAttribute('tabindex')) {
        modal.setAttribute('tabindex', '-1');
    }

    const openBtns = document.querySelectorAll('.auth-modal-open');
    const closeBtn = modal.querySelector('.auth-modal__close');
    const overlay = modal.querySelector('.auth-modal__overlay');
    const switchBtn = document.getElementById('register-link');
    const form = modal.querySelector('.form__login');

    setAuthMode(false);
    initPasswordToggles(modal);
    restoreAuthOnStart();

    openBtns.forEach((btn) => {
        btn.addEventListener('click', async (event) => {
            event.preventDefault();

            const currentUser = getCurrentUser();
            const token = getAuthToken();
            if (currentUser || token) {
                if (btn.dataset.loggingOut === 'true') return;
                btn.dataset.loggingOut = 'true';

                try {
                    const confirmed = await confirmAction({
                        title: 'Log out',
                        message: `Logged in as ${getUserDisplayName(currentUser)}. Log out?`,
                        confirmText: 'Log out',
                        cancelText: 'Cancel',
                        danger: false,
                    });

                    if (confirmed) {
                        await logoutUser();
                        showToast('Logged out.', 'info');
                    }
                } finally {
                    delete btn.dataset.loggingOut;
                }
                return;
            }

            setAuthMode(false);
            openModal();
        });
    });

    switchBtn?.addEventListener('click', () => {
        setAuthMode(!isRegisterMode);
    });

    closeBtn?.addEventListener('click', closeModal);
    overlay?.addEventListener('click', closeModal);

    let isSubmitting = false;

    form?.addEventListener('submit', async (event) => {
        event.preventDefault();

        if (isSubmitting) return;

        const nameInput = form.querySelector('#name');
        const emailInput = form.querySelector('#email');
        const passwordInput = form.querySelector('#password');
        const confirmInput = form.querySelector('#confirm-password');
        const rememberCheckbox = form.querySelector('.form__options input[type="checkbox"]');
        const submitBtn = form.querySelector('button[type="submit"]');

        if (!emailInput || !passwordInput) return;

        const fullName = nameInput?.value.trim() || '';
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const confirmPassword = confirmInput?.value || '';
        const rememberMe = Boolean(rememberCheckbox?.checked);

        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(email)) {
            showToast('Please enter a valid email address.', 'error');
            emailInput.focus();
            return;
        }

        if (password.length < 6) {
            showToast('Password must be at least 6 characters.', 'error');
            passwordInput.focus();
            return;
        }

        if (isRegisterMode) {
            if (!fullName) {
                showToast('Please enter your name.', 'error');
                nameInput?.focus();
                return;
            }
            if (password !== confirmPassword) {
                showToast('Passwords do not match.', 'error');
                confirmInput?.focus();
                return;
            }
        }

        isSubmitting = true;
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.setAttribute('aria-busy', 'true');
        }

        try {
            if (isRegisterMode) {
                const regResponse = await postJson(`${API_AUTH_URL}/register`, {
                    fullName,
                    email,
                    password,
                });

                const regPayload = regResponse?.data ?? regResponse ?? {};
                const hasTokensInRegister = Boolean(regPayload.accessToken || regPayload.token);

                if (hasTokensInRegister) {
                    const { user } = saveSession(regResponse, rememberMe, { fullName, email });
                    console.log('User registered and logged in:', user);
                    updateHeaderAuthUI(user);
                } else {
                    const loginResponse = await postJson(`${API_AUTH_URL}/login`, {
                        email,
                        password,
                    });
                    const { user } = saveSession(loginResponse, rememberMe, {
                        ...(regPayload.email ? regPayload : {}),
                        fullName,
                        email,
                    });
                    console.log('User auto-logged in after registration:', user);
                    updateHeaderAuthUI(user);
                }
                showToast('Account created.', 'success');
            } else {
                const loginResponse = await postJson(`${API_AUTH_URL}/login`, {
                    email,
                    password,
                });
                const { user } = saveSession(loginResponse, rememberMe, { email });
                console.log('User logged in:', user);
                updateHeaderAuthUI(user);
                showToast('Signed in.', 'success');
            }

            closeModal();
        } catch (error) {
            console.error('Auth error:', error);
            showToast(error.message || 'Authentication error. Please try again.', 'error');
        } finally {
            isSubmitting = false;
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.removeAttribute('aria-busy');
            }
        }
    });
}

let refreshPromise = null;

function getTokenStorage() {
    if (localStorage.getItem(TOKEN_KEY) || localStorage.getItem(REFRESH_TOKEN_KEY)) {
        return localStorage;
    }
    if (sessionStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(REFRESH_TOKEN_KEY)) {
        return sessionStorage;
    }
    return null;
}

function updateStoredTokens({ accessToken, token, refreshToken }) {
    const storage = getTokenStorage() || sessionStorage;
    const nextAccessToken = accessToken || token;

    if (nextAccessToken) {
        storage.setItem(TOKEN_KEY, nextAccessToken);
    }
    if (refreshToken) {
        storage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
}

export async function refreshAccessToken() {
    if (refreshPromise) {
        return refreshPromise;
    }

    refreshPromise = (async () => {
        const refreshToken = getRefreshToken();

        try {
            const response = await fetch(`${API_AUTH_URL}/refresh`, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json; charset=UTF-8',
                },
                body: JSON.stringify(refreshToken ? { refreshToken } : {}),
            });

            if (response.status === 401 || response.status === 403) {
                return { token: null, unauthorized: true };
            }

            if (!response.ok) {
                return { token: null, unauthorized: false };
            }

            const rawText = await response.text();
            let json = null;

            if (rawText) {
                try {
                    json = JSON.parse(rawText);
                } catch {
                    json = null;
                }
            }

            const payload = json?.data ?? json ?? {};
            const nextAccessToken = payload.accessToken || payload.token || null;
            const nextRefreshToken = payload.refreshToken || null;

            if (!nextAccessToken) {
                return { token: null, unauthorized: false };
            }

            updateStoredTokens({
                accessToken: nextAccessToken,
                refreshToken: nextRefreshToken,
            });

            return { token: nextAccessToken, unauthorized: false };
        } catch {
            return { token: null, unauthorized: false };
        } finally {
            refreshPromise = null;
        }
    })();

    return refreshPromise;
}

export async function authFetch(url, options = {}, { retryOnAuth = true } = {}) {
    const token = getAuthToken();
    const headers = new Headers(options.headers || {});

    if (token && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${token}`);
    }

    const response = await fetch(url, {
        ...options,
        credentials: options.credentials ?? 'include',
        headers,
    });

    if (response.status !== 401 || !retryOnAuth) {
        return response;
    }

    const refreshed = await refreshAccessToken();
    if (!refreshed.token) {
        if (refreshed.unauthorized) {
            await logoutUser();
        }
        return response;
    }

    const retryHeaders = new Headers(options.headers || {});
    retryHeaders.set('Authorization', `Bearer ${refreshed.token}`);

    return fetch(url, {
        ...options,
        credentials: options.credentials ?? 'include',
        headers: retryHeaders,
    });
}