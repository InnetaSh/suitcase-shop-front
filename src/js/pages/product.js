import { loadLayout } from '../ui/layoutLoader.js';
import { initHeader } from '../ui/header.js';
import { createProductCard } from '../ui/createProductCard.js';

import { filtersData } from '../data/filtersData.js';
import { loadAndRenderReviews, initReviewForm } from '../state/reviewsManager.js';

import { updateCartCounter, initCartButtonHandler, addToCart } from '../state/cartManager.js';
import { initCustomSelect } from '../state/selectManager.js';
import {
  getSuitcaseById,
  getRecommendations,
} from '../api/productsService.js';

import { mapVariantItemToCard } from '../utils/flattenVariantsToCards.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { showToast } from '../utils/toast.js';
import { getAvailableStock } from '../utils/stock.js';
import { showEmptyState, showLoadError } from '../ui/loadingState.js';

document.addEventListener('DOMContentLoaded', initProductPage);

const appState = {
  allProducts: [],
  currentId: null,
  variantId: null,
  currentProduct: null,
  currentVariants: null,
  filtersData: null,
};

function getProductStateContainer() {
  return (
    document.getElementById('product-details-container') ||
    document.querySelector('.product-details') ||
    document.querySelector('main')
  );
}

async function initProductPage() {
  await loadLayout();
  initHeader();

  updateCartCounter();
  initCartButtonHandler();

  const urlParams = new URLSearchParams(window.location.search);
  const currentId = urlParams.get('id')?.trim() || null;
  const variantId = urlParams.get('variant')?.trim() || null;

  appState.currentId = currentId;
  appState.variantId = variantId;

  if (!currentId) {
    const container = getProductStateContainer();
    showEmptyState(container, {
      title: 'Product not specified',
      description: 'Open a product from the catalog to view its details and availability.',
      actionLabel: 'Back to catalog',
      onAction: () => {
        window.location.href = '/html/catalog.html';
      },
    });
    return;
  }

  try {
    const model = await getSuitcaseById(currentId, { variantId });
    if (!model) {
      const container = getProductStateContainer();
      showEmptyState(container, {
        title: 'Product not found',
        description: 'This product may have been removed or the link is invalid.',
        actionLabel: 'Back to catalog',
        onAction: () => {
          window.location.href = '/html/catalog.html';
        },
      });
      showToast('Product not found.', 'error');
      return;
    }
    appState.allProducts = model;

    const variants = Array.isArray(model.variants) ? model.variants : [];
    const selectedVariant =
      (variantId && variants.find((v) => String(v.id) === String(variantId))) ||
      variants[0] ||
      model;

    const product = mapVariantItemToCard(selectedVariant, model);

    if (!product) {
      showToast('Product not found.', 'error');
      return;
    }

    appState.currentId = model.id;
    appState.currentProduct = product;
    appState.currentVariants = variants;

    renderProductUI(product, filtersData);

    initQuantityControls(product);
    initTabs(product);
    initAddToCart(product);
    await GetLikesProducts(model.id);
    await loadAndRenderReviews(product);
    initReviewForm(product);
    initStarRating();
  } catch (error) {
    console.error('Error loading product details or filters:', error);
    const container = getProductStateContainer();
    showLoadError(container, {
      message: error?.message || 'Failed to load product details.',
      onRetry: initProductPage,
    });
    showToast('Failed to load product details.', 'error');
  }
}

function renderProductUI(product, filtersData) {
  const titleEl = document.getElementById('product-title');
  const priceEl = document.getElementById('product-price');
  if (titleEl) titleEl.textContent = product.name;
  if (priceEl) priceEl.textContent = `$${product.price}`;

  const mainImgEl = document.getElementById('product-main-img');
  const thumbsContainer = document.getElementById('product-thumbnails');

  const description = product.description || '';

  const gallery =
    Array.isArray(product.gallery) && product.gallery.length > 0
      ? product.gallery
      : product.imageUrl
        ? [product.imageUrl]
        : [];

  const imageUrl = product.imageUrl || gallery[0] || '';

  if (mainImgEl && imageUrl) {
    mainImgEl.src = imageUrl;
    mainImgEl.alt = product.name || '';
  }

  if (thumbsContainer) {
    thumbsContainer.innerHTML = '';

    gallery.forEach((imgSrc, index) => {
      if (!imgSrc) return;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `product-details__thumb${index === 0 ? ' active' : ''}`;
      btn.setAttribute('data-src', imgSrc);

      const img = document.createElement('img');
      img.src = imgSrc;
      img.alt = `${product.name || 'Thumbnail'} ${index + 1}`;

      btn.appendChild(img);

      btn.addEventListener('click', () => {
        const newSrc = btn.getAttribute('data-src');
        if (mainImgEl && newSrc) {
          mainImgEl.src = newSrc;
        }
        thumbsContainer
          .querySelectorAll('.product-details__thumb')
          .forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      });

      thumbsContainer.appendChild(btn);
    });
  }

  const starsContainer = document.getElementById('product-stars');
  const reviewsCountEl = document.getElementById('product-reviews-count');

  if (starsContainer) {
    const starActive = '/assets/icons/ui/star.svg';
    const starHalf = '/assets/icons/ui/star-half.svg';
    const starEmpty = '/assets/icons/ui/star-empty.svg';

    const rawRating = Number(product.rating || 0);
    const halfStepRating = Math.round(rawRating * 2) / 2;

    let starsHtml = '';
    for (let i = 1; i <= 5; i++) {
      let src = starEmpty;
      if (i <= halfStepRating) {
        src = starActive;
      } else if (i - 0.5 === halfStepRating) {
        src = starHalf;
      }
      starsHtml += `<img src="${escapeHtml(src)}" alt="Star ${i}">`;
    }

    starsContainer.innerHTML = starsHtml;
  }

  if (reviewsCountEl) {
    reviewsCountEl.textContent = `(${product.reviewsCount || 0} Clients Review)`;
  }

  initCustomSelect('product-select-size', product.variantSize, `${product.size}`, () => {
    applyFilters();
  });
  initCustomSelect('product-select-color', product.variantColor, `${product.color}`, () => {
    applyFilters();
  });

  const tabDetailsEl = document.getElementById('tab-details');
  const tabShippingEl = document.getElementById('tab-shipping');

  if (tabDetailsEl) {
    tabDetailsEl.innerHTML = '';
    description
      .split('\n\n')
      .map((paragraph) => paragraph.trim())
      .filter(Boolean)
      .forEach((paragraphText) => {
        const p = document.createElement('p');
        p.textContent = paragraphText;
        tabDetailsEl.appendChild(p);
      });
  }

  if (tabShippingEl) {
    tabShippingEl.innerHTML = `
      <p><strong>Shipping:</strong> Orders are dispatched within 1–2 business days. Standard shipping takes 3–5 business days, and a flat $30 shipping fee applies unless stated otherwise at checkout.</p>
      <p><strong>Returns & Exchanges:</strong> Unused items in original packaging with tags intact can be returned or exchanged within 30 days of delivery. Contact support with your order number to start a return.</p>
    `;
  }
}

function applyFilters() {
  const variants = Array.isArray(appState.currentVariants) ? appState.currentVariants : [];
  if (!variants.length) return;

  const { size, color } = getActiveFilters();

  const matchedProduct =
    variants.find(
      (item) => (!size || item.size === size) && (!color || item.color === color)
    ) ||
    variants.find(
      (item) => (size && item.size === size) || (color && item.color === color)
    );

  if (!matchedProduct) return;

  const currentVariantId = appState.currentProduct?.variantId ?? appState.variantId;

  if (currentVariantId && String(matchedProduct.id) === String(currentVariantId)) {
    return;
  }

  const modelId = matchedProduct.modelId ?? appState.currentId;
  window.location.href =
    `product.html?id=${encodeURIComponent(modelId)}` +
    `&variant=${encodeURIComponent(matchedProduct.id)}`;
}

function getActiveFilters() {
  const size =
    document
      .getElementById('product-select-size')
      ?.closest('.form__sorting')
      ?.querySelector('.form__sorting-value')
      ?.dataset.value || '';

  const color =
    document
      .getElementById('product-select-color')
      ?.closest('.form__sorting')
      ?.querySelector('.form__sorting-value')
      ?.dataset.value || '';

  const category =
    document
      .getElementById('select-category')
      ?.closest('.form__sorting')
      ?.querySelector('.form__sorting-value')
      ?.dataset.value || '';

  const onSale = document.getElementById('select-sales')?.checked || false;

  const sortValue =
    document
      .getElementById('select-sorting')
      ?.closest('.form__sorting')
      ?.querySelector('.form__sorting-value')
      ?.dataset.value || '';

  return { size, color, category, onSale, sortValue };
}

function initQuantityControls(product) {
  const qtyInput = document.getElementById('qty-input');
  const btnMinus = document.getElementById('qty-minus');
  const btnPlus = document.getElementById('qty-plus');

  if (!qtyInput || !btnMinus || !btnPlus) return;

  const availableStock =
    product?.stock != null ? getAvailableStock(product.stock) : Infinity;
  const hasLimit = Number.isFinite(availableStock);

  if (hasLimit && availableStock <= 0) {
    qtyInput.value = '0';
    qtyInput.disabled = true;
    btnMinus.disabled = true;
    btnPlus.disabled = true;
    return;
  }

  qtyInput.disabled = false;
  btnMinus.disabled = false;
  btnPlus.disabled = false;

  const clampQty = (val) => {
    const parsed = parseInt(val, 10);
    const safe = Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    return hasLimit ? Math.min(safe, availableStock) : safe;
  };

  qtyInput.value = String(clampQty(qtyInput.value));

  btnMinus.addEventListener('click', () => {
    const currentVal = clampQty(qtyInput.value);
    if (currentVal > 1) {
      qtyInput.value = String(currentVal - 1);
    }
  });

  btnPlus.addEventListener('click', () => {
    const currentVal = clampQty(qtyInput.value);
    if (hasLimit && currentVal >= availableStock) {
      showToast(`Only ${availableStock} in stock.`, 'info');
      qtyInput.value = String(availableStock);
      return;
    }
    qtyInput.value = String(currentVal + 1);
  });

  qtyInput.addEventListener('change', () => {
    const rawVal = parseInt(qtyInput.value, 10) || 1;
    const clamped = clampQty(rawVal);
    qtyInput.value = String(clamped);
    if (hasLimit && rawVal > availableStock) {
      showToast(`Only ${availableStock} in stock.`, 'info');
    }
  });
}

function initTabs(product) {
  const tabButtons = document.querySelectorAll('.tabs__btn');
  const tabPanes = document.querySelectorAll('.tabs__pane');
  const reviewSection = document.getElementById('review-section');

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const targetTab = btn.getAttribute('data-tab');

      tabButtons.forEach((b) => b.classList.remove('tabs__btn--active'));
      tabPanes.forEach((p) => p.classList.remove('tabs__pane--active'));

      btn.classList.add('tabs__btn--active');
      const activePane = document.getElementById(`tab-${targetTab}`);
      if (activePane) {
        activePane.classList.add('tabs__pane--active');
      }

      if (reviewSection) {
        if (targetTab === 'reviews') {
          reviewSection.classList.remove('reviews-section--hide');
          await loadAndRenderReviews(product);
        } else {
          reviewSection.classList.add('reviews-section--hide');
        }
      }
    });
  });
}

function initAddToCart(product) {
  const form = document.getElementById('product-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const availableStock =
      product?.stock != null ? getAvailableStock(product.stock) : Infinity;
    const hasLimit = Number.isFinite(availableStock);

    if (hasLimit && availableStock <= 0) {
      showToast('This item is out of stock.', 'info');
      return;
    }

    const rawQty = Math.max(
      1,
      parseInt(document.getElementById('qty-input')?.value, 10) || 1
    );
    const qty = hasLimit ? Math.min(rawQty, availableStock) : rawQty;

    if (hasLimit && rawQty > availableStock) {
      showToast(`Only ${availableStock} in stock.`, 'info');
    }

    addToCart({
      variantId: product.variantId || appState.variantId || product.id,
      quantity: qty,
      ...(hasLimit ? { maxStock: availableStock } : {}),
    });

    showToast('Product successfully added to cart!', 'success');
  });
}

async function GetLikesProducts(currentModelId) {
  const container = document.getElementById('likes-section-grid');
  if (!container) return;

  try {
    const items = await getRecommendations({
      excludeModelId: currentModelId,
      limit: 4,
    });
    container.innerHTML = items.map((item) => createProductCard(item, true)).join('');
  } catch (error) {
    console.error('Error loading recommended products:', error);
  }
}

function updateStarRating(stars, selectedValue) {
  stars.forEach((item) => {
    const value = Number(item.dataset.value);
    const checkbox = item.querySelector('input[type="checkbox"]');
    if (checkbox) {
      checkbox.checked = value <= selectedValue;
    }
  });
}

function initSingleStarRating(rating) {
  const stars = rating.querySelectorAll('.star-rating__item');

  stars.forEach((star) => {
    star.addEventListener('change', () => {
      const selectedValue = Number(star.dataset.value);
      updateStarRating(stars, selectedValue);
    });
  });
}

function initStarRating() {
  const starRatings = document.querySelectorAll('.star-rating');
  starRatings.forEach(initSingleStarRating);
}