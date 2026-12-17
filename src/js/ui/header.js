import { initAuth } from '../state/authManager.js';
import { updateCartCounter } from '../state/cartManager.js';

let closeTimeout;
let isInitialized = false;

const isDesktop = window.matchMedia(
    '(hover: hover) and (pointer: fine) and (min-width: 1025px)'
);

export function initHeader() {
    if (isInitialized) return;
    isInitialized = true;

    setActiveNavLink();

    updateCartCounter();
    initAuth();
    initBurgerMenu();
    initFilterMenu();
}

function setActiveNavLink() {
    const menuLinks = document.querySelectorAll('.header__menu a[href]');
    if (!menuLinks.length) return;

    const currentPath = normalizePath(window.location.pathname);
    const activeTargetPath = currentPath.endsWith('/product.html')
        ? '/html/catalog.html'
        : currentPath;

   menuLinks.forEach((link) => {
        const linkPath = normalizePath(link.getAttribute('href'));
        const isMatch = Boolean(linkPath) && linkPath === activeTargetPath;

        link.classList.toggle('active', isMatch);
        link.closest('li')?.classList.toggle('active', isMatch);
    });
}

function normalizePath(path) {
    if (!path || path === '#') return '';
    const clean = path.split('?')[0].split('#')[0];
    if (clean === '/' || clean === '/index.html') return '/index.html';
    return clean.endsWith('/') ? clean.slice(0, -1) : clean;
}

function initBurgerMenu() {
    const burger = document.querySelector('.header__burger');
    const nav = document.querySelector('.header__nav');

    if (!burger || !nav) return;

    burger.addEventListener('click', () => {
        burger.classList.toggle('is-active');
        nav.classList.toggle('is-open');
    });
}

function initFilterMenu() {
const currentPath = normalizePath(window.location.pathname);
    if (!currentPath.endsWith('/catalog.html')) return;

    const btn = document.getElementById('catalog__btn');
    const search = document.getElementById('header-search__container');
    const nav = document.querySelector('.header__nav');
    const burger = document.querySelector('.header__burger');

    const hideBtn = document.getElementById('toggle-filters');

    if (!btn || !search) return;

    btn.addEventListener('mouseenter', () => {
        if (isDesktop.matches) openFilters(btn, search);
    });

    btn.addEventListener('mouseleave', () => {
        if (isDesktop.matches) scheduleCloseFilters(btn, search);
    });

    search.addEventListener('mouseenter', () => {
        if (isDesktop.matches) clearTimeout(closeTimeout);
    });

    search.addEventListener('mouseleave', () => {
        if (isDesktop.matches) scheduleCloseFilters(btn, search);
    });

    btn.addEventListener('click', (event) => {
        if (isDesktop.matches) return;

        event.preventDefault();

        nav?.classList.toggle('is-open');
        burger?.classList.toggle('is-active');

        if (search.classList.contains('is-open')) {
            closeFilters(btn, search);
        } else {
            openFilters(btn, search);
        }
    });

    hideBtn?.addEventListener('click', () => {
        closeFilters(btn, search);
    });

    document.addEventListener('click', (event) => {
        if (isDesktop.matches) return;

        if (
            !search.contains(event.target) &&
            !btn.contains(event.target)
        ) {
            closeFilters(btn, search);
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            closeFilters(btn, search);
        }
    });

    isDesktop.addEventListener('change', () => {
        closeFilters(btn, search);
    });
}

function openFilters(btn, search) {
    clearTimeout(closeTimeout);

    search.classList.add('is-open');
    btn.classList.add('is-active');
    btn.setAttribute('aria-expanded', 'true');
}

function closeFilters(btn, search) {
    clearTimeout(closeTimeout);

    search.classList.remove('is-open');
    btn.classList.remove('is-active');
    btn.setAttribute('aria-expanded', 'false');
}

function scheduleCloseFilters(btn, search) {
    clearTimeout(closeTimeout);

    closeTimeout = setTimeout(() => {
        closeFilters(btn, search);
    }, 200);
}