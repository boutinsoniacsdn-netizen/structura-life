/* =============================================
   STRUCTURA LIFE
   021 - User Context Engine
   ============================================= */

import {
    getSessionState,
    subscribeToSession,
    requireAuthentication
} from './session.js';

import {
    getProfile,
    updateProfile
} from '../services/profile.service.js';

import {
    getPreferences,
    updatePreferences
} from '../services/preferences.service.js';

import {
    getWorkspaces,
    getPersonalWorkspace,
    getWorkspaceMemberships,
    updateWorkspace
} from '../services/workspace.service.js';


/* =============================================
   USER CONTEXT STATE
   ============================================= */

let currentUserId = null;

let profile = null;
let preferences = null;

let personalWorkspace = null;
let activeWorkspace = null;

let workspaces = [];
let memberships = [];

let loading = false;
let initialized = false;
let contextError = null;

let initializationPromise = null;
let unsubscribeSession = null;

let contextVersion = 0;

const listeners = new Set();


/* =============================================
   CONTEXT SNAPSHOT
   ============================================= */

export function getUserContext() {
    return Object.freeze({
        userId: currentUserId,

        profile: profile
            ? { ...profile }
            : null,

        preferences: preferences
            ? { ...preferences }
            : null,

        personalWorkspace: personalWorkspace
            ? { ...personalWorkspace }
            : null,

        activeWorkspace: activeWorkspace
            ? { ...activeWorkspace }
            : null,

        workspaces: workspaces.map(
            workspace => ({ ...workspace })
        ),

        memberships: memberships.map(
            membership => ({ ...membership })
        ),

        loading,
        initialized,
        error: contextError
    });
}


/* =============================================
   NOTIFY CONTEXT SUBSCRIBERS
   ============================================= */

function notifyListeners(event) {
    const context = getUserContext();

    listeners.forEach(listener => {
        try {
            listener(context, event);

        } catch (error) {
            console.error(
                '[Structura Life] User context listener error:',
                error
            );
        }
    });
}


/* =============================================
   CLEAR USER CONTEXT
   ============================================= */

export function clearUserContext() {
    contextVersion += 1;

    currentUserId = null;

    profile = null;
    preferences = null;

    personalWorkspace = null;
    activeWorkspace = null;

    workspaces = [];
    memberships = [];

    loading = false;
    initialized = false;
    contextError = null;

    initializationPromise = null;

    notifyListeners('CONTEXT_CLEARED');
}


/* =============================================
   CONTEXT VALIDITY
   ============================================= */

function isCurrentContext(userId, version) {
    const session = getSessionState();

    return (
        currentUserId === userId &&
        contextVersion === version &&
        session.user?.id === userId &&
        !session.recoveryMode
    );
}


/* =============================================
   LOAD USER CONTEXT
   ============================================= */

export function loadUserContext(
    { force = false } = {}
) {
    const user = requireAuthentication();

    if (getSessionState().recoveryMode) {
        return Promise.reject(
            new Error('PASSWORD_RECOVERY_ACTIVE')
        );
    }

    if (currentUserId !== user.id) {
        clearUserContext();
        currentUserId = user.id;
    }

    if (initializationPromise) {
        return initializationPromise;
    }

    if (initialized && !force) {
        return Promise.resolve(
            getUserContext()
        );
    }

    const userId = user.id;
    const version = ++contextVersion;

    loading = true;
    contextError = null;

    initializationPromise = (async () => {
        try {
            const [
                loadedProfile,
                loadedPreferences,
                loadedPersonalWorkspace,
                loadedWorkspaces,
                loadedMemberships
            ] = await Promise.all([
                getProfile(),
                getPreferences(),
                getPersonalWorkspace(),
                getWorkspaces(),
                getWorkspaceMemberships()
            ]);

            if (!isCurrentContext(userId, version)) {
                return null;
            }

            const previousWorkspaceId =
                activeWorkspace?.id;

            profile = loadedProfile;

            preferences = loadedPreferences;

            personalWorkspace =
                loadedPersonalWorkspace;

            workspaces = loadedWorkspaces;

            memberships = loadedMemberships;

            activeWorkspace =
                workspaces.find(
                    workspace =>
                        workspace.id === previousWorkspaceId
                ) ?? personalWorkspace;

            initialized = true;
            loading = false;

            notifyListeners('CONTEXT_LOADED');

            return getUserContext();

        } catch (error) {
            if (!isCurrentContext(userId, version)) {
                return null;
            }

            loading = false;
            initialized = false;

            contextError =
                error?.message ?? 'CONTEXT_LOAD_FAILED';

            notifyListeners('CONTEXT_ERROR');

            throw error;

        } finally {
            if (contextVersion === version) {
                initializationPromise = null;
            }
        }
    })();

    notifyListeners('CONTEXT_LOADING');

    return initializationPromise;
}


/* =============================================
   REFRESH USER CONTEXT
   ============================================= */

export function refreshUserContext() {
    return loadUserContext({
        force: true
    });
}


/* =============================================
   CONTEXT AUTHENTICATION GUARD
   ============================================= */

function requireUserContext() {
    const user = requireAuthentication();

    if (
        !initialized ||
        loading ||
        currentUserId !== user.id ||
        getSessionState().recoveryMode
    ) {
        throw new Error(
            'USER_CONTEXT_NOT_READY'
        );
    }

    return user;
}


/* =============================================
   UPDATE PROFILE CONTEXT
   ============================================= */

export async function updateUserProfile(updates) {
    const user = requireUserContext();
    const version = contextVersion;

    const updatedProfile =
        await updateProfile(updates);

    if (!isCurrentContext(user.id, version)) {
        return null;
    }

    profile = updatedProfile;

    notifyListeners('PROFILE_UPDATED');

    return { ...profile };
}


/* =============================================
   UPDATE PREFERENCES CONTEXT
   ============================================= */

export async function updateUserPreferences(updates) {
    const user = requireUserContext();
    const version = contextVersion;

    const updatedPreferences =
        await updatePreferences(updates);

    if (!isCurrentContext(user.id, version)) {
        return null;
    }

    preferences = updatedPreferences;

    notifyListeners('PREFERENCES_UPDATED');

    return { ...preferences };
}


/* =============================================
   ACTIVE WORKSPACE
   ============================================= */

export function getActiveWorkspace() {
    return activeWorkspace
        ? { ...activeWorkspace }
        : null;
}

export function getActiveWorkspaceId() {
    return activeWorkspace?.id ?? null;
}

export function setActiveWorkspace(workspaceId) {
    requireUserContext();

    const workspace = workspaces.find(
        item => item.id === workspaceId
    );

    if (!workspace) {
        throw new Error(
            'WORKSPACE_NOT_AVAILABLE'
        );
    }

    activeWorkspace = workspace;

    notifyListeners('WORKSPACE_CHANGED');

    return { ...activeWorkspace };
}


/* =============================================
   UPDATE ACTIVE WORKSPACE
   ============================================= */

export async function updateActiveWorkspace(updates) {
    const user = requireUserContext();
    const version = contextVersion;

    if (!activeWorkspace) {
        throw new Error(
            'NO_ACTIVE_WORKSPACE'
        );
    }

    const workspaceId = activeWorkspace.id;

    const updatedWorkspace =
        await updateWorkspace(
            workspaceId,
            updates
        );

    if (!isCurrentContext(user.id, version)) {
        return null;
    }

    workspaces = workspaces.map(
        workspace =>
            workspace.id === workspaceId
                ? updatedWorkspace
                : workspace
    );

    if (activeWorkspace?.id === workspaceId) {
        activeWorkspace = updatedWorkspace;
    }

    if (personalWorkspace?.id === workspaceId) {
        personalWorkspace = updatedWorkspace;
    }

    notifyListeners('WORKSPACE_UPDATED');

    return { ...updatedWorkspace };
}


/* =============================================
   ACTIVE WORKSPACE ROLE
   ============================================= */

export function getActiveWorkspaceRole() {
    if (!activeWorkspace) {
        return null;
    }

    const membership = memberships.find(
        item =>
            item.workspace_id === activeWorkspace.id &&
            item.user_id === currentUserId
    );

    return membership?.role ?? null;
}


/* =============================================
   CONTEXT SUBSCRIPTION
   ============================================= */

export function subscribeToUserContext(listener) {
    if (typeof listener !== 'function') {
        throw new TypeError(
            'INVALID_CONTEXT_LISTENER'
        );
    }

    listeners.add(listener);

    try {
        listener(
            getUserContext(),
            'SUBSCRIBED'
        );

    } catch (error) {
        console.error(
            '[Structura Life] User context listener error:',
            error
        );
    }

    return () => {
        listeners.delete(listener);
    };
}


/* =============================================
   SESSION CHANGE HANDLER
   ============================================= */

function handleSessionChange(state) {
    if (
        !state.initialized ||
        state.loading
    ) {
        return;
    }

    if (
        !state.authenticated ||
        state.recoveryMode
    ) {
        clearUserContext();
        return;
    }

    if (
        currentUserId === state.user.id &&
        (initialized || loading)
    ) {
        return;
    }

    loadUserContext().catch(error => {
        console.error(
            '[Structura Life] User context loading failed:',
            error
        );
    });
}


/* =============================================
   INITIALIZE USER CONTEXT ENGINE
   ============================================= */

export function initializeUserContext() {
    if (unsubscribeSession) {
        return getUserContext();
    }

    unsubscribeSession = subscribeToSession(
        handleSessionChange
    );

    return getUserContext();
}


/* =============================================
   DESTROY USER CONTEXT ENGINE
   ============================================= */

export function destroyUserContext() {
    if (unsubscribeSession) {
        unsubscribeSession();
        unsubscribeSession = null;
    }

    clearUserContext();

    listeners.clear();
}
