/* =============================================
   STRUCTURA LIFE
   019 - User Preferences Service
   ============================================= */

import { supabase } from '../config/supabase.js';

import {
    requireAuthentication
} from '../core/session.js';


/* =============================================
   PREFERENCES CONFIGURATION
   ============================================= */

const PREFERENCE_FIELDS = [
    'user_id',
    'language',
    'timezone',
    'theme',
    'week_starts_on',
    'time_format',
    'date_format',
    'currency',
    'email_notifications',
    'app_notifications',
    'created_at',
    'updated_at'
].join(',');

const EDITABLE_FIELDS = Object.freeze([
    'language',
    'timezone',
    'theme',
    'week_starts_on',
    'time_format',
    'date_format',
    'currency',
    'email_notifications',
    'app_notifications'
]);


/* =============================================
   DEFAULT PREFERENCES
   ============================================= */

export const DEFAULT_PREFERENCES = Object.freeze({
    language: 'fr',
    timezone: 'America/Toronto',
    theme: 'system',
    week_starts_on: 1,
    time_format: '24h',
    date_format: 'YYYY-MM-DD',
    currency: 'CAD',
    email_notifications: true,
    app_notifications: true
});


/* =============================================
   GET USER PREFERENCES
   ============================================= */

export async function getPreferences() {
    const user = requireAuthentication();

    const { data, error } = await supabase
        .from('user_preferences')
        .select(PREFERENCE_FIELDS)
        .eq('user_id', user.id)
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   TIMEZONE VALIDATION
   ============================================= */

function isValidTimezone(timezone) {
    if (typeof timezone !== 'string') {
        return false;
    }

    try {
        new Intl.DateTimeFormat('en-CA', {
            timeZone: timezone
        });

        return true;

    } catch {
        return false;
    }
}


/* =============================================
   CURRENCY VALIDATION
   ============================================= */

function isValidCurrency(currency) {
    if (
        typeof currency !== 'string' ||
        !/^[A-Z]{3}$/.test(currency)
    ) {
        return false;
    }

    if (typeof Intl.supportedValuesOf === 'function') {
        return Intl.supportedValuesOf('currency')
            .includes(currency);
    }

    return true;
}


/* =============================================
   PREFERENCE VALIDATION
   ============================================= */

function validatePreference(field, value) {
    switch (field) {

        case 'language':
            return ['fr', 'en'].includes(value);

        case 'theme':
            return [
                'light',
                'dark',
                'system'
            ].includes(value);

        case 'timezone':
            return isValidTimezone(value);

        case 'week_starts_on':
            return Number.isInteger(value) &&
                value >= 0 &&
                value <= 6;

        case 'time_format':
            return [
                '12h',
                '24h'
            ].includes(value);

        case 'date_format':
            return [
                'YYYY-MM-DD',
                'DD/MM/YYYY',
                'MM/DD/YYYY'
            ].includes(value);

        case 'currency':
            return isValidCurrency(value);

        case 'email_notifications':
        case 'app_notifications':
            return typeof value === 'boolean';

        default:
            return false;
    }
}


/* =============================================
   PREPARE PREFERENCE UPDATES
   ============================================= */

function preparePreferenceUpdates(updates) {
    if (
        !updates ||
        typeof updates !== 'object' ||
        Array.isArray(updates)
    ) {
        throw new TypeError(
            'INVALID_PREFERENCE_UPDATES'
        );
    }

    const payload = {};

    for (const [field, value] of Object.entries(updates)) {

        if (!EDITABLE_FIELDS.includes(field)) {
            throw new Error(
                `PREFERENCE_FIELD_NOT_EDITABLE: ${field}`
            );
        }

        if (!validatePreference(field, value)) {
            throw new Error(
                `INVALID_PREFERENCE_VALUE: ${field}`
            );
        }

        payload[field] = value;
    }

    if (Object.keys(payload).length === 0) {
        throw new Error(
            'EMPTY_PREFERENCE_UPDATE'
        );
    }

    return payload;
}


/* =============================================
   UPDATE USER PREFERENCES
   ============================================= */

export async function updatePreferences(updates) {
    const user = requireAuthentication();

    const payload =
        preparePreferenceUpdates(updates);

    const { data, error } = await supabase
        .from('user_preferences')
        .update(payload)
        .eq('user_id', user.id)
        .select(PREFERENCE_FIELDS)
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   UPDATE INDIVIDUAL PREFERENCE
   ============================================= */

export async function updatePreference(
    field,
    value
) {
    return updatePreferences({
        [field]: value
    });
}


/* =============================================
   RESET USER PREFERENCES
   ============================================= */

export async function resetPreferences() {
    return updatePreferences({
        ...DEFAULT_PREFERENCES
    });
}


/* =============================================
   GET DEFAULT PREFERENCES
   ============================================= */

export function getDefaultPreferences() {
    return {
        ...DEFAULT_PREFERENCES
    };
}
