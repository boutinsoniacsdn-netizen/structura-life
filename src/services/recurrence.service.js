/* =============================================
   STRUCTURA LIFE
   052.12.3 - Recurrence Service
   ============================================= */

import { supabase } from '../config/supabase.js';
import { requireAuthentication } from '../core/session.js';
import { getWorkspace } from './workspace.service.js';

/* =============================================
   CONFIGURATION
   ============================================= */

const TABLES = Object.freeze({
    rules: 'recurrence_rules',
    slots: 'recurrence_time_slots',
    windows: 'recurrence_windows',
    occurrences: 'recurrence_occurrences',
    exceptions: 'recurrence_exceptions'
});

export const RECURRENCE_FREQUENCIES = Object.freeze([
    'daily',
    'weekly',
    'monthly',
    'yearly'
]);

export const RECURRENCE_BASES = Object.freeze([
    'calendar',
    'last_completion'
]);

export const RECURRENCE_SCHEDULING_MODES = Object.freeze([
    'manual',
    'automatic',
    'adaptive'
]);

export const MISSED_OCCURRENCE_POLICIES = Object.freeze([
    'skip',
    'reschedule',
    'keep_pending',
    'ask_user'
]);

export const TIME_SLOT_MODES = Object.freeze([
    'fixed',
    'flexible',
    'adaptive'
]);

export const RECURRENCE_WINDOW_TYPES = Object.freeze([
    'annual',
    'specific'
]);

export const RECURRENCE_SEASONS = Object.freeze([
    'spring',
    'summer',
    'autumn',
    'winter',
    'custom'
]);

export const OCCURRENCE_STATUSES = Object.freeze([
    'pending',
    'scheduled',
    'in_progress',
    'completed',
    'cancelled',
    'postponed',
    'missed',
    'skipped'
]);

export const RECURRENCE_EXCEPTION_TYPES = Object.freeze([
    'modify',
    'reschedule',
    'cancel',
    'skip'
]);

/* =============================================
   AUTHORIZED FIELDS
   ============================================= */

const RULE_FIELDS = Object.freeze([
    'task_id',
    'event_id',
    'name',
    'description',
    'frequency',
    'interval_value',
    'recurrence_basis',
    'timezone',
    'start_date',
    'end_date',
    'max_occurrences',
    'weekdays',
    'month_days',
    'months',
    'scheduling_mode',
    'missed_occurrence_policy',
    'is_active',
    'is_paused'
]);

const SLOT_FIELDS = Object.freeze([
    'label',
    'preferred_time',
    'earliest_time',
    'latest_time',
    'duration_minutes',
    'weekdays',
    'scheduling_mode',
    'reminder_enabled',
    'reminder_minutes_before',
    'is_active',
    'sort_order'
]);

const WINDOW_FIELDS = Object.freeze([
    'name',
    'description',
    'window_type',
    'season',
    'start_month',
    'start_day',
    'end_month',
    'end_day',
    'start_date',
    'end_date',
    'preferred_month',
    'preferred_day',
    'minimum_occurrences',
    'maximum_occurrences',
    'allow_split',
    'allow_rescheduling',
    'maximum_daily_minutes',
    'minimum_session_minutes',
    'is_active',
    'sort_order'
]);

const OCCURRENCE_FIELDS = Object.freeze([
    'status',
    'actual_minutes',
    'notes',
    'is_locked'
]);

const EXCEPTION_FIELDS = Object.freeze([
    'occurrence_id',
    'occurrence_key',
    'exception_type',
    'original_date',
    'original_time',
    'replacement_date',
    'replacement_time',
    'replacement_duration_minutes',
    'replacement_title',
    'replacement_description',
    'replacement_notes',
    'replacement_color',
    'replacement_priority',
    'reason',
    'is_active'
]);

/* =============================================
   VALIDATION UTILITIES
   ============================================= */

function validateId(
    value,
    errorCode = 'INVALID_RECURRENCE_ID'
) {
    if (
        typeof value !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
    ) {
        throw new Error(errorCode);
    }

    return value;
}

function validateObject(value) {
    if (
        !value ||
        typeof value !== 'object' ||
        Array.isArray(value)
    ) {
        throw new Error('INVALID_RECURRENCE_DATA');
    }

    return value;
}

function validateText(
    value,
    maxLength,
    required = false
) {
    if (typeof value !== 'string') {
        throw new Error('INVALID_RECURRENCE_TEXT');
    }

    const normalized = value.trim();

    if (
        (required && !normalized) ||
        [...normalized].length > maxLength
    ) {
        throw new Error('INVALID_RECURRENCE_TEXT');
    }

    return normalized;
}

function validateInteger(
    value,
    min = 0,
    max = 2147483647
) {
    if (
        !Number.isInteger(value) ||
        value < min ||
        value > max
    ) {
        throw new Error('INVALID_RECURRENCE_NUMBER');
    }

    return value;
}

function validateBoolean(value) {
    if (typeof value !== 'boolean') {
        throw new Error('INVALID_RECURRENCE_BOOLEAN');
    }

    return value;
}

function validateOption(value, options) {
    if (!options.includes(value)) {
        throw new Error('INVALID_RECURRENCE_OPTION');
    }

    return value;
}

function validateDate(value) {
    if (
        typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
        value.startsWith('0000-')
    ) {
        throw new Error('INVALID_RECURRENCE_DATE');
    }

    const date = new Date(`${value}T00:00:00Z`);

    if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value
    ) {
        throw new Error('INVALID_RECURRENCE_DATE');
    }

    return value;
}

function validateTime(value) {
    if (
        typeof value !== 'string' ||
        !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,6})?)?$/.test(value)
    ) {
        throw new Error('INVALID_RECURRENCE_TIME');
    }

    return value.length === 5
        ? `${value}:00`
        : value;
}

function validateTimezone(value) {
    if (typeof value !== 'string' || !value.trim()) {
        throw new Error('INVALID_RECURRENCE_TIMEZONE');
    }

    try {
        new Intl.DateTimeFormat('en-CA', {
            timeZone: value
        }).format();
    } catch {
        throw new Error('INVALID_RECURRENCE_TIMEZONE');
    }

    return value;
}

function validateIntegerArray(value, min, max) {
    if (!Array.isArray(value)) {
        throw new Error('INVALID_RECURRENCE_ARRAY');
    }

    for (const item of value) {
        validateInteger(item, min, max);
    }

    return [...new Set(value)].sort((a, b) => a - b);
}

function validateColor(value) {
    if (
        typeof value !== 'string' ||
        !/^#[0-9a-f]{6}$/i.test(value)
    ) {
        throw new Error('INVALID_RECURRENCE_COLOR');
    }

    return value.toUpperCase();
}

function validateDateRange(from, to) {
    const start = validateDate(from);
    const end = validateDate(to);

    if (end < start) {
        throw new Error('INVALID_RECURRENCE_DATE_RANGE');
    }

    return { start, end };
}

async function verifyWorkspaceAccess(workspaceId) {
    requireAuthentication();

    validateId(
        workspaceId,
        'INVALID_WORKSPACE_ID'
    );

    return getWorkspace(workspaceId);
}

/* =============================================
   FIELD VALIDATION
   ============================================= */

function validateField(field, value, type) {
    const nullableFields = [
        'task_id',
        'event_id',
        'occurrence_id',
        'end_date',
        'max_occurrences',
        'earliest_time',
        'latest_time',
        'duration_minutes',
        'start_month',
        'start_day',
        'end_month',
        'end_day',
        'preferred_month',
        'preferred_day',
        'maximum_occurrences',
        'maximum_daily_minutes',
        'minimum_session_minutes',
        'actual_minutes',
        'original_time',
        'replacement_date',
        'replacement_time',
        'replacement_duration_minutes',
        'replacement_title',
        'replacement_description',
        'replacement_notes',
        'replacement_color',
        'replacement_priority'
    ];

    if (
        type === 'windows' &&
        field === 'start_date' &&
        value === null
    ) {
        return null;
    }

    if (value === null) {
        if (nullableFields.includes(field)) {
            return null;
        }

        throw new Error(
            `RECURRENCE_FIELD_REQUIRED: ${field}`
        );
    }

    switch (field) {
        case 'task_id':
        case 'event_id':
        case 'occurrence_id':
            return validateId(value);

        case 'name':
        case 'occurrence_key':
        case 'replacement_title':
            return validateText(value, 250, true);

        case 'label':
            return validateText(value, 250);

        case 'description':
        case 'notes':
        case 'replacement_description':
        case 'replacement_notes':
            return validateText(value, 20000);

        case 'reason':
            return validateText(value, 10000);

        case 'frequency':
            return validateOption(
                value,
                RECURRENCE_FREQUENCIES
            );

        case 'recurrence_basis':
            return validateOption(
                value,
                RECURRENCE_BASES
            );

        case 'scheduling_mode':
            return validateOption(
                value,
                type === 'slots'
                    ? TIME_SLOT_MODES
                    : RECURRENCE_SCHEDULING_MODES
            );

        case 'missed_occurrence_policy':
            return validateOption(
                value,
                MISSED_OCCURRENCE_POLICIES
            );

        case 'window_type':
            return validateOption(
                value,
                RECURRENCE_WINDOW_TYPES
            );

        case 'season':
            return validateOption(
                value,
                RECURRENCE_SEASONS
            );

        case 'status':
            return validateOption(
                value,
                OCCURRENCE_STATUSES
            );

        case 'exception_type':
            return validateOption(
                value,
                RECURRENCE_EXCEPTION_TYPES
            );

        case 'replacement_priority':
            return validateOption(value, [
                'low',
                'normal',
                'high',
                'urgent',
                'essential'
            ]);

        case 'replacement_color':
            return validateColor(value);

        case 'timezone':
            return validateTimezone(value);

        case 'start_date':
        case 'end_date':
        case 'original_date':
        case 'replacement_date':
            return validateDate(value);

        case 'preferred_time':
        case 'earliest_time':
        case 'latest_time':
        case 'original_time':
        case 'replacement_time':
            return validateTime(value);

        case 'weekdays':
            return validateIntegerArray(value, 1, 7);

        case 'month_days':
            return validateIntegerArray(value, 1, 31);

        case 'months':
            return validateIntegerArray(value, 1, 12);

        case 'start_month':
        case 'end_month':
        case 'preferred_month':
            return validateInteger(value, 1, 12);

        case 'start_day':
        case 'end_day':
        case 'preferred_day':
            return validateInteger(value, 1, 31);

        case 'interval_value':
        case 'max_occurrences':
        case 'minimum_occurrences':
        case 'maximum_occurrences':
        case 'duration_minutes':
        case 'replacement_duration_minutes':
            return validateInteger(value, 1);

        case 'maximum_daily_minutes':
        case 'minimum_session_minutes':
            return validateInteger(value, 1, 1440);

        case 'actual_minutes':
        case 'sort_order':
        case 'reminder_minutes_before':
            return validateInteger(value);

        case 'is_active':
        case 'is_paused':
        case 'is_locked':
        case 'allow_split':
        case 'allow_rescheduling':
        case 'reminder_enabled':
            return validateBoolean(value);

        default:
            throw new Error(
                `UNSUPPORTED_RECURRENCE_FIELD: ${field}`
            );
    }
}

function preparePayload(values, fields, type) {
    validateObject(values);

    const payload = {};

    for (const [field, value] of Object.entries(values)) {
        if (!fields.includes(field)) {
            throw new Error(
                `RECURRENCE_FIELD_NOT_EDITABLE: ${field}`
            );
        }

        payload[field] = validateField(
            field,
            value,
            type
        );
    }

    if (Object.keys(payload).length === 0) {
        throw new Error('EMPTY_RECURRENCE_PAYLOAD');
    }

    return payload;
}

/* =============================================
   GENERIC DATABASE OPERATIONS
   ============================================= */

async function readRecords(
    table,
    workspaceId,
    options = {},
    configureQuery = null
) {
    await verifyWorkspaceAccess(workspaceId);

    validateObject(options);

    const {
        limit = 100,
        offset = 0
    } = options;

    validateInteger(limit, 1, 1000);
    validateInteger(offset);

    let query = supabase
        .from(table)
        .select('*')
        .eq('workspace_id', workspaceId);

    if (configureQuery) {
        query = configureQuery(query);
    }

    const { data, error } = await query
        .order('id', {
            ascending: true
        })
        .range(offset, offset + limit - 1);

    if (error) {
        throw error;
    }

    return data ?? [];
}

async function readRecord(
    table,
    workspaceId,
    recordId
) {
    await verifyWorkspaceAccess(workspaceId);

    validateId(recordId);

    const { data, error } = await supabase
        .from(table)
        .select('*')
        .eq('workspace_id', workspaceId)
        .eq('id', recordId)
        .single();

    if (error) {
        throw error;
    }

    return data;
}

async function insertRecord(
    table,
    workspaceId,
    payload
) {
    await verifyWorkspaceAccess(workspaceId);

    const { data, error } = await supabase
        .from(table)
        .insert({
            ...payload,
            workspace_id: workspaceId
        })
        .select('*')
        .single();

    if (error) {
        throw error;
    }

    return data;
}

async function updateRecord(
    table,
    workspaceId,
    recordId,
    payload
) {
    await verifyWorkspaceAccess(workspaceId);

    validateId(recordId);

    const { data, error } = await supabase
        .from(table)
        .update(payload)
        .eq('workspace_id', workspaceId)
        .eq('id', recordId)
        .select('*')
        .single();

    if (error) {
        throw error;
    }

    return data;
}

async function deleteRecord(
    table,
    workspaceId,
    recordId
) {
    await verifyWorkspaceAccess(workspaceId);

    validateId(recordId);

    const { data, error } = await supabase
        .from(table)
        .delete()
        .eq('workspace_id', workspaceId)
        .eq('id', recordId)
        .select('id')
        .single();

    if (error) {
        throw error;
    }

    return data;
}

/* =============================================
   RECURRENCE RULES
   ============================================= */

export async function getRecurrenceRules(
    workspaceId,
    options = {}
) {
    return readRecords(
        TABLES.rules,
        workspaceId,
        options,
        query => {
            if (options.taskId !== undefined) {
                query = query.eq(
                    'task_id',
                    validateId(options.taskId)
                );
            }

            if (options.eventId !== undefined) {
                query = query.eq(
                    'event_id',
                    validateId(options.eventId)
                );
            }

            if (options.frequency !== undefined) {
                query = query.eq(
                    'frequency',
                    validateOption(
                        options.frequency,
                        RECURRENCE_FREQUENCIES
                    )
                );
            }

            if (options.activeOnly !== undefined) {
                validateBoolean(options.activeOnly);

                if (options.activeOnly) {
                    query = query
                        .eq('is_active', true)
                        .eq('is_paused', false);
                }
            }

            return query.order('created_at', {
                ascending: false
            });
        }
    );
}

export async function getRecurrenceRule(
    workspaceId,
    ruleId
) {
    return readRecord(
        TABLES.rules,
        workspaceId,
        ruleId
    );
}

export async function getTaskRecurrenceRules(
    workspaceId,
    taskId,
    options = {}
) {
    return getRecurrenceRules(workspaceId, {
        ...options,
        taskId
    });
}

export async function getEventRecurrenceRules(
    workspaceId,
    eventId,
    options = {}
) {
    return getRecurrenceRules(workspaceId, {
        ...options,
        eventId
    });
}

function validateRule(rule) {
    const targets = [
        rule.task_id,
        rule.event_id
    ].filter(value => value != null);

    if (targets.length !== 1) {
        throw new Error(
            'RECURRENCE_REQUIRES_ONE_TARGET'
        );
    }

    validateText(rule.name, 250, true);

    if (rule.start_date && rule.end_date) {
        validateDateRange(
            rule.start_date,
            rule.end_date
        );
    }
}

export async function createRecurrenceRule(
    workspaceId,
    values
) {
    const payload = preparePayload(
        values,
        RULE_FIELDS,
        'rules'
    );

    validateRule(payload);

    return insertRecord(
        TABLES.rules,
        workspaceId,
        payload
    );
}

export async function updateRecurrenceRule(
    workspaceId,
    ruleId,
    values
) {
    const payload = preparePayload(
        values,
        RULE_FIELDS.filter(
            field => !['task_id', 'event_id'].includes(field)
        ),
        'rules'
    );

    const current = await getRecurrenceRule(
        workspaceId,
        ruleId
    );

    validateRule({
        ...current,
        ...payload
    });

    return updateRecord(
        TABLES.rules,
        workspaceId,
        ruleId,
        payload
    );
}

export async function pauseRecurrenceRule(
    workspaceId,
    ruleId
) {
    return updateRecurrenceRule(
        workspaceId,
        ruleId,
        {
            is_paused: true
        }
    );
}

export async function resumeRecurrenceRule(
    workspaceId,
    ruleId
) {
    return updateRecurrenceRule(
        workspaceId,
        ruleId,
        {
            is_paused: false
        }
    );
}

export async function deactivateRecurrenceRule(
    workspaceId,
    ruleId
) {
    return updateRecurrenceRule(
        workspaceId,
        ruleId,
        {
            is_active: false
        }
    );
}

export async function activateRecurrenceRule(
    workspaceId,
    ruleId
) {
    return updateRecurrenceRule(
        workspaceId,
        ruleId,
        {
            is_active: true,
            is_paused: false
        }
    );
}

export async function deleteRecurrenceRule(
    workspaceId,
    ruleId
) {
    return deleteRecord(
        TABLES.rules,
        workspaceId,
        ruleId
    );
}

/* =============================================
   RECURRENCE TIME SLOTS
   ============================================= */

export async function getRecurrenceTimeSlots(
    workspaceId,
    ruleId,
    options = {}
) {
    validateId(ruleId);

    return readRecords(
        TABLES.slots,
        workspaceId,
        options,
        query => {
            query = query.eq(
                'recurrence_rule_id',
                ruleId
            );

            if (options.activeOnly === true) {
                query = query.eq('is_active', true);
            }

            return query
                .order('sort_order')
                .order('preferred_time');
        }
    );
}

export async function getRecurrenceTimeSlot(
    workspaceId,
    slotId
) {
    return readRecord(
        TABLES.slots,
        workspaceId,
        slotId
    );
}

function validateSlot(slot) {
    validateTime(slot.preferred_time);

    const earliest = slot.earliest_time;
    const latest = slot.latest_time;

    if ((earliest == null) !== (latest == null)) {
        throw new Error(
            'INCOMPLETE_TIME_SLOT_WINDOW'
        );
    }

    if (
        slot.scheduling_mode === 'flexible' &&
        earliest == null
    ) {
        throw new Error(
            'FLEXIBLE_TIME_SLOT_REQUIRES_WINDOW'
        );
    }

    if (earliest != null && latest != null) {
        const toSeconds = time => {
            const [hours, minutes, seconds = 0] =
                time.split(':').map(Number);

            return hours * 3600 +
                minutes * 60 +
                seconds;
        };

        const preferred = toSeconds(
            slot.preferred_time
        );

        if (
            toSeconds(earliest) > preferred ||
            preferred > toSeconds(latest)
        ) {
            throw new Error(
                'INVALID_TIME_SLOT_WINDOW'
            );
        }
    }
}

export async function createRecurrenceTimeSlot(
    workspaceId,
    ruleId,
    values
) {
    await getRecurrenceRule(
        workspaceId,
        ruleId
    );

    const payload = preparePayload(
        values,
        SLOT_FIELDS,
        'slots'
    );

    validateSlot(payload);

    return insertRecord(
        TABLES.slots,
        workspaceId,
        {
            ...payload,
            recurrence_rule_id: ruleId
        }
    );
}

export async function updateRecurrenceTimeSlot(
    workspaceId,
    slotId,
    values
) {
    const payload = preparePayload(
        values,
        SLOT_FIELDS,
        'slots'
    );

    const current = await getRecurrenceTimeSlot(
        workspaceId,
        slotId
    );

    validateSlot({
        ...current,
        ...payload
    });

    return updateRecord(
        TABLES.slots,
        workspaceId,
        slotId,
        payload
    );
}

export async function deleteRecurrenceTimeSlot(
    workspaceId,
    slotId
) {
    return deleteRecord(
        TABLES.slots,
        workspaceId,
        slotId
    );
}

/* =============================================
   SEASONAL RECURRENCE WINDOWS
   ============================================= */

export async function getRecurrenceWindows(
    workspaceId,
    ruleId,
    options = {}
) {
    validateId(ruleId);

    return readRecords(
        TABLES.windows,
        workspaceId,
        options,
        query => {
            query = query.eq(
                'recurrence_rule_id',
                ruleId
            );

            if (options.activeOnly === true) {
                query = query.eq('is_active', true);
            }

            return query.order('sort_order');
        }
    );
}

export async function getRecurrenceWindow(
    workspaceId,
    windowId
) {
    return readRecord(
        TABLES.windows,
        workspaceId,
        windowId
    );
}

function validateMonthDay(month, day) {
    validateInteger(month, 1, 12);

    const days = [
        31, 29, 31, 30, 31, 30,
        31, 31, 30, 31, 30, 31
    ];

    validateInteger(day, 1, days[month - 1]);
}

function validateWindow(window) {
    validateText(window.name, 250, true);

    const type = window.window_type ?? 'annual';

    if (type === 'annual') {
        validateMonthDay(
            window.start_month,
            window.start_day
        );

        validateMonthDay(
            window.end_month,
            window.end_day
        );

        if (
            window.start_date != null ||
            window.end_date != null
        ) {
            throw new Error(
                'ANNUAL_WINDOW_CANNOT_HAVE_FIXED_DATES'
            );
        }

        if (
            window.preferred_month != null ||
            window.preferred_day != null
        ) {
            validateMonthDay(
                window.preferred_month,
                window.preferred_day
            );

            const start =
                window.start_month * 100 +
                window.start_day;

            const end =
                window.end_month * 100 +
                window.end_day;

            const preferred =
                window.preferred_month * 100 +
                window.preferred_day;

            const inside = start <= end
                ? preferred >= start && preferred <= end
                : preferred >= start || preferred <= end;

            if (!inside) {
                throw new Error(
                    'PREFERRED_DATE_OUTSIDE_WINDOW'
                );
            }
        }

    } else {
        validateDateRange(
            window.start_date,
            window.end_date
        );

        const annualFields = [
            'start_month',
            'start_day',
            'end_month',
            'end_day',
            'preferred_month',
            'preferred_day'
        ];

        if (
            annualFields.some(
                field => window[field] != null
            )
        ) {
            throw new Error(
                'SPECIFIC_WINDOW_HAS_ANNUAL_FIELDS'
            );
        }
    }

    const minimum =
        window.minimum_occurrences ?? 1;

    if (
        window.maximum_occurrences != null &&
        window.maximum_occurrences < minimum
    ) {
        throw new Error(
            'INVALID_WINDOW_OCCURRENCE_RANGE'
        );
    }

    if (
        window.maximum_daily_minutes != null &&
        window.minimum_session_minutes != null &&
        window.minimum_session_minutes >
            window.maximum_daily_minutes
    ) {
        throw new Error(
            'INVALID_WINDOW_SESSION_DURATION'
        );
    }
}

export async function createRecurrenceWindow(
    workspaceId,
    ruleId,
    values
) {
    await getRecurrenceRule(
        workspaceId,
        ruleId
    );

    const payload = preparePayload(
        values,
        WINDOW_FIELDS,
        'windows'
    );

    validateWindow(payload);

    return insertRecord(
        TABLES.windows,
        workspaceId,
        {
            ...payload,
            recurrence_rule_id: ruleId
        }
    );
}

export async function updateRecurrenceWindow(
    workspaceId,
    windowId,
    values
) {
    const payload = preparePayload(
        values,
        WINDOW_FIELDS,
        'windows'
    );

    const current = await getRecurrenceWindow(
        workspaceId,
        windowId
    );

    validateWindow({
        ...current,
        ...payload
    });

    return updateRecord(
        TABLES.windows,
        workspaceId,
        windowId,
        payload
    );
}

export async function deleteRecurrenceWindow(
    workspaceId,
    windowId
) {
    return deleteRecord(
        TABLES.windows,
        workspaceId,
        windowId
    );
}

/* =============================================
   RECURRENCE OCCURRENCE GENERATION

   Generation remains controlled by Supabase.
   ============================================= */

export async function generateRecurrenceOccurrences(
    workspaceId,
    ruleId,
    fromDate,
    toDate
) {
    await getRecurrenceRule(
        workspaceId,
        ruleId
    );

    const { start, end } = validateDateRange(
        fromDate,
        toDate
    );

    const days = (
        Date.parse(`${end}T00:00:00Z`) -
        Date.parse(`${start}T00:00:00Z`)
    ) / 86400000;

    if (days > 366) {
        throw new Error(
            'GENERATION_RANGE_TOO_LARGE'
        );
    }

    const { data, error } = await supabase.rpc(
        'generate_recurrence_occurrences',
        {
            p_rule_id: ruleId,
            p_from_date: start,
            p_to_date: end
        }
    );

    if (error) {
        throw error;
    }

    return data;
}

/* =============================================
   GET RECURRENCE OCCURRENCES
   ============================================= */

export async function getRecurrenceOccurrences(
    workspaceId,
    options = {}
) {
    return readRecords(
        TABLES.occurrences,
        workspaceId,
        options,
        query => {
            if (options.ruleId !== undefined) {
                query = query.eq(
                    'recurrence_rule_id',
                    validateId(options.ruleId)
                );
            }

            if (options.timeSlotId !== undefined) {
                query = query.eq(
                    'time_slot_id',
                    validateId(options.timeSlotId)
                );
            }

            if (options.windowId !== undefined) {
                query = query.eq(
                    'window_id',
                    validateId(options.windowId)
                );
            }

            if (options.calendarEventId !== undefined) {
                query = query.eq(
                    'calendar_event_id',
                    validateId(options.calendarEventId)
                );
            }

            if (
                options.fromDate !== undefined &&
                options.toDate !== undefined
            ) {
                validateDateRange(
                    options.fromDate,
                    options.toDate
                );
            }

            if (options.fromDate !== undefined) {
                query = query.gte(
                    'scheduled_date',
                    validateDate(options.fromDate)
                );
            }

            if (options.toDate !== undefined) {
                query = query.lte(
                    'scheduled_date',
                    validateDate(options.toDate)
                );
            }

            if (options.status !== undefined) {
                const statuses = Array.isArray(options.status)
                    ? options.status
                    : [options.status];

                if (statuses.length === 0) {
                    throw new Error(
                        'EMPTY_OCCURRENCE_STATUS_FILTER'
                    );
                }

                for (const status of statuses) {
                    validateOption(
                        status,
                        OCCURRENCE_STATUSES
                    );
                }

                query = query.in(
                    'status',
                    statuses
                );
            }

            if (options.locked !== undefined) {
                query = query.eq(
                    'is_locked',
                    validateBoolean(options.locked)
                );
            }

            return query
                .order('scheduled_date')
                .order('scheduled_time', {
                    nullsFirst: true
                });
        }
    );
}

export async function getRecurrenceOccurrence(
    workspaceId,
    occurrenceId
) {
    return readRecord(
        TABLES.occurrences,
        workspaceId,
        occurrenceId
    );
}

export async function getRuleOccurrences(
    workspaceId,
    ruleId,
    options = {}
) {
    return getRecurrenceOccurrences(
        workspaceId,
        {
            ...options,
            ruleId
        }
    );
}

export async function getOccurrencesByDate(
    workspaceId,
    date,
    options = {}
) {
    validateDate(date);

    return getRecurrenceOccurrences(
        workspaceId,
        {
            ...options,
            fromDate: date,
            toDate: date
        }
    );
}

export async function getOccurrencesByDateRange(
    workspaceId,
    fromDate,
    toDate,
    options = {}
) {
    validateDateRange(fromDate, toDate);

    return getRecurrenceOccurrences(
        workspaceId,
        {
            ...options,
            fromDate,
            toDate
        }
    );
}

/* =============================================
   OCCURRENCE STATUS MANAGEMENT

   Completion timestamps and automatic history
   remain controlled by database triggers.
   ============================================= */

export async function updateRecurrenceOccurrence(
    workspaceId,
    occurrenceId,
    values
) {
    const payload = preparePayload(
        values,
        OCCURRENCE_FIELDS,
        'occurrences'
    );

    return updateRecord(
        TABLES.occurrences,
        workspaceId,
        occurrenceId,
        payload
    );
}

export async function updateOccurrenceStatus(
    workspaceId,
    occurrenceId,
    status
) {
    validateOption(
        status,
        OCCURRENCE_STATUSES
    );

    return updateRecurrenceOccurrence(
        workspaceId,
        occurrenceId,
        {
            status
        }
    );
}

export async function startOccurrence(
    workspaceId,
    occurrenceId
) {
    return updateOccurrenceStatus(
        workspaceId,
        occurrenceId,
        'in_progress'
    );
}

export async function completeOccurrence(
    workspaceId,
    occurrenceId,
    actualMinutes = undefined
) {
    const payload = {
        status: 'completed'
    };

    if (actualMinutes !== undefined) {
        payload.actual_minutes = actualMinutes;
    }

    return updateRecurrenceOccurrence(
        workspaceId,
        occurrenceId,
        payload
    );
}

export async function markOccurrenceAsMissed(
    workspaceId,
    occurrenceId
) {
    return updateOccurrenceStatus(
        workspaceId,
        occurrenceId,
        'missed'
    );
}

export async function setOccurrenceLocked(
    workspaceId,
    occurrenceId,
    isLocked
) {
    return updateRecurrenceOccurrence(
        workspaceId,
        occurrenceId,
        {
            is_locked: isLocked
        }
    );
}

export async function updateOccurrenceNotes(
    workspaceId,
    occurrenceId,
    notes
) {
    return updateRecurrenceOccurrence(
        workspaceId,
        occurrenceId,
        {
            notes
        }
    );
}

/* =============================================
   RECURRENCE EXCEPTIONS
   ============================================= */

export async function getRecurrenceExceptions(
    workspaceId,
    ruleId,
    options = {}
) {
    validateId(ruleId);

    return readRecords(
        TABLES.exceptions,
        workspaceId,
        options,
        query => {
            query = query.eq(
                'recurrence_rule_id',
                ruleId
            );

            if (options.activeOnly === true) {
                query = query.eq('is_active', true);
            }

            if (options.exceptionType !== undefined) {
                query = query.eq(
                    'exception_type',
                    validateOption(
                        options.exceptionType,
                        RECURRENCE_EXCEPTION_TYPES
                    )
                );
            }

            if (options.applied !== undefined) {
                validateBoolean(options.applied);

                query = options.applied
                    ? query.not('applied_at', 'is', null)
                    : query.is('applied_at', null);
            }

            return query.order('original_date');
        }
    );
}

export async function getRecurrenceException(
    workspaceId,
    exceptionId
) {
    return readRecord(
        TABLES.exceptions,
        workspaceId,
        exceptionId
    );
}

function validateException(exception) {
    validateOption(
        exception.exception_type,
        RECURRENCE_EXCEPTION_TYPES
    );

    validateText(
        exception.occurrence_key,
        250,
        true
    );

    validateDate(exception.original_date);

    const replacements = [
        'replacement_date',
        'replacement_time',
        'replacement_duration_minutes',
        'replacement_title',
        'replacement_description',
        'replacement_notes',
        'replacement_color',
        'replacement_priority'
    ];

    const hasReplacement = replacements.some(
        field => exception[field] != null
    );

    if (
        ['cancel', 'skip'].includes(
            exception.exception_type
        ) &&
        hasReplacement
    ) {
        throw new Error(
            'INVALID_CANCEL_OR_SKIP_EXCEPTION'
        );
    }

    if (
        exception.exception_type === 'modify' &&
        !hasReplacement
    ) {
        throw new Error(
            'EMPTY_MODIFICATION_EXCEPTION'
        );
    }

    if (
        exception.exception_type === 'reschedule' &&
        exception.replacement_date == null &&
        exception.replacement_time == null
    ) {
        throw new Error(
            'RESCHEDULE_REQUIRES_DATE_OR_TIME'
        );
    }
}

export async function createRecurrenceException(
    workspaceId,
    ruleId,
    values
) {
    await getRecurrenceRule(
        workspaceId,
        ruleId
    );

    const payload = preparePayload(
        values,
        EXCEPTION_FIELDS,
        'exceptions'
    );

    validateException(payload);

    return insertRecord(
        TABLES.exceptions,
        workspaceId,
        {
            ...payload,
            recurrence_rule_id: ruleId
        }
    );
}

/* =============================================
   APPLY RECURRENCE EXCEPTION

   The SQL engine handles rescheduling,
   cancellation and occurrence consistency.
   ============================================= */

export async function applyRecurrenceException(
    workspaceId,
    exceptionId
) {
    await getRecurrenceException(
        workspaceId,
        exceptionId
    );

    const { data, error } = await supabase.rpc(
        'apply_recurrence_exception',
        {
            p_exception_id: exceptionId
        }
    );

    if (error) {
        throw error;
    }

    return data;
}

export async function createOccurrenceException(
    workspaceId,
    occurrenceId,
    exceptionType,
    values = {}
) {
    validateObject(values);

    validateOption(
        exceptionType,
        RECURRENCE_EXCEPTION_TYPES
    );

    const occurrence = await getRecurrenceOccurrence(
        workspaceId,
        occurrenceId
    );

    if (occurrence.is_locked) {
        throw new Error('OCCURRENCE_IS_LOCKED');
    }

    const protectedStatuses = [
        'completed',
        'in_progress',
        'cancelled',
        'skipped',
        'missed'
    ];

    if (
        protectedStatuses.includes(
            occurrence.status
        )
    ) {
        throw new Error(
            'OCCURRENCE_STATUS_PROTECTED'
        );
    }

    const exception = await createRecurrenceException(
        workspaceId,
        occurrence.recurrence_rule_id,
        {
            ...values,
            occurrence_id: occurrence.id,
            occurrence_key: occurrence.occurrence_key,
            original_date: occurrence.original_date,
            original_time: occurrence.original_time,
            exception_type: exceptionType,
            is_active: true
        }
    );

    try {
        const applied = await applyRecurrenceException(
            workspaceId,
            exception.id
        );

        return {
            exception: await getRecurrenceException(
                workspaceId,
                exception.id
            ),
            occurrence: await getRecurrenceOccurrence(
                workspaceId,
                occurrenceId
            ),
            applied
        };

    } catch (error) {
        const applicationError = new Error(
            'RECURRENCE_EXCEPTION_APPLICATION_FAILED'
        );

        applicationError.cause = error;
        applicationError.exceptionId = exception.id;

        throw applicationError;
    }
}

/* =============================================
   CANCEL SINGLE OCCURRENCE
   ============================================= */

export async function cancelOccurrence(
    workspaceId,
    occurrenceId,
    reason = ''
) {
    return createOccurrenceException(
        workspaceId,
        occurrenceId,
        'cancel',
        {
            reason
        }
    );
}

/* =============================================
   SKIP SINGLE OCCURRENCE
   ============================================= */

export async function skipOccurrence(
    workspaceId,
    occurrenceId,
    reason = ''
) {
    return createOccurrenceException(
        workspaceId,
        occurrenceId,
        'skip',
        {
            reason
        }
    );
}

/* =============================================
   RESCHEDULE SINGLE OCCURRENCE
   ============================================= */

export async function rescheduleOccurrence(
    workspaceId,
    occurrenceId,
    {
        date,
        time,
        durationMinutes,
        reason = ''
    } = {}
) {
    const payload = {
        reason
    };

    if (date !== undefined) {
        payload.replacement_date = date;
    }

    if (time !== undefined) {
        payload.replacement_time = time;
    }

    if (durationMinutes !== undefined) {
        payload.replacement_duration_minutes =
            durationMinutes;
    }

    return createOccurrenceException(
        workspaceId,
        occurrenceId,
        'reschedule',
        payload
    );
}

/* =============================================
   MODIFY SINGLE OCCURRENCE
   ============================================= */

export async function modifyOccurrence(
    workspaceId,
    occurrenceId,
    values
) {
    validateObject(values);

    const allowedFields = [
        'replacement_date',
        'replacement_time',
        'replacement_duration_minutes',
        'replacement_title',
        'replacement_description',
        'replacement_notes',
        'reason'
    ];

    const payload = preparePayload(
        values,
        allowedFields,
        'exceptions'
    );

    return createOccurrenceException(
        workspaceId,
        occurrenceId,
        'modify',
        payload
    );
}

/* =============================================
   COMPLETE RECURRENCE CONFIGURATION
   ============================================= */

async function readAllPages(reader) {
    const records = [];
    const limit = 100;
    let offset = 0;

    while (true) {
        const page = await reader({
            limit,
            offset
        });

        records.push(...page);

        if (page.length < limit) {
            return records;
        }

        offset += page.length;
    }
}

export async function getRecurrenceConfiguration(
    workspaceId,
    ruleId
) {
    const rule = await getRecurrenceRule(
        workspaceId,
        ruleId
    );

    const [
        timeSlots,
        windows,
        exceptions
    ] = await Promise.all([
        readAllPages(options =>
            getRecurrenceTimeSlots(
                workspaceId,
                ruleId,
                options
            )
        ),
        readAllPages(options =>
            getRecurrenceWindows(
                workspaceId,
                ruleId,
                options
            )
        ),
        readAllPages(options =>
            getRecurrenceExceptions(
                workspaceId,
                ruleId,
                options
            )
        )
    ]);

    return {
        rule,
        timeSlots,
        windows,
        exceptions
    };
}

/* =============================================
   VALIDATION EXPORTS
   ============================================= */

export function isSupportedRecurrenceFrequency(
    frequency
) {
    return RECURRENCE_FREQUENCIES.includes(
        frequency
    );
}

export function isSupportedRecurrenceBasis(
    basis
) {
    return RECURRENCE_BASES.includes(basis);
}

export function isSupportedOccurrenceStatus(
    status
) {
    return OCCURRENCE_STATUSES.includes(status);
}

export function isSupportedRecurrenceExceptionType(
    type
) {
    return RECURRENCE_EXCEPTION_TYPES.includes(type);
}

export function isSupportedRecurrenceSeason(
    season
) {
    return RECURRENCE_SEASONS.includes(season);
}
