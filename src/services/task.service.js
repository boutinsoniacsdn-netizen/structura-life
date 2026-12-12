/* =============================================
   STRUCTURA LIFE
   052.12.2 - Task Service
   ============================================= */

import { supabase } from '../config/supabase.js';

import {
    requireAuthentication
} from '../core/session.js';

import {
    getWorkspace
} from './workspace.service.js';


/* =============================================
   TASK CONFIGURATION
   ============================================= */

const TASK_FIELDS = [
    'id',
    'workspace_id',
    'parent_task_id',
    'category_id',
    'created_by',
    'title',
    'description',
    'instructions',
    'notes',
    'color',
    'icon',
    'status',
    'priority',
    'scheduling_mode',
    'estimated_minutes',
    'active_minutes',
    'passive_minutes',
    'actual_minutes',
    'physical_effort',
    'mental_effort',
    'earliest_start_at',
    'due_at',
    'is_locked',
    'is_archived',
    'is_favorite',
    'sort_order',
    'completed_at',
    'created_at',
    'updated_at'
].join(',');


export const TASK_STATUSES = Object.freeze([
    'pending',
    'scheduled',
    'in_progress',
    'completed',
    'cancelled',
    'postponed',
    'missed'
]);


export const TASK_PRIORITIES = Object.freeze([
    'low',
    'normal',
    'high',
    'urgent',
    'essential'
]);


export const TASK_SCHEDULING_MODES = Object.freeze([
    'manual',
    'automatic',
    'adaptive'
]);


export const TASK_EFFORT_LEVELS = Object.freeze([
    0,
    1,
    2,
    3,
    4,
    5
]);


/* =============================================
   AUTHORIZED FIELDS
   ============================================= */

const INSERT_FIELDS = Object.freeze([
    'parent_task_id',
    'category_id',
    'title',
    'description',
    'instructions',
    'notes',
    'color',
    'icon',
    'status',
    'priority',
    'scheduling_mode',
    'estimated_minutes',
    'active_minutes',
    'passive_minutes',
    'actual_minutes',
    'physical_effort',
    'mental_effort',
    'earliest_start_at',
    'due_at',
    'is_locked',
    'is_favorite',
    'sort_order'
]);


const UPDATE_FIELDS = Object.freeze([
    ...INSERT_FIELDS,
    'is_archived'
]);


/* =============================================
   VALIDATION UTILITIES
   ============================================= */

function validateId(
    value,
    errorCode = 'INVALID_TASK_ID'
) {
    if (
        typeof value !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
            .test(value)
    ) {
        throw new Error(errorCode);
    }

    return value;
}


function validateNullableId(
    value,
    errorCode
) {
    if (value === null) {
        return null;
    }

    return validateId(
        value,
        errorCode
    );
}


function validateText(
    value,
    maxLength,
    errorCode,
    required = false
) {
    if (typeof value !== 'string') {
        throw new Error(errorCode);
    }

    const normalized = value.trim();

    if (
        (required && !normalized) ||
        [...normalized].length > maxLength
    ) {
        throw new Error(errorCode);
    }

    return normalized;
}


function validateInteger(
    value,
    errorCode,
    min = 0,
    max = 2147483647
) {
    if (
        !Number.isInteger(value) ||
        value < min ||
        value > max
    ) {
        throw new Error(errorCode);
    }

    return value;
}


function validateBoolean(
    value,
    errorCode
) {
    if (typeof value !== 'boolean') {
        throw new Error(errorCode);
    }

    return value;
}


function validateOption(
    value,
    options,
    errorCode
) {
    if (!options.includes(value)) {
        throw new Error(errorCode);
    }

    return value;
}


function validateColor(value) {
    if (value === null) {
        return null;
    }

    if (
        typeof value !== 'string' ||
        !/^#[0-9A-Fa-f]{6}$/.test(value)
    ) {
        throw new Error(
            'INVALID_TASK_COLOR'
        );
    }

    return value.toUpperCase();
}


function validateTimestamp(
    value,
    errorCode
) {
    if (value === null) {
        return null;
    }

    if (
        typeof value !== 'string' &&
        !(value instanceof Date)
    ) {
        throw new Error(errorCode);
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        throw new Error(errorCode);
    }

    return date.toISOString();
}


function validateObject(
    value,
    errorCode
) {
    if (
        !value ||
        typeof value !== 'object' ||
        Array.isArray(value)
    ) {
        throw new Error(errorCode);
    }
}


/* =============================================
   TASK PAYLOAD PREPARATION
   ============================================= */

function prepareTaskPayload(
    values,
    mode = 'update'
) {
    validateObject(
        values,
        'INVALID_TASK_DATA'
    );

    const allowedFields =
        mode === 'insert'
            ? INSERT_FIELDS
            : UPDATE_FIELDS;

    const payload = {};

    for (
        const [field, value]
        of Object.entries(values)
    ) {
        if (!allowedFields.includes(field)) {
            throw new Error(
                `TASK_FIELD_NOT_EDITABLE: ${field}`
            );
        }

        switch (field) {

            case 'parent_task_id':

                payload[field] =
                    validateNullableId(
                        value,
                        'INVALID_PARENT_TASK_ID'
                    );

                break;


            case 'category_id':

                payload[field] =
                    validateNullableId(
                        value,
                        'INVALID_TASK_CATEGORY_ID'
                    );

                break;


            case 'title':

                payload[field] =
                    validateText(
                        value,
                        250,
                        'INVALID_TASK_TITLE',
                        true
                    );

                break;


            case 'description':

                payload[field] =
                    validateText(
                        value,
                        20000,
                        'INVALID_TASK_DESCRIPTION'
                    );

                break;


            case 'instructions':

                payload[field] =
                    validateText(
                        value,
                        50000,
                        'INVALID_TASK_INSTRUCTIONS'
                    );

                break;


            case 'notes':

                payload[field] =
                    validateText(
                        value,
                        20000,
                        'INVALID_TASK_NOTES'
                    );

                break;


            case 'color':

                payload[field] =
                    validateColor(value);

                break;


            case 'icon':

                if (
                    typeof value !== 'string' ||
                    !value.trim()
                ) {
                    throw new Error(
                        'INVALID_TASK_ICON'
                    );
                }

                payload[field] =
                    value.trim();

                break;


            case 'status':

                payload[field] =
                    validateOption(
                        value,
                        TASK_STATUSES,
                        'INVALID_TASK_STATUS'
                    );

                break;


            case 'priority':

                payload[field] =
                    validateOption(
                        value,
                        TASK_PRIORITIES,
                        'INVALID_TASK_PRIORITY'
                    );

                break;


            case 'scheduling_mode':

                payload[field] =
                    validateOption(
                        value,
                        TASK_SCHEDULING_MODES,
                        'INVALID_TASK_SCHEDULING_MODE'
                    );

                break;


            case 'estimated_minutes':
            case 'active_minutes':
            case 'passive_minutes':
            case 'sort_order':

                payload[field] =
                    validateInteger(
                        value,
                        `INVALID_TASK_${field.toUpperCase()}`
                    );

                break;


            case 'actual_minutes':

                payload[field] =
                    value === null
                        ? null
                        : validateInteger(
                            value,
                            'INVALID_TASK_ACTUAL_MINUTES'
                        );

                break;


            case 'physical_effort':
            case 'mental_effort':

                payload[field] =
                    validateInteger(
                        value,
                        `INVALID_TASK_${field.toUpperCase()}`,
                        0,
                        5
                    );

                break;


            case 'earliest_start_at':
            case 'due_at':

                payload[field] =
                    validateTimestamp(
                        value,
                        `INVALID_TASK_${field.toUpperCase()}`
                    );

                break;


            case 'is_locked':
            case 'is_archived':
            case 'is_favorite':

                payload[field] =
                    validateBoolean(
                        value,
                        `INVALID_TASK_${field.toUpperCase()}`
                    );

                break;
        }
    }

    if (
        mode === 'insert' &&
        !payload.title
    ) {
        throw new Error(
            'TASK_TITLE_REQUIRED'
        );
    }

    if (
        mode === 'update' &&
        Object.keys(payload).length === 0
    ) {
        throw new Error(
            'EMPTY_TASK_UPDATE'
        );
    }

    if (
        payload.earliest_start_at &&
        payload.due_at &&
        new Date(payload.due_at) <
        new Date(payload.earliest_start_at)
    ) {
        throw new Error(
            'INVALID_TASK_DATE_RANGE'
        );
    }

    return payload;
}


/* =============================================
   WORKSPACE ACCESS
   ============================================= */

async function verifyWorkspaceAccess(
    workspaceId
) {
    requireAuthentication();

    validateId(
        workspaceId,
        'INVALID_WORKSPACE_ID'
    );

    return getWorkspace(workspaceId);
}


/* =============================================
   GET TASKS
   ============================================= */

export async function getTasks(
    workspaceId,
    options = {}
) {
    await verifyWorkspaceAccess(
        workspaceId
    );

    validateObject(
        options,
        'INVALID_TASK_FILTERS'
    );

    const {
        includeArchived = false,
        archivedOnly = false,
        favoritesOnly = false,
        rootOnly = false,
        parentTaskId,
        categoryId,
        status,
        priority,
        schedulingMode,
        locked,
        limit = 100,
        offset = 0
    } = options;

    validateBoolean(
        includeArchived,
        'INVALID_INCLUDE_ARCHIVED'
    );

    validateBoolean(
        archivedOnly,
        'INVALID_ARCHIVED_FILTER'
    );

    validateBoolean(
        favoritesOnly,
        'INVALID_FAVORITES_FILTER'
    );

    validateBoolean(
        rootOnly,
        'INVALID_ROOT_FILTER'
    );

    validateInteger(
        limit,
        'INVALID_TASK_LIMIT',
        1,
        1000
    );

    validateInteger(
        offset,
        'INVALID_TASK_OFFSET'
    );

    let query = supabase
        .from('tasks')
        .select(TASK_FIELDS)
        .eq('workspace_id', workspaceId);

    if (archivedOnly) {

        query = query.eq(
            'is_archived',
            true
        );

    } else if (!includeArchived) {

        query = query.eq(
            'is_archived',
            false
        );
    }

    if (favoritesOnly) {

        query = query.eq(
            'is_favorite',
            true
        );
    }

    if (rootOnly) {

        query = query.is(
            'parent_task_id',
            null
        );
    }

    if (parentTaskId !== undefined) {

        if (parentTaskId === null) {

            query = query.is(
                'parent_task_id',
                null
            );

        } else {

            validateId(
                parentTaskId,
                'INVALID_PARENT_TASK_ID'
            );

            query = query.eq(
                'parent_task_id',
                parentTaskId
            );
        }
    }

    if (categoryId !== undefined) {

        if (categoryId === null) {

            query = query.is(
                'category_id',
                null
            );

        } else {

            validateId(
                categoryId,
                'INVALID_TASK_CATEGORY_ID'
            );

            query = query.eq(
                'category_id',
                categoryId
            );
        }
    }

    if (status !== undefined) {

        const statuses =
            Array.isArray(status)
                ? status
                : [status];

        if (statuses.length === 0) {
            return [];
        }

        for (const item of statuses) {

            validateOption(
                item,
                TASK_STATUSES,
                'INVALID_TASK_STATUS'
            );
        }

        query = query.in(
            'status',
            statuses
        );
    }

    if (priority !== undefined) {

        validateOption(
            priority,
            TASK_PRIORITIES,
            'INVALID_TASK_PRIORITY'
        );

        query = query.eq(
            'priority',
            priority
        );
    }

    if (schedulingMode !== undefined) {

        validateOption(
            schedulingMode,
            TASK_SCHEDULING_MODES,
            'INVALID_TASK_SCHEDULING_MODE'
        );

        query = query.eq(
            'scheduling_mode',
            schedulingMode
        );
    }

    if (locked !== undefined) {

        validateBoolean(
            locked,
            'INVALID_TASK_LOCKED_FILTER'
        );

        query = query.eq(
            'is_locked',
            locked
        );
    }

    const { data, error } = await query
        .order('sort_order', {
            ascending: true
        })
        .order('created_at', {
            ascending: true
        })
        .order('id', {
            ascending: true
        })
        .range(
            offset,
            offset + limit - 1
        );

    if (error) {
        throw error;
    }

    return data ?? [];
}


/* =============================================
   GET SPECIFIC TASK
   ============================================= */

export async function getTask(
    workspaceId,
    taskId
) {
    await verifyWorkspaceAccess(
        workspaceId
    );

    validateId(taskId);

    const { data, error } = await supabase
        .from('tasks')
        .select(TASK_FIELDS)
        .eq('workspace_id', workspaceId)
        .eq('id', taskId)
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   GET ROOT TASKS
   ============================================= */

export async function getRootTasks(
    workspaceId,
    options = {}
) {
    return getTasks(
        workspaceId,
        {
            ...options,
            rootOnly: true
        }
    );
}


/* =============================================
   GET SUBTASKS
   ============================================= */

export async function getSubtasks(
    workspaceId,
    parentTaskId,
    options = {}
) {
    validateId(
        parentTaskId,
        'INVALID_PARENT_TASK_ID'
    );

    return getTasks(
        workspaceId,
        {
            ...options,
            rootOnly: false,
            parentTaskId
        }
    );
}


/* =============================================
   GET FAVORITE TASKS
   ============================================= */

export async function getFavoriteTasks(
    workspaceId,
    options = {}
) {
    return getTasks(
        workspaceId,
        {
            ...options,
            favoritesOnly: true
        }
    );
}


/* =============================================
   GET ARCHIVED TASKS
   ============================================= */

export async function getArchivedTasks(
    workspaceId,
    options = {}
) {
    return getTasks(
        workspaceId,
        {
            ...options,
            archivedOnly: true
        }
    );
}


/* =============================================
   GET COMPLETED TASKS
   ============================================= */

export async function getCompletedTasks(
    workspaceId,
    options = {}
) {
    return getTasks(
        workspaceId,
        {
            ...options,
            status: 'completed'
        }
    );
}


/* =============================================
   GET ACTIVE TASKS
   ============================================= */

export async function getActiveTasks(
    workspaceId,
    options = {}
) {
    return getTasks(
        workspaceId,
        {
            ...options,
            status: [
                'pending',
                'scheduled',
                'in_progress',
                'postponed'
            ]
        }
    );
}


/* =============================================
   CREATE TASK
   ============================================= */

export async function createTask(
    workspaceId,
    values
) {
    await verifyWorkspaceAccess(
        workspaceId
    );

    const payload =
        prepareTaskPayload(
            values,
            'insert'
        );

    const { data, error } = await supabase
        .from('tasks')
        .insert({
            ...payload,
            workspace_id: workspaceId
        })
        .select(TASK_FIELDS)
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   CREATE SUBTASK
   ============================================= */

export async function createSubtask(
    workspaceId,
    parentTaskId,
    values
) {
    validateId(
        parentTaskId,
        'INVALID_PARENT_TASK_ID'
    );

    validateObject(
        values,
        'INVALID_TASK_DATA'
    );

    return createTask(
        workspaceId,
        {
            ...values,
            parent_task_id: parentTaskId
        }
    );
}


/* =============================================
   UPDATE TASK
   ============================================= */

export async function updateTask(
    workspaceId,
    taskId,
    updates
) {
    await verifyWorkspaceAccess(
        workspaceId
    );

    validateId(taskId);

    const payload =
        prepareTaskPayload(
            updates,
            'update'
        );

    if (
        payload.parent_task_id &&
        payload.parent_task_id.toLowerCase() ===
        taskId.toLowerCase()
    ) {
        throw new Error(
            'TASK_CANNOT_BE_ITS_OWN_PARENT'
        );
    }

    const { data, error } = await supabase
        .from('tasks')
        .update(payload)
        .eq('workspace_id', workspaceId)
        .eq('id', taskId)
        .select(TASK_FIELDS)
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   DELETE TASK
   ============================================= */

export async function deleteTask(
    workspaceId,
    taskId
) {
    await verifyWorkspaceAccess(
        workspaceId
    );

    validateId(taskId);

    const { data, error } = await supabase
        .from('tasks')
        .delete()
        .eq('workspace_id', workspaceId)
        .eq('id', taskId)
        .select('id')
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   UPDATE TASK STATUS
   ============================================= */

export async function updateTaskStatus(
    workspaceId,
    taskId,
    status
) {
    validateOption(
        status,
        TASK_STATUSES,
        'INVALID_TASK_STATUS'
    );

    return updateTask(
        workspaceId,
        taskId,
        {
            status
        }
    );
}


/* =============================================
   START TASK
   ============================================= */

export async function startTask(
    workspaceId,
    taskId
) {
    return updateTaskStatus(
        workspaceId,
        taskId,
        'in_progress'
    );
}


/* =============================================
   COMPLETE TASK
   ============================================= */

export async function completeTask(
    workspaceId,
    taskId,
    actualMinutes = undefined
) {
    const updates = {
        status: 'completed'
    };

    if (actualMinutes !== undefined) {

        updates.actual_minutes =
            actualMinutes;
    }

    return updateTask(
        workspaceId,
        taskId,
        updates
    );
}


/* =============================================
   REOPEN TASK
   ============================================= */

export async function reopenTask(
    workspaceId,
    taskId
) {
    return updateTaskStatus(
        workspaceId,
        taskId,
        'pending'
    );
}


/* =============================================
   CANCEL TASK
   ============================================= */

export async function cancelTask(
    workspaceId,
    taskId
) {
    return updateTaskStatus(
        workspaceId,
        taskId,
        'cancelled'
    );
}


/* =============================================
   POSTPONE TASK
   ============================================= */

export async function postponeTask(
    workspaceId,
    taskId,
    dueAt = undefined
) {
    const updates = {
        status: 'postponed'
    };

    if (dueAt !== undefined) {

        updates.due_at = dueAt;
    }

    return updateTask(
        workspaceId,
        taskId,
        updates
    );
}


/* =============================================
   MARK TASK AS MISSED
   ============================================= */

export async function markTaskAsMissed(
    workspaceId,
    taskId
) {
    return updateTaskStatus(
        workspaceId,
        taskId,
        'missed'
    );
}


/* =============================================
   ARCHIVE TASK
   ============================================= */

export async function archiveTask(
    workspaceId,
    taskId
) {
    return updateTask(
        workspaceId,
        taskId,
        {
            is_archived: true
        }
    );
}


/* =============================================
   RESTORE TASK
   ============================================= */

export async function restoreTask(
    workspaceId,
    taskId
) {
    return updateTask(
        workspaceId,
        taskId,
        {
            is_archived: false
        }
    );
}


/* =============================================
   TASK FAVORITES
   ============================================= */

export async function setTaskFavorite(
    workspaceId,
    taskId,
    isFavorite
) {
    return updateTask(
        workspaceId,
        taskId,
        {
            is_favorite: isFavorite
        }
    );
}


/* =============================================
   TASK LOCKING
   ============================================= */

export async function setTaskLocked(
    workspaceId,
    taskId,
    isLocked
) {
    return updateTask(
        workspaceId,
        taskId,
        {
            is_locked: isLocked
        }
    );
}


/* =============================================
   TASK PRIORITY
   ============================================= */

export async function setTaskPriority(
    workspaceId,
    taskId,
    priority
) {
    return updateTask(
        workspaceId,
        taskId,
        {
            priority
        }
    );
}


/* =============================================
   TASK SCHEDULING MODE
   ============================================= */

export async function setTaskSchedulingMode(
    workspaceId,
    taskId,
    schedulingMode
) {
    return updateTask(
        workspaceId,
        taskId,
        {
            scheduling_mode: schedulingMode
        }
    );
}


/* =============================================
   TASK HIERARCHY
   ============================================= */

export async function moveTask(
    workspaceId,
    taskId,
    parentTaskId = null,
    sortOrder = undefined
) {
    const updates = {
        parent_task_id: parentTaskId
    };

    if (sortOrder !== undefined) {

        updates.sort_order = sortOrder;
    }

    return updateTask(
        workspaceId,
        taskId,
        updates
    );
}


/* =============================================
   TASK DURATION
   ============================================= */

export async function updateTaskDuration(
    workspaceId,
    taskId,
    {
        estimatedMinutes,
        activeMinutes,
        passiveMinutes,
        actualMinutes
    } = {}
) {
    const updates = {};

    if (estimatedMinutes !== undefined) {

        updates.estimated_minutes =
            estimatedMinutes;
    }

    if (activeMinutes !== undefined) {

        updates.active_minutes =
            activeMinutes;
    }

    if (passiveMinutes !== undefined) {

        updates.passive_minutes =
            passiveMinutes;
    }

    if (actualMinutes !== undefined) {

        updates.actual_minutes =
            actualMinutes;
    }

    return updateTask(
        workspaceId,
        taskId,
        updates
    );
}


/* =============================================
   TASK EFFORT
   ============================================= */

export async function updateTaskEffort(
    workspaceId,
    taskId,
    {
        physicalEffort,
        mentalEffort
    } = {}
) {
    const updates = {};

    if (physicalEffort !== undefined) {

        updates.physical_effort =
            physicalEffort;
    }

    if (mentalEffort !== undefined) {

        updates.mental_effort =
            mentalEffort;
    }

    return updateTask(
        workspaceId,
        taskId,
        updates
    );
}


/* =============================================
   TASK DATE MANAGEMENT
   ============================================= */

export async function updateTaskDates(
    workspaceId,
    taskId,
    {
        earliestStartAt,
        dueAt
    } = {}
) {
    const updates = {};

    if (earliestStartAt !== undefined) {

        updates.earliest_start_at =
            earliestStartAt;
    }

    if (dueAt !== undefined) {

        updates.due_at =
            dueAt;
    }

    return updateTask(
        workspaceId,
        taskId,
        updates
    );
}


/* =============================================
   TASK VALIDATION EXPORTS
   ============================================= */

export function isSupportedTaskStatus(
    status
) {
    return TASK_STATUSES.includes(status);
}


export function isSupportedTaskPriority(
    priority
) {
    return TASK_PRIORITIES.includes(priority);
}


export function isSupportedTaskSchedulingMode(
    mode
) {
    return TASK_SCHEDULING_MODES.includes(mode);
}


export function isSupportedTaskEffort(
    effort
) {
    return TASK_EFFORT_LEVELS.includes(effort);
}
