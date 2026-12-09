/* =============================================
   STRUCTURA LIFE
   024 - Navigation Component
   ============================================= */

import {
    navigate,
    getCurrentRoute,
    subscribeToRouter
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
   BRANDING CONFIGURATION
   ============================================= */

const BRANDING = Object.freeze({

    name: 'Structura Life',

    icon: new URL(
        '../../assets/branding/logo-icon.svg',
        import.meta.url
    ).href

});


/* =============================================
   NAVIGATION CONFIGURATION
   ============================================= */

const NAVIGATION_GROUPS = [

    {
        title: null,

        items: [
            {
                path: '/dashboard',
                label: 'nav.dashboard',
                icon: '⌂'
            },
            {
                path: '/today',
                label: 'nav.today',
                icon: '☀'
            }
        ]
    },

    {
        title: 'pillars.organize.title',

        items: [
            {
                path: '/calendar',
                label: 'nav.calendar',
                icon: '▦'
            },
            {
                path: '/tasks',
                label: 'nav.tasks',
                icon: '☑'
            },
            {
                path: '/projects',
                label: 'nav.projects',
                icon: '◎'
            },
            {
                path: '/finances',
                label: 'nav.finances',
                icon: '$'
            },
            {
                path: '/inventories',
                label: 'nav.inventories',
                icon: '▣'
            }
        ]
    },

    {
        title: 'pillars.automate.title',

        items: [
            {
                path: '/routines',
                label: 'nav.routines',
                icon: '↻'
            },
            {
                path: '/automations',
                label: 'nav.automations',
                icon: '⚡'
            }
        ]
    },

    {
        title: 'pillars.create.title',

        items: [
            {
                path: '/notes',
                label: 'nav.notes',
                icon: '✎'
            },
            {
                path: '/pages',
                label: 'nav.pages',
                icon: '▤'
            },
            {
                path: '/books',
                label: 'nav.books',
                icon: '▥'
            },
            {
                path: '/templates',
                label: 'nav.templates',
                icon: '▧'
            }
        ]
    },

    {
        title: 'pillars.publish.title',

        items: [
            {
                path: '/marketplace',
                label: 'nav.marketplace',
                icon: '◇'
            },
            {
                path: '/publications',
                label: 'nav.publications',
                icon: '↗'
            }
        ]
    },

    {
        title: 'pillars.print.title',

        items: [
            {
                path: '/print',
                label: 'nav.print',
                icon: '▤'
            }
        ]
    },

    {
        title: null,

        items: [
            {
                path: '/profile',
                label: 'nav.profile',
                icon: '◉'
            },
            {
                path: '/settings',
                label: 'nav.settings',
                icon: '⚙'
            }
        ]
    }

];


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
   CREATE NAVIGATION ITEM
   ============================================= */

function createNavigationItem(item) {

    const link = createElement(
        'a',
        'navigation-item'
    );

    link.href = `#${item.path}`;
    link.dataset.route = item.path;

    const icon = createElement(
        'span',
        'navigation-icon',
        item.icon
    );

    icon.setAttribute('aria-hidden', 'true');

    const label = createElement(
        'span',
        'navigation-text',
        t(item.label)
    );

    link.append(icon, label);

    return link;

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

        const title = createElement(
            'h2',
            'navigation-label',
            t(group.title)
        );

        section.append(title);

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

    /* Official Structura Life logo */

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

    /* Brand name */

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

    brand.append(
        logo,
        name
    );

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

    const icon = createElement(
        'span',
        'workspace-icon',
        workspace?.icon ?? '🏠'
    );

    icon.setAttribute('aria-hidden', 'true');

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

    const icon = createElement(
        'span',
        'navigation-icon',
        '↪'
    );

    icon.setAttribute('aria-hidden', 'true');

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

    const session = getSessionState();

    if (
        !session.authenticated ||
        session.recoveryMode
    ) {

        sidebar.replaceChildren();

        return;

    }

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

    return mobileMenuOpen;

}


export function toggleMobileMenu() {

    return setMobileMenuOpen(
        !mobileMenuOpen
    );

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

    const avatar = createElement(
        'span',
        'profile-avatar',
        getProfileInitials(context.profile)
    );

    avatar.setAttribute(
        'aria-hidden',
        'true'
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
   RENDER PRIVATE APPLICATION HEADER
   ============================================= */

export function renderAppHeader() {

    if (!appHeader) {
        return;
    }

    const session = getSessionState();

    if (
        !session.authenticated ||
        session.recoveryMode
    ) {

        appHeader.replaceChildren();

        return;

    }

    const route = getCurrentRoute();

    const left = createElement(
        'div',
        'app-header-left'
    );

    const menuButton = createElement(
        'button',
        'button button-icon mobile-menu-toggle',
        '☰'
    );

    menuButton.id = 'mobile-menu-toggle';

    menuButton.type = 'button';

    menuButton.setAttribute(
        'aria-label',
        t('nav.workspace')
    );

    menuButton.setAttribute(
        'aria-controls',
        'app-sidebar'
    );

    menuButton.setAttribute(
        'aria-expanded',
        String(mobileMenuOpen)
    );

    menuButton.addEventListener(
        'click',
        toggleMobileMenu
    );

    const title = createElement(
        'span',
        'app-page-title',
        route
            ? t(route.title)
            : t('nav.dashboard')
    );

    left.append(
        menuButton,
        title
    );

    const actions = createElement(
        'div',
        'app-header-right'
    );

    const themeButton = createElement(
        'button',
        'button button-icon',
        '◐'
    );

    themeButton.type = 'button';

    themeButton.setAttribute(
        'aria-label',
        t('settings.theme')
    );

    themeButton.addEventListener(
        'click',
        toggleTheme
    );

    actions.append(
        createLanguageSelector(),
        themeButton,
        createProfileButton()
    );

    appHeader.replaceChildren(
        left,
        actions
    );

}


/* =============================================
   PUBLIC NAVIGATION EVENTS
   ============================================= */

function handlePublicClick(event) {

    if (!(event.target instanceof Element)) {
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
        unsubscribe => unsubscribe()
    );

    document.removeEventListener(
        'click',
        handlePublicClick
    );

    setMobileMenuOpen(false);

    sidebar?.replaceChildren();

    appHeader?.replaceChildren();

    sidebar = null;
    appHeader = null;

    initialized = false;

}
