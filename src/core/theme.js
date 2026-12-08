/* =============================================
   STRUCTURA LIFE
   014 - Theme Management
   ============================================= */


/* =============================================
   THEME CONFIGURATION
   ============================================= */

const STORAGE_KEY = 'structura-life-theme';

const SUPPORTED_THEMES = Object.freeze([
    'light',
    'dark',
    'system'
]);

const DEFAULT_THEME = 'system';

let currentTheme = DEFAULT_THEME;
let resolvedTheme = 'light';

let initialized = false;
let systemMediaQuery = null;

const listeners = new Set();


/* =============================================
   THEME VALIDATION
   ============================================= */

export function isSupportedTheme(theme) {
    return SUPPORTED_THEMES.includes(theme);
}

function normalizeTheme(theme) {
    const normalized = String(theme ?? '')
        .trim()
        .toLowerCase();

    return isSupportedTheme(normalized)
        ? normalized
        : DEFAULT_THEME;
}


/* =============================================
   LOCAL STORAGE
   ============================================= */

function readStoredTheme() {
    try {
        return localStorage.getItem(
            STORAGE_KEY
        );
    } catch {
        return null;
    }
}

function storeTheme(theme) {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            theme
        );
    } catch {
        // Application remains usable
        // without local storage.
    }
}


/* =============================================
   SYSTEM THEME DETECTION
   ============================================= */

export function getSystemTheme() {
    return window.matchMedia(
        '(prefers-color-scheme: dark)'
    ).matches
        ? 'dark'
        : 'light';
}


/* =============================================
   RESOLVE ACTIVE THEME
   ============================================= */

function resolveTheme(theme) {
    return theme === 'system'
        ? getSystemTheme()
        : theme;
}


/* =============================================
   APPLY THEME TO DOCUMENT
   ============================================= */

function applyTheme() {
    resolvedTheme = resolveTheme(
        currentTheme
    );

    const root = document.documentElement;

    root.setAttribute(
        'data-theme',
        resolvedTheme
    );

    root.setAttribute(
        'data-theme-preference',
        currentTheme
    );

    root.style.colorScheme = resolvedTheme;

    const selector =
        document.getElementById(
            'theme-selector'
        );

    if (selector) {
        selector.value = currentTheme;
    }

    return resolvedTheme;
}


/* =============================================
   THEME STATE
   ============================================= */

export function getThemeState() {
    return Object.freeze({
        preference: currentTheme,
        resolved: resolvedTheme,
        system: getSystemTheme(),
        initialized
    });
}

export function getTheme() {
    return currentTheme;
}

export function getResolvedTheme() {
    return resolvedTheme;
}

export function getSupportedThemes() {
    return [...SUPPORTED_THEMES];
}

export function isDarkTheme() {
    return resolvedTheme === 'dark';
}

export function isLightTheme() {
    return resolvedTheme === 'light';
}


/* =============================================
   NOTIFY THEME SUBSCRIBERS
   ============================================= */

function notifyListeners(previousState) {
    const state = getThemeState();

    listeners.forEach(listener => {
        try {
            listener(
                state,
                previousState
            );
        } catch (error) {
            console.error(
                '[Structura Life] Theme listener error:',
                error
            );
        }
    });
}


/* =============================================
   CHANGE APPLICATION THEME
   ============================================= */

export function setTheme(
    theme,
    options = {}
) {
    const previousState =
        getThemeState();

    currentTheme =
        normalizeTheme(theme);

    if (options.persist !== false) {
        storeTheme(currentTheme);
    }

    applyTheme();

    if (
        previousState.preference !== currentTheme ||
        previousState.resolved !== resolvedTheme
    ) {
        notifyListeners(previousState);
    }

    return getThemeState();
}


/* =============================================
   TOGGLE LIGHT AND DARK THEMES
   ============================================= */

export function toggleTheme() {
    return setTheme(
        resolvedTheme === 'dark'
            ? 'light'
            : 'dark'
    );
}


/* =============================================
   RESTORE AUTOMATIC THEME
   ============================================= */

export function useSystemTheme() {
    return setTheme('system');
}


/* =============================================
   SYSTEM THEME CHANGE HANDLER
   ============================================= */

function handleSystemThemeChange() {
    if (currentTheme !== 'system') {
        return;
    }

    const previousState =
        getThemeState();

    applyTheme();

    if (
        previousState.resolved !== resolvedTheme
    ) {
        notifyListeners(previousState);
    }
}


/* =============================================
   THEME SUBSCRIPTION
   ============================================= */

export function subscribeToTheme(listener) {
    if (typeof listener !== 'function') {
        throw new TypeError(
            'INVALID_THEME_LISTENER'
        );
    }

    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
}


/* =============================================
   INITIALIZE THEME MANAGEMENT
   ============================================= */

export function initializeTheme(
    preferredTheme = null
) {
    if (!initialized) {
        systemMediaQuery = window.matchMedia(
            '(prefers-color-scheme: dark)'
        );

        systemMediaQuery.addEventListener(
            'change',
            handleSystemThemeChange
        );

        initialized = true;
    }

    const theme =
        preferredTheme ??
        readStoredTheme() ??
        DEFAULT_THEME;

    return setTheme(theme);
}


/* =============================================
   DESTROY THEME MANAGEMENT
   ============================================= */

export function destroyTheme() {
    if (systemMediaQuery) {
        systemMediaQuery.removeEventListener(
            'change',
            handleSystemThemeChange
        );

        systemMediaQuery = null;
    }

    listeners.clear();

    initialized = false;
}
