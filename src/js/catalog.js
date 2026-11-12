import { bestSetsData } from '../../assets/bestSetsData.js';

let allProducts = [];
let currentProducts = [];
let currentPage = 1;
const itemsPerPage = 12;

document.addEventListener('DOMContentLoaded', async () => {
  
  await initCatalog();

  initSidebar();
  initCustomSelect();
});

async function initCatalog() {
  const catalogGrid = document.getElementById('catalog-products-grid');
  if (!catalogGrid) return;

  try {
    const response = await fetch('../../assets/data.json');
    const dataJson = await response.json();

    allProducts = dataJson.data;
    currentProducts = [...allProducts];

    renderCatalogPage();
    renderPagination();

  } catch (error) {
    console.error('Error loading catalog data from data.json:', error);
  }
}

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
  const fixedImageUrl = `../../${item.imageUrl}`;

  return `
    <article class="product-card" data-id="${item.id}">
      <a href="product.html?id=${item.id}" class="product-card__title">
        <div class="product-card__bg">
          ${isSale}
          <img src="${fixedImageUrl}" alt="${item.name}" class="product-card__image">
        </div>
        <div class="product-card__content">
          <h3 class="product-card__title">${item.name}</h3>
          <p class="product-card__price">$${item.price}</p>
          <div class="product-card__actions">
            <button class="btn btn__primary btn--sm">${buttonText}</button>
          </div>
        </div>
      </a>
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

function initCustomSelect() {
  const customSelect = document.getElementById('customSelect');
  if (!customSelect) return;

  const currentBlock = customSelect.querySelector('.form__sorting-current');
  const valueSpan = customSelect.querySelector('.form__sorting-value');
  const items = customSelect.querySelectorAll('.form__sorting-item');

  currentBlock.addEventListener('click', (e) => {
    e.stopPropagation();
    customSelect.classList.toggle('is-open');
  });

  document.addEventListener('click', () => {
    customSelect.classList.remove('is-open');
  });

  items.forEach(item => {
    item.addEventListener('click', () => {
      const text = item.textContent;
      const value = item.dataset.value;

      valueSpan.textContent = text;
      valueSpan.dataset.value = value;

      customSelect.classList.remove('is-open');

      applySorting(value);
    });
  });
}

function applySorting(sortValue) {
  currentProducts = [...allProducts];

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
      currentProducts = [...allProducts];
      break;
  }

  currentPage = 1;
  renderCatalogPage();
  renderPagination();
}