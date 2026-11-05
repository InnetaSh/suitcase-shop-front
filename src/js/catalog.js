import { bestSetsData } from '../../assets/bestSetsData.js';

let allProducts = [];
let currentPage = 1;
const itemsPerPage = 12;

document.addEventListener('DOMContentLoaded', async () => {
  await initCatalog();
  initSidebar();
});

async function initCatalog() {
  const catalogGrid = document.getElementById('catalog-products-grid');
  if (!catalogGrid) return;

  try {
    const response = await fetch('../../assets/data.json');
    const dataJson = await response.json();
    allProducts = dataJson.data;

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
  const paginatedProducts = allProducts.slice(startIndex, endIndex);

  catalogGrid.innerHTML = paginatedProducts
    .map(item => createProductCard(item))
    .join('');

  updateResultsInfo(startIndex, paginatedProducts.length, allProducts.length);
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

  const totalPages = Math.ceil(allProducts.length / itemsPerPage);

  if (totalPages <= 1) {
    paginationContainer.style.display = 'none';
    return;
  }

  paginationContainer.style.display = '';

  const backBtn = paginationContainer.querySelector('.btn__pagination-arrow--back');
  const nextBtn = paginationContainer.querySelector('.btn__pagination-arrow:not(.btn__pagination-arrow--back)');
  const pagesContainer = document.getElementById('pagination-pages') || paginationContainer.querySelector('.pagination__pages');

  if (backBtn) {
    backBtn.classList.toggle('btn__pagination-arrow--disabled', currentPage <= 1);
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
    nextBtn.classList.toggle('btn__pagination-arrow--disabled', currentPage >= totalPages);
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
