import { reviewsData } from './data/reviewsData.js';
import { usersData } from './data/usersData.js';
import { updateCartCounter, initCartButtonHandler, addToCart } from './cartManager.js';
import { initCustomSelect } from './selectManager.js';
import { flattenVariantsToCards } from './flattenVariantsToCards.js';


document.addEventListener('DOMContentLoaded', initProductPage);
const appState = {
  allProducts: [],
  currentId: 'SU006',
  variantId: null,
  currentProduct: null,
  filtersData: null,
};

async function initProductPage() {
    updateCartCounter();
    initCartButtonHandler();

    const urlParams = new URLSearchParams(window.location.search);
    const currentId = urlParams.get('id') || 'SU006';
    const variantId = urlParams.get('variant') || null;

    appState.currentId = currentId;
    appState.variantId = variantId;

    try {
        const [responseProducts, responseFilters] = await Promise.all([
            fetch('http://localhost:5000/api/suitcases'),
            fetch('/assets/filters.json')
        ]);

   const dataJson = await responseProducts.json();
        const filtersData = await responseFilters.json();

        const allProducts = flattenVariantsToCards(dataJson.data);
        appState.allProducts = allProducts;

        const product = allProducts.find(item => item.variantId === variantId) || allProducts[0];
        appState.currentProduct = product;

        renderProductUI(product, filtersData);

        initQuantityControls();
        initTabs(product);
        initAddToCart(product);
        await GetLikesProducts();
        initReviewToCart(product);
        initStarRating();

    } catch (error) {
        console.error('Error loading product details or filters:', error);
    }
}

function renderProductUI(product, filtersData) {
    const titleEl = document.getElementById('product-title');
    const priceEl = document.getElementById('product-price');
    if (titleEl) titleEl.textContent = product.name;
    if (priceEl) priceEl.textContent = `$${product.price}`;

    const mainImgEl = document.getElementById('product-main-img');
    const thumbsContainer = document.getElementById('product-thumbnails');

    const description = product.description || `Vestibulum commodo sapien non elit porttitor, vitae volutpat nibh mollis. Nulla porta risus id neque tempor, in efficitur justo imperdiet. Etiam a ex at 
ante tincidunt imperdiet. Nunc congue ex vel nisl viverra, sit amet aliquet lectus ullamcorper. Praesent luctus lacus non lorem elementum, eu tristique 
sapien suscipit. Sed bibendum, ipsum nec viverra malesuada, erat nisi sodales purus, eget hendrerit dui ligula eu enim. Ut non est nisi. Pellentesque 
tristique pretium dolor eu commodo. Proin iaculis nibh vitae lectus mollis bibendum. Quisque varius eget urna sit amet luctus. Suspendisse potenti. 
Curabitur ac placerat est, sit amet sodales risus. Pellentesque viverra dui auctor, ullamcorper turpis pharetra, facilisis quam.
\n\n Proin iaculis nibh vitae lectus mollis bibendum.Quisque varius eget urna sit amet luctus. Suspendisse potenti. Curabitur ac placerat est, sit amet sodales 
risus. Pellentesque viverra dui auctor, ullamcorper turpis pharetra, facilisis quam. Proin iaculis nibh vitae lectus mollis bibendum. 
\n\n Quisque varius eget urna sit amet luctus. Suspendisse potenti. Curabitur ac placerat est, sit amet sodales risus. Pellentesque viverra dui auctor, 
ullamcorper turpis pharetra, facilisis quam.`;

    const gallery = Array.isArray(product.gallery) && product.gallery.length > 0
        ? product.gallery
        : (product.imageUrl ? [product.imageUrl] : []);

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
        reviewsCountEl.textContent = `(${product.reviewsCount || 0} Clients Review)`;
    }

    initCustomSelect('select-size', product.variantSize, `${product.size}`,() => {
            applyFilters();
        });
    initCustomSelect('select-color', product.variantColor, `${product.color}`,() => {
            applyFilters();
        });
    // initCustomSelect('select-category', filtersData.category, 'Choose Category');

    const tabDetailsEl = document.getElementById('tab-details');
    const tabShippingEl = document.getElementById('tab-shipping');

    const formattedDescription = description
        .split('\n\n')
        .map(paragraph => `<p>${paragraph.trim()}</p>`)
        .join('');

    if (tabDetailsEl) {
        tabDetailsEl.innerHTML = product.description || formattedDescription;
    }
    if (tabShippingEl) tabShippingEl.innerHTML = '<p>Standard shipping details and return policy go here.</p>';
}

function applyFilters() {
    const { size, color } = getActiveFilters();

    const matchedProduct =
         appState.allProducts.find(
            item =>
                item.id === appState.currentId &&
                (!size || item.size === size) &&
                (!color || item.color === color)
        ) ||
         appState.allProducts.find(
            item =>
                item.id === appState.currentId &&
                ((size && item.size === size) || (color && item.color === color))
        );

    if (!matchedProduct) return;

    if (matchedProduct.variantId === appState.currentProduct.variantId) {
        return;
    };

    window.location.href = `product.html?id=${encodeURIComponent(matchedProduct.id)}&variant=${encodeURIComponent(matchedProduct.variantId)}`;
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

function initTabs(product) {
    const tabButtons = document.querySelectorAll('.tabs__btn');
    const tabPanes = document.querySelectorAll('.tabs__pane');
    const reviewSection = document.getElementById('review-section');
    const reviewsCount = document.getElementById('reviews-count');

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

                    const сount = reviewsData.filter(prod => prod.productId === product.id).length;
                    reviewsCount.innerHTML = `${сount} review for ${product.name}`;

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

        const size = document.querySelector('#select-size')
            ?.closest('.form__sorting')
            ?.querySelector('.form__sorting-value')
            ?.getAttribute('data-value') || product.size || '';

        const color = document.querySelector('#select-color')
            ?.closest('.form__sorting')
            ?.querySelector('.form__sorting-value')
            ?.getAttribute('data-value') || product.color || '';

        const category = document.querySelector('#select-category')
            ?.closest('.form__sorting')
            ?.querySelector('.form__sorting-value')
            ?.getAttribute('data-value') || product.category || '';

        const qty = Math.max(
            1,
            parseInt(document.getElementById('qty-input')?.value, 10) || 1
        );

        addToCart({
            id: product.id,
            name: product.name,
            price: product.price,
            size,
            color,
            category,
            quantity: qty
        });

        alert('Product successfully added to cart!');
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
                <article class="product-card"
                    data-id="${item.id}"
                    data-name="${item.name}"
                    data-price="${item.price}"
                    data-size="${item.size || ''}"
                    data-color="${item.color || ''}"
                    data-category="${item.category || ''}">
                    <a href="product.html?id=${item.id}" class="product-card__link-wrapper">
                        <div class="product-card__bg">
                        ${isSale}
                        <img src="${fixedImageUrl}" alt="${item.name}" class="product-card__image">
                        </div>
                    </a>
                    <div class="product-card__content">
                        <a href="product.html?id=${item.id}" class="product-card__title">${item.name}</a>
                        <p class="product-card__price">$${item.price}</p>
                        <div class="product-card__actions">
                            <button class="btn btn__primary btn--width-sm btn--height-xs">${buttonText}</button>
                        </div>
                    </div>
                </article>
            `;
        }

        function renderRandomProducts(containerId, count = 4) {
            const container = document.getElementById(containerId);
            if (!container) return;

            const randomItems = [...products]
                .sort(() => Math.random() - 0.5)
                .slice(0, count);

            container.innerHTML = randomItems
                .map(item => createProductCard(item))
                .join('');
        }

        renderRandomProducts('likes-section-grid', 4);

    } catch (error) {
        console.error('Error loading data.json:', error);
    }
}
function updateStarRating(stars, selectedValue) {
    stars.forEach(item => {
        const value = Number(item.dataset.value);
        const checkbox = item.querySelector('input[type="checkbox"]');
        if (checkbox) {
            checkbox.checked = value <= selectedValue;
        }
    });
}

function initSingleStarRating(rating) {
    const stars = rating.querySelectorAll('.star-rating__item');

    stars.forEach(star => {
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
