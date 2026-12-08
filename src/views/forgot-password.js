/* =============================================
   STRUCTURA LIFE
   028 - Forgot Password View
   ============================================= */

import {
    registerView
} from '../core/view-manager.js';

import {
    resetPassword
} from '../core/auth.js';

import {
    t,
    translatePage,
    subscribeToLanguage
} from '../core/i18n.js';


/* =============================================
   FORGOT PASSWORD CONFIGURATION
   ============================================= */

const FORGOT_PASSWORD_CONFIG = Object.freeze({
    path: '/forgot-password',
    resendDelay: 60000
});

let registered = false;


/* =============================================
   ERROR TRANSLATION
   ============================================= */

function getRecoveryErrorKey(error) {
    const code = error?.code;
    const message = error?.message;

    if (message === 'INVALID_EMAIL') {
        return 'errors.INVALID_EMAIL';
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
        `${t('auth.forgotPassword')} — Structura Life`;
}


/* =============================================
   RENDER FORGOT PASSWORD VIEW
   ============================================= */

export function renderForgotPasswordView({
    container
}) {
    if (!container) {
        throw new Error(
            'MISSING_FORGOT_PASSWORD_CONTAINER'
        );
    }

    const controller = new AbortController();
    const signal = controller.signal;

    let submitting = false;
    let cooldownActive = false;

    let cooldownTimer = null;
    let currentErrorKey = null;
    let recoveryEmail = null;


    /* =========================================
       FORGOT PASSWORD HTML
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
                        data-i18n="auth.forgotPassword"
                    ></h1>

                    <p
                        data-i18n="app.slogan"
                    ></p>

                </div>

                <form
                    id="forgot-password-form"
                    class="auth-form"
                >

                    <div
                        id="forgot-password-error"
                        class="form-error"
                        role="alert"
                        hidden
                    ></div>

                    <div class="form-group">

                        <label
                            for="recovery-email"
                            data-i18n="auth.email"
                        ></label>

                        <input
                            id="recovery-email"
                            name="email"
                            type="email"
                            class="form-input"
                            autocomplete="email"
                            autocapitalize="none"
                            spellcheck="false"
                            required
                        >

                    </div>

                    <button
                        id="recovery-submit"
                        type="submit"
                        class="button button-primary auth-submit"
                        data-i18n="auth.sendResetLink"
                    ></button>

                </form>

                <div
                    id="recovery-success"
                    class="auth-success"
                    role="status"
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
                        id="recovery-success-message"
                    ></p>

                    <strong
                        id="recovery-confirmation-email"
                    ></strong>

                    <p
                        id="recovery-resend-error"
                        class="form-error"
                        role="alert"
                        hidden
                    ></p>

                    <button
                        id="recovery-resend"
                        type="button"
                        class="button button-secondary"
                        data-i18n="auth.sendResetLink"
                    ></button>

                </div>

                <div class="auth-footer">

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

    const form = container.querySelector(
        '#forgot-password-form'
    );

    const emailInput = container.querySelector(
        '#recovery-email'
    );

    const submitButton = container.querySelector(
        '#recovery-submit'
    );

    const errorContainer = container.querySelector(
        '#forgot-password-error'
    );

    const successContainer = container.querySelector(
        '#recovery-success'
    );

    const successMessage = container.querySelector(
        '#recovery-success-message'
    );

    const confirmationEmail = container.querySelector(
        '#recovery-confirmation-email'
    );

    const resendButton = container.querySelector(
        '#recovery-resend'
    );

    const resendError = container.querySelector(
        '#recovery-resend-error'
    );

    let resendErrorKey = null;


    /* =========================================
       NEUTRAL RECOVERY MESSAGE
       ========================================= */

    function updateSuccessMessage() {
        successMessage.textContent =
            document.documentElement.lang === 'en'
                ? 'If an account exists for this email address, you will receive a password reset link.'
                : 'Si un compte existe pour cette adresse courriel, tu recevras un lien de réinitialisation du mot de passe.';
    }


    /* =========================================
       DISPLAY FORM ERROR
       ========================================= */

    function showError(key) {
        currentErrorKey = key;

        errorContainer.textContent = t(key);

        errorContainer.hidden = false;
    }


    /* =========================================
       CLEAR FORM ERROR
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

        emailInput.disabled = submitting;

        submitButton.disabled = submitting;

        resendButton.disabled =
            submitting || cooldownActive;

        submitButton.dataset.i18n =
            submitting
                ? 'common.loading'
                : 'auth.sendResetLink';

        submitButton.textContent = t(
            submitButton.dataset.i18n
        );

        form.setAttribute(
            'aria-busy',
            String(submitting)
        );
    }


    /* =========================================
       RESEND COOLDOWN
       ========================================= */

    function startCooldown() {
        clearTimeout(cooldownTimer);

        cooldownActive = true;

        resendButton.disabled = true;

        cooldownTimer = setTimeout(() => {

            cooldownActive = false;

            if (!signal.aborted) {
                resendButton.disabled = submitting;
            }

            cooldownTimer = null;

        }, FORGOT_PASSWORD_CONFIG.resendDelay);
    }


    /* =========================================
       DISPLAY CONFIRMATION SCREEN
       ========================================= */

    function showConfirmation(email) {
        recoveryEmail = email;

        confirmationEmail.textContent = email;

        updateSuccessMessage();

        form.hidden = true;

        successContainer.hidden = false;

        startCooldown();

        translatePage(successContainer);
    }


    /* =========================================
       HANDLE PASSWORD RECOVERY REQUEST
       ========================================= */

    async function handleSubmit(event) {
        event.preventDefault();

        if (submitting) {
            return;
        }

        clearError();

        const email =
            emailInput.value.trim().toLowerCase();

        setSubmitting(true);

        try {
            await resetPassword(email);

            if (signal.aborted) {
                return;
            }

            showConfirmation(email);

        } catch (error) {
            if (signal.aborted) {
                return;
            }

            if (error?.code === 'user_not_found') {
                showConfirmation(email);
                return;
            }

            showError(
                getRecoveryErrorKey(error)
            );

        } finally {
            if (!signal.aborted) {
                setSubmitting(false);
            }
        }
    }


    /* =========================================
       RESEND PASSWORD RECOVERY EMAIL
       ========================================= */

    async function handleResend() {
        if (
            submitting ||
            cooldownActive ||
            !recoveryEmail
        ) {
            return;
        }

        resendErrorKey = null;

        resendError.hidden = true;

        resendError.textContent = '';

        setSubmitting(true);

        try {
            await resetPassword(recoveryEmail);

            if (signal.aborted) {
                return;
            }

            startCooldown();

        } catch (error) {
            if (signal.aborted) {
                return;
            }

            if (error?.code !== 'user_not_found') {

                resendErrorKey =
                    getRecoveryErrorKey(error);

                resendError.textContent =
                    t(resendErrorKey);

                resendError.hidden = false;
            }

            startCooldown();

        } finally {
            if (!signal.aborted) {
                setSubmitting(false);
            }
        }
    }


    /* =========================================
       CONNECT FORM EVENTS
       ========================================= */

    form.addEventListener(
        'submit',
        handleSubmit,
        { signal }
    );

    emailInput.addEventListener(
        'input',
        clearError,
        { signal }
    );

    resendButton.addEventListener(
        'click',
        handleResend,
        { signal }
    );


    /* =========================================
       LANGUAGE SYNCHRONIZATION
       ========================================= */

    const unsubscribeLanguage =
        subscribeToLanguage(() => {

            updateDocumentTitle();

            updateSuccessMessage();

            if (currentErrorKey) {
                errorContainer.textContent =
                    t(currentErrorKey);
            }

            if (resendErrorKey) {
                resendError.textContent =
                    t(resendErrorKey);
            }
        });


    /* =========================================
       INITIALIZE FORGOT PASSWORD VIEW
       ========================================= */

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


    /* =========================================
       CLEANUP FORGOT PASSWORD VIEW
       ========================================= */

    return () => {
        controller.abort();

        unsubscribeLanguage();

        clearTimeout(cooldownTimer);

        recoveryEmail = null;

        emailInput.value = '';

        confirmationEmail.textContent = '';
    };
}


/* =============================================
   REGISTER FORGOT PASSWORD VIEW
   ============================================= */

export function registerForgotPasswordView() {
    if (registered) {
        return;
    }

    registerView(
        FORGOT_PASSWORD_CONFIG.path,
        renderForgotPasswordView
    );

    registered = true;
}
