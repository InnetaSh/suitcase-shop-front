import { escapeHtml } from '../utils/escapeHtml.js';
import { getAvailableStock } from '../utils/stock.js';
import { formatPrice } from '../utils/formatPriceForEdit.js';

import { createOutOfStockElement } from '../state/cartManager.js';

const outOfStockHtml = createOutOfStockElement().outerHTML;

export function createProductCard(item, isSelected) {
    const isSale = item.salesStatus
        ? '<span class="product-card__badge">SALE</span>'
        : '';
    const buttonText = escapeHtml(isSelected ? 'Add To Cart' : 'View Product');
    const productId = escapeHtml(item.id ?? '');
    const variantId = escapeHtml(item.variantId ?? item.id ?? '');
    const productName = escapeHtml(item.name ?? '');
    const price = escapeHtml(formatPrice(item.price));
    const imageUrl = escapeHtml(item.imageUrl ?? '');

    const hasStock = item.stock != null;
    const availableStock = getAvailableStock(item.stock);
    const stockAttr = hasStock
        ? ` data-stock="${escapeHtml(availableStock)}"`
        : '';

    const productUrl = `/html/product.html?id=${encodeURIComponent(item.id ?? '')}&variant=${encodeURIComponent(item.variantId ?? '')}`;
    const fallbackImageUrl = escapeHtml('/assets/images/placeholder-suitcase.avif');

    const action = isSelected
        ? availableStock > 0
            ? `<button type="button" class="btn btn__primary btn--width-sm btn--height-xs">
              ${buttonText}
         </button>`
            : outOfStockHtml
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
                <img
                    src="${imageUrl}"
                    alt="${productName}"
                    class="product-card__image"
                    onerror="this.onerror=null;this.src='${fallbackImageUrl}';"
                >
            </a>

            <div class="product-card__content">
                <h3 class="product-card__title">${productName}</h3>
                <p class="product-card__price">${price}</p>

                <div class="product-card__actions">
                    ${action}
                </div>
            </div>
        </article>
    `;
}