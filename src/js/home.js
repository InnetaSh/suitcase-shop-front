
import { suitcasesData } from './data/suitcasesData.js';
import { testimonialsData } from './data/testimonialsData.js';

import { updateCartCounter, initCartButtonHandler } from './cartManager.js';
import { flattenVariantsToCards } from './flattenVariantsToCards.js';


document.addEventListener('DOMContentLoaded', initHomePage);

async function initHomePage() {
    updateCartCounter();
    initCartButtonHandler();

    initSuitcasesSlider();

    await initProducts();

    renderTestimonials();
}


function renderSuitcases() {
    const gridContainer = document.getElementById('suitcases-grid');

    if (!gridContainer) return;

    gridContainer.innerHTML = suitcasesData
        .map(item => {
            const randomIndex = Math.floor(
                Math.random() * item.texts.length
            );

            const randomText = item.texts[randomIndex];

            return `
                <article class="suitcases-card">
                    <div class="suitcases-card__inner">
                        <img
                            src="${item.image}"
                            alt="Travel suitcase"
                            class="suitcases-card__bg"
                        >

                        <div class="suitcases-card__overlay"></div>

                        <div class="suitcases-card__content">
                            <h3 class="suitcases-card__title">
                                ${randomText.title}
                            </h3>

                            <p class="suitcases-card__description">
                                ${randomText.description}
                            </p>
                        </div>
                    </div>
                </article>
            `;
        })
        .join('');
}

function getScrollStep(gridContainer) {
    const card = gridContainer.querySelector('.suitcases-card');

    if (!card) return 0;

    const gap = parseFloat(
        window.getComputedStyle(gridContainer).gap
    ) || 0;

    return card.getBoundingClientRect().width + gap;
}

function scrollToNext(gridContainer) {
    const maxScrollLeft =
        gridContainer.scrollWidth - gridContainer.clientWidth;

    if (gridContainer.scrollLeft >= maxScrollLeft - 10) {
        gridContainer.scrollTo({
            left: 0,
            behavior: 'smooth'
        });
    } else {
        gridContainer.scrollBy({
            left: getScrollStep(gridContainer),
            behavior: 'smooth'
        });
    }
}

function scrollToPrevious(gridContainer) {
    const maxScrollLeft =
        gridContainer.scrollWidth - gridContainer.clientWidth;

    if (gridContainer.scrollLeft <= 10) {
        gridContainer.scrollTo({
            left: maxScrollLeft,
            behavior: 'smooth'
        });
    } else {
        gridContainer.scrollBy({
            left: -getScrollStep(gridContainer),
            behavior: 'smooth'
        });
    }
}

function initSuitcasesSlider() {
    const gridContainer = document.getElementById('suitcases-grid');

    if (!gridContainer) return;

    const sliderWrapper = gridContainer.closest('.suitcases-slider');

    if (!sliderWrapper) return;

    const prevBtn = sliderWrapper.querySelector(
        '.suitcases-slider__btn--prev'
    );

    const nextBtn = sliderWrapper.querySelector(
        '.suitcases-slider__btn--next'
    );

    renderSuitcases();

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            scrollToNext(gridContainer);
        });
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            scrollToPrevious(gridContainer);
        });
    }
}


function createProductCard(item, isSelected) {
    const isSale = item.salesStatus
        ? '<span class="product-card__badge">SALE</span>'
        : '';

    const buttonText = isSelected ? 'Add To Cart' : 'View Product';

    const action = isSelected
        ? `<button class="btn btn__primary btn--width-sm btn--height-xs">
                ${buttonText}
           </button>`
        : ` <a href="/html/product.html?id=${encodeURIComponent(item.id)}&variant=${encodeURIComponent(item.variantId)}" 
                class="btn btn__primary btn--width-sm btn--height-xs">
                ${buttonText}
           </a>`;

    return `
        <article class="product-card"
            data-id="${item.id}"
            data-name="${item.name}"
            data-price="${item.price}"
            data-size="${item.size || ''}"
            data-color="${item.color || ''}"
            data-category="${item.category || ''}">
             <a href="/html/product.html?id=${encodeURIComponent(item.id)}&variant=${encodeURIComponent(item.variantId)}" class="product-card__bg">
                ${isSale}
                <img src="${item.imageUrl}" alt="${item.name}" class="product-card__image">
            </a>

            <div class="product-card__content">
                <h3 class="product-card__title">${item.name}</h3>
                <p class="product-card__price">$${item.price}</p>

                <div class="product-card__actions">
                      ${action}
                </div>
            </div>
        </article>
    `;
}

function renderProductsBlock(isSelected, products, blockName, containerId) {
    const container = document.getElementById(containerId);

    if (!container) return;

    const filteredItems = products.filter(item =>
        item.blocks?.includes(blockName)
    );

    container.innerHTML = filteredItems
        .map(item => createProductCard(item, isSelected))
        .join('');
}

async function initProducts() {
    try {
        const response = await fetch('http://localhost:5000/api/suitcases');

        if (!response.ok) {
            throw new Error(`HTTP error: ${response.status}`);
        }

        const dataJson = await response.json();
        const products = flattenVariantsToCards(dataJson.data);
        console.log('Products:', products);

        renderProductsBlock(
            true,
            products,
            'Selected Products',
            'selected-products-grid'
        );

        renderProductsBlock(
            false,
            products,
            'New Products Arrival',
            'new-arrivals-grid'
        );

    } catch (error) {
        console.error('Error loading products:', error);
    }
}




function renderTestimonials() {
    const testimonialsGrid = document.getElementById('testimonials-grid');

    if (!testimonialsGrid) return;

    testimonialsGrid.innerHTML = testimonialsData
        .map(item => `
            <article class="testimonial-card">
                <div class="testimonial-card__bg">
                    <img src="${item.image}" alt="${item.name}" class="testimonial-card__avatar">
                </div>

                <p class="testimonial-card__text">${item.text}</p>
                <span class="testimonial-card__author">${item.name}</span>
            </article>
        `)
        .join('');
}