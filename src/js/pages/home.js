import { loadLayout } from '../ui/layoutLoader.js';
import { initHeader } from '../ui/header.js';

import { suitcasesData } from '../data/suitcasesData.js';
import { testimonialsData } from '../data/testimonialsData.js';

import { updateCartCounter, initCartButtonHandler } from '../state/cartManager.js';
import { getProducts } from '../api/productsService.js';
import { createProductCard } from '../ui/createProductCard.js'
import { escapeHtml } from '../utils/escapeHtml.js';


document.addEventListener('DOMContentLoaded', initHomePage);

async function initHomePage() {
    await loadLayout();
    initHeader();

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
            const texts = Array.isArray(item.texts) ? item.texts : [];
            const randomIndex = texts.length > 0
                ? Math.floor(Math.random() * texts.length)
                : -1;

            const randomText = randomIndex >= 0 ? texts[randomIndex] : {};
            const imageUrl = escapeHtml(item.image ?? '');
            const title = escapeHtml(randomText.title ?? '');
            const description = escapeHtml(randomText.description ?? '');

            return `
                <article class="suitcases-card">
                    <div class="suitcases-card__inner">
                        <img
                            src="${imageUrl}"
                            alt="Travel suitcase"
                            class="suitcases-card__bg"
                        >

                        <div class="suitcases-card__overlay"></div>

                        <div class="suitcases-card__content">
                            <h3 class="suitcases-card__title">
                                ${title}
                            </h3>

                            <p class="suitcases-card__description">
                                ${description}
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
        const products = await getProducts();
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
        .map(item => {
            const imageUrl = escapeHtml(item.image ?? '');
            const author = escapeHtml(item.name ?? '');
            const text = escapeHtml(item.text ?? '');

            return `
                <article class="testimonial-card">
                    <div class="testimonial-card__bg">
                        <img src="${imageUrl}" alt="${author}" class="testimonial-card__avatar">
                    </div>

                    <p class="testimonial-card__text">${text}</p>
                    <span class="testimonial-card__author">${author}</span>
                </article>
            `;
        })
        .join('');
}