/* =============================================
   STRUCTURA LIFE
   026 - Login View
   ============================================= */

import {
    registerView
} from '../core/view-manager.js';

import {
    signIn
} from '../core/auth.js';

import {
    navigate
} from '../core/router.js';

import {
    t,
    translatePage,
    subscribeToLanguage
} from '../core/i18n.js';

import {
    notifySuccess
} from '../components/notifications.js';


/* =============================================
   LOGIN VIEW CONFIGURATION
   ============================================= */

const LOGIN_CONFIG = Object.freeze({
    path: '/login'
});

let registered = false;


/* =============================================
   AUTHENTICATION ERROR TRANSLATION
   ============================================= */

function getLoginErrorKey(error) {
    const code = error?.code;
    const message = error?.message;

    if (message === 'INVALID_EMAIL') {
        return 'errors.INVALID_EMAIL';
    }

    if (message === 'PASSWORD_REQUIRED') {
        return 'errors.PASSWORD_REQUIRED';
    }

    if (code === 'invalid_credentials') {
        return 'errors.invalidCredentials';
    }

    if (code === 'email_not_confirmed') {
        return 'errors.emailNotConfirmed';
    }

    if (
        error?.status === 429 ||
        code === 'over_request_rate_limit'
    ) {
        return 'errors.rateLimit';
    }

    if (
        error?.name === 'AuthRetryableFetchError' ||
        error instanceof TypeError
    ) {
        return 'errors.network';
    }

    return 'errors.unknown';
}


/* =============================================
   UPDATE DOCUMENT TITLE
   ============================================= */

function updateDocumentTitle() {
    document.title =
        `${t('auth.login')} — Structura Life`;
}


/* =============================================
   RENDER LOGIN VIEW
   ============================================= */

export function renderLoginView({
    container
}) {
    if (!container) {
        throw new Error(
            'MISSING_LOGIN_CONTAINER'
        );
    }

    const controller = new AbortController();

    const signal = controller.signal;

    let submitting = false;
    let currentErrorKey = null;

    container.innerHTML = `
        <section class="auth-page">

            <div class="auth-card">

                <div class="auth-header">

                    <a
                        href="#/"
                        class="auth-brand"
                    >
                        Structura Life
                    </a>

                    <h1 data-i18n="auth.welcomeBack"></h1>

                    <p data-i18n="app.slogan"></p>

                </div>

                <form
                    id="login-form"
                    class="auth-form"
                >

                    <div
                        id="login-error"
                        class="form-error"
                        role="alert"
                        hidden
                    ></div>

                    <div class="form-group">

                        <label
                            for="login-email"
                            data-i18n="auth.email"
                        ></label>

                        <input
                            id="login-email"
                            name="email"
                            type="email"
                            class="form-input"
                            autocomplete="email"
                            autocapitalize="none"
                            spellcheck="false"
                            required
                        >

                    </div>

                    <div class="form-group">

                        <label
                            for="login-password"
                            data-i18n="auth.password"
                        ></label>

                        <div class="password-field">

                            <input
                                id="login-password"
                                name="password"
                                type="password"
                                class="form-input"
                                autocomplete="current-password"
                                required
                            >

                            <button
                                id="login-password-toggle"
                                type="button"
                                class="password-toggle"
                                aria-controls="login-password"
                                aria-pressed="false"
                                data-i18n="auth.showPassword"
                            ></button>

                        </div>

                    </div>

                    <div class="auth-form-options">

                        <a
                            href="#/forgot-password"
                            data-i18n="auth.forgotPassword"
                        ></a>

                    </div>

                    <button
                        id="login-submit"
                        type="submit"
                        class="button button-primary auth-submit"
                        data-i18n="auth.login"
                    ></button>

                </form>

                <div class="auth-footer">

                    <span
                        data-i18n="auth.noAccount"
                    ></span>

                    <a
                        href="#/register"
                        data-i18n="auth.register"
                    ></a>

                </div>

                <a
                    href="#/"
                    class="auth-back-link"
                    data-i18n="common.back"
                ></a>

            </div>

        </section>
    `;


/* =============================================
   CACHE FORM ELEMENTS
   ============================================= */

    const form = container.querySelector(
        '#login-form'
    );

    const emailInput = container.querySelector(
        '#login-email'
    );

    const passwordInput = container.querySelector(
        '#login-password'
    );

    const passwordToggle = container.querySelector(
        '#login-password-toggle'
    );

    const submitButton = container.querySelector(
        '#login-submit'
    );

    const errorContainer = container.querySelector(
        '#login-error'
    );


/* =============================================
   DISPLAY FORM ERROR
   ============================================= */

    function showError(key) {
        currentErrorKey = key;

        errorContainer.textContent = t(key);

        errorContainer.hidden = false;
    }


/* =============================================
   CLEAR FORM ERROR
   ============================================= */

    function clearError() {
        currentErrorKey = null;

        errorContainer.textContent = '';

        errorContainer.hidden = true;
    }


/* =============================================
   FORM LOADING STATE
   ============================================= */

    function setSubmitting(value) {
        submitting = Boolean(value);

        emailInput.disabled = submitting;

        passwordInput.disabled = submitting;

        passwordToggle.disabled = submitting;

        submitButton.disabled = submitting;

        submitButton.dataset.i18n =
            submitting
                ? 'common.loading'
                : 'auth.login';

        submitButton.textContent = t(
            submitButton.dataset.i18n
        );

        form.setAttribute(
            'aria-busy',
            String(submitting)
        );
    }


/* =============================================
   PASSWORD VISIBILITY
   ============================================= */

    function togglePasswordVisibility() {
        const visible =
            passwordInput.type === 'password';

        passwordInput.type =
            visible ? 'text' : 'password';

        passwordToggle.dataset.i18n =
            visible
                ? 'auth.hidePassword'
                : 'auth.showPassword';

        passwordToggle.textContent = t(
            passwordToggle.dataset.i18n
        );

        passwordToggle.setAttribute(
            'aria-pressed',
            String(visible)
        );
    }


/* =============================================
   HANDLE LOGIN SUBMISSION
   ============================================= */

    async function handleSubmit(event) {
        event.preventDefault();

        if (submitting) {
            return;
        }

        clearError();

        const email = emailInput.value.trim();

        const password = passwordInput.value;

        setSubmitting(true);

        try {
            await signIn({
                email,
                password
            });

            passwordInput.value = '';

            if (signal.aborted) {
                return;
            }

            notifySuccess(
                t('auth.welcomeBack')
            );

            /*
             * Session management and the router
             * will redirect the authenticated user
             * to the private dashboard.
             */

        } catch (error) {
            if (signal.aborted) {
                return;
            }

            showError(
                getLoginErrorKey(error)
            );

        } finally {
            if (!signal.aborted) {
                setSubmitting(false);
            }
        }
    }


/* =============================================
   CONNECT FORM EVENTS
   ============================================= */

    form.addEventListener(
        'submit',
        handleSubmit,
        { signal }
    );

    passwordToggle.addEventListener(
        'click',
        togglePasswordVisibility,
        { signal }
    );

    emailInput.addEventListener(
        'input',
        clearError,
        { signal }
    );

    passwordInput.addEventListener(
        'input',
        clearError,
        { signal }
    );


/* =============================================
   CONNECT NAVIGATION
   ============================================= */

    container.querySelectorAll(
        'a[href^="#/"]'
    ).forEach(link => {

        link.addEventListener(
            'click',
            event => {
                if (
                    event.ctrlKey ||
                    event.metaKey ||
                    event.shiftKey ||
                    event.altKey
                ) {
                    return;
                }

                event.preventDefault();

                navigate(
                    link.getAttribute('href').slice(1)
                );
            },
            { signal }
        );
    });


/* =============================================
   LANGUAGE SYNCHRONIZATION
   ============================================= */

    const unsubscribeLanguage =
        subscribeToLanguage(() => {

            updateDocumentTitle();

            if (currentErrorKey) {
                errorContainer.textContent =
                    t(currentErrorKey);
            }
        });


/* =============================================
   INITIALIZE LOGIN VIEW
   ============================================= */

    translatePage(container);

    updateDocumentTitle();

    requestAnimationFrame(() => {
        if (
            !signal.aborted &&
            emailInput.isConnected
        ) {
            emailInput.focus();
        }
    });


/* =============================================
   CLEANUP LOGIN VIEW
   ============================================= */

    return () => {
        controller.abort();

        unsubscribeLanguage();

        passwordInput.value = '';
    };
}


/* =============================================
   REGISTER LOGIN VIEW
   ============================================= */

export function registerLoginView() {
    if (registered) {
        return;
    }

    registerView(
        LOGIN_CONFIG.path,
        renderLoginView
    );

    registered = true;
}
