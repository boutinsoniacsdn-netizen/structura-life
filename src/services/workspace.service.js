/* =============================================
   STRUCTURA LIFE
   020 - Workspace Service
   ============================================= */

import { supabase } from '../config/supabase.js';

import {
    requireAuthentication
} from '../core/session.js';


/* =============================================
   WORKSPACE CONFIGURATION
   ============================================= */

const WORKSPACE_FIELDS = [
    'id',
    'owner_id',
    'name',
    'description',
    'workspace_type',
    'icon',
    'color',
    'created_at',
    'updated_at'
].join(',');

const EDITABLE_FIELDS = Object.freeze([
    'name',
    'description',
    'icon',
    'color'
]);

export const WORKSPACE_TYPES = Object.freeze([
    'personal',
    'family',
    'professional',
    'shared'
]);

export const WORKSPACE_ROLES = Object.freeze([
    'owner',
    'admin',
    'editor',
    'viewer'
]);


/* =============================================
   WORKSPACE VALIDATION
   ============================================= */

function validateWorkspaceId(workspaceId) {
    if (
        typeof workspaceId !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
            .test(workspaceId)
    ) {
        throw new Error(
            'INVALID_WORKSPACE_ID'
        );
    }
}


/* =============================================
   GET USER WORKSPACES
   ============================================= */

export async function getWorkspaces() {
    const user = requireAuthentication();

    const { data, error } = await supabase
        .from('workspaces')
        .select(WORKSPACE_FIELDS)
        .eq('owner_id', user.id)
        .order('created_at', {
            ascending: true
        });

    if (error) {
        throw error;
    }

    return data ?? [];
}


/* =============================================
   GET PERSONAL WORKSPACE
   ============================================= */

export async function getPersonalWorkspace() {
    const user = requireAuthentication();

    const { data, error } = await supabase
        .from('workspaces')
        .select(WORKSPACE_FIELDS)
        .eq('owner_id', user.id)
        .eq('workspace_type', 'personal')
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   GET SPECIFIC WORKSPACE
   ============================================= */

export async function getWorkspace(workspaceId) {
    const user = requireAuthentication();

    validateWorkspaceId(workspaceId);

    const { data, error } = await supabase
        .from('workspaces')
        .select(WORKSPACE_FIELDS)
        .eq('id', workspaceId)
        .eq('owner_id', user.id)
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   VALIDATE WORKSPACE UPDATES
   ============================================= */

function prepareWorkspaceUpdates(updates) {
    if (
        !updates ||
        typeof updates !== 'object' ||
        Array.isArray(updates)
    ) {
        throw new TypeError(
            'INVALID_WORKSPACE_UPDATES'
        );
    }

    const payload = {};

    for (
        const [field, value]
        of Object.entries(updates)
    ) {
        if (!EDITABLE_FIELDS.includes(field)) {
            throw new Error(
                `WORKSPACE_FIELD_NOT_EDITABLE: ${field}`
            );
        }

        switch (field) {

            case 'name': {
                if (
                    typeof value !== 'string' ||
                    !value.trim()
                ) {
                    throw new Error(
                        'INVALID_WORKSPACE_NAME'
                    );
                }

                payload.name = value.trim();
                break;
            }

            case 'description': {
                if (
                    value !== null &&
                    typeof value !== 'string'
                ) {
                    throw new Error(
                        'INVALID_WORKSPACE_DESCRIPTION'
                    );
                }

                payload.description =
                    value === null
                        ? null
                        : value.trim();

                break;
            }

            case 'icon': {
                if (
                    typeof value !== 'string' ||
                    !value.trim()
                ) {
                    throw new Error(
                        'INVALID_WORKSPACE_ICON'
                    );
                }

                payload.icon = value.trim();
                break;
            }

            case 'color': {
                if (
                    typeof value !== 'string' ||
                    !/^#[0-9A-Fa-f]{6}$/.test(value)
                ) {
                    throw new Error(
                        'INVALID_WORKSPACE_COLOR'
                    );
                }

                payload.color = value.toUpperCase();
                break;
            }
        }
    }

    if (Object.keys(payload).length === 0) {
        throw new Error(
            'EMPTY_WORKSPACE_UPDATE'
        );
    }

    return payload;
}


/* =============================================
   UPDATE WORKSPACE
   ============================================= */

export async function updateWorkspace(
    workspaceId,
    updates
) {
    const user = requireAuthentication();

    validateWorkspaceId(workspaceId);

    const payload =
        prepareWorkspaceUpdates(updates);

    const { data, error } = await supabase
        .from('workspaces')
        .update(payload)
        .eq('id', workspaceId)
        .eq('owner_id', user.id)
        .select(WORKSPACE_FIELDS)
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   GET USER WORKSPACE MEMBERSHIPS
   ============================================= */

export async function getWorkspaceMemberships() {
    const user = requireAuthentication();

    const { data, error } = await supabase
        .from('workspace_members')
        .select(`
            workspace_id,
            user_id,
            role,
            joined_at
        `)
        .eq('user_id', user.id)
        .order('joined_at', {
            ascending: true
        });

    if (error) {
        throw error;
    }

    return data ?? [];
}


/* =============================================
   GET USER ROLE IN WORKSPACE
   ============================================= */

export async function getWorkspaceRole(
    workspaceId
) {
    const user = requireAuthentication();

    validateWorkspaceId(workspaceId);

    const { data, error } = await supabase
        .from('workspace_members')
        .select('role')
        .eq('workspace_id', workspaceId)
        .eq('user_id', user.id)
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data?.role ?? null;
}


/* =============================================
   WORKSPACE OWNERSHIP
   ============================================= */

export function isWorkspaceOwner(workspace) {
    const user = requireAuthentication();

    return workspace?.owner_id === user.id;
}


/* =============================================
   WORKSPACE TYPE VALIDATION
   ============================================= */

export function isSupportedWorkspaceType(type) {
    return WORKSPACE_TYPES.includes(type);
}


/* =============================================
   WORKSPACE ROLE VALIDATION
   ============================================= */

export function isSupportedWorkspaceRole(role) {
    return WORKSPACE_ROLES.includes(role);
}
