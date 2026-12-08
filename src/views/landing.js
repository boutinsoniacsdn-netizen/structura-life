/* =============================================
   STRUCTURA LIFE
   025 - Public Landing View
   ============================================= */

import {
    registerView
} from '../core/view-manager.js';

import {
    t,
    translatePage,
    getLanguage
} from '../core/i18n.js';


/* =============================================
   LANDING VIEW CONFIGURATION
   ============================================= */

const LANDING_CONFIG = Object.freeze({
    path: '/',
    applicationName: 'Structura Life'
});

let registered = false;


/* =============================================
   UPDATE DOCUMENT TITLE
   ============================================= */

function updateDocumentTitle() {
    document.title =
        `${LANDING_CONFIG.applicationName} — ${t('app.slogan')}`;
}


/* =============================================
   ENABLE LANDING ACTIONS
   ============================================= */

function enableLandingActions(container) {
    container.querySelectorAll(
        '[data-action="login"], ' +
        '[data-action="register"]'
    ).forEach(element => {

        if (element instanceof HTMLButtonElement) {
            element.disabled = false;
        }

        element.removeAttribute(
            'aria-disabled'
        );
    });
}


/* =============================================
   INTERNAL SECTION NAVIGATION
   ============================================= */

function handleSectionNavigation(event) {
    if (!(event.target instanceof Element)) {
        return;
    }

    if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
    ) {
        return;
    }

    const link = event.target.closest(
        'a[href^="#"]'
    );

    if (!link) {
        return;
    }

    const href = link.getAttribute('href');

    if (
        !href ||
        href === '#' ||
        href.startsWith('#/')
    ) {
        return;
    }

    let sectionId;

    try {
        sectionId = decodeURIComponent(
            href.slice(1)
        );

    } catch {
        return;
    }

    const section =
        document.getElementById(sectionId);

    if (!section) {
        return;
    }

    event.preventDefault();

    const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
    ).matches;

    section.scrollIntoView({
        behavior: reducedMotion
            ? 'instant'
            : 'smooth',

        block: 'start'
    });
}


/* =============================================
   UPDATE LANDING LANGUAGE
   ============================================= */

function handleLandingLanguageChange() {
    updateDocumentTitle();
}


/* =============================================
   RENDER LANDING VIEW
   ============================================= */

export function renderLandingView({
    container,
    session
}) {
    if (!container) {
        throw new Error(
            'MISSING_LANDING_CONTAINER'
        );
    }

    if (session.authenticated) {
        throw new Error(
            'LANDING_REQUIRES_GUEST_SESSION'
        );
    }

    const controller = new AbortController();

    const publicHeader =
        document.getElementById(
            'public-header'
        );

    const publicFooter =
        document.getElementById(
            'public-footer'
        );


    /* =========================================
       ENABLE PUBLIC ACTIONS
       ========================================= */

    enableLandingActions(container);

    if (publicHeader) {
        enableLandingActions(publicHeader);
    }

    if (publicFooter) {
        enableLandingActions(publicFooter);
    }


    /* =========================================
       CONNECT SECTION NAVIGATION
       ========================================= */

    const publicContainers = [
        publicHeader,
        container,
        publicFooter
    ].filter(Boolean);

    publicContainers.forEach(element => {
        element.addEventListener(
            'click',
            handleSectionNavigation,
            {
                signal: controller.signal
            }
        );
    });


    /* =========================================
       LANGUAGE SELECTOR
       ========================================= */

    const languageSelector =
        document.getElementById(
            'language-selector'
        );

    if (languageSelector) {
        languageSelector.value =
            getLanguage();

        languageSelector.addEventListener(
            'change',
            handleLandingLanguageChange,
            {
                signal: controller.signal
            }
        );
    }


    /* =========================================
       APPLY TRANSLATIONS
       ========================================= */

    publicContainers.forEach(element => {
        translatePage(element);
    });

    updateDocumentTitle();


    /* =========================================
       RESET SCROLL POSITION
       ========================================= */

    window.scrollTo({
        top: 0,
        left: 0,
        behavior: 'instant'
    });


    /* =========================================
       CLEANUP FUNCTION
       ========================================= */

    return () => {
        controller.abort();
    };
}


/* =============================================
   REGISTER LANDING VIEW
   ============================================= */

export function registerLandingView() {
    if (registered) {
        return;
    }

    registerView(
        LANDING_CONFIG.path,
        renderLandingView
    );

    registered = true;
}
