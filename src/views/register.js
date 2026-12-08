/* =============================================
   STRUCTURA LIFE
   027 - User Registration View
   ============================================= */

import {
    registerView
} from '../core/view-manager.js';

import {
    signUp,
    resendConfirmation
} from '../core/auth.js';

import {
    t,
    getLanguage,
    translatePage,
    subscribeToLanguage
} from '../core/i18n.js';

import {
    notifySuccess
} from '../components/notifications.js';


/* =============================================
   REGISTRATION CONFIGURATION
   ============================================= */

const REGISTER_CONFIG = Object.freeze({
    path: '/register',
    minimumPasswordLength: 12,
    resendDelay: 60000
});

let registered = false;


/* =============================================
   REGISTRATION ERROR TRANSLATION
   ============================================= */

function getRegistrationErrorKey(error) {
    const code = error?.code;
    const message = error?.message;

    if (message === 'INVALID_EMAIL') {
        return 'errors.INVALID_EMAIL';
    }

    if (
        message === 'PASSWORD_TOO_SHORT' ||
        code === 'weak_password'
    ) {
        return 'errors.PASSWORD_TOO_SHORT';
    }

    if (message === 'PASSWORD_MISMATCH') {
        return 'errors.PASSWORD_MISMATCH';
    }

    if (
        error?.status === 429 ||
        code === 'over_request_rate_limit' ||
        code === 'over_email_send_rate_limit'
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
        `${t('auth.register')} — Structura Life`;
}


/* =============================================
   RENDER REGISTRATION VIEW
   ============================================= */

export function renderRegisterView({
    container
}) {
    if (!container) {
        throw new Error(
            'MISSING_REGISTER_CONTAINER'
        );
    }

    const controller = new AbortController();
    const signal = controller.signal;

    let submitting = false;
    let resending = false;

    let currentErrorKey = null;
    let registeredEmail = null;
    let resendTimer = null;


    /* =========================================
       REGISTRATION HTML
       ========================================= */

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

                    <h1
                        data-i18n="auth.createAccount"
                    ></h1>

                    <p
                        data-i18n="app.slogan"
                    ></p>

                </div>

                <form
                    id="register-form"
                    class="auth-form"
                >

                    <div
                        id="register-error"
                        class="form-error"
                        role="alert"
                        hidden
                    ></div>

                    <div class="form-row">

                        <div class="form-group">

                            <label
                                for="register-first-name"
                                data-i18n="auth.firstName"
                            ></label>

                            <input
                                id="register-first-name"
                                name="firstName"
                                type="text"
                                class="form-input"
                                autocomplete="given-name"
                                maxlength="100"
                                required
                            >

                        </div>

                        <div class="form-group">

                            <label
                                for="register-last-name"
                                data-i18n="auth.lastName"
                            ></label>

                            <input
                                id="register-last-name"
                                name="lastName"
                                type="text"
                                class="form-input"
                                autocomplete="family-name"
                                maxlength="100"
                                required
                            >

                        </div>

                    </div>

                    <div class="form-group">

                        <label
                            for="register-email"
                            data-i18n="auth.email"
                        ></label>

                        <input
                            id="register-email"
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
                            for="register-password"
                            data-i18n="auth.password"
                        ></label>

                        <div class="password-field">

                            <input
                                id="register-password"
                                name="password"
                                type="password"
                                class="form-input"
                                autocomplete="new-password"
                                minlength="12"
                                aria-describedby="password-requirements"
                                required
                            >

                            <button
                                id="register-password-toggle"
                                type="button"
                                class="password-toggle"
                                aria-controls="register-password register-confirm-password"
                                aria-pressed="false"
                                data-i18n="auth.showPassword"
                            ></button>

                        </div>

                        <small
                            id="password-requirements"
                            class="form-help"
                            data-i18n="auth.passwordRequirement"
                        ></small>

                    </div>

                    <div class="form-group">

                        <label
                            for="register-confirm-password"
                            data-i18n="auth.confirmPassword"
                        ></label>

                        <input
                            id="register-confirm-password"
                            name="confirmPassword"
                            type="password"
                            class="form-input"
                            autocomplete="new-password"
                            minlength="12"
                            required
                        >

                    </div>

                    <button
                        id="register-submit"
                        type="submit"
                        class="button button-primary auth-submit"
                        data-i18n="auth.createAccount"
                    ></button>

                </form>

                <div
                    id="register-success"
                    class="auth-success"
                    hidden
                >

                    <div
                        class="auth-success-icon"
                        aria-hidden="true"
                    >
                        ✓
                    </div>

                    <h2
                        data-i18n="auth.checkEmail"
                    ></h2>

                    <p
                        data-i18n="auth.confirmEmail"
                    ></p>

                    <strong
                        id="register-confirmation-email"
                    ></strong>

                    <p
                        id="register-resend-error"
                        class="form-error"
                        role="alert"
                        hidden
                    ></p>

                    <button
                        id="register-resend"
                        type="button"
                        class="button button-secondary"
                        data-i18n="auth.resendConfirmation"
                    ></button>

                </div>

                <div class="auth-footer">

                    <span
                        data-i18n="auth.alreadyHaveAccount"
                    ></span>

                    <a
                        href="#/login"
                        data-i18n="auth.login"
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


    /* =========================================
       CACHE FORM ELEMENTS
       ========================================= */

    const form =
        container.querySelector('#register-form');

    const firstNameInput =
        container.querySelector('#register-first-name');

    const lastNameInput =
        container.querySelector('#register-last-name');

    const emailInput =
        container.querySelector('#register-email');

    const passwordInput =
        container.querySelector('#register-password');

    const confirmPasswordInput =
        container.querySelector('#register-confirm-password');

    const passwordToggle =
        container.querySelector('#register-password-toggle');

    const submitButton =
        container.querySelector('#register-submit');

    const errorContainer =
        container.querySelector('#register-error');

    const successContainer =
        container.querySelector('#register-success');

    const confirmationEmail =
        container.querySelector('#register-confirmation-email');

    const resendButton =
        container.querySelector('#register-resend');

    const resendError =
        container.querySelector('#register-resend-error');


    /* =========================================
       DISPLAY REGISTRATION ERROR
       ========================================= */

    function showError(key) {
        currentErrorKey = key;

        errorContainer.textContent = t(key);
        errorContainer.hidden = false;
    }


    /* =========================================
       CLEAR REGISTRATION ERROR
       ========================================= */

    function clearError() {
        currentErrorKey = null;

        errorContainer.textContent = '';
        errorContainer.hidden = true;
    }


    /* =========================================
       FORM LOADING STATE
       ========================================= */

    function setSubmitting(value) {
        submitting = Boolean(value);

        [
            firstNameInput,
            lastNameInput,
            emailInput,
            passwordInput,
            confirmPasswordInput,
            passwordToggle,
            submitButton
        ].forEach(element => {
            element.disabled = submitting;
        });

        submitButton.dataset.i18n =
            submitting
                ? 'common.loading'
                : 'auth.createAccount';

        submitButton.textContent = t(
            submitButton.dataset.i18n
        );

        form.setAttribute(
            'aria-busy',
            String(submitting)
        );
    }


    /* =========================================
       PASSWORD VISIBILITY
       ========================================= */

    function togglePasswordVisibility() {
        const visible =
            passwordInput.type === 'password';

        const type =
            visible ? 'text' : 'password';

        passwordInput.type = type;
        confirmPasswordInput.type = type;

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


    /* =========================================
       CLEAR PASSWORD FIELDS
       ========================================= */

    function clearPasswords() {
        passwordInput.value = '';
        confirmPasswordInput.value = '';
    }


    /* =========================================
       CONFIRMATION RESEND COOLDOWN
       ========================================= */

    function startResendCooldown() {
        clearTimeout(resendTimer);

        resendButton.disabled = true;

        resendTimer = setTimeout(() => {
            if (!signal.aborted) {
                resendButton.disabled = false;
            }

            resendTimer = null;

        }, REGISTER_CONFIG.resendDelay);
    }


    /* =========================================
       DISPLAY CONFIRMATION SCREEN
       ========================================= */

    function showConfirmation(email) {
        registeredEmail = email;

        confirmationEmail.textContent = email;

        clearPasswords();

        form.hidden = true;

        successContainer.hidden = false;

        startResendCooldown();

        translatePage(successContainer);
    }


    /* =========================================
       HANDLE REGISTRATION
       ========================================= */

    async function handleSubmit(event) {
        event.preventDefault();

        if (submitting) {
            return;
        }

        clearError();

        const firstName =
            firstNameInput.value.trim();

        const lastName =
            lastNameInput.value.trim();

        const email =
            emailInput.value.trim().toLowerCase();

        const password =
            passwordInput.value;

        const confirmPassword =
            confirmPasswordInput.value;

        if (!firstName || !lastName) {
            showError('common.required');
            return;
        }

        if (
            password.length <
            REGISTER_CONFIG.minimumPasswordLength
        ) {
            showError(
                'errors.PASSWORD_TOO_SHORT'
            );

            return;
        }

        if (password !== confirmPassword) {
            showError(
                'errors.PASSWORD_MISMATCH'
            );

            return;
        }

        setSubmitting(true);

        try {
            const result = await signUp({
                firstName,
                lastName,
                email,
                password,
                language: getLanguage()
            });

            clearPasswords();

            if (signal.aborted) {
                return;
            }

            if (result.session) {
                /*
                 * The session manager and router
                 * will open the private dashboard.
                 */

                return;
            }

            /*
             * Use a neutral confirmation screen.
             * Do not disclose whether an account
             * already exists for this email.
             */

            showConfirmation(email);

        } catch (error) {
            if (signal.aborted) {
                return;
            }

            if (
                error?.code === 'user_already_exists' ||
                error?.code === 'email_exists'
            ) {
                showConfirmation(email);

                return;
            }

            showError(
                getRegistrationErrorKey(error)
            );

        } finally {
            if (!signal.aborted) {
                setSubmitting(false);
            }
        }
    }


    /* =========================================
       RESEND CONFIRMATION EMAIL
       ========================================= */

    async function handleResend() {
        if (
            resending ||
            !registeredEmail ||
            resendButton.disabled
        ) {
            return;
        }

        resending = true;

        resendError.hidden = true;
        resendError.textContent = '';

        resendButton.disabled = true;

        try {
            await resendConfirmation(
                registeredEmail
            );

            if (signal.aborted) {
                return;
            }

            notifySuccess(
                t('auth.checkEmail')
            );

            startResendCooldown();

        } catch (error) {
            if (signal.aborted) {
                return;
            }

            resendError.textContent = t(
                getRegistrationErrorKey(error)
            );

            resendError.hidden = false;

            startResendCooldown();

        } finally {
            resending = false;
        }
    }


    /* =========================================
       CONNECT REGISTRATION EVENTS
       ========================================= */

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

    resendButton.addEventListener(
        'click',
        handleResend,
        { signal }
    );

    [
        firstNameInput,
        lastNameInput,
        emailInput,
        passwordInput,
        confirmPasswordInput
    ].forEach(input => {
        input.addEventListener(
            'input',
            clearError,
            { signal }
        );
    });


    /* =========================================
       LANGUAGE SYNCHRONIZATION
       ========================================= */

    const unsubscribeLanguage =
        subscribeToLanguage(() => {
            updateDocumentTitle();

            if (currentErrorKey) {
                errorContainer.textContent =
                    t(currentErrorKey);
            }
        });


    /* =========================================
       INITIALIZE REGISTRATION VIEW
       ========================================= */

    translatePage(container);

    updateDocumentTitle();

    requestAnimationFrame(() => {
        if (
            !signal.aborted &&
            firstNameInput.isConnected
        ) {
            firstNameInput.focus();
        }
    });


    /* =========================================
       CLEANUP REGISTRATION VIEW
       ========================================= */

    return () => {
        controller.abort();

        unsubscribeLanguage();

        clearTimeout(resendTimer);

        clearPasswords();

        registeredEmail = null;
    };
}


/* =============================================
   REGISTER REGISTRATION VIEW
   ============================================= */

export function registerRegisterView() {
    if (registered) {
        return;
    }

    registerView(
        REGISTER_CONFIG.path,
        renderRegisterView
    );

    registered = true;
}
