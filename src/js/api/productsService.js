import { flattenVariantsToCards } from '../utils/flattenVariantsToCards.js';

const CATALOG_CACHE_KEY = 'suitcase_catalog_cache_v1';
const MODELS_CACHE_KEY = 'suitcase_models_cache_v1';
const CACHE_TTL_MS = 5 * 60 * 1000;
const API_URL = 'http://localhost:5000/api/suitcases';

export function invalidateCatalogCache() {
    sessionStorage.removeItem(CATALOG_CACHE_KEY);
    sessionStorage.removeItem(MODELS_CACHE_KEY);
}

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

    console.log('product new:', dataJson);
    try {
        sessionStorage.setItem(
            CATALOG_CACHE_KEY,
            JSON.stringify({ savedAt: Date.now(), items: products })
        );
    } catch (error) {
        sessionStorage.removeItem(CATALOG_CACHE_KEY);
        console.warn('Could not cache catalog in sessionStorage:', error);
    }

    return products;
}

export async function getModelsFull({ forceRefresh = false } = {}) {
    if (!forceRefresh) {
        try {
            const raw = sessionStorage.getItem(MODELS_CACHE_KEY);
            if (raw) {
                const { savedAt, items } = JSON.parse(raw);
                const isValid = savedAt && Array.isArray(items) && (Date.now() - savedAt < CACHE_TTL_MS);
                if (isValid) {
                    return items;
                }
            }
        } catch {
            sessionStorage.removeItem(MODELS_CACHE_KEY);
        }
    }

    const response = await fetch(API_URL);
    if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
    }

    const dataJson = await response.json();
    const models = dataJson.data;

    try {
        sessionStorage.setItem(
            MODELS_CACHE_KEY,
            JSON.stringify({ savedAt: Date.now(), items: models })
        );
    } catch (error) {
        sessionStorage.removeItem(MODELS_CACHE_KEY);
        console.warn('Could not cache models in sessionStorage:', error);
    }

    return models;
}