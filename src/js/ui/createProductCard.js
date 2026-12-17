import { escapeHtml } from '../utils/escapeHtml.js';
import {createOutOfStockElement} from '../state/cartManager.js'

const outOfStockHtml = createOutOfStockElement().outerHTML;

export function createProductCard(item, isSelected) {
    const isSale = item.salesStatus
        ? '<span class="product-card__badge">SALE</span>'
        : '';

    const buttonText = escapeHtml(isSelected ? 'Add To Cart' : 'View Product');
    const productId = escapeHtml(item.id ?? '');
    const variantId = escapeHtml(item.variantId ?? item.id ?? '');
    const productName = escapeHtml(item.name ?? '');
    const price = escapeHtml(item.price ?? '');
    const imageUrl = escapeHtml(item.imageUrl ?? '');

    const stockCount = Number(item.stock.inStock ?? 0);
    const stockAttr = item.stock != null ? ` data-stock="${escapeHtml(stockCount)}"` : '';

    const productUrl = `/html/product.html?id=${encodeURIComponent(item.id ?? '')}&variant=${encodeURIComponent(item.variantId ?? '')}`;

    const action = isSelected
        ? (stockCount > 0
            ? `<button type="button" class="btn btn__primary btn--width-sm btn--height-xs">
                    ${buttonText}
               </button>`
        : outOfStockHtml)
        : `<a href="${escapeHtml(productUrl)}" 
              class="btn btn__primary btn--width-sm btn--height-xs">
                ${buttonText}
           </a>`;

    return `
        <article class="product-card"
            data-id="${productId}"
            data-variant-id="${variantId}"${stockAttr}>
            <a href="${escapeHtml(productUrl)}" class="product-card__bg">
                ${isSale}
                <img src="${imageUrl}" alt="${productName}" class="product-card__image">
            </a>

            <div class="product-card__content">
                <h3 class="product-card__title">${productName}</h3>
                <p class="product-card__price">$${price}</p>

                <div class="product-card__actions">
                    ${action}
                </div>
            </div>
        </article>
    `;
}