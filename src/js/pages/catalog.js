import { loadLayout } from '../ui/layoutLoader.js';
import { initHeader } from '../ui/header.js';
import {
    showSkeletonGrid,
    clearLoadingState,
    showEmptyState,
    showLoadError,
} from '../ui/loadingState.js';
import { createProductCard } from '../ui/createProductCard.js';

import { bestSetsData } from '../data/bestSetsData.js';
import { filtersData } from '../data/filtersData.js';

import { updateCartCounter, initCartButtonHandler } from '../state/cartManager.js';
import { initCustomSelect } from '../state/selectManager.js';

import { getCatalogPage } from '../api/productsService.js';


import { escapeHtml } from '../utils/escapeHtml.js';
import { showToast } from '../utils/toast.js';
import { formatPrice } from '../utils/formatPriceForEdit.js';


let currentProducts = [];
let currentPage = 1;
const itemsPerPage = 12;
let searchDebounceTimer = null;

let catalogMeta = {
    page: 1,
    limit: itemsPerPage,
    total: 0,
    totalPages: 0,
};

let activeCatalogController = null;

document.addEventListener('DOMContentLoaded', async () => {
    await loadLayout();
    initHeader();

    updateCartCounter();
    initCartButtonHandler();

    initSidebar();

    initCustomSelect('select-sorting', filtersData.sorting, 'Choose sorting', () => {
        currentPage = 1;
        loadCatalog();
    }, true);

    initCustomSelect('select-size', filtersData.size, 'Choose Size', () => {
        currentPage = 1;
        loadCatalog();
    });
    initCustomSelect('select-color', filtersData.color, 'Choose Color', () => {
        currentPage = 1;
        loadCatalog();
    });
    initCustomSelect('select-category', filtersData.category, 'Choose Category', () => {
        currentPage = 1;
        loadCatalog();
    });

    initCatalogFromUrl();

    initSalesCheckbox();
    initProductSearch();
    initFilterButtons();

    await loadCatalog();
});

function initCatalogFromUrl() {
    const params = new URLSearchParams(window.location.search);

    const page = parseInt(params.get('page') || '1', 10);
    currentPage = Number.isFinite(page) && page >= 1 ? page : 1;

    const searchInput = document.querySelector('.form__search-input');
    if (searchInput && params.get('search')) {
        searchInput.value = params.get('search');
    }

    const salesCheckbox = document.getElementById('select-sales');
    if (salesCheckbox) {
        salesCheckbox.checked = params.get('onSale') === 'true';
    }

    const selectMap = [
        { id: 'select-size', key: 'size' },
        { id: 'select-color', key: 'color' },
        { id: 'select-category', key: 'category' },
        { id: 'select-sorting', key: 'sort' },
    ];

    selectMap.forEach(({ id, key }) => {
        const val = params.get(key);
        if (!val) return;

        const valueEl = document
            .getElementById(id)
            ?.closest('.form__sorting')
            ?.querySelector('.form__sorting-value');

        if (!valueEl) return;

        valueEl.dataset.value = val;
        valueEl.textContent = val;
    });
}

function syncUrlWithCatalogState(query) {
    const params = new URLSearchParams();

    Object.entries(query).forEach(([key, value]) => {
        if (key === 'limit') return;
        if (value !== undefined && value !== null && value !== '') {
            params.set(key, String(value));
        }
    });

    if (query.page <= 1) {
        params.delete('page');
    }

    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
}

function getActiveFilters() {
    const size = document.getElementById('select-size')
        ?.closest('.form__sorting')
        ?.querySelector('.form__sorting-value')
        ?.dataset.value || '';

    const color = document.getElementById('select-color')
        ?.closest('.form__sorting')
        ?.querySelector('.form__sorting-value')
        ?.dataset.value || '';

    const category = document.getElementById('select-category')
        ?.closest('.form__sorting')
        ?.querySelector('.form__sorting-value')
        ?.dataset.value || '';

    const onSale = document.getElementById('select-sales')?.checked || false;

    const sortValue = document.getElementById('select-sorting')
        ?.closest('.form__sorting')
        ?.querySelector('.form__sorting-value')
        ?.dataset.value || '';

    const search = document.querySelector('.form__search-input')?.value.trim() || '';

    return { size, color, category, onSale, sortValue, search };
}

function buildCatalogQuery() {
    const { size, color, category, onSale, sortValue, search } = getActiveFilters();

    return {
        page: currentPage,
        limit: itemsPerPage,
        ...(category ? { category } : {}),
        ...(color ? { color } : {}),
        ...(size ? { size } : {}),
        ...(onSale ? { onSale: 'true' } : {}),
        ...(search ? { search } : {}),
        ...(sortValue && sortValue !== 'default' ? { sort: sortValue } : {}),
    };
}

async function loadCatalog() {
    const grid = document.getElementById('catalog-products-grid');
    if (!grid) return;

    if (activeCatalogController) {
        activeCatalogController.abort();
    }
    const controller = new AbortController();
    activeCatalogController = controller;

    showSkeletonGrid(grid, itemsPerPage);

    try {
        const query = buildCatalogQuery();
        syncUrlWithCatalogState(query);

        const { items, meta } = await getCatalogPage(query, { signal: controller.signal });

        if (controller.signal.aborted) return;

        currentProducts = items;

        catalogMeta = meta ?? {
            page: currentPage,
            limit: itemsPerPage,
            total: currentProducts.length,
            totalPages: currentProducts.length > 0 ? 1 : 0,
        };

        if (!currentProducts.length) {
            renderResultsInfo(0, 0, 0);
            renderPagination();
            showEmptyState(grid, {
                title: 'No products found',
                description: 'Try changing or resetting your filters.',
                actionLabel: 'Reset filters',
                onAction: resetCatalogFilters,
            });
            return;
        }

        renderCatalogPage();
        renderPagination();
    } catch (error) {
        if (error?.name === 'AbortError') return;
        console.error('Error loading catalog:', error);
        showToast('Failed to load catalog.', 'error');
        showLoadError(grid, {
            message: 'Could not load catalog right now.',
            onRetry: loadCatalog,
        });
    } finally {
        if (activeCatalogController === controller) {
            clearLoadingState(grid);
            activeCatalogController = null;
        }
    }
}

function renderCatalogPage() {
    const catalogGrid = document.getElementById('catalog-products-grid');
    if (!catalogGrid) return;

    catalogGrid.innerHTML = currentProducts
        .map((item) => createProductCard(item, true))
        .join('');

    const total = catalogMeta.total ?? currentProducts.length;
    const startIndex = (currentPage - 1) * itemsPerPage;
    renderResultsInfo(startIndex, currentProducts.length, total);
}

function renderResultsInfo(startIndex, currentCount, totalCount) {
    const resultsInfoElement = document.querySelector('.catalog__results-count');
    if (!resultsInfoElement) return;

    if (totalCount === 0 || currentCount === 0) {
        resultsInfoElement.textContent = 'Showing 0 Of 0 Results';
        return;
    }

    const start = startIndex + 1;
    const end = Math.min(startIndex + currentCount, totalCount);
    resultsInfoElement.textContent = `Showing ${start}-${end} Of ${totalCount} Results`;
}

function renderPagination() {
    const paginationContainer = document.querySelector('.pagination');
    if (!paginationContainer) return;

    const totalPages = catalogMeta.totalPages ?? 0;

    if (totalPages <= 1) {
        paginationContainer.style.display = 'none';
        return;
    }

    paginationContainer.style.display = '';

    const backBtn = paginationContainer.querySelector('.btn__secondary--back');
    const nextBtn = paginationContainer.querySelector('.btn__secondary:not(.btn__secondary--back)');
    const pagesContainer =
        document.getElementById('pagination-pages') ||
        paginationContainer.querySelector('.pagination__pages');

    if (backBtn) {
        backBtn.classList.toggle('btn__secondary--disabled', currentPage <= 1);
        backBtn.setAttribute('data-page', String(currentPage - 1));
    }

    if (pagesContainer) {
        let pagesHTML = '';
        for (let i = 1; i <= totalPages; i++) {
            const activeClass = i === currentPage ? 'btn__pagination--active' : '';
            pagesHTML += `
                <span class="btn__pagination ${activeClass}" data-page="${i}">
                    ${i}
                </span>`;
        }
        pagesContainer.innerHTML = pagesHTML;
    }

    if (nextBtn) {
        nextBtn.classList.toggle('btn__secondary--disabled', currentPage >= totalPages);
        nextBtn.setAttribute('data-page', String(currentPage + 1));
    }

    const pageElements = paginationContainer.querySelectorAll('[data-page]');
    pageElements.forEach((element) => {
        element.onclick = (e) => {
            e.preventDefault();

            const selectedPage = parseInt(element.getAttribute('data-page'), 10);

            if (
                selectedPage &&
                selectedPage !== currentPage &&
                selectedPage >= 1 &&
                selectedPage <= totalPages
            ) {
                currentPage = selectedPage;
                loadCatalog();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        };
    });
}

function initSidebar() {
    const sidebarGrid = document.getElementById('sidebar-sets-grid');
    if (!sidebarGrid || typeof bestSetsData === 'undefined') return;

    sidebarGrid.innerHTML = bestSetsData
        .map((item) => createSidebarCard(item))
        .join('');
}

function createSidebarCard(item) {
    const fixedImageUrl = escapeHtml(`${item.image}`);
    const title = escapeHtml(item.title);
    const price = escapeHtml(formatPrice(item.price));

    return `
        <div class="sidebar-product">
            <img src="${fixedImageUrl}" alt="${title}" class="sidebar-product__image">
            <div class="sidebar-product__info">
                <h4 class="sidebar-product__title">${title}</h4>
                <div class="sidebar-product__rating">
                    ${renderStars(item.rating)}
                </div>
                <span class="sidebar-product__price">${price}</span>
            </div>
        </div>
    `;
}

function renderStars(rating) {
    let starsHTML = '';

    const activeStarPath = '/assets/icons/ui/star.svg';
    const passiveStarPath = '/assets/icons/ui/star-empty.svg';

    for (let i = 1; i <= 5; i++) {
        const starSrc = i <= rating ? activeStarPath : passiveStarPath;
        const starAlt = i <= rating ? 'active star' : 'passive star';

        starsHTML += `<img src="${starSrc}" alt="${starAlt}" class="sidebar-star">`;
    }

    return starsHTML;
}

function initSalesCheckbox() {
    const salesCheckbox = document.getElementById('select-sales');
    if (!salesCheckbox) return;

    salesCheckbox.addEventListener('change', () => {
        currentPage = 1;
        loadCatalog();
    });
}

function initProductSearch() {
    const searchInput = document.querySelector('.form__search-input');
    const searchBtn = document.querySelector('.form__search-btn');

    if (!searchInput) return;

    const triggerSearch = () => {
        clearTimeout(searchDebounceTimer);
        currentPage = 1;
        loadCatalog();
    };

    searchInput.addEventListener('input', () => {
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
            currentPage = 1;
            loadCatalog();
        }, 300);
    });

    searchInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            triggerSearch();
        }
    });

    if (searchBtn) {
        searchBtn.addEventListener('click', (event) => {
            event.preventDefault();
            triggerSearch();
        });
    }
}

function resetCatalogFilters() {
    clearTimeout(searchDebounceTimer);

    const searchInput = document.querySelector('.form__search-input');
    if (searchInput) {
        searchInput.value = '';
    }

    document.querySelectorAll('.form__sorting-checkbox').forEach((checkbox) => {
        checkbox.checked = false;
    });

    const selectValues = [
        { id: 'select-size', placeholder: 'Choose Size' },
        { id: 'select-color', placeholder: 'Choose Color' },
        { id: 'select-category', placeholder: 'Choose Category' },
        { id: 'select-sorting', placeholder: 'Choose sorting' },
    ];

    selectValues.forEach(({ id, placeholder }) => {
        const dropdown = document.getElementById(id);
        if (!dropdown) return;

        const valueElement = dropdown
            .closest('.form__sorting')
            ?.querySelector('.form__sorting-value');

        if (!valueElement) return;

        valueElement.textContent = placeholder;
        valueElement.dataset.value = '';
    });

    currentPage = 1;
    loadCatalog();
}

function initFilterButtons() {
    const clearButton = document.getElementById('clear-filters');
    if (!clearButton) return;

    clearButton.addEventListener('click', resetCatalogFilters);
}