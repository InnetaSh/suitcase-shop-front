export function flattenVariantsToCards(models = []) {
  return models.flatMap((model) => {
    const variantSize = [];
    const variantColor = [];
    for (const item of model.variants || []) {
      variantSize.push(item.size)
      variantColor.push(item.color)
    };

    const variants = model.variants || [];
    const fallbackImage = model.mainImage || '';

    return variants.map((variant) => {
      const imageUrl = variant.mainImage || variant.gallery?.[0] || fallbackImage;
      const rawGallery = Array.isArray(variant.gallery) ? variant.gallery : [];
      const gallery = Array.from(
        new Set([imageUrl, ...rawGallery].filter(Boolean))
      );

      return {
        id: model.id,
        variantId: variant.id,
        sku: variant.sku || '',
        name: model.title || 'unknown',
        description: model.description || '',
        brand: model.brand || '',
        price: Number(variant.price ?? 0),
        size: variant.size || '',
        color: variant.color || '',
        imageUrl,
        gallery,
        variantSize,
        variantColor,
        stock: variant.stock ?? null,
        category: model.category || '',
        blocks: Array.isArray(variant.blocks) ? variant.blocks : [],
        salesStatus: Boolean(variant.salesStatus ?? model.salesStatus),
        rating: Number(model.rating ?? model.rating ?? 0),
        reviewsCount: Number(model.reviewsCount ?? 0),
        popularity: Number(variant.popularity ?? model.popularity ?? 0),
      };
    });
  });
}