/* =============================================
   STRUCTURA LIFE
   029 - Reset Password View
   ============================================= */

import {
    registerView
} from '../core/view-manager.js';

import {
    updatePassword
} from '../core/auth.js';

import {
    getSessionState,
    completePasswordRecovery
} from '../core/session.js';

import {
    navigate
} from '../core/router.js';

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
   RESET PASSWORD CONFIGURATION
   ============================================= */

const RESET_PASSWORD_CONFIG = Object.freeze({
    path: '/reset-password',
    minimumPasswordLength: 12
});

let registered = false;


/* =============================================
   ERROR TRANSLATION
   ============================================= */

function getResetErrorKey(error) {
    const code = error?.code;
    const message = error?.message;

    if (
        message === 'PASSWORD_TOO_SHORT' ||
        code === 'weak_password'
    ) {
        return 'errors.PASSWORD_TOO_SHORT';
    }

    if (message === 'PASSWORD_MISMATCH') {
        return 'errors.PASSWORD_MISMATCH';
    }

    if (code === 'same_password') {
        return 'RESET_SAME_PASSWORD';
    }

    if (
        code === 'session_not_found' ||
        code === 'session_expired' ||
        error?.name === 'AuthSessionMissingError'
    ) {
        return 'RESET_SESSION_EXPIRED';
    }

    if (
        code === 'reauthentication_needed' ||
        code === 'reauthentication_not_valid' ||
        code === 'current_password_required'
    ) {
        return 'RESET_REAUTHENTICATION_REQUIRED';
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
   RECOVERY ERROR MESSAGES
   ============================================= */

function getErrorMessage(key) {
    const english = getLanguage() === 'en';

    switch (key) {
        case 'RESET_SAME_PASSWORD':
            return english
                ? 'Choose a password different from your previous password.'
                : 'Choisis un mot de passe différent de ton ancien mot de passe.';

        case 'RESET_SESSION_EXPIRED':
            return english
                ? 'Your recovery session has expired. Request a new password reset link.'
                : 'Ta session de récupération a expiré. Demande un nouveau lien de réinitialisation.';

        case 'RESET_REAUTHENTICATION_REQUIRED':
            return english
                ? 'Additional verification is required. Request a new recovery link.'
                : 'Une vérification supplémentaire est nécessaire. Demande un nouveau lien de récupération.';

        default:
            return t(key);
    }
}


/* =============================================
   UPDATE DOCUMENT TITLE
   ============================================= */

function updateDocumentTitle() {
    document.title =
        `${t('auth.resetPassword')} — Structura Life`;
}


/* =============================================
   VALIDATE RECOVERY SESSION
   ============================================= */

function hasValidRecoverySession() {
    const session = getSessionState();

    return Boolean(
        session.initialized &&
        session.authenticated &&
        session.recoveryMode
    );
}


/* =============================================
   RENDER RESET PASSWORD VIEW
   ============================================= */

export function renderResetPasswordView({
    container
}) {
    if (!container) {
        throw new Error(
            'MISSING_RESET_PASSWORD_CONTAINER'
        );
    }

    if (!hasValidRecoverySession()) {
        navigate('/forgot-password', {
            replace: true
        });

        return () => {};
    }

    const controller = new AbortController();
    const signal = controller.signal;

    let submitting = false;
    let currentErrorKey = null;


    /* =========================================
       RESET PASSWORD HTML
       ========================================= */

    container.innerHTML = `
        <section class="auth-page">

            <div class="auth-card">

                <div class="auth-header">

                    <span class="auth-brand">
                        Structura Life
                    </span>

                    <h1
                        data-i18n="auth.resetPassword"
                    ></h1>

                    <p
                        data-i18n="app.slogan"
                    ></p>

                </div>

                <form
                    id="reset-password-form"
                    class="auth-form"
                >

                    <div
                        id="reset-password-error"
                        class="form-error"
                        role="alert"
                        hidden
                    ></div>

                    <div class="form-group">

                        <label
                            for="reset-new-password"
                            data-i18n="auth.newPassword"
                        ></label>

                        <div class="password-field">

                            <input
                                id="reset-new-password"
                                name="newPassword"
                                type="password"
                                class="form-input"
                                autocomplete="new-password"
                                minlength="12"
                                aria-describedby="reset-password-requirements"
                                required
                            >

                            <button
                                id="reset-password-toggle"
                                type="button"
                                class="password-toggle"
                                aria-controls="reset-new-password reset-confirm-password"
                                aria-pressed="false"
                                data-i18n="auth.showPassword"
                            ></button>

                        </div>

                        <small
                            id="reset-password-requirements"
                            class="form-help"
                            data-i18n="auth.passwordRequirement"
                        ></small>

                    </div>

                    <div class="form-group">

                        <label
                            for="reset-confirm-password"
                            data-i18n="auth.confirmPassword"
                        ></label>

                        <input
                            id="reset-confirm-password"
                            name="confirmPassword"
                            type="password"
                            class="form-input"
                            autocomplete="new-password"
                            minlength="12"
                            required
                        >

                    </div>

                    <button
                        id="reset-password-submit"
                        type="submit"
                        class="button button-primary auth-submit"
                        data-i18n="common.save"
                    ></button>

                </form>

            </div>

        </section>
    `;


    /* =========================================
       CACHE FORM ELEMENTS
       ========================================= */

    const form = container.querySelector(
        '#reset-password-form'
    );

    const passwordInput = container.querySelector(
        '#reset-new-password'
    );

    const confirmPasswordInput = container.querySelector(
        '#reset-confirm-password'
    );

    const passwordToggle = container.querySelector(
        '#reset-password-toggle'
    );

    const submitButton = container.querySelector(
        '#reset-password-submit'
    );

    const errorContainer = container.querySelector(
        '#reset-password-error'
    );


    /* =========================================
       DISPLAY FORM ERROR
       ========================================= */

    function showError(key) {
        currentErrorKey = key;

        errorContainer.textContent =
            getErrorMessage(key);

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
       CLEAR PASSWORD FIELDS
       ========================================= */

    function clearPasswords() {
        passwordInput.value = '';

        confirmPasswordInput.value = '';
    }


    /* =========================================
       FORM LOADING STATE
       ========================================= */

    function setSubmitting(value) {
        submitting = Boolean(value);

        [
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
                : 'common.save';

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
       HANDLE PASSWORD UPDATE
       ========================================= */

    async function handleSubmit(event) {
        event.preventDefault();

        if (submitting) {
            return;
        }

        clearError();

        if (!hasValidRecoverySession()) {
            clearPasswords();

            showError(
                'RESET_SESSION_EXPIRED'
            );

            return;
        }

        const password =
            passwordInput.value;

        const confirmation =
            confirmPasswordInput.value;

        if (
            password.length <
            RESET_PASSWORD_CONFIG.minimumPasswordLength
        ) {
            showError(
                'errors.PASSWORD_TOO_SHORT'
            );

            return;
        }

        if (password !== confirmation) {
            showError(
                'errors.PASSWORD_MISMATCH'
            );

            return;
        }

        setSubmitting(true);

        try {
            await updatePassword(password);

            clearPasswords();

            if (signal.aborted) {
                return;
            }

            completePasswordRecovery();

            navigate('/dashboard', {
                replace: true
            });

            notifySuccess(
                t('auth.passwordUpdated')
            );

        } catch (error) {
            if (signal.aborted) {
                return;
            }

            showError(
                getResetErrorKey(error)
            );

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

    passwordToggle.addEventListener(
        'click',
        togglePasswordVisibility,
        { signal }
    );

    passwordInput.addEventListener(
        'input',
        clearError,
        { signal }
    );

    confirmPasswordInput.addEventListener(
        'input',
        clearError,
        { signal }
    );


    /* =========================================
       LANGUAGE SYNCHRONIZATION
       ========================================= */

    const unsubscribeLanguage =
        subscribeToLanguage(() => {

            updateDocumentTitle();

            if (currentErrorKey) {
                errorContainer.textContent =
                    getErrorMessage(
                        currentErrorKey
                    );
            }
        });


    /* =========================================
       INITIALIZE RESET PASSWORD VIEW
       ========================================= */

    translatePage(container);

    updateDocumentTitle();

    requestAnimationFrame(() => {

        if (
            !signal.aborted &&
            passwordInput.isConnected
        ) {
            passwordInput.focus();
        }
    });


    /* =========================================
       CLEANUP RESET PASSWORD VIEW
       ========================================= */

    return () => {
        controller.abort();

        unsubscribeLanguage();

        clearPasswords();
    };
}


/* =============================================
   REGISTER RESET PASSWORD VIEW
   ============================================= */

export function registerResetPasswordView() {
    if (registered) {
        return;
    }

    registerView(
        RESET_PASSWORD_CONFIG.path,
        renderResetPasswordView
    );

    registered = true;
}
