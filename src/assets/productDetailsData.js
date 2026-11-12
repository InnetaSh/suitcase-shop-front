export const productsExtraData = {
  "SU006": {
    mainImg:"../assets/images/productsDetails/SU006_0.jpg",
    thumbnails: [
      "../assets/images/productsDetails/SU006_1.jpg",
      "../assets/images/productsDetails/SU006_2.jpg",
      "../assets/images/productsDetails/SU006_3.jpg",
      "../assets/images/productsDetails/SU006_4.jpg"
    ],
    description: `The new Global Explorer Max Comfort Suitcase Pro is a bold reimagining of travel essentials, designed to elevate every journey. Made with at least 30% recycled materials, its lightweight yet impact-resistant shell combines eco-conscious innovation with rugged durability.`,
    subDescription: `The ergonomic handle and GlideMotion spinner wheels ensure effortless mobility while making a statement in sleek design. Inside, the modular compartments and adjustable straps keep your belongings secure and neatly organized, no matter the destination.`,
    reviewsCount: 1,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Yellow", "Red", "Blue", "Black"],
    categories: ["Suitcases", "Travel Bags", "Accessories"],
    tabs: {
      details: `<p>Vestibulum commodo sapien non elit porttitor, vitae volutpat nibh mollis. Nulla porta risus id neque tempor, in efficitur justo imperdiet. Etiam a ex at ante tincidunt imperdiet. Nunc congue ex vel nisl viverra, sit amet aliquet lectus ullamcorper. Praesent luctus lacus non lorem elementum, eu tristique sapien suscipit. Sed bibendum, ipsum nec viverra malesuada, erat nisi sodales purus, eget hendrerit dui ligula eu enim. Ut non est nisi. Pellentesque tristique pretium dolor eu commodo. Proin iaculis nibh vitae lectus mollis bibendum. Quisque varius eget urna sit amet luctus. Suspendisse potenti. Curabitur ac placerat est, sit amet sodales risus. Pellentesque viverra dui auctor, ullamcorper turpis pharetra, facilisis quam.</p>
      <p>Proin iaculis nibh vitae lectus mollis bibendum. Quisque varius eget urna sit amet luctus. Suspendisse potenti. Curabitur ac placerat est, sit amet sodales risus. Pellentesque viverra dui auctor, ullamcorper turpis pharetra, facilisis quam. Proin iaculis nibh vitae lectus mollis bibendum.</p>
      <p>Quisque varius eget urna sit amet luctus. Suspendisse potenti. Curabitur ac placerat est, sit amet sodales risus. Pellentesque viverra dui auctor, ullamcorper turpis pharetra, facilisis quam.</p>`,
      reviews: `<p>1 Client Review: Excellent suitcase! Very durable, rolls smoothly and fits everything I need for a week-long trip.</p>`,
      shipping: `<p>Standard delivery takes 3-5 business days. Free returns within 30 days of receiving your order.</p>`
    }
  }
};

export function getProductDetails(baseProduct) {
  const extra = productsExtraData[baseProduct.id];

  return {
    ...baseProduct,
     mainImg:"../assets/images/productsDetails/SU006_0.jpg",
    thumbnails: extra?.thumbnails || [
      `../${baseProduct.imageUrl}`,
      "../assets/images/productsDetails/image2.jpg",
      "../assets/images/productsDetails/image3.jpg",
      "../assets/images/productsDetails/SU006_4.jpg"
    ],
    description: extra?.description || `The new ${baseProduct.name} is a bold reimagining of travel essentials, designed to elevate every journey. Made with at least 30% recycled materials, its lightweight yet impact-resistant shell combines eco-conscious innovation with rugged durability.`,
    subDescription: extra?.subDescription || `The ergonomic handle and GlideMotion spinner wheels ensure effortless mobility while making a statement in sleek design. Inside, the modular compartments and adjustable straps keep your belongings secure and neatly organized, no matter the destination.`,
    reviewsCount: extra?.reviewsCount || Math.floor(baseProduct.rating * 2) || 1,
    sizes: extra?.sizes || ["S", "M", "L", "XL"],
    colors: extra?.colors || ["Yellow", "Red", "Blue", "Black"],
    categories: extra?.categories || [baseProduct.category ? baseProduct.category.charAt(0).toUpperCase() + baseProduct.category.slice(1) : "Suitcases"],
    tabs: extra?.tabs || {
      details: `<p>Vestibulum commodo sapien non elit porttitor, vitae volutpat nibh mollis. Nulla porta risus id neque tempor, in efficitur justo imperdiet. Etiam a ex at ante tincidunt imperdiet. Nunc congue ex vel nisl viverra, sit amet aliquet lectus ullamcorper. Praesent luctus lacus non lorem elementum, eu tristique sapien suscipit. Sed bibendum, ipsum nec viverra malesuada, erat nisi sodales purus, eget hendrerit dui ligula eu enim. Ut non est nisi. Pellentesque tristique pretium dolor eu commodo. Proin iaculis nibh vitae lectus mollis bibendum. Quisque varius eget urna sit amet luctus. Suspendisse potenti. Curabitur ac placerat est, sit amet sodales risus. Pellentesque viverra dui auctor, ullamcorper turpis pharetra, facilisis quam.</p>
      <p>Proin iaculis nibh vitae lectus mollis bibendum. Quisque varius eget urna sit amet luctus. Suspendisse potenti. Curabitur ac placerat est, sit amet sodales risus. Pellentesque viverra dui auctor, ullamcorper turpis pharetra, facilisis quam. Proin iaculis nibh vitae lectus mollis bibendum.</p>
      <p>Quisque varius eget urna sit amet luctus. Suspendisse potenti. Curabitur ac placerat est, sit amet sodales risus. Pellentesque viverra dui auctor, ullamcorper turpis pharetra, facilisis quam.</p>`,
      reviews: `<p>Client reviews for ${baseProduct.name}: rated ${baseProduct.rating} / 5 stars based on customer purchases.</p>`,
      shipping: `<p>Standard delivery takes 3-5 business days. Free returns within 30 days of receiving your order.</p>`
    }
  };
}
