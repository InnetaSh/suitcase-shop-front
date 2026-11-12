import { suitcasesData } from '../assets/suitcasesData.js';
import { testimonialsData } from '../assets/testimonialsData.js';

import { updateCartCounter, initCartButtonHandler } from './cartManager.js';

document.addEventListener('DOMContentLoaded', async () => {
    updateCartCounter();
    initCartButtonHandler();


    const gridContainer = document.getElementById('suitcases-grid');

    if (gridContainer) {
        gridContainer.innerHTML = suitcasesData
            .map(item => `
                <article class="suitcases-card">
                 <div class="suitcases-card__inner">
                  <img src="${item.image}" alt="${item.title}" class="suitcases-card__bg">
                  <div class="suitcases-card__overlay"></div>
                  <div class="suitcases-card__content">
                    <h3 class="suitcases-card__title">${item.title}</h3>
                    <p class="suitcases-card__description">${item.description}</p>
                  </div>
                 </div>
                </article>
            `)
            .join('');
    }

    try {
        const response = await fetch('../assets/data.json');
        const dataJson = await response.json();
        const products = dataJson.data;

        function createProductCard(item) {
            const isSale = item.salesStatus ? '<span class="product-card__badge">SALE</span>' : '';
            const buttonText = item.blocks.includes('New Products Arrival') ? 'View Product' : 'Add To Cart';

            return `
                <article class="product-card" data-id="${item.id}">
                  <div class="product-card__bg">
                    ${isSale}
                    <img src="${item.imageUrl}" alt="${item.name}" class="product-card__image">
                  </div>
                  <div class="product-card__content">
                    <h3 class="product-card__title">${item.name}</h3>
                    <p class="product-card__price">$${item.price}</p>
                  
                    <div class="product-card__actions">
                      <button class="btn btn__primary btn__primary--sm btn__primary--hight-s">${buttonText}</button>
                    </div>
                  </div>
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

        renderProductsBlock('Selected Products', 'selected-products-grid');
        renderProductsBlock('New Products Arrival', 'new-arrivals-grid');

    } catch (error) {
        console.error('Error loading data.json:', error);
    }

    const testimonialsGrid = document.getElementById('testimonials-grid');

    if (testimonialsGrid) {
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
});