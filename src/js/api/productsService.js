import { mapVariantItemsToCards, mapVariantItemToCard } from '../utils/flattenVariantsToCards.js';
import { apiFetch, parseJsonResponse } from './httpClient.js';

const LEGACY_KEYS = ['suitcase_catalog_cache_v1', 'suitcase_models_cache_v1'];
const CACHE_TTL_MS = 5 * 60 * 1000;

let inFlightModelsPromise = null;
let memoryModelsCache = null;

export function invalidateCatalogCache() {
    memoryModelsCache = null;
    try {
        LEGACY_KEYS.forEach((key) => sessionStorage.removeItem(key));
    } catch {
        // Игнорируем ошибки доступа к storage
    }
}

function readModelsCache() {
    if (memoryModelsCache && Date.now() - memoryModelsCache.savedAt < CACHE_TTL_MS) {
        return memoryModelsCache.items;
    }
    return null;
}

function writeModelsCache(items) {
    memoryModelsCache = {
        savedAt: Date.now(),
        items,
    };
}

async function fetchModelsFromApi({ signal, query = {} } = {}) {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            params.set(key, String(value));
        }
    });

    const queryString = params.toString();
    const url = queryString ? `/suitcases?${queryString}` : '/suitcases?limit=100';

    const response = await apiFetch(url, signal ? { signal } : undefined);
    const dataJson = await parseJsonResponse(response);
console.log("response:", dataJson);
    if (Array.isArray(dataJson?.data?.items)) {
        return {
            items: dataJson.data.items,
            meta: dataJson.data.meta ?? null,
        };
    }

    return {
        items: Array.isArray(dataJson?.data) ? dataJson.data : [],
        meta: null,
    };
}

export async function getModelsFull({ forceRefresh = false, signal } = {}) {
    if (!forceRefresh && !signal) {
        const cached = readModelsCache();
        if (cached) return cached;
    }

    if (!signal && inFlightModelsPromise) {
        return inFlightModelsPromise;
    }

    const request = fetchModelsFromApi({ signal, query: { limit: 100 } })
        .then(({ items }) => {
            writeModelsCache(items);
            return items;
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

export async function getCatalogPage(query = {}, { signal } = {}) {
    const { items, meta } = await fetchModelsFromApi({ signal, query });
    console.log("items:", items);
    return {
        items: mapVariantItemsToCards(items),
        meta,
    };
}

export async function getProducts({ forceRefresh = false, signal } = {}) {
    const models = await getModelsFull({ forceRefresh, signal });
    return mapVariantItemsToCards(models);
}

export async function getSuitcaseById(id, { signal } = {}) {
    if (!id) {
        throw new Error('Suitcase id is required');
    }

    const response = await apiFetch(
        `/suitcases/${encodeURIComponent(id)}`,
        signal ? { signal } : undefined
    );
    const dataJson = await parseJsonResponse(response);

    return dataJson?.data ?? null;
}

export async function getRecommendations({ excludeModelId, limit = 4, signal } = {}) {
    const params = new URLSearchParams({ limit: String(limit) });
    if (excludeModelId) {
        params.set('excludeModelId', String(excludeModelId));
    }

    const response = await apiFetch(
        `/suitcases/recommendations?${params.toString()}`,
        signal ? { signal } : undefined
    );
    const dataJson = await parseJsonResponse(response);
    const rawItems = Array.isArray(dataJson?.data) ? dataJson.data : [];

    return rawItems.map((variant) => mapVariantItemToCard(variant, variant.model));
}