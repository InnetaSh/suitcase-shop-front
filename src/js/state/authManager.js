import { showToast } from '../utils/toast.js';
import { confirmAction } from '../utils/confirmAction.js';

import {
    TOKEN_KEY,
    USER_KEY,
    getAuthToken,
    setAccessToken,
    clearAuthStorage,
    apiFetch,
    parseJsonResponse,
    setUnauthorizedHandler,
    refreshAccessToken,
    authFetch,
} from '../api/httpClient.js';

export { getAuthToken, refreshAccessToken, authFetch };

const FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(',');

const REMEMBER_ME_KEY = 'suitcase_remember_me';

let isRegisterMode = false;
let previousFocusElement = null;
let modalKeydownHandler = null;
let restorePromise = null;

export function isAuthenticated() {
    return Boolean(getCurrentUser() || getAuthToken());
}

export function openLoginModal() {
    setAuthMode(false);
    openModal();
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

function getRememberMePreference() {
    if (localStorage.getItem(REMEMBER_ME_KEY) === 'true') return true;
    if (sessionStorage.getItem(REMEMBER_ME_KEY) === 'false') return false;
    return Boolean(localStorage.getItem(USER_KEY));
}

function setRememberMePreference(rememberMe) {
    localStorage.removeItem(REMEMBER_ME_KEY);
    sessionStorage.removeItem(REMEMBER_ME_KEY);

    if (rememberMe) {
        localStorage.setItem(REMEMBER_ME_KEY, 'true');
    } else {
        sessionStorage.setItem(REMEMBER_ME_KEY, 'false');
    }
}

function clearRememberMePreference() {
    localStorage.removeItem(REMEMBER_ME_KEY);
    sessionStorage.removeItem(REMEMBER_ME_KEY);
}

function writeCachedUser(user, rememberMe = getRememberMePreference()) {
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(USER_KEY);

    if (!user) return;

    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(USER_KEY, JSON.stringify(user));
}

export function isAdminUser(user) {
    const roles = Array.isArray(user?.roles) ? user.roles : [user?.role];
    const normalized = roles
        .filter(Boolean)
        .map((r) => String(r).toUpperCase().replace(/\s+/g, '_'));
    return normalized.includes('ADMIN') || normalized.includes('STORE_ADMIN');
}

export async function logoutUser() {
    try {
        await apiFetch('/auth/logout', {
            method: 'POST',
        });
    } catch (error) {
        console.warn('Logout request failed:', error);
    } finally {
        clearAuthStorage();
        clearRememberMePreference();
        updateHeaderAuthUI(null);
    }
}

function saveSession(responseJson, rememberMe, fallbackUser) {
    clearAuthStorage();
    setRememberMePreference(Boolean(rememberMe));

    const payload = responseJson?.data ?? responseJson ?? {};
    const accessToken = payload.accessToken || payload.token || null;
    const user =
        payload.user ||
        (payload.email || payload.id ? payload : null) ||
        fallbackUser ||
        null;

    // accessToken храним только в памяти (не в localStorage/sessionStorage)
    setAccessToken?.(accessToken);

    if (user) {
        writeCachedUser(user, Boolean(rememberMe));
    }

    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);

    return { accessToken, user };
}

export async function fetchCurrentUser() {
    const response = await authFetch('/auth/me', { method: 'GET' });
    if (!response.ok) return null;

    const json = await parseJsonResponse(response);
    const payload = json?.data ?? json ?? {};
    const user = payload.user || (payload.id || payload.email ? payload : null);

    if (user) {
        writeCachedUser(user);
    }
    return user;
}

export async function restoreAuthOnStart() {
    if (restorePromise) return restorePromise;

    restorePromise = (async () => {
        const cachedUser = getCurrentUser();
        if (cachedUser) {
            updateHeaderAuthUI(cachedUser);
        }

        const refreshed = await refreshAccessToken();

        if (refreshed.token) {
            const freshUser = await fetchCurrentUser().catch(() => null);
            const resolvedUser = freshUser || cachedUser || null;
            updateHeaderAuthUI(resolvedUser);
            return resolvedUser;
        }

        if (refreshed.unauthorized) {
            clearAuthStorage();
            clearRememberMePreference();
            updateHeaderAuthUI(null);
            return null;
        }

        updateHeaderAuthUI(cachedUser || null);
        return cachedUser;
    })().finally(() => {
        restorePromise = null;
    });

    return restorePromise;
}

function updateHeaderAuthUI(user) {
    const openBtns = document.querySelectorAll('.auth-modal-open');
    const adminPageLink = document.getElementById('adminPageLink');
    const isAdmin = isAdminUser(user);

    if (adminPageLink) {
        adminPageLink.classList.toggle('visually-hidden', !isAdmin);
    }

    openBtns.forEach((btn) => {
        const img = btn.querySelector('img');
        const nameEl = btn.querySelector('.header__account-name');
        const nameTitle = document.getElementById('account-title');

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
                const profileLink = document.createElement('a');
                profileLink.href = '/html/account.html';
                profileLink.className = 'header__account-link';
                profileLink.textContent = displayName;
                profileLink.addEventListener('click', (event) => {
                    event.stopPropagation();
                });

                nameEl.replaceChildren(profileLink);
            }
            if (nameTitle) {
                nameTitle.textContent = '';
            }
        } else {
            btn.removeAttribute('title');
            btn.classList.remove('is-authenticated');

            if (img) {
                const defaultIcon = img.dataset.defaultIcon || '/assets/icons/ui/user.svg';
                img.src = defaultIcon;
                img.alt = 'User account icon';
            }
            if (nameEl) {
                nameEl.textContent = '';
            }
            if (nameTitle) {
                nameTitle.textContent = 'Login/SingIn';
            }
        }
    });

    window.dispatchEvent(
        new CustomEvent('auth:changed', {
            detail: { user, isAuthenticated: Boolean(user || getAuthToken()) },
        })
    );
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

async function postJson(endpoint, body) {
    const response = await apiFetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json; charset=UTF-8',
        },
        body: JSON.stringify(body),
    });

    return parseJsonResponse(response);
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

    setUnauthorizedHandler(() => {
        clearRememberMePreference();
        updateHeaderAuthUI(null);
    });

    setAuthMode(false);
    initPasswordToggles(modal);
    void restoreAuthOnStart();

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
                const regResponse = await postJson('/auth/register', {
                    fullName,
                    email,
                    password,
                });

                const { user } = saveSession(regResponse, rememberMe, { fullName, email });
                updateHeaderAuthUI(user);
                showToast('Account created.', 'success');
            } else {
                const loginResponse = await postJson('/auth/login', {
                    email,
                    password,
                    rememberMe,
                });
                const { user } = saveSession(loginResponse, rememberMe, { email });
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