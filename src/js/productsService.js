import { flattenVariantsToCards } from './flattenVariantsToCards.js';

const CATALOG_CACHE_KEY = 'suitcase_catalog_cache_v1';
const CACHE_TTL_MS = 5 * 60 * 1000;
const API_URL = 'http://localhost:5000/api/suitcases';

export async function getProducts({ forceRefresh = false } = {}) {
    if (!forceRefresh) {
        try {
            const raw = sessionStorage.getItem(CATALOG_CACHE_KEY);
            if (raw) {
                const { savedAt, items } = JSON.parse(raw);
                const isValid = savedAt && Array.isArray(items) && (Date.now() - savedAt < CACHE_TTL_MS);
                if (isValid) {
                    return items;
                }
            }
        } catch {
            sessionStorage.removeItem(CATALOG_CACHE_KEY);
        }
    }

    const response = await fetch(API_URL);
    if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
    }

    const dataJson = await response.json();
    const products = flattenVariantsToCards(dataJson.data);

    try {
        sessionStorage.setItem(
            CATALOG_CACHE_KEY,
            JSON.stringify({ savedAt: Date.now(), items: products })
        );
    } catch {
       sessionStorage.removeItem(CATALOG_CACHE_KEY);
       console.warn('Could not cache catalog in sessionStorage:', error);
    }

    return products;
}