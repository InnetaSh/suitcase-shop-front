export function updateCartCounter() {
    const cartCountElement = document.querySelector('.cart-count');
    if (!cartCountElement) return;

    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    
    const totalCount = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);

    cartCountElement.textContent = totalCount;
    cartCountElement.style.display = totalCount === 0 ? 'none' : '';
}

export function initCartButtonHandler() {
    document.addEventListener('click', (event) => {
        const button = event.target.closest('.btn');
        if (!button) return;

        const card = button.closest('.product-card');
        if (!card) return;

        const productId = card.getAttribute('data-id');
        const buttonText = button.textContent.trim();

        if (buttonText === 'Add To Cart') {
            let cart = JSON.parse(localStorage.getItem('cart')) || [];

            const size = card.dataset.size || '';
            const color = card.dataset.color || '';

            const existingItem = cart.find(item => 
                String(item.id) === String(productId) && 
                item.size === size && 
                item.color === color
            );

            if (existingItem) {
                existingItem.quantity += 1;
            } else {
                cart.push({ 
                    id: productId, 
                    size: size, 
                    color: color, 
                    quantity: 1 
                });
            }

            localStorage.setItem('cart', JSON.stringify(cart));
            updateCartCounter();

            alert('Product successfully added to cart!');
        }
    });
}