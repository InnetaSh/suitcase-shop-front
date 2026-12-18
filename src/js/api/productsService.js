import { flattenVariantsToCards } from '../utils/flattenVariantsToCards.js';

const CATALOG_CACHE_KEY = 'suitcase_catalog_cache_v1';
const MODELS_CACHE_KEY = 'suitcase_models_cache_v1';
const CACHE_TTL_MS = 5 * 60 * 1000;
const API_URL = 'http://localhost:5000/api/suitcases';

let inFlightModelsPromise = null;

export function invalidateCatalogCache() {
    sessionStorage.removeItem(CATALOG_CACHE_KEY);
    sessionStorage.removeItem(MODELS_CACHE_KEY);
}

function readCache(key) {
    try {
        const raw = sessionStorage.getItem(key);
        if (!raw) return null;

        const { savedAt, items } = JSON.parse(raw);
        if (savedAt && Array.isArray(items) && Date.now() - savedAt < CACHE_TTL_MS) {
            return items;
        }
    } catch {
        sessionStorage.removeItem(key);
    }
    return null;
}

function writeCache(key, items) {
    try {
        sessionStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), items }));
    } catch (error) {
        sessionStorage.removeItem(key);
        console.warn(`Could not cache ${key} in sessionStorage:`, error);
    }
}

async function fetchModelsFromApi(signal) {
    const response = await fetch(API_URL, signal ? { signal } : undefined);
    const rawText = await response.text();

    let dataJson = null;
    if (rawText) {
        try {
            dataJson = JSON.parse(rawText);
        } catch {
            dataJson = null;
        }
    }

    if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
    }

    return Array.isArray(dataJson?.data) ? dataJson.data : [];
}

export async function getModelsFull({ forceRefresh = false, signal } = {}) {
    if (!forceRefresh && !signal) {
        const cached = readCache(MODELS_CACHE_KEY);
        if (cached) return cached;
    }

    if (!signal && inFlightModelsPromise) {
        return inFlightModelsPromise;
    }

    const request = fetchModelsFromApi(signal)
        .then((models) => {
            writeCache(MODELS_CACHE_KEY, models);
            return models;
        })
        .finally(() => {
            if (!signal) {
                inFlightModelsPromise = null;
            }
        });

    if (!signal) {
        inFlightModelsPromise = request;
    }

    return request;
}

export async function getProducts({ forceRefresh = false, signal } = {}) {
    if (!forceRefresh && !signal) {
        const cached = readCache(CATALOG_CACHE_KEY);
        if (cached) return cached;
    }

    const models = await getModelsFull({ forceRefresh, signal });
    const products = flattenVariantsToCards(models);
    writeCache(CATALOG_CACHE_KEY, products);
    return products;
}