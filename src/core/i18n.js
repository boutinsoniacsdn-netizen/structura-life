/* =============================================
   STRUCTURA LIFE
   013 - Internationalization Engine
   ============================================= */

import { APP_CONFIG } from '../config/supabase.js';


/* =============================================
   LANGUAGE CONFIGURATION
   ============================================= */

const STORAGE_KEY = 'structura-life-language';

const supportedLanguages =
    APP_CONFIG.supportedLanguages;

const defaultLanguage =
    APP_CONFIG.defaultLanguage;

let currentLanguage = defaultLanguage;

const dictionaries = new Map();
const listeners = new Set();


/* =============================================
   LANGUAGE VALIDATION
   ============================================= */

export function isSupportedLanguage(language) {
    return supportedLanguages.includes(language);
}

function normalizeLanguage(language) {
    const normalized = String(language ?? '')
        .trim()
        .toLowerCase()
        .split('-')[0];

    return isSupportedLanguage(normalized)
        ? normalized
        : defaultLanguage;
}


/* =============================================
   LOCAL STORAGE
   ============================================= */

function readStoredLanguage() {
    try {
        return localStorage.getItem(STORAGE_KEY);
    } catch {
        return null;
    }
}

function storeLanguage(language) {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            language
        );
    } catch {
        // Application remains usable without storage.
    }
}


/* =============================================
   TRANSLATION REGISTRATION
   ============================================= */

export function registerTranslations(
    language,
    translations
) {
    if (!isSupportedLanguage(language)) {
        throw new Error('UNSUPPORTED_LANGUAGE');
    }

    if (
        !translations ||
        typeof translations !== 'object' ||
        Array.isArray(translations)
    ) {
        throw new TypeError(
            'INVALID_TRANSLATION_DICTIONARY'
        );
    }

    const existing =
        dictionaries.get(language) ?? {};

    dictionaries.set(language, {
        ...existing,
        ...translations
    });
}


/* =============================================
   TRANSLATION LOOKUP
   ============================================= */

function findTranslation(language, key) {
    const dictionary =
        dictionaries.get(language);

    if (!dictionary) {
        return undefined;
    }

    if (
        Object.prototype.hasOwnProperty.call(
            dictionary,
            key
        )
    ) {
        return dictionary[key];
    }

    return key.split('.').reduce(
        (value, part) => {
            if (
                value &&
                Object.prototype.hasOwnProperty.call(
                    value,
                    part
                )
            ) {
                return value[part];
            }

            return undefined;
        },
        dictionary
    );
}


/* =============================================
   TRANSLATION FUNCTION
   ============================================= */

export function t(key, parameters = {}) {
    const translation =
        findTranslation(currentLanguage, key) ??
        findTranslation(defaultLanguage, key);

    if (typeof translation !== 'string') {
        return key;
    }

    return translation.replace(
        /\{\{?\s*([\w.-]+)\s*\}\}?/g,
        (match, name) => {
            return Object.prototype.hasOwnProperty.call(
                parameters,
                name
            )
                ? String(parameters[name])
                : match;
        }
    );
}


/* =============================================
   LANGUAGE INFORMATION
   ============================================= */

export function getLanguage() {
    return currentLanguage;
}

export function getSupportedLanguages() {
    return [...supportedLanguages];
}

export function getLocale() {
    return currentLanguage === 'en'
        ? 'en-CA'
        : 'fr-CA';
}


/* =============================================
   TRANSLATE HTML ELEMENTS
   ============================================= */

export function translatePage(root = document) {
    const attributes = {
        'data-i18n': null,
        'data-i18n-placeholder': 'placeholder',
        'data-i18n-title': 'title',
        'data-i18n-aria-label': 'aria-label',
        'data-i18n-alt': 'alt'
    };

    Object.entries(attributes).forEach(
        ([source, target]) => {
            const elements = [
                ...root.querySelectorAll(`[${source}]`)
            ];

            if (root.matches?.(`[${source}]`)) {
                elements.unshift(root);
            }

            elements.forEach(element => {
                const key =
                    element.getAttribute(source);

                if (!key) {
                    return;
                }

                const translation = t(key);

                if (target) {
                    element.setAttribute(
                        target,
                        translation
                    );
                } else {
                    element.textContent = translation;
                }
            });
        }
    );

    document.documentElement.lang =
        currentLanguage;

    const selector =
        document.getElementById(
            'language-selector'
        );

    if (selector) {
        selector.value = currentLanguage;
    }
}


/* =============================================
   NOTIFY LANGUAGE SUBSCRIBERS
   ============================================= */

function notifyListeners(previousLanguage) {
    listeners.forEach(listener => {
        try {
            listener(
                currentLanguage,
                previousLanguage
            );
        } catch (error) {
            console.error(
                '[Structura Life] Language listener error:',
                error
            );
        }
    });
}


/* =============================================
   CHANGE APPLICATION LANGUAGE
   ============================================= */

export function setLanguage(
    language,
    options = {}
) {
    const normalized =
        normalizeLanguage(language);

    const previousLanguage =
        currentLanguage;

    currentLanguage = normalized;

    if (options.persist !== false) {
        storeLanguage(currentLanguage);
    }

    if (options.translate !== false) {
        translatePage();
    }

    if (previousLanguage !== currentLanguage) {
        notifyListeners(previousLanguage);
    }

    return currentLanguage;
}


/* =============================================
   LANGUAGE SUBSCRIPTION
   ============================================= */

export function subscribeToLanguage(listener) {
    if (typeof listener !== 'function') {
        throw new TypeError(
            'INVALID_LANGUAGE_LISTENER'
        );
    }

    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
}


/* =============================================
   DATE FORMATTING
   ============================================= */

export function formatDate(
    value,
    options = {}
) {
    const date = value instanceof Date
        ? value
        : new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '';
    }

    return new Intl.DateTimeFormat(
        getLocale(),
        {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            ...options
        }
    ).format(date);
}


/* =============================================
   TIME FORMATTING
   ============================================= */

export function formatTime(
    value,
    options = {}
) {
    const date = value instanceof Date
        ? value
        : new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '';
    }

    return new Intl.DateTimeFormat(
        getLocale(),
        {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
            ...options
        }
    ).format(date);
}


/* =============================================
   NUMBER FORMATTING
   ============================================= */

export function formatNumber(
    value,
    options = {}
) {
    return new Intl.NumberFormat(
        getLocale(),
        options
    ).format(value);
}


/* =============================================
   CURRENCY FORMATTING
   ============================================= */

export function formatCurrency(
    value,
    currency = APP_CONFIG.defaultCurrency
) {
    return new Intl.NumberFormat(
        getLocale(),
        {
            style: 'currency',
            currency
        }
    ).format(value);
}


/* =============================================
   PERCENTAGE FORMATTING
   ============================================= */

export function formatPercentage(
    value,
    options = {}
) {
    return new Intl.NumberFormat(
        getLocale(),
        {
            style: 'percent',
            maximumFractionDigits: 1,
            ...options
        }
    ).format(value);
}


/* =============================================
   INITIALIZE INTERNATIONALIZATION
   ============================================= */

export function initializeI18n(
    preferredLanguage = null
) {
    const language =
        preferredLanguage ??
        readStoredLanguage() ??
        defaultLanguage;

    return setLanguage(language);
}
