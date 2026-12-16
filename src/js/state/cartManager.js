export function updateCartCounter() {
    const cartCountElement = document.querySelector('.cart-count');
    if (!cartCountElement) return;

    const cart = JSON.parse(localStorage.getItem('cart')) || [];

    const totalCount = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);

    cartCountElement.textContent = totalCount;
    cartCountElement.style.display = totalCount === 0 ? 'none' : '';
}

export function addToCart({ id, name, price, size, color, category, quantity = 1 }) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];

    const existing = cart.find(item =>
        String(item.id)       === String(id) &&
        item.name             === name &&
        item.size             === size &&
        item.color            === color
    );

    if (existing) {
        existing.quantity = (existing.quantity || 1) + quantity;
    } else {
        cart.push({ id, name, price, size, color, category, quantity });
    }

    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCounter();
}

export function initCartButtonHandler() {
    document.addEventListener('click', (event) => {
        const button = event.target.closest('.btn');
        if (!button) return;

        if (button.textContent.trim() !== 'Add To Cart') return;

        const card = button.closest('.product-card');
        if (!card) return;

        const id       = card.dataset.id       || '';
        const name     = card.dataset.name     || '';
        const price    = parseFloat(card.dataset.price)  || 0;
        const size     = card.dataset.size     || '';
        const color    = card.dataset.color    || '';
        const category = card.dataset.category || '';

        addToCart({ id, name, price, size, color, category, quantity: 1 });

        alert('Product successfully added to cart!');
    });
}
