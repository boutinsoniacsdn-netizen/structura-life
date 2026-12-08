/* =============================================
   STRUCTURA LIFE
   018 - Profile Service
   ============================================= */

import { supabase } from '../config/supabase.js';

import {
    requireAuthentication
} from '../core/session.js';


/* =============================================
   PROFILE CONFIGURATION
   ============================================= */

const PROFILE_FIELDS = [
    'id',
    'first_name',
    'last_name',
    'username',
    'avatar_url',
    'bio',
    'created_at',
    'updated_at'
].join(',');

const EDITABLE_FIELDS = Object.freeze([
    'first_name',
    'last_name',
    'username',
    'avatar_url',
    'bio'
]);


/* =============================================
   GET CURRENT USER PROFILE
   ============================================= */

export async function getProfile() {
    const user = requireAuthentication();

    const { data, error } = await supabase
        .from('profiles')
        .select(PROFILE_FIELDS)
        .eq('id', user.id)
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   VALIDATE PROFILE UPDATES
   ============================================= */

function prepareProfileUpdates(updates) {
    if (
        !updates ||
        typeof updates !== 'object' ||
        Array.isArray(updates)
    ) {
        throw new TypeError(
            'INVALID_PROFILE_UPDATES'
        );
    }

    const payload = {};

    for (const [field, value] of Object.entries(updates)) {
        if (!EDITABLE_FIELDS.includes(field)) {
            throw new Error(
                `PROFILE_FIELD_NOT_EDITABLE: ${field}`
            );
        }

        if (value !== null && typeof value !== 'string') {
            throw new TypeError(
                `INVALID_PROFILE_FIELD: ${field}`
            );
        }

        payload[field] =
            typeof value === 'string'
                ? value.trim()
                : null;
    }

    if (Object.keys(payload).length === 0) {
        throw new Error('EMPTY_PROFILE_UPDATE');
    }

    return payload;
}


/* =============================================
   UPDATE CURRENT USER PROFILE
   ============================================= */

export async function updateProfile(updates) {
    const user = requireAuthentication();

    const payload =
        prepareProfileUpdates(updates);

    const { data, error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', user.id)
        .select(PROFILE_FIELDS)
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   GET PROFILE DISPLAY NAME
   ============================================= */

export function getProfileDisplayName(profile) {
    if (!profile) {
        return '';
    }

    const fullName = [
        profile.first_name,
        profile.last_name
    ]
        .filter(Boolean)
        .join(' ')
        .trim();

    return fullName ||
        profile.username ||
        '';
}


/* =============================================
   GET PROFILE INITIALS
   ============================================= */

export function getProfileInitials(profile) {
    if (!profile) {
        return '?';
    }

    const initials = [
        profile.first_name,
        profile.last_name
    ]
        .filter(Boolean)
        .map(name => Array.from(name.trim())[0] ?? '')
        .join('')
        .toUpperCase();

    if (initials) {
        return initials;
    }

    return profile.username
        ? Array.from(profile.username)
            .slice(0, 2)
            .join('')
            .toUpperCase()
        : '?';
}
