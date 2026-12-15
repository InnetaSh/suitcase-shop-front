export function createProductCard(item, isSelected) {
    const isSale = item.salesStatus
        ? '<span class="product-card__badge">SALE</span>'
        : '';

    const buttonText = isSelected ? 'Add To Cart' : 'View Product';

    const action = isSelected
       ? (item.stock.inStock > 0
            ? `<button class="btn btn__primary btn--width-sm btn--height-xs">
                    ${buttonText}
               </button>`
            : `<span class="btn__out-of-stock">Out of stock</span>`)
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