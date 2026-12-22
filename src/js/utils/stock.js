export function getAvailableStock(stock) {
  if (!stock || typeof stock !== 'object') {
    return 0;
  }

  const inStock = Number(stock.inStock);
  const reserved = Number(stock.reserved);

  const safeInStock = Number.isFinite(inStock) ? inStock : 0;
  const safeReserved = Number.isFinite(reserved) ? Math.max(0, reserved) : 0;

  return Math.max(0, safeInStock - safeReserved);
}