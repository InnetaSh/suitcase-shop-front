import { bestSetsData } from './data/bestSetsData.js';
import { updateCartCounter, initCartButtonHandler } from './cartManager.js';
import { initCustomSelect } from './selectManager.js';
import { flattenVariantsToCards } from './flattenVariantsToCards.js';

let allProducts = [];
let currentProducts = [];
let currentPage = 1;
const itemsPerPage = 12;

document.addEventListener('DOMContentLoaded', async () => {
    updateCartCounter();
    initCartButtonHandler();

    try {
        const [responseProducts, responseFilters] = await Promise.all([
            fetch('http://localhost:5000/api/suitcases'),
            fetch('../../assets/filters.json')
        ]);

        const dataJson = await responseProducts.json();
        const filtersData = await responseFilters.json();

        allProducts = flattenVariantsToCards(dataJson.data);
        currentProducts = [...allProducts];

        console.log('Products allProducts:', allProducts);

        renderCatalogPage();
        renderPagination();
        initSidebar();

        initCustomSelect('select-sorting', filtersData.sorting, 'Choose sorting', () => {
            applySorting();
        }, true);

        initCustomSelect('select-size', filtersData.size, 'Choose Size', () => {
            applyFilters();
        });
        initCustomSelect('select-color', filtersData.color, 'Choose Color', () => {
            applyFilters();
        });
        initCustomSelect('select-category', filtersData.category, 'Choose Category', () => {
            applyFilters();
        });

        initSalesCheckbox();
        initProductSearch();
        initFilterButtons();

    } catch (error) {
        console.error('Error loading catalog data or filters:', error);
    }
});

function renderCatalogPage() {
    const catalogGrid = document.getElementById('catalog-products-grid');
    if (!catalogGrid) return;

    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedProducts = currentProducts.slice(startIndex, endIndex);

    catalogGrid.innerHTML = paginatedProducts
        .map(item => createProductCard(item))
        .join('');

    updateResultsInfo(startIndex, paginatedProducts.length, currentProducts.length);
}

function createProductCard(item) {
    const isSale = item.salesStatus ? '<span class="product-card__badge">SALE</span>' : '';
    const buttonText = 'Add To Cart';
    const variantLabel = [item.color, item.size].filter(Boolean).join(', ');

    return `
        <article class="product-card"
            data-id="${item.id}"
            data-variant-id="${item.variantId}"
            data-name="${item.name}"
            data-price="${item.price}"
            data-size="${item.size}"
            data-color="${item.color}"
            data-category="${item.category}">
            <a href="product.html?id=${encodeURIComponent(item.id)}&variant=${encodeURIComponent(item.variantId)}" class="product-card__link-wrapper">
                <div class="product-card__bg">
                    ${isSale}
                    <img src="${item.imageUrl}" alt="${item.name}" class="product-card__image">
                </div>
            </a>
            <div class="product-card__content">
                <a href="product.html?id=${encodeURIComponent(item.id)}&variant=${encodeURIComponent(item.variantId)}" class="product-card__title">
                    ${item.name}${variantLabel ? ` (${variantLabel})` : ''}
                </a>
                <p class="product-card__price">$${item.price}</p>
                <div class="product-card__actions">
                    <button class="btn btn__primary btn--width-sm btn--height-xs">${buttonText}</button>
                </div>
            </div>
        </article>
    `;
}

function updateResultsInfo(startIndex, currentCount, totalCount) {
    const resultsInfoElement = document.querySelector('.catalog__results-count');
    if (!resultsInfoElement) return;

    if (totalCount === 0) {
        resultsInfoElement.textContent = 'Showing 0 Of 0 Results';
        return;
    }

    const start = startIndex + 1;
    const end = startIndex + currentCount;
    resultsInfoElement.textContent = `Showing ${start}-${end} Of ${totalCount} Results`;
}

function renderPagination() {
    const paginationContainer = document.querySelector('.pagination');
    if (!paginationContainer) return;

    const totalPages = Math.ceil(currentProducts.length / itemsPerPage);

    if (totalPages <= 1) {
        paginationContainer.style.display = 'none';
        return;
    }

    paginationContainer.style.display = '';

    const backBtn = paginationContainer.querySelector('.btn__secondary--back');
    const nextBtn = paginationContainer.querySelector('.btn__secondary:not(.btn__secondary--back)');
    const pagesContainer = document.getElementById('pagination-pages') || paginationContainer.querySelector('.pagination__pages');

    if (backBtn) {
        backBtn.classList.toggle('btn__secondary--disabled', currentPage <= 1);
        backBtn.setAttribute('data-page', currentPage - 1);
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
        nextBtn.setAttribute('data-page', currentPage + 1);
    }

    const pageElements = paginationContainer.querySelectorAll('[data-page]');
    pageElements.forEach(element => {
        element.onclick = (e) => {
            e.preventDefault();

            const selectedPage = parseInt(element.getAttribute('data-page'), 10);

            if (selectedPage && selectedPage !== currentPage && selectedPage >= 1 && selectedPage <= totalPages) {
                currentPage = selectedPage;
                renderCatalogPage();
                renderPagination();

                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        };
    });
}

function initSidebar() {
    const sidebarGrid = document.getElementById('sidebar-sets-grid');
    if (!sidebarGrid || typeof bestSetsData === 'undefined') return;

    sidebarGrid.innerHTML = bestSetsData
        .map(item => createSidebarCard(item))
        .join('');
}

function createSidebarCard(item) {
    const fixedImageUrl = `../../${item.image}`;

    return `
        <div class="sidebar-product">
            <img src="${fixedImageUrl}" alt="${item.title}" class="sidebar-product__image">
            <div class="sidebar-product__info">
                <h4 class="sidebar-product__title">${item.title}</h4>
                <div class="sidebar-product__rating">
                    ${renderStars(item.rating)}
                </div>
                <span class="sidebar-product__price">$${item.price}</span>
            </div>
        </div>
    `;
}

function renderStars(rating) {
    let starsHTML = '';

    const activeStarPath = '../../assets/icons/ui/star.svg';
    const passiveStarPath = '../../assets/icons/ui/star-empty.svg';

    for (let i = 1; i <= 5; i++) {
        const starSrc = i <= rating ? activeStarPath : passiveStarPath;
        const starAlt = i <= rating ? 'active star' : 'passive star';

        starsHTML += `<img src="${starSrc}" alt="${starAlt}" class="sidebar-star">`;
    }

    return starsHTML;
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

    return { size, color, category, onSale, sortValue };
}

function applyFilters() {
    const { size, color, category, onSale, sortValue } = getActiveFilters();

    currentProducts = allProducts.filter(product =>
        (!size || product.size === size) &&
        (!color || product.color === color) &&
        (!category || product.category === category) &&
        (!onSale || Boolean(product.salesStatus))
    );
    applySortingToCurrentProducts(sortValue);
}

function initSalesCheckbox() {
    const salesCheckbox = document.getElementById('select-sales');
    if (!salesCheckbox) return;

    salesCheckbox.addEventListener('change', () => {
        applyFilters();
    });
}

function applySorting() {
    applyFilters();
}

function applySortingToCurrentProducts(sortValue) {
    switch (sortValue) {
        case 'price-low':
            currentProducts.sort((a, b) => a.price - b.price);
            break;
        case 'price-high':
            currentProducts.sort((a, b) => b.price - a.price);
            break;
        case 'popularity':
            currentProducts.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
            break;
        case 'rating':
            currentProducts.sort((a, b) => (b.rating || 0) - (a.rating || 0));
            break;
        case 'default':
        default:
            break;
    }

    currentPage = 1;
    renderCatalogPage();
    renderPagination();
}

function initProductSearch() {
    const searchInput = document.querySelector('.form__search-input');
    const searchBtn = document.querySelector('.form__search-btn');

    if (!searchInput || !searchBtn) return;

    async function searchProduct() {
        const searchValue = searchInput.value.trim().toLowerCase();

        if (!searchValue) {
            searchInput.focus();
            return;
        }

        try {
            const response = await fetch('../assets/data.json');

            if (!response.ok) {
                throw new Error('Failed to load products data');
            }

            const json = await response.json();
            const products = json.data;

            const foundProduct = products.find(product =>
                product.name.toLowerCase().includes(searchValue)
            );

            if (foundProduct) {
                window.location.href =
                    `/html/product.html?id=${encodeURIComponent(foundProduct.id)}`;
            } else {
                alert('Product not found');
            }

        } catch (error) {
            console.error('Search error:', error);
        }
    }

    searchBtn.addEventListener('click', searchProduct);

    searchInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            searchProduct();
        }
    });
}
function initFilterButtons() {
    const clearButton = document.getElementById('clear-filters');

    if (!clearButton) return;

    clearButton.addEventListener('click', () => {
        document.querySelectorAll('.form__sorting-checkbox').forEach(checkbox => {
            checkbox.checked = false;
        });

        const selectValues = [
            { id: 'select-size', placeholder: 'Choose Size' },
            { id: 'select-color', placeholder: 'Choose Color' },
            { id: 'select-category', placeholder: 'Choose Category' },
            { id: 'select-sorting', placeholder: 'Choose sorting' }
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

        currentProducts = [...allProducts];
        currentPage = 1;

        renderCatalogPage();
        renderPagination();
    });
}