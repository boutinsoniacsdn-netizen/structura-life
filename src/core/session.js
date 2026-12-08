/* =============================================
   STRUCTURA LIFE
   011 - Session Management
   ============================================= */

import {
    getSession,
    onAuthStateChange
} from './auth.js';


/* =============================================
   SESSION STATE
   ============================================= */

let currentSession = null;
let currentUser = null;

let initialized = false;
let loading = true;
let recoveryMode = false;

let unsubscribeAuth = null;
let initializationPromise = null;

const listeners = new Set();


/* =============================================
   SESSION SNAPSHOT
   ============================================= */

export function getSessionState() {
    return Object.freeze({
        session: currentSession,
        user: currentUser,
        initialized,
        loading,
        recoveryMode,
        authenticated: Boolean(currentUser)
    });
}


/* =============================================
   NOTIFY SUBSCRIBERS
   ============================================= */

function notifyListeners(event) {
    const state = getSessionState();

    listeners.forEach(listener => {
        try {
            listener(state, event);
        } catch (error) {
            console.error(
                '[Structura Life] Session listener error:',
                error
            );
        }
    });
}


/* =============================================
   UPDATE SESSION STATE
   ============================================= */

function applySession(session, event) {
    currentSession = session ?? null;
    currentUser = currentSession?.user ?? null;

    if (event === 'PASSWORD_RECOVERY') {
        recoveryMode = true;
    }

    if (event === 'SIGNED_OUT' || !currentUser) {
        recoveryMode = false;
    }

    initialized = true;
    loading = false;

    notifyListeners(event);
}


/* =============================================
   INITIALIZE SESSION
   ============================================= */

export function initializeSession() {
    if (initializationPromise) {
        return initializationPromise;
    }

    if (initialized) {
        return Promise.resolve(getSessionState());
    }

    loading = true;

    initializationPromise = (async () => {
        try {
            let receivedAuthEvent = false;

            unsubscribeAuth = onAuthStateChange(
                (event, session) => {
                    receivedAuthEvent = true;

                    // Keep asynchronous application work
                    // outside the Supabase auth callback.
                    setTimeout(() => {
                        if (!unsubscribeAuth) {
                            return;
                        }

                        applySession(session, event);
                    }, 0);
                }
            );

            const session = await getSession();

            if (!receivedAuthEvent) {
                applySession(session, 'INITIAL_SESSION');
            } else {
                currentSession = session ?? null;
                currentUser = currentSession?.user ?? null;
                initialized = true;
                loading = false;
            }

            return getSessionState();

        } catch (error) {
            if (unsubscribeAuth) {
                unsubscribeAuth();
                unsubscribeAuth = null;
            }

            currentSession = null;
            currentUser = null;

            initialized = false;
            loading = false;
            recoveryMode = false;

            notifyListeners('SESSION_ERROR');

            throw error;

        } finally {
            initializationPromise = null;
        }
    })();

    return initializationPromise;
}


/* =============================================
   SESSION SUBSCRIPTION
   ============================================= */

export function subscribeToSession(listener) {
    if (typeof listener !== 'function') {
        throw new TypeError(
            'INVALID_SESSION_LISTENER'
        );
    }

    listeners.add(listener);

    try {
        listener(
            getSessionState(),
            'SUBSCRIBED'
        );
    } catch (error) {
        console.error(
            '[Structura Life] Session listener error:',
            error
        );
    }

    return () => {
        listeners.delete(listener);
    };
}


/* =============================================
   AUTHENTICATION STATUS
   ============================================= */

export function isAuthenticated() {
    return Boolean(currentUser);
}


/* =============================================
   CURRENT SESSION
   ============================================= */

export function getActiveSession() {
    return currentSession;
}


/* =============================================
   CURRENT USER
   ============================================= */

export function getActiveUser() {
    return currentUser;
}


/* =============================================
   CURRENT USER ID
   ============================================= */

export function getActiveUserId() {
    return currentUser?.id ?? null;
}


/* =============================================
   AUTHENTICATION GUARD
   ============================================= */

export function requireAuthentication() {
    if (!currentUser) {
        throw new Error(
            'AUTHENTICATION_REQUIRED'
        );
    }

    return currentUser;
}


/* =============================================
   PASSWORD RECOVERY STATE
   ============================================= */

export function isPasswordRecovery() {
    return recoveryMode;
}

export function completePasswordRecovery() {
    recoveryMode = false;

    notifyListeners(
        'PASSWORD_RECOVERY_COMPLETED'
    );
}
