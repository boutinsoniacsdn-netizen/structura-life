/* =============================================
   STRUCTURA LIFE
   012 - Application Router
   ============================================= */

import {
    getSessionState,
    subscribeToSession
} from './session.js';


/* =============================================
   ROUTER STATE
   ============================================= */

const routes = new Map();
const listeners = new Set();

let currentRoute = null;
let initialized = false;
let unsubscribeSession = null;


/* =============================================
   DEFAULT ROUTES
   ============================================= */

const ROUTER_CONFIG = Object.freeze({
    publicHome: '/',
    privateHome: '/dashboard',
    login: '/login',
    recovery: '/reset-password'
});


/* =============================================
   ROUTE NORMALIZATION
   ============================================= */

function normalizePath(path) {
    let normalized = String(path ?? '')
        .trim()
        .replace(/^#/, '');

    if (!normalized.startsWith('/')) {
        normalized = '/' + normalized;
    }

    normalized = normalized.replace(/\/+/g, '/');

    if (normalized.length > 1) {
        normalized = normalized.replace(/\/$/, '');
    }

    return normalized || '/';
}


/* =============================================
   CURRENT LOCATION
   ============================================= */

function readLocation() {
    const hash = window.location.hash;

    // Supabase authentication links may contain
    // authentication parameters instead of a route.

    if (!hash || !hash.startsWith('#/')) {
        return ROUTER_CONFIG.publicHome;
    }

    return normalizePath(
        hash.slice(1).split('?')[0]
    );
}


/* =============================================
   ROUTE REGISTRATION
   ============================================= */

export function registerRoute(path, options = {}) {
    const normalizedPath = normalizePath(path);

    if (routes.has(normalizedPath)) {
        throw new Error(
            `ROUTE_ALREADY_REGISTERED: ${normalizedPath}`
        );
    }

    const route = Object.freeze({
        path: normalizedPath,
        title: options.title ?? '',
        requiresAuth: options.requiresAuth === true,
        guestOnly: options.guestOnly === true,
        module: options.module ?? null,
        render: options.render ?? null
    });

    routes.set(normalizedPath, route);

    return route;
}


/* =============================================
   PUBLIC ROUTES
   ============================================= */

registerRoute('/', {
    title: 'landing',
    guestOnly: true
});

registerRoute('/login', {
    title: 'login',
    guestOnly: true
});

registerRoute('/register', {
    title: 'register',
    guestOnly: true
});

registerRoute('/forgot-password', {
    title: 'forgotPassword',
    guestOnly: true
});

registerRoute('/reset-password', {
    title: 'resetPassword',
    requiresAuth: true
});


/* =============================================
   PRIVATE ROUTES
   ============================================= */

registerRoute('/dashboard', {
    title: 'dashboard',
    requiresAuth: true
});

registerRoute('/today', {
    title: 'today',
    requiresAuth: true,
    module: 'organize'
});

registerRoute('/calendar', {
    title: 'calendar',
    requiresAuth: true,
    module: 'organize'
});

registerRoute('/tasks', {
    title: 'tasks',
    requiresAuth: true,
    module: 'organize'
});

registerRoute('/routines', {
    title: 'routines',
    requiresAuth: true,
    module: 'automate'
});

registerRoute('/automations', {
    title: 'automations',
    requiresAuth: true,
    module: 'automate'
});

registerRoute('/projects', {
    title: 'projects',
    requiresAuth: true,
    module: 'organize'
});

registerRoute('/finances', {
    title: 'finances',
    requiresAuth: true,
    module: 'organize'
});

registerRoute('/inventories', {
    title: 'inventories',
    requiresAuth: true,
    module: 'organize'
});

registerRoute('/notes', {
    title: 'notes',
    requiresAuth: true,
    module: 'create'
});

registerRoute('/pages', {
    title: 'pages',
    requiresAuth: true,
    module: 'create'
});

registerRoute('/books', {
    title: 'books',
    requiresAuth: true,
    module: 'create'
});

registerRoute('/templates', {
    title: 'templates',
    requiresAuth: true,
    module: 'create'
});

registerRoute('/marketplace', {
    title: 'marketplace',
    requiresAuth: true,
    module: 'publish'
});

registerRoute('/publications', {
    title: 'publications',
    requiresAuth: true,
    module: 'publish'
});

registerRoute('/print', {
    title: 'print',
    requiresAuth: true,
    module: 'print'
});

registerRoute('/profile', {
    title: 'profile',
    requiresAuth: true
});

registerRoute('/settings', {
    title: 'settings',
    requiresAuth: true
});


/* =============================================
   ROUTE ACCESS CONTROL
   ============================================= */

function resolveRoute(path) {
    const state = getSessionState();

    if (!state.initialized || state.loading) {
        return null;
    }

    if (state.recoveryMode && state.authenticated) {
        return routes.get(ROUTER_CONFIG.recovery);
    }

    const requestedRoute = routes.get(
        normalizePath(path)
    );

    if (!requestedRoute) {
        return routes.get(
            state.authenticated
                ? ROUTER_CONFIG.privateHome
                : ROUTER_CONFIG.publicHome
        );
    }

    if (
        requestedRoute.requiresAuth &&
        !state.authenticated
    ) {
        return routes.get(ROUTER_CONFIG.login);
    }

    if (
        requestedRoute.path === ROUTER_CONFIG.recovery &&
        !state.recoveryMode
    ) {
        return routes.get(ROUTER_CONFIG.privateHome);
    }

    if (
        requestedRoute.guestOnly &&
        state.authenticated
    ) {
        return routes.get(
            ROUTER_CONFIG.privateHome
        );
    }

    return requestedRoute;
}


/* =============================================
   NOTIFY ROUTER LISTENERS
   ============================================= */

function notifyListeners(route, previousRoute) {
    listeners.forEach(listener => {
        try {
            listener(route, previousRoute);
        } catch (error) {
            console.error(
                '[Structura Life] Router listener error:',
                error
            );
        }
    });
}


/* =============================================
   APPLY ROUTE
   ============================================= */

function applyRoute() {
    const requestedPath = readLocation();
    const route = resolveRoute(requestedPath);

    if (!route) {
        return null;
    }

    const previousRoute = currentRoute;

    currentRoute = route;

    const expectedHash = `#${route.path}`;

    if (window.location.hash !== expectedHash) {
        window.history.replaceState(
            null,
            '',
            expectedHash
        );
    }

    if (previousRoute?.path !== route.path) {
        notifyListeners(route, previousRoute);
    }

    return route;
}


/* =============================================
   NAVIGATION
   ============================================= */

export function navigate(path, options = {}) {
    const normalizedPath = normalizePath(path);

    const route = resolveRoute(normalizedPath);

    if (!route) {
        return null;
    }

    const targetHash = `#${route.path}`;

    if (window.location.hash !== targetHash) {
        if (options.replace === true) {
            window.history.replaceState(
                null,
                '',
                targetHash
            );
        } else {
            window.history.pushState(
                null,
                '',
                targetHash
            );
        }
    }

    return applyRoute();
}


/* =============================================
   ROUTER SUBSCRIPTION
   ============================================= */

export function subscribeToRouter(listener) {
    if (typeof listener !== 'function') {
        throw new TypeError(
            'INVALID_ROUTER_LISTENER'
        );
    }

    listeners.add(listener);

    if (currentRoute) {
        listener(currentRoute, null);
    }

    return () => {
        listeners.delete(listener);
    };
}


/* =============================================
   ROUTER INFORMATION
   ============================================= */

export function getCurrentRoute() {
    return currentRoute;
}

export function getRegisteredRoutes() {
    return Array.from(routes.values());
}

export function hasRoute(path) {
    return routes.has(normalizePath(path));
}

export function isCurrentRoute(path) {
    return currentRoute?.path === normalizePath(path);
}


/* =============================================
   INITIALIZE ROUTER
   ============================================= */

export function initializeRouter() {
    if (initialized) {
        return currentRoute;
    }

    initialized = true;

    window.addEventListener(
        'hashchange',
        applyRoute
    );

    window.addEventListener(
        'popstate',
        applyRoute
    );

    unsubscribeSession = subscribeToSession(
        (state, event) => {
            if (!state.initialized || state.loading) {
                return;
            }

            if (event === 'SIGNED_OUT') {
                navigate('/', {
                    replace: true
                });

                return;
            }

            if (event === 'PASSWORD_RECOVERY') {
                navigate('/reset-password', {
                    replace: true
                });

                return;
            }

            applyRoute();
        }
    );

    return applyRoute();
}


/* =============================================
   DESTROY ROUTER
   ============================================= */

export function destroyRouter() {
    window.removeEventListener(
        'hashchange',
        applyRoute
    );

    window.removeEventListener(
        'popstate',
        applyRoute
    );

    if (unsubscribeSession) {
        unsubscribeSession();
        unsubscribeSession = null;
    }

    currentRoute = null;
    initialized = false;
}
