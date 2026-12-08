/* =============================================
   STRUCTURA LIFE
   017 - Application Entry Point
   ============================================= */

import { APP_CONFIG } from './config/supabase.js';

import {
    initializeSession,
    getSessionState
} from './core/session.js';

import {
    initializeRouter,
    subscribeToRouter,
    getCurrentRoute,
    navigate
} from './core/router.js';

import {
    registerTranslations,
    initializeI18n,
    setLanguage,
    getLanguage,
    translatePage,
    subscribeToLanguage,
    t
} from './core/i18n.js';

import {
    initializeTheme,
    setTheme,
    toggleTheme
} from './core/theme.js';

import fr from './locales/fr.js';
import en from './locales/en.js';


/* =============================================
   APPLICATION STATE
   ============================================= */

let initialized = false;
let initializationPromise = null;


/* =============================================
   APPLICATION INFORMATION
   ============================================= */

export function getApplicationState() {
    return Object.freeze({
        name: APP_CONFIG.name,
        version: APP_CONFIG.version,
        initialized,
        language: getLanguage(),
        route: getCurrentRoute()?.path ?? null,
        authenticated: getSessionState().authenticated
    });
}


/* =============================================
   TRANSLATION INITIALIZATION
   ============================================= */

function initializeTranslations() {
    registerTranslations('fr', fr);
    registerTranslations('en', en);

    initializeI18n();
}


/* =============================================
   DOCUMENT TITLE
   ============================================= */

function updateDocumentTitle() {
    const route = getCurrentRoute();

    document.title = route
        ? `${t(route.title)} | ${APP_CONFIG.name}`
        : APP_CONFIG.name;
}


/* =============================================
   APPLICATION EVENTS
   ============================================= */

function emitApplicationEvent(name, detail = {}) {
    document.dispatchEvent(
        new CustomEvent(
            `structura:${name}`,
            { detail }
        )
    );
}


/* =============================================
   ROUTE CHANGE HANDLER
   ============================================= */

function handleRouteChange(route, previousRoute) {
    updateDocumentTitle();

    emitApplicationEvent('route-change', {
        route,
        previousRoute
    });

    window.scrollTo(0, 0);
}


/* =============================================
   LANGUAGE CHANGE HANDLER
   ============================================= */

function handleLanguageChange(
    language,
    previousLanguage
) {
    updateDocumentTitle();

    emitApplicationEvent('language-change', {
        language,
        previousLanguage
    });
}


/* =============================================
   GLOBAL CHANGE EVENTS
   ============================================= */

function handleGlobalChange(event) {
    const target = event.target;

    if (target.id === 'language-selector') {
        setLanguage(target.value);
    }

    if (target.id === 'theme-selector') {
        setTheme(target.value);
    }
}


/* =============================================
   GLOBAL CLICK EVENTS
   ============================================= */

function handleGlobalClick(event) {
    if (!(event.target instanceof Element)) {
        return;
    }

    const navigationElement =
        event.target.closest('[data-route]');

    if (navigationElement) {
        const route =
            navigationElement.getAttribute(
                'data-route'
            );

        if (route) {
            event.preventDefault();
            navigate(route);
        }

        return;
    }

    const actionElement =
        event.target.closest('[data-action]');

    if (!actionElement) {
        return;
    }

    const action =
        actionElement.getAttribute('data-action');

    if (action === 'toggle-theme') {
        event.preventDefault();
        toggleTheme();
    }
}


/* =============================================
   REGISTER GLOBAL EVENTS
   ============================================= */

function registerGlobalEvents() {
    document.addEventListener(
        'change',
        handleGlobalChange
    );

    document.addEventListener(
        'click',
        handleGlobalClick
    );

    subscribeToLanguage(
        handleLanguageChange
    );

    subscribeToRouter(
        handleRouteChange
    );
}


/* =============================================
   APPLICATION LOADING STATE
   ============================================= */

function setLoadingState(loading) {
    document.documentElement.setAttribute(
        'data-app-loading',
        String(loading)
    );

    const loader =
        document.getElementById('app-loader');

    if (loader) {
        loader.hidden = !loading;
    }
}


/* =============================================
   APPLICATION ERROR HANDLER
   ============================================= */

function handleInitializationError(error) {
    console.error(
        '[Structura Life] Initialization failed:',
        error
    );

    document.documentElement.setAttribute(
        'data-app-state',
        'error'
    );

    setLoadingState(false);

    const errorContainer =
        document.getElementById('app-error');

    if (errorContainer) {
        errorContainer.hidden = false;

        errorContainer.textContent =
            t('errors.unknown');
    }

    emitApplicationEvent('error', {
        type: 'INITIALIZATION_ERROR'
    });
}


/* =============================================
   APPLICATION INITIALIZATION
   ============================================= */

export function initializeApplication() {
    if (initialized) {
        return Promise.resolve(
            getApplicationState()
        );
    }

    if (initializationPromise) {
        return initializationPromise;
    }

    initializationPromise = (async () => {
        try {
            setLoadingState(true);

            document.documentElement.setAttribute(
                'data-app-state',
                'initializing'
            );

            // 1. Initialize visual preferences.

            initializeTheme();

            // 2. Register and initialize translations.

            initializeTranslations();

            // 3. Connect application events.

            registerGlobalEvents();

            // 4. Restore the authentication session.

            await initializeSession();

            // 5. Initialize protected navigation.

            initializeRouter();

            // 6. Translate the existing interface.

            translatePage();

            updateDocumentTitle();

            // 7. Mark application as ready.

            initialized = true;

            document.documentElement.setAttribute(
                'data-app-state',
                'ready'
            );

            setLoadingState(false);

            const state = getApplicationState();

            emitApplicationEvent('ready', state);

            console.info(
                `[${APP_CONFIG.name}]`,
                `Version ${APP_CONFIG.version}`,
                'Application initialized successfully.'
            );

            return state;

        } catch (error) {
            handleInitializationError(error);

            throw error;

        } finally {
            initializationPromise = null;
        }
    })();

    return initializationPromise;
}


/* =============================================
   START APPLICATION
   ============================================= */

function startApplication() {
    initializeApplication().catch(() => {
        // Initialization errors are handled centrally.
    });
}

if (document.readyState === 'loading') {
    document.addEventListener(
        'DOMContentLoaded',
        startApplication,
        { once: true }
    );
} else {
    startApplication();
}
