/* =============================================
   STRUCTURA LIFE
   030 - Personal Dashboard View
   ============================================= */

import {
    registerView
} from '../core/view-manager.js';

import {
    getSessionState
} from '../core/session.js';

import {
    getUserContext,
    subscribeToUserContext
} from '../core/user-context.js';

import {
    getProfileDisplayName
} from '../services/profile.service.js';

import {
    t,
    translatePage,
    formatDate,
    getLanguage,
    subscribeToLanguage
} from '../core/i18n.js';

import {
    navigate
} from '../core/router.js';


/* =============================================
   DASHBOARD CONFIGURATION
   ============================================= */

const DASHBOARD_CONFIG = Object.freeze({
    path: '/dashboard'
});

let registered = false;


/* =============================================
   DASHBOARD QUICK ACTIONS
   ============================================= */

const QUICK_ACTIONS = Object.freeze([
    {
        path: '/today',
        label: 'nav.today',
        icon: '☀'
    },
    {
        path: '/tasks',
        label: 'nav.tasks',
        icon: '☑'
    },
    {
        path: '/calendar',
        label: 'nav.calendar',
        icon: '▦'
    },
    {
        path: '/routines',
        label: 'nav.routines',
        icon: '↻'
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
        path: '/notes',
        label: 'nav.notes',
        icon: '✎'
    },
    {
        path: '/pages',
        label: 'nav.pages',
        icon: '▤'
    }
]);


/* =============================================
   DASHBOARD OVERVIEW CARDS
   ============================================= */

const OVERVIEW_CARDS = Object.freeze([
    {
        label: 'dashboard.todayTasks',
        icon: '☑',
        path: '/tasks'
    },
    {
        label: 'dashboard.upcomingEvents',
        icon: '▦',
        path: '/calendar'
    },
    {
        label: 'dashboard.activeProjects',
        icon: '◎',
        path: '/projects'
    },
    {
        label: 'dashboard.dailyProgress',
        icon: '↗',
        path: '/today'
    }
]);


/* =============================================
   HTML ELEMENT FACTORY
   ============================================= */

function createElement(
    tag,
    className = '',
    content = ''
) {
    const element =
        document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (content !== '') {
        element.textContent = String(content);
    }

    return element;
}


/* =============================================
   UPDATE DOCUMENT TITLE
   ============================================= */

function updateDocumentTitle() {
    document.title =
        `${t('dashboard.title')} — Structura Life`;
}


/* =============================================
   CREATE DASHBOARD HEADER
   ============================================= */

function createDashboardHeader() {
    const header = createElement(
        'section',
        'dashboard-welcome'
    );

    const information = createElement(
        'div',
        'dashboard-welcome-content'
    );

    const greeting = createElement(
        'h1',
        'dashboard-welcome-title'
    );

    greeting.id = 'dashboard-greeting';

    const date = createElement(
        'p',
        'dashboard-date'
    );

    date.id = 'dashboard-current-date';

    const slogan = createElement(
        'p',
        'dashboard-welcome-description'
    );

    slogan.dataset.i18n = 'app.slogan';

    information.append(
        greeting,
        date,
        slogan
    );

    header.append(information);

    return header;
}


/* =============================================
   CREATE WORKSPACE CARD
   ============================================= */

function createWorkspaceCard() {
    const card = createElement(
        'section',
        'card dashboard-workspace-card'
    );

    const icon = createElement(
        'span',
        'workspace-icon',
        '🏠'
    );

    icon.id = 'dashboard-workspace-icon';

    icon.setAttribute(
        'aria-hidden',
        'true'
    );

    const information = createElement(
        'div',
        'dashboard-workspace-information'
    );

    const title = createElement(
        'h2',
        'dashboard-workspace-title'
    );

    title.id = 'dashboard-workspace-name';

    const description = createElement(
        'p',
        'dashboard-workspace-description'
    );

    description.id =
        'dashboard-workspace-description';

    information.append(
        title,
        description
    );

    card.append(
        icon,
        information
    );

    return card;
}


/* =============================================
   CREATE OVERVIEW CARD
   ============================================= */

function createOverviewCard(item) {
    const card = createElement(
        'a',
        'card stat-card'
    );

    card.href = `#${item.path}`;

    card.dataset.route = item.path;

    const header = createElement(
        'div',
        'stat-header'
    );

    const icon = createElement(
        'span',
        'stat-icon',
        item.icon
    );

    icon.setAttribute(
        'aria-hidden',
        'true'
    );

    const title = createElement(
        'h3',
        'stat-label'
    );

    title.dataset.i18n = item.label;

    header.append(
        title,
        icon
    );

    const value = createElement(
        'strong',
        'stat-value',
        '—'
    );

    const status = createElement(
        'span',
        'stat-description'
    );

    status.dataset.i18n =
        'common.comingSoon';

    card.append(
        header,
        value,
        status
    );

    return card;
}


/* =============================================
   CREATE OVERVIEW SECTION
   ============================================= */

function createOverviewSection() {
    const section = createElement(
        'section',
        'dashboard-section'
    );

    const title = createElement(
        'h2',
        'dashboard-section-title'
    );

    title.dataset.i18n =
        'dashboard.overview';

    const grid = createElement(
        'div',
        'stats-grid'
    );

    OVERVIEW_CARDS.forEach(item => {
        grid.append(
            createOverviewCard(item)
        );
    });

    section.append(
        title,
        grid
    );

    return section;
}


/* =============================================
   CREATE QUICK ACTION
   ============================================= */

function createQuickAction(item) {
    const button = createElement(
        'a',
        'card quick-action'
    );

    button.href = `#${item.path}`;

    button.dataset.route = item.path;

    const icon = createElement(
        'span',
        'quick-action-icon',
        item.icon
    );

    icon.setAttribute(
        'aria-hidden',
        'true'
    );

    const label = createElement(
        'span',
        'quick-action-label'
    );

    label.dataset.i18n = item.label;

    button.append(
        icon,
        label
    );

    return button;
}


/* =============================================
   CREATE QUICK ACTIONS SECTION
   ============================================= */

function createQuickActionsSection() {
    const section = createElement(
        'section',
        'dashboard-section'
    );

    const title = createElement(
        'h2',
        'dashboard-section-title'
    );

    title.dataset.i18n =
        'dashboard.quickActions';

    const grid = createElement(
        'div',
        'quick-actions'
    );

    QUICK_ACTIONS.forEach(item => {
        grid.append(
            createQuickAction(item)
        );
    });

    section.append(
        title,
        grid
    );

    return section;
}


/* =============================================
   CREATE RECENT ACTIVITY SECTION
   ============================================= */

function createRecentActivitySection() {
    const section = createElement(
        'section',
        'dashboard-section'
    );

    const title = createElement(
        'h2',
        'dashboard-section-title'
    );

    title.dataset.i18n =
        'dashboard.recentActivity';

    const card = createElement(
        'div',
        'card dashboard-activity-card'
    );

    const message = createElement(
        'p',
        'dashboard-empty-message'
    );

    message.dataset.i18n =
        'common.comingSoon';

    card.append(message);

    section.append(
        title,
        card
    );

    return section;
}


/* =============================================
   UPDATE PERSONAL DASHBOARD INFORMATION
   ============================================= */

function updateDashboardInformation(container) {
    const context = getUserContext();

    const session = getSessionState();

    if (
        !session.authenticated ||
        session.recoveryMode
    ) {
        return;
    }

    const profile = context.profile;

    const workspace = context.activeWorkspace;

    const name =
        profile?.first_name?.trim() ||
        getProfileDisplayName(profile) ||
        session.user?.user_metadata?.first_name ||
        '';

    const greeting = container.querySelector(
        '#dashboard-greeting'
    );

    const date = container.querySelector(
        '#dashboard-current-date'
    );

    const workspaceName = container.querySelector(
        '#dashboard-workspace-name'
    );

    const workspaceIcon = container.querySelector(
        '#dashboard-workspace-icon'
    );

    const workspaceDescription =
        container.querySelector(
            '#dashboard-workspace-description'
        );


    /* =========================================
       PERSONAL GREETING
       ========================================= */

    if (greeting) {
        greeting.textContent = name
            ? t('dashboard.welcome', { name })
            : t('auth.welcomeBack');
    }


    /* =========================================
       CURRENT DATE
       ========================================= */

    if (date) {
        date.textContent = formatDate(
            new Date(),
            {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            }
        );
    }


    /* =========================================
       ACTIVE WORKSPACE
       ========================================= */

    if (workspaceName) {
        workspaceName.textContent =
            workspace?.name ||
            t('dashboard.personalWorkspace');
    }

    if (workspaceIcon) {
        workspaceIcon.textContent =
            workspace?.icon || '🏠';
    }

    if (workspaceDescription) {
        workspaceDescription.textContent =
            workspace?.description ||
            (
                getLanguage() === 'en'
                    ? 'Your personal organization space.'
                    : 'Ton espace personnel d’organisation.'
            );
    }
}


/* =============================================
   RENDER DASHBOARD VIEW
   ============================================= */

export function renderDashboardView({
    container
}) {
    if (!container) {
        throw new Error(
            'MISSING_DASHBOARD_CONTAINER'
        );
    }

    const session = getSessionState();

    if (
        !session.authenticated ||
        session.recoveryMode
    ) {
        navigate('/login', {
            replace: true
        });

        return () => {};
    }

    const controller = new AbortController();

    const signal = controller.signal;


    /* =========================================
       BUILD DASHBOARD
       ========================================= */

    const dashboard = createElement(
        'div',
        'dashboard-page page-container'
    );

    dashboard.append(
        createDashboardHeader(),
        createWorkspaceCard(),
        createOverviewSection(),
        createQuickActionsSection(),
        createRecentActivitySection()
    );

    container.replaceChildren(dashboard);


    /* =========================================
       CONNECT DASHBOARD NAVIGATION
       ========================================= */

    dashboard.addEventListener(
        'click',
        event => {
            if (!(event.target instanceof Element)) {
                return;
            }

            if (
                event.defaultPrevented ||
                event.button !== 0 ||
                event.ctrlKey ||
                event.metaKey ||
                event.shiftKey ||
                event.altKey
            ) {
                return;
            }

            const link = event.target.closest(
                'a[data-route]'
            );

            if (!link) {
                return;
            }

            event.preventDefault();

            navigate(
                link.dataset.route
            );
        },
        { signal }
    );


    /* =========================================
       SYNCHRONIZE USER CONTEXT
       ========================================= */

    const unsubscribeContext =
        subscribeToUserContext(() => {
            if (!signal.aborted) {
                updateDashboardInformation(
                    dashboard
                );
            }
        });


    /* =========================================
       SYNCHRONIZE LANGUAGE
       ========================================= */

    const unsubscribeLanguage =
        subscribeToLanguage(() => {
            if (signal.aborted) {
                return;
            }

            translatePage(dashboard);

            updateDashboardInformation(
                dashboard
            );

            updateDocumentTitle();
        });


    /* =========================================
       AUTOMATIC DATE REFRESH
       ========================================= */

    const dateTimer = setInterval(() => {
        if (!signal.aborted) {
            updateDashboardInformation(
                dashboard
            );
        }
    }, 60000);


    /* =========================================
       INITIALIZE DASHBOARD
       ========================================= */

    translatePage(dashboard);

    updateDashboardInformation(
        dashboard
    );

    updateDocumentTitle();


    /* =========================================
       CLEANUP DASHBOARD VIEW
       ========================================= */

    return () => {
        controller.abort();

        unsubscribeContext();

        unsubscribeLanguage();

        clearInterval(dateTimer);
    };
}


/* =============================================
   REGISTER DASHBOARD VIEW
   ============================================= */

export function registerDashboardView() {
    if (registered) {
        return;
    }

    registerView(
        DASHBOARD_CONFIG.path,
        renderDashboardView
    );

    registered = true;
}
