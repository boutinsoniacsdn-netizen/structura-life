/* =============================================
   STRUCTURA LIFE
   022 - Application View Manager
   ============================================= */

import {
    getSessionState
} from './session.js';

import {
    subscribeToRouter,
    getCurrentRoute
} from './router.js';

import {
    translatePage,
    t
} from './i18n.js';


/* =============================================
   VIEW MANAGER STATE
   ============================================= */

const views = new Map();

let initialized = false;
let activeView = null;
let activeCleanup = null;
let unsubscribeRouter = null;

let renderVersion = 0;

let elements = {};


/* =============================================
   HTML CONTAINER CONFIGURATION
   ============================================= */

const CONTAINER_IDS = Object.freeze({
    publicHeader: 'public-header',
    publicApp: 'public-app',
    publicFooter: 'public-footer',

    privateApp: 'private-app',
    sidebar: 'app-sidebar',
    appHeader: 'app-header',
    appContent: 'app-content',

    modalRoot: 'modal-root',
    notificationRoot: 'notification-root',
    loadingRoot: 'loading-root'
});


/* =============================================
   CACHE HTML CONTAINERS
   ============================================= */

function initializeContainers() {
    elements = {};

    for (
        const [name, id]
        of Object.entries(CONTAINER_IDS)
    ) {
        const element =
            document.getElementById(id);

        if (!element) {
            throw new Error(
                `MISSING_VIEW_CONTAINER: ${id}`
            );
        }

        elements[name] = element;
    }

    let authContent =
        document.getElementById('auth-content');

    if (!authContent) {
        authContent =
            document.createElement('section');

        authContent.id = 'auth-content';
        authContent.hidden = true;

        elements.publicApp.after(authContent);
    }

    elements.authContent = authContent;
}


/* =============================================
   GET VIEW CONTAINER
   ============================================= */

export function getViewContainer(name) {
    return elements[name] ?? null;
}


/* =============================================
   VIEW REGISTRATION
   ============================================= */

export function registerView(path, renderer) {
    if (
        typeof path !== 'string' ||
        !path.startsWith('/')
    ) {
        throw new Error('INVALID_VIEW_PATH');
    }

    if (typeof renderer !== 'function') {
        throw new TypeError(
            'INVALID_VIEW_RENDERER'
        );
    }

    if (views.has(path)) {
        throw new Error(
            `VIEW_ALREADY_REGISTERED: ${path}`
        );
    }

    views.set(path, renderer);
}


/* =============================================
   VIEW INFORMATION
   ============================================= */

export function hasView(path) {
    return views.has(path);
}

export function getRegisteredViews() {
    return Array.from(views.keys());
}

export function getActiveView() {
    return activeView;
}


/* =============================================
   ELEMENT VISIBILITY
   ============================================= */

function setVisible(element, visible) {
    if (element) {
        element.hidden = !visible;
    }
}


/* =============================================
   HIDE APPLICATION LAYOUTS
   ============================================= */

function hideLayouts() {
    setVisible(elements.publicHeader, false);
    setVisible(elements.publicApp, false);
    setVisible(elements.publicFooter, false);

    setVisible(elements.privateApp, false);
    setVisible(elements.authContent, false);
}


/* =============================================
   PUBLIC LANDING LAYOUT
   ============================================= */

function showLandingLayout() {
    hideLayouts();

    setVisible(elements.publicHeader, true);
    setVisible(elements.publicApp, true);
    setVisible(elements.publicFooter, true);

    return elements.publicApp;
}


/* =============================================
   AUTHENTICATION LAYOUT
   ============================================= */

function showAuthenticationLayout() {
    hideLayouts();

    setVisible(elements.publicHeader, true);
    setVisible(elements.authContent, true);
    setVisible(elements.publicFooter, true);

    return elements.authContent;
}


/* =============================================
   PRIVATE APPLICATION LAYOUT
   ============================================= */

function showPrivateLayout() {
    hideLayouts();

    setVisible(elements.privateApp, true);

    return elements.appContent;
}


/* =============================================
   VIEW LOADING STATE
   ============================================= */

export function setViewLoading(loading) {
    const container = elements.loadingRoot;

    if (!container) {
        return;
    }

    container.hidden = !loading;

    container.setAttribute(
        'aria-busy',
        String(loading)
    );

    container.textContent = loading
        ? t('common.loading')
        : '';
}


/* =============================================
   CLEAN UP PREVIOUS VIEW
   ============================================= */

function cleanupActiveView() {
    if (typeof activeCleanup === 'function') {
        try {
            activeCleanup();

        } catch (error) {
            console.error(
                '[Structura Life] View cleanup error:',
                error
            );
        }
    }

    activeCleanup = null;
    activeView = null;

    elements.authContent?.replaceChildren();
    elements.appContent?.replaceChildren();

    elements.modalRoot?.replaceChildren();
}


/* =============================================
   FALLBACK VIEW
   ============================================= */

function renderFallbackView(container, route) {
    const section =
        document.createElement('section');

    section.className = 'view-placeholder';

    const title =
        document.createElement('h1');

    title.textContent = t(route.title);

    const message =
        document.createElement('p');

    message.textContent =
        t('common.comingSoon');

    section.append(title, message);

    container.replaceChildren(section);
}


/* =============================================
   VIEW ERROR DISPLAY
   ============================================= */

function renderViewError(container) {
    const message =
        document.createElement('p');

    message.className = 'view-error';

    message.setAttribute(
        'role',
        'alert'
    );

    message.textContent =
        t('errors.unknown');

    container.replaceChildren(message);
}


/* =============================================
   RENDER APPLICATION VIEW
   ============================================= */

export async function renderView(route) {
    if (!initialized || !route) {
        return null;
    }

    const version = ++renderVersion;

    cleanupActiveView();

    const session = getSessionState();

    if (
        !session.initialized ||
        session.loading
    ) {
        hideLayouts();
        setViewLoading(true);

        return null;
    }

    if (
        route.requiresAuth &&
        !session.authenticated
    ) {
        hideLayouts();
        setViewLoading(false);

        return null;
    }

    if (
        session.recoveryMode &&
        route.path !== '/reset-password'
    ) {
        hideLayouts();
        setViewLoading(false);

        return null;
    }

    if (
        route.guestOnly &&
        session.authenticated
    ) {
        hideLayouts();
        setViewLoading(false);

        return null;
    }

    let container;

    if (route.path === '/') {
        container = showLandingLayout();

    } else if (
        route.path === '/login' ||
        route.path === '/register' ||
        route.path === '/forgot-password' ||
        route.path === '/reset-password'
    ) {
        container =
            showAuthenticationLayout();

    } else if (route.requiresAuth) {
        container = showPrivateLayout();

    } else {
        container =
            showAuthenticationLayout();
    }

    activeView = route.path;

    const renderer = views.get(route.path);

    const stagingContainer =
        document.createElement('div');

    const renderContainer =
        route.path === '/'
            ? container
            : stagingContainer;

    try {
        setViewLoading(true);

        if (renderer) {
            const cleanup = await renderer({
                container: renderContainer,
                route,
                session
            });

            if (version !== renderVersion) {
                if (typeof cleanup === 'function') {
                    cleanup();
                }

                return null;
            }

            if (route.path !== '/') {
                container.replaceChildren(
                    ...stagingContainer.childNodes
                );
            }

            if (typeof cleanup === 'function') {
                activeCleanup = cleanup;
            }

        } else if (route.path !== '/') {
            renderFallbackView(container, route);
        }

        if (version !== renderVersion) {
            return null;
        }

        translatePage(container);

        document.dispatchEvent(
            new CustomEvent(
                'structura:view-rendered',
                {
                    detail: {
                        path: route.path
                    }
                }
            )
        );

        return activeView;

    } catch (error) {
        if (version !== renderVersion) {
            return null;
        }

        console.error(
            '[Structura Life] View rendering failed:',
            error
        );

        if (route.path !== '/') {
            renderViewError(container);
        }

        return null;

    } finally {
        if (version === renderVersion) {
            setViewLoading(false);
        }
    }
}


/* =============================================
   REFRESH CURRENT VIEW
   ============================================= */

export function refreshCurrentView() {
    const route = getCurrentRoute();

    if (!route) {
        return Promise.resolve(null);
    }

    return renderView(route);
}


/* =============================================
   INITIALIZE VIEW MANAGER
   ============================================= */

export function initializeViewManager() {
    if (initialized) {
        return;
    }

    initializeContainers();

    initialized = true;

    hideLayouts();

    unsubscribeRouter = subscribeToRouter(
        route => {
            renderView(route).catch(error => {
                console.error(
                    '[Structura Life] View manager error:',
                    error
                );
            });
        }
    );
}


/* =============================================
   DESTROY VIEW MANAGER
   ============================================= */

export function destroyViewManager() {
    renderVersion += 1;

    if (unsubscribeRouter) {
        unsubscribeRouter();
        unsubscribeRouter = null;
    }

    cleanupActiveView();

    hideLayouts();

    setViewLoading(false);

    initialized = false;
}
