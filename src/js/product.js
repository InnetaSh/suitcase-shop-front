import { getProductDetails } from '../assets/productDetailsData.js';

document.addEventListener('DOMContentLoaded', initProductPage);

async function initProductPage() {
    const urlParams = new URLSearchParams(window.location.search);
    const currentId = urlParams.get('id') || 'SU006';

    try {
        const response = await fetch('../assets/data.json');
        const { data } = await response.json();

        const baseProduct = data.find(item => item.id === currentId) || data[0];
        const fullProduct = getProductDetails(baseProduct);

        renderProductUI(fullProduct);
        initQuantityControls();
        initTabs();
        initAddToCart(fullProduct);
        await GetLikesProducts();

    } catch (error) {
        console.error('Error loading product details:', error);
    }
}

function renderProductUI(product) {
    const titleEl = document.getElementById('product-title');
    const priceEl = document.getElementById('product-price');
    if (titleEl) titleEl.textContent = product.name;
    if (priceEl) priceEl.textContent = `$${product.price}`;


    const mainImgEl = document.getElementById('product-main-img');
    const thumbsContainer = document.getElementById('product-thumbnails');

    if (mainImgEl && product.thumbnails.length > 0) {
        mainImgEl.src = product.thumbnails[0];
        mainImgEl.alt = product.name;
    }

    if (thumbsContainer) {
        thumbsContainer.innerHTML = product.thumbnails
            .map((src, index) => `
        <button type="button" class="product-details__thumb ${index === 0 ? 'active' : ''}" data-src="${src}">
          <img src="${src}" alt="Thumbnail ${index + 1}">
        </button>
      `)
            .join('');

        const thumbButtons = thumbsContainer.querySelectorAll('.product-details__thumb');
        thumbButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const newSrc = btn.getAttribute('data-src');
                if (mainImgEl && newSrc) {
                    mainImgEl.src = newSrc;
                }
                thumbButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });
    }

    const starsContainer = document.getElementById('product-stars');
    const reviewsCountEl = document.getElementById('product-reviews-count');

    if (starsContainer) {
        const starActive = '../assets/icons/ui/star.svg';
        const starEmpty = '../assets/icons/ui/star-empty.svg';
        const roundedRating = Math.round(product.rating || 5);

        let starsHtml = '';
        for (let i = 1; i <= 5; i++) {
            const src = i <= roundedRating ? starActive : starEmpty;
            starsHtml += `<img src="${src}" alt="Star ${i}">`;
        }
        starsContainer.innerHTML = starsHtml;
    }

    if (reviewsCountEl) {
        reviewsCountEl.textContent = `(${product.reviewsCount} Clients Review)`;
    }

    const descContainer = document.getElementById('product-description');
    if (descContainer) {
        descContainer.innerHTML = `
      <p>${product.description}</p>
      <p>${product.subDescription}</p>
    `;
    }

    populateSelect('select-size', product.sizes);
    populateSelect('select-color', product.colors);
    populateSelect('select-category', product.categories);

    const tabDetailsEl = document.getElementById('tab-details');
    const tabReviewsEl = document.getElementById('tab-reviews');
    const tabShippingEl = document.getElementById('tab-shipping');

    if (tabDetailsEl) tabDetailsEl.innerHTML = product.tabs.details;
    if (tabReviewsEl) tabReviewsEl.innerHTML = product.tabs.reviews;
    if (tabShippingEl) tabShippingEl.innerHTML = product.tabs.shipping;
}

function populateSelect(selectId, options) {
    const selectEl = document.getElementById(selectId);
    if (!selectEl || !options) return;

    const optionsHtml = options
        .map(opt => `<option value="${opt}">${opt}</option>`)
        .join('');

    selectEl.innerHTML = `<option value="" disabled selected>Choose option</option>${optionsHtml}`;
}

function initQuantityControls() {
    const qtyInput = document.getElementById('qty-input');
    const btnMinus = document.getElementById('qty-minus');
    const btnPlus = document.getElementById('qty-plus');

    if (!qtyInput || !btnMinus || !btnPlus) return;

    btnMinus.addEventListener('click', () => {
        let currentVal = parseInt(qtyInput.value, 10) || 1;
        if (currentVal > 1) {
            qtyInput.value = currentVal - 1;
        }
    });

    btnPlus.addEventListener('click', () => {
        let currentVal = parseInt(qtyInput.value, 10) || 1;
        qtyInput.value = currentVal + 1;
    });
}

function initTabs() {
    const tabButtons = document.querySelectorAll('.tabs__btn');
    const tabPanes = document.querySelectorAll('.tabs__pane');

    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.getAttribute('data-tab');

            tabButtons.forEach(b => b.classList.remove('tabs__btn--active'));
            tabPanes.forEach(p => p.classList.remove('tabs__pane--active'));

            btn.classList.add('tabs__btn--active');
            const activePane = document.getElementById(`tab-${targetTab}`);
            if (activePane) {
                activePane.classList.add('tabs__pane--active');
            }
        });
    });
}

function initAddToCart(product) {
    const form = document.getElementById('product-form');
    if (!form) return;

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const size = document.getElementById('select-size')?.value;
        const color = document.getElementById('select-color')?.value;
        const category = document.getElementById('select-category')?.value;
        const qty = parseInt(document.getElementById('qty-input')?.value, 10) || 1;

        console.log('Added to cart:', {
            id: product.id,
            name: product.name,
            price: product.price,
            size,
            color,
            category,
            quantity: qty
        });

        const cartCountEl = document.querySelector('.cart-count');
        if (cartCountEl) {
            const currentCount = parseInt(cartCountEl.textContent, 10) || 0;
            cartCountEl.textContent = currentCount + qty;
        }
    });
}

async function GetLikesProducts() {
    try {
        const response = await fetch('../assets/data.json');
        const dataJson = await response.json();
        const products = dataJson.data;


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

        function renderProductsBlock(blockName, containerId) {
            const container = document.getElementById(containerId);
            if (!container) return;

            const filteredItems = products.filter(item =>
                item.blocks && item.blocks.includes(blockName)
            );

            container.innerHTML = filteredItems
                .map(item => createProductCard(item))
                .join('');
        }

        renderProductsBlock('You May Also Like', 'likes-section-grid');

    } catch (error) {
        console.error('Error loading data.json:', error);
    }


}