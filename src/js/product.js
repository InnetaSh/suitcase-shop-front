import { getProductDetails } from '../assets/productDetailsData.js';
import { reviewsData } from '../assets/reviewsData.js';
import { usersData } from '../assets/usersData.js';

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
        initReviewToCart(fullProduct);
        initStarRating();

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
        mainImgEl.src = product.mainImg;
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

    initCustomSelect('select-size', product.sizes, 'Choose Size');
    initCustomSelect('select-color', product.colors, 'Choose Color');
    initCustomSelect('select-category', product.categories, 'Choose Category');

    const tabDetailsEl = document.getElementById('tab-details');
    const tabShippingEl = document.getElementById('tab-shipping');

    if (tabDetailsEl) tabDetailsEl.innerHTML = product.tabs.details;
    if (tabShippingEl) tabShippingEl.innerHTML = product.tabs.shipping;
}

function initCustomSelect(containerId, options, defaultText = 'Choose option') {
    const dropdownList = document.getElementById(containerId);
    if (!dropdownList) return;

    const customSelectWrapper = dropdownList.closest('.form__sorting');
    if (!customSelectWrapper) return;

    const currentBlock = customSelectWrapper.querySelector('.form__sorting-current');
    const valueSpan = customSelectWrapper.querySelector('.form__sorting-value');


    valueSpan.textContent = defaultText;
    valueSpan.setAttribute('data-value', '');

    // Заполняем список опциями из массива продукта
    if (options && options.length > 0) {
        dropdownList.innerHTML = options
            .map(opt => `<li class="form__sorting-item" data-value="${opt}">${opt}</li>`)
            .join('');
    } else {
        dropdownList.innerHTML = `<li class="form__sorting-item" data-value="" style="pointer-events: none; color: #888;">No options available</li>`;
    }

    const items = dropdownList.querySelectorAll('.form__sorting-item');

    // Открытие/закрытие по клику на плашку-шапку
    currentBlock.addEventListener('click', (e) => {
        e.stopPropagation();
        
        document.querySelectorAll('.form__sorting').forEach(el => {
            if (el !== customSelectWrapper) el.classList.remove('is-open');
        });

        customSelectWrapper.classList.toggle('is-open');
    });

    items.forEach(item => {
        item.addEventListener('click', () => {
            const text = item.textContent;
            const value = item.dataset.value;

            if (!value) return;

            valueSpan.textContent = text;
            valueSpan.setAttribute('data-value', value);

            customSelectWrapper.classList.remove('is-open');
        });
    });
}


document.addEventListener('click', () => {
    document.querySelectorAll('.form__sorting').forEach(el => {
        el.classList.remove('is-open');
    });
});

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
    const reviewSection = document.getElementById('review-section');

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

            if (reviewSection) {
                if (targetTab === 'reviews') {
                    reviewSection.classList.remove('reviews-section--hide');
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

        const sizeSpan = document.querySelector('#select-size').closest('.form__sorting').querySelector('.form__sorting-value');
        const colorSpan = document.querySelector('#select-color').closest('.form__sorting').querySelector('.form__sorting-value');
        const categorySpan = document.querySelector('#select-category').closest('.form__sorting').querySelector('.form__sorting-value');

        const size = sizeSpan?.getAttribute('data-value') || '';
        const color = colorSpan?.getAttribute('data-value') || '';
        const category = categorySpan?.getAttribute('data-value') || '';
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

function initReviewToCart(product) {
    const container = document.getElementById('reviewTemplate');
    if (!container || !product) return;

    const productReviews = reviewsData.filter(
        review => review.productId === product.id
    );

    const reviewsHtml = productReviews.map(review => {
        const user = usersData.find(
            user => user.id === review.userId
        );

        if (!user) return '';

        const rating = Math.max(0, Math.min(5, Math.round(review.rating)));
        let starsHtml = '';

        for (let i = 1; i <= 5; i++) {
            const starImage = i <= rating
                ? '../assets/icons/ui/star.svg'
                : '../assets/icons/ui/star-empty.svg';

            starsHtml += `
                <img src="${starImage}" alt="" class="review-card__star">
            `;
        }

        const reviewDate = new Date(review.date + 'T00:00:00');
        const formattedDate = reviewDate.toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric'
        });

        return `
            <div class="review-card" data-review-id="${review.id}">
                <div class="review-card__avatar">
                    <img src="${user.avatar}" alt="${user.name}" class="review-card__avatar">
                </div>
                <div class="review-card__info">
                    <div class="review-card__header">
                        <div class="review-card__meta">
                            <h4 class="review-card__name">${user.name}</h4>
                            <div>
                                <span class="review-card__date review-card__slash">/</span>
                                <span class="review-card__date">${formattedDate}</span>
                            </div>
                        </div>
                        <div class="review-card__rating">
                            <div class="review-card__stars">${starsHtml}</div>
                        </div>
                    </div>
                    <p class="review-card__text">${review.text}</p>
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = reviewsHtml;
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

function initStarRating() {
    const starRatings = document.querySelectorAll('.star-rating');

    starRatings.forEach(rating => {
        const stars = rating.querySelectorAll('.star-rating__item');

        stars.forEach(star => {
            star.addEventListener('change', () => {
                const selectedValue = Number(star.dataset.value);

                stars.forEach(item => {
                    const value = Number(item.dataset.value);
                    const checkbox = item.querySelector('input[type="checkbox"]');

                    checkbox.checked = value <= selectedValue;
                });
            });
        });
    });
}