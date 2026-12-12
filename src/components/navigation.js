/* =============================================
   STRUCTURA LIFE
   024 - Navigation Component
   ============================================= */

import {
    navigate,
    getCurrentRoute,
    subscribeToRouter,
    hasRoute
} from '../core/router.js';

import {
    getSessionState,
    subscribeToSession
} from '../core/session.js';

import {
    getUserContext,
    subscribeToUserContext
} from '../core/user-context.js';

import {
    t,
    getLanguage,
    setLanguage,
    subscribeToLanguage
} from '../core/i18n.js';

import {
    toggleTheme
} from '../core/theme.js';

import {
    signOut
} from '../core/auth.js';

import {
    getProfileDisplayName,
    getProfileInitials
} from '../services/profile.service.js';

import {
    notifyError,
    clearNotifications
} from './notifications.js';


/* =============================================
   BRANDING
   ============================================= */

const BRANDING = Object.freeze({
    name: 'Structura Life',

    icon: new URL(
        '../../assets/branding/logo-icon.svg',
        import.meta.url
    ).href
});


/* =============================================
   NAVIGATION CONFIGURATION HELPERS
   ============================================= */

function createItem(path, label, icon) {
    return Object.freeze({
        path,
        label: `nav.${label}`,
        icon
    });
}

function createGroup(title, items) {
    return Object.freeze({
        title,
        items: Object.freeze(items)
    });
}


/* =============================================
   NAVIGATION CONFIGURATION
   ============================================= */

const NAVIGATION_GROUPS = Object.freeze([

    /* MAIN NAVIGATION */

    createGroup(null, [
        createItem('/dashboard', 'dashboard', '⌂'),
        createItem('/today', 'today', '☀'),
        createItem('/calendar', 'calendar', '▦'),
        createItem('/tasks', 'tasks', '☑'),
        createItem('/projects', 'projects', '◎'),
        createItem('/inventories', 'inventories', '▣')
    ]),


    /* AUTOMATION */

    createGroup('nav.groups.automate', [
        createItem('/planner', 'planner', '🧠'),
        createItem('/routines', 'routines', '↻'),
        createItem('/automations', 'automations', '⚡'),
        createItem('/habits', 'habits', '📊'),
        createItem('/resources', 'resources', '⚙'),
        createItem('/availability', 'availability', '🕒'),
        createItem('/constraints', 'constraints', '🔒'),
        createItem('/priorities', 'priorities', '⚑'),
        createItem('/preferences', 'preferences', '☷'),
        createItem('/suggestions', 'suggestions', '💡'),
        createItem('/history', 'history', '↶'),
        createItem('/postponed-tasks', 'postponedTasks', '⏳')
    ]),


    /* FINANCES */

    createGroup('nav.groups.finances', [
        createItem('/finances', 'finances', '$'),
        createItem('/finances/income', 'income', '↗'),
        createItem('/finances/expenses', 'expenses', '↘'),
        createItem('/finances/add-expense', 'addExpense', '＋'),
        createItem('/finances/add-income', 'addIncome', '＋'),
        createItem('/finances/budgets', 'budgets', '📊'),
        createItem('/finances/savings', 'savings', '💰'),
        createItem('/finances/debts', 'debts', '▤'),
        createItem('/finances/projects', 'financialProjects', '◎'),
        createItem('/finances/transactions', 'transactions', '⇄')
    ]),


    /* SMART KITCHEN */

    createGroup('nav.groups.kitchen', [
        createItem('/kitchen', 'kitchen', '🍽'),
        createItem('/kitchen/fridge', 'fridge', '🧊'),
        createItem('/kitchen/freezer', 'freezer', '❄'),
        createItem('/kitchen/pantry', 'pantry', '▣'),
        createItem('/kitchen/groceries', 'groceries', '🛒'),
        createItem('/kitchen/recipes', 'recipes', '🍳'),
        createItem('/kitchen/cookbook', 'cookbook', '📖'),
        createItem('/kitchen/meal-planner', 'mealPlanner', '▦'),
        createItem('/kitchen/nutrition', 'nutrition', '🥗')
    ]),


    /* HOME MANAGEMENT */

    createGroup('nav.groups.house', [
        createItem('/house', 'house', '🏠'),
        createItem('/house/designer', 'houseDesigner', '◇'),
        createItem('/house/rooms', 'rooms', '▦'),
        createItem('/house/furniture', 'furniture', '🛋'),
        createItem('/house/inventory', 'houseInventory', '▣'),
        createItem('/house/maintenance', 'houseMaintenance', '🔧'),
        createItem('/house/seasonal-cleaning', 'seasonalCleaning', '🧹')
    ]),


    /* ANIMALS */

    createGroup('nav.groups.animals', [
        createItem('/animals', 'animals', '🐾'),
        createItem('/animals/profiles', 'animalProfiles', '▤'),
        createItem('/animals/tasks', 'animalTasks', '☑'),
        createItem('/animals/food', 'animalFood', '🥣'),
        createItem('/animals/supplies', 'animalSupplies', '▣'),
        createItem('/animals/health', 'animalHealth', '♡'),
        createItem('/animals/shopping', 'animalShopping', '🛒'),
        createItem('/animals/companions', 'companions', '🐕')
    ]),


    /* FAMILY */

    createGroup('nav.groups.family', [
        createItem('/family', 'family', '👪'),
        createItem('/family/members', 'familyMembers', '♟'),
        createItem('/family/invite', 'inviteMember', '＋'),
        createItem('/family/children', 'childProfiles', '👶'),
        createItem('/family/tasks', 'familyTasks', '☑'),
        createItem('/family/calendar', 'familyCalendar', '▦'),
        createItem('/family/planner', 'familyPlanner', '▤')
    ]),


    /* PERSONAL WELL-BEING */

    createGroup('nav.groups.wellbeing', [
        createItem('/wellbeing', 'wellbeing', '♡'),
        createItem('/wellbeing/energy', 'energy', '⚡'),
        createItem('/wellbeing/sleep', 'sleep', '☾'),
        createItem('/wellbeing/hydration', 'hydration', '💧'),
        createItem('/wellbeing/activity', 'activity', '🏃'),
        createItem('/wellbeing/rest', 'rest', '☕'),
        createItem('/wellbeing/health', 'healthTracking', '＋'),
        createItem('/wellbeing/devices', 'connectedDevices', '⌚')
    ]),


    /* VEHICLES */

    createGroup('nav.groups.vehicles', [
        createItem('/vehicles', 'vehicles', '🚗'),
        createItem('/vehicles/profiles', 'vehicleProfiles', '▤'),
        createItem('/vehicles/maintenance', 'vehicleMaintenance', '🔧'),
        createItem('/vehicles/repairs', 'vehicleRepairs', '⚙'),
        createItem('/vehicles/expenses', 'vehicleExpenses', '$'),
        createItem('/vehicles/history', 'vehicleHistory', '↶')
    ]),


    /* DOCUMENTS */

    createGroup('nav.groups.documents', [
        createItem('/documents', 'documents', '📁'),
        createItem('/notes', 'notes', '✎'),
        createItem('/pages', 'pages', '▤'),
        createItem('/books', 'books', '▥'),
        createItem('/documents/digital-books', 'digitalBooks', '📖'),
        createItem('/documents/sheets', 'sheets', '▤'),
        createItem('/documents/files', 'files', '📎'),
        createItem('/templates', 'templates', '▧'),
        createItem('/documents/printable', 'printableDocuments', '▤')
    ]),


    /* PUBLICATION */

    createGroup('nav.groups.publish', [
        createItem('/marketplace', 'marketplace', '◇'),
        createItem('/publications', 'publications', '↗')
    ]),


    /* PRINTING */

    createGroup('nav.groups.print', [
        createItem('/print', 'print', '🖨')
    ]),


    /* ACCOUNT */

    createGroup('nav.groups.account', [
        createItem('/profile', 'profile', '◉'),
        createItem('/settings', 'settings', '⚙')
    ])

]);


/* =============================================
   NAVIGATION STATE
   ============================================= */

let initialized = false;

let sidebar = null;
let appHeader = null;

let mobileMenuOpen = false;
let signingOut = false;

const subscriptions = [];


/* =============================================
   CREATE HTML ELEMENT
   ============================================= */

function createElement(
    tag,
    className = '',
    content = ''
) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (content) {
        element.textContent = content;
    }

    return element;
}


/* =============================================
   CREATE DECORATIVE ICON
   ============================================= */

function createIcon(className, content) {
    const icon = createElement(
        'span',
        className,
        content
    );

    icon.setAttribute('aria-hidden', 'true');

    return icon;
}


/* =============================================
   PRIVATE NAVIGATION ACCESS
   ============================================= */

function canRenderPrivateNavigation() {
    const session = getSessionState();

    return Boolean(
        session.authenticated &&
        !session.recoveryMode
    );
}


/* =============================================
   CREATE NAVIGATION ITEM
   ============================================= */

function createNavigationItem(item) {
    const registered = hasRoute(item.path);

    const element = createElement(
        registered ? 'a' : 'button',
        'navigation-item'
    );

    if (registered) {
        element.href = `#${item.path}`;
        element.dataset.route = item.path;
    } else {
        element.type = 'button';
        element.disabled = true;

        element.setAttribute(
            'aria-disabled',
            'true'
        );

        element.title = t('common.comingSoon');
    }

    const icon = createIcon(
        'navigation-icon',
        item.icon
    );

    const label = createElement(
        'span',
        'navigation-text',
        t(item.label)
    );

    element.append(icon, label);

    return element;
}


/* =============================================
   CREATE NAVIGATION GROUP
   ============================================= */

function createNavigationGroup(group) {
    const section = createElement(
        'section',
        'navigation-group'
    );

    if (group.title) {
        section.append(
            createElement(
                'h2',
                'navigation-label',
                t(group.title)
            )
        );
    }

    group.items.forEach(item => {
        section.append(
            createNavigationItem(item)
        );
    });

    return section;
}


/* =============================================
   CREATE SIDEBAR BRAND
   ============================================= */

function createBrand() {
    const brand = createElement(
        'a',
        'sidebar-brand'
    );

    brand.href = '#/dashboard';
    brand.dataset.route = '/dashboard';

    brand.setAttribute(
        'aria-label',
        BRANDING.name
    );

    const logo = createElement(
        'img',
        'brand-logo sidebar-brand-logo'
    );

    logo.src = BRANDING.icon;
    logo.alt = '';
    logo.width = 40;
    logo.height = 40;
    logo.draggable = false;

    logo.setAttribute(
        'aria-hidden',
        'true'
    );

    const name = createElement(
        'span',
        'brand-name'
    );

    const structura = createElement(
        'span',
        'brand-wordmark',
        'Structura'
    );

    const life = createElement(
        'span',
        'brand-accent',
        'Life'
    );

    name.append(
        structura,
        document.createTextNode(' '),
        life
    );

    brand.append(logo, name);

    return brand;
}


/* =============================================
   CREATE WORKSPACE INFORMATION
   ============================================= */

function createWorkspaceInformation() {
    const context = getUserContext();
    const workspace = context.activeWorkspace;

    const container = createElement(
        'div',
        'workspace-selector'
    );

    const icon = createIcon(
        'workspace-icon',
        workspace?.icon ?? '🏠'
    );

    const name = createElement(
        'span',
        'workspace-name',
        workspace?.name ??
            t('dashboard.personalWorkspace')
    );

    container.append(icon, name);

    return container;
}


/* =============================================
   CREATE LOGOUT BUTTON
   ============================================= */

function createLogoutButton() {
    const button = createElement(
        'button',
        'navigation-item sidebar-logout'
    );

    button.type = 'button';
    button.disabled = signingOut;

    const icon = createIcon(
        'navigation-icon',
        '↪'
    );

    const label = createElement(
        'span',
        'navigation-text',
        t('nav.logout')
    );

    button.append(icon, label);

    button.addEventListener(
        'click',
        handleLogout
    );

    return button;
}


/* =============================================
   HANDLE USER LOGOUT
   ============================================= */

async function handleLogout() {
    if (signingOut) {
        return;
    }

    signingOut = true;

    renderSidebar();

    try {
        await signOut();

        clearNotifications();

    } catch (error) {
        console.error(
            '[Structura Life] Logout failed:',
            error
        );

        notifyError(
            t('errors.unknown')
        );

    } finally {
        signingOut = false;

        renderSidebar();
    }
}


/* =============================================
   RENDER PRIVATE SIDEBAR
   ============================================= */

export function renderSidebar() {
    if (!sidebar) {
        return;
    }

    if (!canRenderPrivateNavigation()) {
        sidebar.replaceChildren();
        return;
    }

    const previousNavigation = sidebar.querySelector(
        '.sidebar-navigation'
    );

    const previousScroll =
        previousNavigation?.scrollTop ?? 0;

    const header = createElement(
        'div',
        'sidebar-header'
    );

    header.append(
        createBrand()
    );

    const navigation = createElement(
        'nav',
        'sidebar-navigation'
    );

    navigation.setAttribute(
        'aria-label',
        t('nav.workspace')
    );

    NAVIGATION_GROUPS.forEach(group => {
        navigation.append(
            createNavigationGroup(group)
        );
    });

    const footer = createElement(
        'div',
        'sidebar-footer'
    );

    footer.append(
        createLogoutButton()
    );

    sidebar.replaceChildren(
        header,
        createWorkspaceInformation(),
        navigation,
        footer
    );

    navigation.scrollTop = previousScroll;

    updateActiveNavigation();
}


/* =============================================
   UPDATE ACTIVE NAVIGATION ITEM
   ============================================= */

export function updateActiveNavigation() {
    if (!sidebar) {
        return;
    }

    const currentPath = getCurrentRoute()?.path;

    sidebar.querySelectorAll(
        '[data-route]'
    ).forEach(element => {
        const active =
            element.dataset.route === currentPath;

        element.classList.toggle(
            'active',
            active
        );

        if (active) {
            element.setAttribute(
                'aria-current',
                'page'
            );
        } else {
            element.removeAttribute(
                'aria-current'
            );
        }
    });
}


/* =============================================
   MOBILE NAVIGATION
   ============================================= */

export function setMobileMenuOpen(open) {
    mobileMenuOpen = Boolean(open);

    document.documentElement.classList.toggle(
        'mobile-menu-open',
        mobileMenuOpen
    );

    document.getElementById(
        'private-app'
    )?.classList.toggle(
        'sidebar-open',
        mobileMenuOpen
    );

    const button = document.getElementById(
        'mobile-menu-toggle'
    );

    button?.setAttribute(
        'aria-expanded',
        String(mobileMenuOpen)
    );

    button?.setAttribute(
        'aria-label',
        t(
            mobileMenuOpen
                ? 'accessibility.closeMenu'
                : 'accessibility.openMenu'
        )
    );

    return mobileMenuOpen;
}


export function toggleMobileMenu() {
    return setMobileMenuOpen(
        !mobileMenuOpen
    );
}


/* =============================================
   MOBILE KEYBOARD ACCESSIBILITY
   ============================================= */

function handleKeyboardNavigation(event) {
    if (
        event.key === 'Escape' &&
        mobileMenuOpen
    ) {
        setMobileMenuOpen(false);

        document.getElementById(
            'mobile-menu-toggle'
        )?.focus();
    }
}


/* =============================================
   CREATE LANGUAGE SELECTOR
   ============================================= */

function createLanguageSelector() {
    const selector = createElement(
        'select',
        'header-language-selector'
    );

    selector.id = 'private-language-selector';

    selector.setAttribute(
        'aria-label',
        t('settings.language')
    );

    [
        ['fr', 'FR'],
        ['en', 'EN']
    ].forEach(([value, label]) => {
        const option = createElement(
            'option',
            '',
            label
        );

        option.value = value;

        selector.append(option);
    });

    selector.value = getLanguage();

    selector.addEventListener(
        'change',
        event => {
            setLanguage(event.target.value);
        }
    );

    return selector;
}


/* =============================================
   CREATE USER PROFILE BUTTON
   ============================================= */

function createProfileButton() {
    const context = getUserContext();

    const button = createElement(
        'button',
        'header-profile-button'
    );

    button.type = 'button';
    button.dataset.route = '/profile';

    button.setAttribute(
        'aria-label',
        t('accessibility.profile')
    );

    const avatar = createIcon(
        'profile-avatar',
        getProfileInitials(context.profile)
    );

    const name = createElement(
        'span',
        'profile-display-name',
        getProfileDisplayName(context.profile) ||
            t('nav.profile')
    );

    button.append(avatar, name);

    return button;
}


/* =============================================
   CREATE MOBILE MENU BUTTON
   ============================================= */

function createMobileMenuButton() {
    const button = createElement(
        'button',
        'button button-icon mobile-menu-toggle',
        '☰'
    );

    button.id = 'mobile-menu-toggle';
    button.type = 'button';

    button.setAttribute(
        'aria-label',
        t(
            mobileMenuOpen
                ? 'accessibility.closeMenu'
                : 'accessibility.openMenu'
        )
    );

    button.setAttribute(
        'aria-controls',
        'app-sidebar'
    );

    button.setAttribute(
        'aria-expanded',
        String(mobileMenuOpen)
    );

    button.addEventListener(
        'click',
        toggleMobileMenu
    );

    return button;
}


/* =============================================
   CREATE THEME BUTTON
   ============================================= */

function createThemeButton() {
    const button = createElement(
        'button',
        'button button-icon',
        '◐'
    );

    button.type = 'button';

    button.setAttribute(
        'aria-label',
        t('accessibility.toggleTheme')
    );

    button.title = t('settings.theme');

    button.addEventListener(
        'click',
        toggleTheme
    );

    return button;
}


/* =============================================
   RENDER PRIVATE APPLICATION HEADER
   ============================================= */

export function renderAppHeader() {
    if (!appHeader) {
        return;
    }

    if (!canRenderPrivateNavigation()) {
        appHeader.replaceChildren();
        return;
    }

    const route = getCurrentRoute();

    const left = createElement(
        'div',
        'app-header-left'
    );

    const title = createElement(
        'span',
        'app-page-title',
        route
            ? t(route.title)
            : t('nav.dashboard')
    );

    left.append(
        createMobileMenuButton(),
        title
    );

    const actions = createElement(
        'div',
        'app-header-right'
    );

    actions.append(
        createLanguageSelector(),
        createThemeButton(),
        createProfileButton()
    );

    appHeader.replaceChildren(
        left,
        actions
    );
}


/* =============================================
   SMART COMPANION

   Reserved for a future floating component.

   The companion is intentionally excluded
   from the sidebar and route navigation.
   ============================================= */


/* =============================================
   PUBLIC NAVIGATION EVENTS
   ============================================= */

function handlePublicClick(event) {
    if (
        event.defaultPrevented ||
        !(event.target instanceof Element)
    ) {
        return;
    }

    const header = document.getElementById(
        'public-header'
    );

    const publicApp = document.getElementById(
        'public-app'
    );

    const button = event.target.closest(
        '[data-action], #theme-toggle'
    );

    if (!button) {
        return;
    }

    if (
        !header?.contains(button) &&
        !publicApp?.contains(button)
    ) {
        return;
    }

    if (button.id === 'theme-toggle') {
        event.preventDefault();

        toggleTheme();

        return;
    }

    const action = button.dataset.action;

    if (action === 'login') {
        event.preventDefault();

        navigate('/login');

        return;
    }

    if (action === 'register') {
        event.preventDefault();

        navigate('/register');
    }
}


/* =============================================
   ENABLE PUBLIC NAVIGATION BUTTONS
   ============================================= */

function enablePublicNavigation() {
    document.querySelectorAll(
        '#public-header [data-action="login"], ' +
        '#public-header [data-action="register"], ' +
        '#public-app [data-action="register"]'
    ).forEach(button => {
        button.disabled = false;
    });
}


/* =============================================
   HANDLE ROUTE CHANGES
   ============================================= */

function handleRouteChange() {
    setMobileMenuOpen(false);

    updateActiveNavigation();

    renderAppHeader();
}


/* =============================================
   HANDLE CONTEXT CHANGES
   ============================================= */

function handleContextChange() {
    renderSidebar();

    renderAppHeader();
}


/* =============================================
   HANDLE SESSION CHANGES
   ============================================= */

function handleSessionChange(state) {
    if (!state.initialized || state.loading) {
        return;
    }

    if (
        !state.authenticated ||
        state.recoveryMode
    ) {
        setMobileMenuOpen(false);

        sidebar?.replaceChildren();

        appHeader?.replaceChildren();

        clearNotifications();

        return;
    }

    renderSidebar();

    renderAppHeader();
}


/* =============================================
   HANDLE LANGUAGE CHANGES
   ============================================= */

function handleLanguageChange() {
    renderSidebar();

    renderAppHeader();
}


/* =============================================
   INITIALIZE NAVIGATION
   ============================================= */

export function initializeNavigation() {
    if (initialized) {
        return;
    }

    sidebar = document.getElementById(
        'app-sidebar'
    );

    appHeader = document.getElementById(
        'app-header'
    );

    if (!sidebar || !appHeader) {
        throw new Error(
            'MISSING_NAVIGATION_CONTAINERS'
        );
    }

    initialized = true;

    document.addEventListener(
        'click',
        handlePublicClick
    );

    document.addEventListener(
        'keydown',
        handleKeyboardNavigation
    );

    enablePublicNavigation();

    subscriptions.push(
        subscribeToRouter(handleRouteChange),
        subscribeToSession(handleSessionChange),
        subscribeToUserContext(handleContextChange),
        subscribeToLanguage(handleLanguageChange)
    );

    renderSidebar();

    renderAppHeader();
}


/* =============================================
   DESTROY NAVIGATION
   ============================================= */

export function destroyNavigation() {
    subscriptions.splice(0).forEach(
        unsubscribe => {
            if (typeof unsubscribe === 'function') {
                unsubscribe();
            }
        }
    );

    document.removeEventListener(
        'click',
        handlePublicClick
    );

    document.removeEventListener(
        'keydown',
        handleKeyboardNavigation
    );

    setMobileMenuOpen(false);

    sidebar?.replaceChildren();

    appHeader?.replaceChildren();

    sidebar = null;
    appHeader = null;

    initialized = false;
}
