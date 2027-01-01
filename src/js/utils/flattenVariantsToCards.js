export function flattenVariantsToCards(models = []) {
  return models.flatMap((model) => {
    for (const item of model.variants || []) {
      variantSize.push(item.size)
      variantColor.push(item.color)
    };

    const variants = model.variants || [];
    const variantSize = Array.from(
      new Set(variants.map((item) => item.size).filter(Boolean))
    );
    const variantColor = Array.from(
      new Set(variants.map((item) => item.color).filter(Boolean))
    );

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
        rating: Number(model.rating ?? model.avgRating ?? 0),
        reviewsCount: Number(model.reviewsCount ?? 0),
        popularity: Number(variant.popularity ?? model.popularity ?? 0),
      };
    });
  });
}

export function mapVariantItemsToCards(variants = []) {
  return variants.map((variant) => {
    const model = variant.model || {};
    const fallbackImage = model.mainImage || '';
    const imageUrl = variant.mainImage || variant.gallery?.[0] || fallbackImage;
    const rawGallery = Array.isArray(variant.gallery) ? variant.gallery : [];
    const gallery = Array.from(
      new Set([imageUrl, ...rawGallery].filter(Boolean))
    );

    return {
      id: model.id ?? variant.modelId,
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
      variantSize: variant.size ? [variant.size] : [],
      variantColor: variant.color ? [variant.color] : [],
      stock: variant.stock ?? null,
      category: model.category || '',
      blocks: Array.isArray(variant.blocks) ? variant.blocks : [],
      salesStatus: Boolean(variant.salesStatus ?? model.salesStatus),
      rating: Number(variant.rating ?? 0),
      reviewsCount: Number(variant.reviewsCount ?? model.reviewsCount ?? 0),
      popularity: Number(variant.popularity ?? model.popularity ?? 0),
    };
  });
}

export function mapVariantItemToCard(variant, modelOverride = null) {
  if (!variant) return null;

  const model = modelOverride || variant.model || {};
  const fallbackImage = model.mainImage || '';
  const imageUrl = variant.mainImage || variant.gallery?.[0] || fallbackImage;
  const rawGallery = Array.isArray(variant.gallery) ? variant.gallery : [];
  const gallery = Array.from(
    new Set([imageUrl, ...rawGallery].filter(Boolean))
  );

  const allVariants = Array.isArray(model.variants) ? model.variants : [];
  const variantSize = allVariants.length
    ? Array.from(new Set(allVariants.map((v) => v.size).filter(Boolean)))
    : (variant.size ? [variant.size] : []);
  const variantColor = allVariants.length
    ? Array.from(new Set(allVariants.map((v) => v.color).filter(Boolean)))
    : (variant.color ? [variant.color] : []);

  return {
    id: model.id ?? variant.modelId,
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
    variants: allVariants,
    stock:
      variant.stock && typeof variant.stock === 'object'
        ? variant.stock
        : {
          inStock: Number(variant.inStock ?? variant.stock ?? 0),
          reserved: Number(variant.reserved ?? 0),
        },
    category: model.category || '',
    blocks: Array.isArray(variant.blocks) ? variant.blocks : [],
    salesStatus: Boolean(variant.salesStatus ?? model.salesStatus),
    rating: Number(variant.rating ?? model.rating ?? 0),
    reviewsCount: Number(variant.reviewsCount ?? model.reviewsCount ?? 0),
    popularity: Number(variant.popularity ?? model.popularity ?? 0),
  };
}

export function groupVariantsToModels(items = []) {
  const byModelId = new Map();

  for (const item of items) {
    if (!item) continue;

    if (Array.isArray(item.variants)) {
      byModelId.set(item.id, item);
      continue;
    }

    const model = item.model;
    if (!model?.id) continue;

    if (!byModelId.has(model.id)) {
      byModelId.set(model.id, {
        ...model,
        variants: [],
      });
    }

    byModelId.get(model.id).variants.push(item);
  }

  return Array.from(byModelId.values());
}