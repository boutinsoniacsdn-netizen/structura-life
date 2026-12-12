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
   ROUTER CONFIGURATION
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
        .replace(/^#/, '')
        .split('?')[0];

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

    return normalizePath(hash.slice(1));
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
   PRIVATE ROUTE REGISTRATION HELPER
   ============================================= */

function registerPrivateRoutes(definitions, module = null) {
    definitions.forEach(([path, title]) => {
        registerRoute(path, {
            title,
            requiresAuth: true,
            module
        });
    });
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
   DASHBOARD
   ============================================= */

registerPrivateRoutes([
    ['/dashboard', 'dashboard']
]);


/* =============================================
   ORGANIZATION
   ============================================= */

registerPrivateRoutes([
    ['/today', 'today'],
    ['/calendar', 'calendar'],
    ['/tasks', 'tasks'],
    ['/projects', 'projects'],
    ['/inventories', 'inventories'],
    ['/finances', 'finances']
], 'organize');


/* =============================================
   AUTOMATION
   ============================================= */

registerPrivateRoutes([
    ['/routines', 'routines'],
    ['/automations', 'automations'],
    ['/planner', 'planner'],
    ['/habits', 'habits'],
    ['/resources', 'resources'],
    ['/availability', 'availability'],
    ['/constraints', 'constraints'],
    ['/priorities', 'priorities'],
    ['/preferences', 'preferences'],
    ['/suggestions', 'suggestions'],
    ['/history', 'history'],
    ['/postponed-tasks', 'postponedTasks']
], 'automate');


/* =============================================
   FINANCES
   ============================================= */

registerPrivateRoutes([
    ['/finances/income', 'income'],
    ['/finances/expenses', 'expenses'],
    ['/finances/add-expense', 'addExpense'],
    ['/finances/add-income', 'addIncome'],
    ['/finances/budgets', 'budgets'],
    ['/finances/savings', 'savings'],
    ['/finances/debts', 'debts'],
    ['/finances/projects', 'financialProjects'],
    ['/finances/transactions', 'transactions']
], 'finances');


/* =============================================
   SMART KITCHEN
   ============================================= */

registerPrivateRoutes([
    ['/kitchen', 'kitchen'],
    ['/kitchen/fridge', 'fridge'],
    ['/kitchen/freezer', 'freezer'],
    ['/kitchen/pantry', 'pantry'],
    ['/kitchen/groceries', 'groceries'],
    ['/kitchen/recipes', 'recipes'],
    ['/kitchen/cookbook', 'cookbook'],
    ['/kitchen/meal-planner', 'mealPlanner'],
    ['/kitchen/nutrition', 'nutrition']
], 'kitchen');


/* =============================================
   HOME MANAGEMENT
   ============================================= */

registerPrivateRoutes([
    ['/house', 'house'],
    ['/house/designer', 'houseDesigner'],
    ['/house/rooms', 'rooms'],
    ['/house/furniture', 'furniture'],
    ['/house/inventory', 'houseInventory'],
    ['/house/maintenance', 'houseMaintenance'],
    ['/house/seasonal-cleaning', 'seasonalCleaning']
], 'house');


/* =============================================
   ANIMAL MANAGEMENT
   ============================================= */

registerPrivateRoutes([
    ['/animals', 'animals'],
    ['/animals/profiles', 'animalProfiles'],
    ['/animals/tasks', 'animalTasks'],
    ['/animals/food', 'animalFood'],
    ['/animals/supplies', 'animalSupplies'],
    ['/animals/health', 'animalHealth'],
    ['/animals/shopping', 'animalShopping'],
    ['/animals/companions', 'companions']
], 'animals');


/* =============================================
   FAMILY MANAGEMENT
   ============================================= */

registerPrivateRoutes([
    ['/family', 'family'],
    ['/family/members', 'familyMembers'],
    ['/family/invite', 'inviteMember'],
    ['/family/children', 'childProfiles'],
    ['/family/tasks', 'familyTasks'],
    ['/family/calendar', 'familyCalendar'],
    ['/family/planner', 'familyPlanner']
], 'family');


/* =============================================
   PERSONAL WELL-BEING
   ============================================= */

registerPrivateRoutes([
    ['/wellbeing', 'wellbeing'],
    ['/wellbeing/energy', 'energy'],
    ['/wellbeing/sleep', 'sleep'],
    ['/wellbeing/hydration', 'hydration'],
    ['/wellbeing/activity', 'activity'],
    ['/wellbeing/rest', 'rest'],
    ['/wellbeing/health', 'healthTracking'],
    ['/wellbeing/devices', 'connectedDevices']
], 'wellbeing');


/* =============================================
   VEHICLE MANAGEMENT
   ============================================= */

registerPrivateRoutes([
    ['/vehicles', 'vehicles'],
    ['/vehicles/profiles', 'vehicleProfiles'],
    ['/vehicles/maintenance', 'vehicleMaintenance'],
    ['/vehicles/repairs', 'vehicleRepairs'],
    ['/vehicles/expenses', 'vehicleExpenses'],
    ['/vehicles/history', 'vehicleHistory']
], 'vehicles');


/* =============================================
   CREATION
   ============================================= */

registerPrivateRoutes([
    ['/notes', 'notes'],
    ['/pages', 'pages'],
    ['/books', 'books'],
    ['/templates', 'templates']
], 'create');


/* =============================================
   DOCUMENT MANAGEMENT
   ============================================= */

registerPrivateRoutes([
    ['/documents', 'documents'],
    ['/documents/digital-books', 'digitalBooks'],
    ['/documents/sheets', 'sheets'],
    ['/documents/files', 'files'],
    ['/documents/printable', 'printableDocuments']
], 'documents');


/* =============================================
   PUBLICATION
   ============================================= */

registerPrivateRoutes([
    ['/marketplace', 'marketplace'],
    ['/publications', 'publications']
], 'publish');


/* =============================================
   PRINTING
   ============================================= */

registerPrivateRoutes([
    ['/print', 'print']
], 'print');


/* =============================================
   ACCOUNT
   ============================================= */

registerPrivateRoutes([
    ['/profile', 'profile'],
    ['/settings', 'settings']
]);


/* =============================================
   SMART COMPANION

   The smart companion will be a floating
   interface rather than a sidebar route.
   ============================================= */


/* =============================================
   ROUTE ACCESS CONTROL
   ============================================= */

function resolveRoute(path) {
    const state = getSessionState();

    if (!state.initialized || state.loading) {
        return null;
    }

    // Password recovery always takes priority.

    if (state.recoveryMode && state.authenticated) {
        return routes.get(ROUTER_CONFIG.recovery);
    }

    const requestedRoute = routes.get(
        normalizePath(path)
    );

    // Unknown routes return to the appropriate home.

    if (!requestedRoute) {
        return routes.get(
            state.authenticated
                ? ROUTER_CONFIG.privateHome
                : ROUTER_CONFIG.publicHome
        );
    }

    // Private routes require authentication.

    if (
        requestedRoute.requiresAuth &&
        !state.authenticated
    ) {
        return routes.get(ROUTER_CONFIG.login);
    }

    // Password recovery requires an active
    // recovery session.

    if (
        requestedRoute.path === ROUTER_CONFIG.recovery &&
        !state.recoveryMode
    ) {
        return routes.get(ROUTER_CONFIG.privateHome);
    }

    // Authenticated users cannot access guest-only pages.

    if (
        requestedRoute.guestOnly &&
        state.authenticated
    ) {
        return routes.get(ROUTER_CONFIG.privateHome);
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

    // Avoid rendering the same route repeatedly.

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
