/* =============================================
   STRUCTURA LIFE
   017 - Application Entry Point
   031 - Complete Application Integration
   ============================================= */

import { APP_CONFIG } from './config/supabase.js';


/* =============================================
   CORE IMPORTS
   ============================================= */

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

import {
    initializeUserContext
} from './core/user-context.js';

import {
    initializeViewManager
} from './core/view-manager.js';


/* =============================================
   COMPONENT IMPORTS
   ============================================= */

import {
    initializeNavigation
} from './components/navigation.js';


/* =============================================
   VIEW IMPORTS
   ============================================= */

import {
    registerLandingView
} from './views/landing.js';

import {
    registerLoginView
} from './views/login.js';

import {
    registerRegisterView
} from './views/register.js';

import {
    registerForgotPasswordView
} from './views/forgot-password.js';

import {
    registerResetPasswordView
} from './views/reset-password.js';

import {
    registerDashboardView
} from './views/dashboard.js';

import { 
   registerCalendarView 
} from './views/calendar.js';

import {
    registerTasksView
} from './views/tasks.js';


/* =============================================
   TRANSLATION IMPORTS
   ============================================= */

import fr from './locales/fr.js';
import en from './locales/en.js';


/* =============================================
   APPLICATION STATE
   ============================================= */

let initialized = false;
let initializationPromise = null;
let globalEventsRegistered = false;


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
        authenticated: getSessionState().authenticated,
        recoveryMode: getSessionState().recoveryMode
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
   REGISTER APPLICATION VIEWS
   ============================================= */

function registerApplicationViews() {
    registerLandingView();

    registerLoginView();

    registerRegisterView();

    registerForgotPasswordView();

    registerResetPasswordView();

    registerDashboardView();

    registerCalendarView();

    registerTasksView();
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

function emitApplicationEvent(
    name,
    detail = {}
) {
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

function handleRouteChange(
    route,
    previousRoute
) {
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

    if (!(target instanceof Element)) {
        return;
    }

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

    if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey ||
        event.button !== 0
    ) {
        return;
    }

    const navigationElement =
        event.target.closest('[data-route]');

    if (navigationElement) {
        const route =
            navigationElement.dataset.route;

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

    if (actionElement.id === 'theme-toggle') {
        return;
    }

    const action =
        actionElement.dataset.action;

    if (action === 'toggle-theme') {
        event.preventDefault();

        toggleTheme();
    }
}


/* =============================================
   REGISTER GLOBAL EVENTS
   ============================================= */

function registerGlobalEvents() {
    if (globalEventsRegistered) {
        return;
    }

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

    globalEventsRegistered = true;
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
        document.getElementById('app-loader') ??
        document.getElementById('loading-root');

    if (loader) {
        loader.hidden = !loading;

        loader.setAttribute(
            'aria-busy',
            String(loading)
        );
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

    let errorContainer =
        document.getElementById('app-error');

    if (!errorContainer) {
        errorContainer =
            document.createElement('div');

        errorContainer.id = 'app-error';

        errorContainer.className =
            'application-error';

        errorContainer.setAttribute(
            'role',
            'alert'
        );

        document.body.prepend(
            errorContainer
        );
    }

    errorContainer.hidden = false;

    errorContainer.textContent =
        t('errors.unknown');

    emitApplicationEvent('error', {
        type: 'INITIALIZATION_ERROR'
    });
}


/* =============================================
   AUTHENTICATION INITIALIZATION
   ============================================= */

async function restoreAuthentication() {
    await initializeSession();

    /*
     * Allow deferred authentication events
     * to update the session before routing.
     */

    await new Promise(resolve => {
        setTimeout(resolve, 0);
    });

    return getSessionState();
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

            /* =================================
               01 - APPLICATION LOADING
               ================================= */

            setLoadingState(true);

            document.documentElement.setAttribute(
                'data-app-state',
                'initializing'
            );


            /* =================================
               02 - VISUAL PREFERENCES
               ================================= */

            initializeTheme();


            /* =================================
               03 - INTERNATIONALIZATION
               ================================= */

            initializeTranslations();


            /* =================================
               04 - REGISTER APPLICATION VIEWS
               ================================= */

            registerApplicationViews();


            /* =================================
               05 - RESTORE AUTHENTICATION
               ================================= */

            await restoreAuthentication();


            /* =================================
               06 - USER CONTEXT
               ================================= */

            await initializeUserContext();


            /* =================================
               07 - VIEW MANAGEMENT
               ================================= */

            initializeViewManager();


            /* =================================
               08 - GLOBAL APPLICATION EVENTS
               ================================= */

            registerGlobalEvents();


            /* =================================
               09 - NAVIGATION COMPONENT
               ================================= */

            initializeNavigation();


            /* =================================
               10 - PROTECTED ROUTING
               ================================= */

            initializeRouter();


            /* =================================
               11 - FINAL TRANSLATIONS
               ================================= */

            translatePage();

            updateDocumentTitle();


            /* =================================
               12 - APPLICATION READY
               ================================= */

            initialized = true;

            document.documentElement.setAttribute(
                'data-app-state',
                'ready'
            );

            setLoadingState(false);

            const state = getApplicationState();

            emitApplicationEvent(
                'ready',
                state
            );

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
