/* =============================================
   STRUCTURA LIFE
   010 - Authentication Service
   ============================================= */

import { supabase } from '../config/supabase.js';


/* =============================================
   AUTHENTICATION CONFIGURATION
   ============================================= */

const AUTH_CONFIG = Object.freeze({
    minimumPasswordLength: 12,

    redirectUrl:
        'https://boutinsoniacsdn-netizen.github.io/structura-life/'
});


/* =============================================
   VALIDATION
   ============================================= */

function normalizeEmail(email) {
    return String(email ?? '').trim().toLowerCase();
}

function validateEmail(email) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('INVALID_EMAIL');
    }
}

function validatePassword(password) {
    if (
        typeof password !== 'string' ||
        password.length < AUTH_CONFIG.minimumPasswordLength
    ) {
        throw new Error('PASSWORD_TOO_SHORT');
    }
}

function normalizeLanguage(language) {
    return language === 'en' ? 'en' : 'fr';
}


/* =============================================
   USER REGISTRATION
   ============================================= */

export async function signUp({
    email,
    password,
    firstName = '',
    lastName = '',
    language = 'fr'
}) {
    const normalizedEmail = normalizeEmail(email);

    validateEmail(normalizedEmail);
    validatePassword(password);

    const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,

        options: {
            emailRedirectTo: AUTH_CONFIG.redirectUrl,

            data: {
                first_name: String(firstName).trim(),
                last_name: String(lastName).trim(),
                language: normalizeLanguage(language)
            }
        }
    });

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   USER LOGIN
   ============================================= */

export async function signIn({
    email,
    password
}) {
    const normalizedEmail = normalizeEmail(email);

    validateEmail(normalizedEmail);

    if (!password) {
        throw new Error('PASSWORD_REQUIRED');
    }

    const { data, error } =
        await supabase.auth.signInWithPassword({
            email: normalizedEmail,
            password
        });

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   USER LOGOUT
   ============================================= */

export async function signOut() {
    const { error } = await supabase.auth.signOut({
        scope: 'local'
    });

    if (error) {
        throw error;
    }

    return true;
}


/* =============================================
   CURRENT SESSION
   ============================================= */

export async function getSession() {
    const { data, error } =
        await supabase.auth.getSession();

    if (error) {
        throw error;
    }

    return data.session;
}


/* =============================================
   CURRENT AUTHENTICATED USER
   ============================================= */

export async function getCurrentUser() {
    const { data, error } =
        await supabase.auth.getUser();

    if (error) {
        throw error;
    }

    return data.user;
}


/* =============================================
   PASSWORD RECOVERY
   ============================================= */

export async function resetPassword(email) {
    const normalizedEmail = normalizeEmail(email);

    validateEmail(normalizedEmail);

    const { error } =
        await supabase.auth.resetPasswordForEmail(
            normalizedEmail,
            {
                redirectTo: AUTH_CONFIG.redirectUrl
            }
        );

    if (error) {
        throw error;
    }

    return true;
}


/* =============================================
   PASSWORD UPDATE
   ============================================= */

export async function updatePassword(
    newPassword,
    {
        currentPassword,
        nonce
    } = {}
) {
    validatePassword(newPassword);

    const attributes = {
        password: newPassword
    };

    if (currentPassword) {
        attributes.current_password = currentPassword;
    }

    if (nonce) {
        attributes.nonce = nonce;
    }

    const { data, error } =
        await supabase.auth.updateUser(attributes);

    if (error) {
        throw error;
    }

    return data.user;
}


/* =============================================
   EMAIL CONFIRMATION RESEND
   ============================================= */

export async function resendConfirmation(email) {
    const normalizedEmail = normalizeEmail(email);

    validateEmail(normalizedEmail);

    const { error } = await supabase.auth.resend({
        type: 'signup',
        email: normalizedEmail,

        options: {
            emailRedirectTo: AUTH_CONFIG.redirectUrl
        }
    });

    if (error) {
        throw error;
    }

    return true;
}


/* =============================================
   REAUTHENTICATION
   ============================================= */

export async function reauthenticate() {
    const { error } =
        await supabase.auth.reauthenticate();

    if (error) {
        throw error;
    }

    return true;
}


/* =============================================
   AUTHENTICATION STATE LISTENER
   ============================================= */

export function onAuthStateChange(callback) {
    if (typeof callback !== 'function') {
        throw new TypeError('INVALID_AUTH_CALLBACK');
    }

    const { data } =
        supabase.auth.onAuthStateChange(
            (event, session) => {
                callback(event, session);
            }
        );

    return () => {
        data.subscription.unsubscribe();
    };
}
