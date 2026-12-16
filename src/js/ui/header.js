import { initAuth } from '../state/authManager.js';

document.addEventListener('DOMContentLoaded', () => {
    updateCartCounter();

    initAuth();
    initBurgerMenu();
    initFilterMenu();
});

function updateCartCounter() {
    const cartCountElement = document.querySelector('.cart-count');
    if (!cartCountElement) return;

    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const totalCount = cart.length;

    cartCountElement.textContent = totalCount;

    if (totalCount === 0) {
        cartCountElement.style.display = 'none';
    } else {
        cartCountElement.style.display = '';
    }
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

let closeTimeout;

const isDesktop = window.matchMedia(
    '(hover: hover) and (pointer: fine) and (min-width: 1025px)'
);

function initFilterMenu() {
    const btn = document.getElementById('catalog__btn');
    const search = document.getElementById('search__container');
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
