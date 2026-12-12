/* =============================================
   STRUCTURA LIFE
   052.12.4 - Task Completion History Service
   ============================================= */

import { supabase } from '../config/supabase.js';
import { requireAuthentication } from '../core/session.js';
import { getWorkspace } from './workspace.service.js';

/* =============================================
   CONFIGURATION
   ============================================= */

const TABLE = 'task_completion_history';

const HISTORY_FIELDS = [
    'id',
    'workspace_id',
    'task_id',
    'recurrence_rule_id',
    'occurrence_id',
    'calendar_event_id',
    'recorded_by',
    'source_type',
    'title',
    'description',
    'notes',
    'final_status',
    'scheduled_at',
    'started_at',
    'finished_at',
    'estimated_minutes',
    'actual_minutes',
    'active_minutes',
    'passive_minutes',
    'physical_effort',
    'mental_effort',
    'energy_before',
    'energy_after',
    'reschedule_count',
    'completion_percentage',
    'recorded_at'
].join(',');

export const HISTORY_SOURCE_TYPES = Object.freeze([
    'task',
    'occurrence',
    'event',
    'manual'
]);

export const HISTORY_STATUSES = Object.freeze([
    'completed',
    'partial',
    'cancelled',
    'missed',
    'skipped'
]);

/* =============================================
   VALIDATION
   ============================================= */

function validateId(value, errorCode = 'INVALID_ID') {
    if (
        typeof value !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
    ) {
        throw new Error(errorCode);
    }

    return value;
}

function validateInteger(value, min, max, errorCode) {
    if (
        !Number.isInteger(value) ||
        value < min ||
        value > max
    ) {
        throw new Error(errorCode);
    }

    return value;
}

function validateTimestamp(value) {
    if (
        typeof value !== 'string' &&
        !(value instanceof Date)
    ) {
        throw new Error('INVALID_HISTORY_DATE');
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        throw new Error('INVALID_HISTORY_DATE');
    }

    return date.toISOString();
}

function validateText(value, maxLength, required = false) {
    if (typeof value !== 'string') {
        throw new Error('INVALID_HISTORY_TEXT');
    }

    const text = value.trim();

    if (
        (required && !text) ||
        [...text].length > maxLength
    ) {
        throw new Error('INVALID_HISTORY_TEXT');
    }

    return text;
}

function validateObject(value) {
    if (
        !value ||
        typeof value !== 'object' ||
        Array.isArray(value)
    ) {
        throw new Error('INVALID_HISTORY_DATA');
    }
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
   GET COMPLETION HISTORY
   ============================================= */

export async function getCompletionHistory(
    workspaceId,
    options = {}
) {
    await verifyWorkspaceAccess(workspaceId);

    validateObject(options);

    const {
        taskId,
        recurrenceRuleId,
        occurrenceId,
        calendarEventId,
        sourceType,
        status,
        from,
        to,
        limit = 100,
        offset = 0
    } = options;

    validateInteger(
        limit,
        1,
        1000,
        'INVALID_HISTORY_LIMIT'
    );

    validateInteger(
        offset,
        0,
        2147483647,
        'INVALID_HISTORY_OFFSET'
    );

    let query = supabase
        .from(TABLE)
        .select(HISTORY_FIELDS)
        .eq('workspace_id', workspaceId);

    const identifiers = {
        task_id: taskId,
        recurrence_rule_id: recurrenceRuleId,
        occurrence_id: occurrenceId,
        calendar_event_id: calendarEventId
    };

    for (const [field, value] of Object.entries(identifiers)) {
        if (value !== undefined) {
            if (value === null) {
                query = query.is(field, null);
            } else {
                validateId(value);
                query = query.eq(field, value);
            }
        }
    }

    if (sourceType !== undefined) {
        if (!HISTORY_SOURCE_TYPES.includes(sourceType)) {
            throw new Error('INVALID_HISTORY_SOURCE');
        }

        query = query.eq('source_type', sourceType);
    }

    if (status !== undefined) {
        const statuses = Array.isArray(status)
            ? status
            : [status];

        if (statuses.length === 0) {
            return [];
        }

        for (const item of statuses) {
            if (!HISTORY_STATUSES.includes(item)) {
                throw new Error('INVALID_HISTORY_STATUS');
            }
        }

        query = query.in('final_status', statuses);
    }

    const fromDate = from !== undefined
        ? validateTimestamp(from)
        : null;

    const toDate = to !== undefined
        ? validateTimestamp(to)
        : null;

    if (fromDate && toDate && fromDate > toDate) {
        throw new Error('INVALID_HISTORY_DATE_RANGE');
    }

    if (fromDate) {
        query = query.gte('recorded_at', fromDate);
    }

    if (toDate) {
        query = query.lte('recorded_at', toDate);
    }

    const { data, error } = await query
        .order('recorded_at', {
            ascending: false
        })
        .order('id', {
            ascending: false
        })
        .range(offset, offset + limit - 1);

    if (error) {
        throw error;
    }

    return data ?? [];
}

/* =============================================
   GET SPECIFIC HISTORY RECORD
   ============================================= */

export async function getCompletionHistoryRecord(
    workspaceId,
    historyId
) {
    await verifyWorkspaceAccess(workspaceId);

    validateId(historyId, 'INVALID_HISTORY_ID');

    const { data, error } = await supabase
        .from(TABLE)
        .select(HISTORY_FIELDS)
        .eq('workspace_id', workspaceId)
        .eq('id', historyId)
        .single();

    if (error) {
        throw error;
    }

    return data;
}

/* =============================================
   SPECIALIZED HISTORY QUERIES
   ============================================= */

export async function getTaskCompletionHistory(
    workspaceId,
    taskId,
    options = {}
) {
    validateId(taskId, 'INVALID_TASK_ID');

    return getCompletionHistory(workspaceId, {
        ...options,
        taskId
    });
}

export async function getRecurrenceCompletionHistory(
    workspaceId,
    recurrenceRuleId,
    options = {}
) {
    validateId(
        recurrenceRuleId,
        'INVALID_RECURRENCE_RULE_ID'
    );

    return getCompletionHistory(workspaceId, {
        ...options,
        recurrenceRuleId
    });
}

export async function getOccurrenceCompletionHistory(
    workspaceId,
    occurrenceId,
    options = {}
) {
    validateId(
        occurrenceId,
        'INVALID_OCCURRENCE_ID'
    );

    return getCompletionHistory(workspaceId, {
        ...options,
        occurrenceId
    });
}

export async function getEventCompletionHistory(
    workspaceId,
    calendarEventId,
    options = {}
) {
    validateId(
        calendarEventId,
        'INVALID_CALENDAR_EVENT_ID'
    );

    return getCompletionHistory(workspaceId, {
        ...options,
        calendarEventId
    });
}

export async function getCompletedHistory(
    workspaceId,
    options = {}
) {
    return getCompletionHistory(workspaceId, {
        ...options,
        status: 'completed'
    });
}

export async function getPartialHistory(
    workspaceId,
    options = {}
) {
    return getCompletionHistory(workspaceId, {
        ...options,
        status: 'partial'
    });
}

export async function getMissedHistory(
    workspaceId,
    options = {}
) {
    return getCompletionHistory(workspaceId, {
        ...options,
        status: 'missed'
    });
}

/* =============================================
   MANUAL COMPLETION HISTORY

   Automatic task and occurrence history is
   generated by database triggers.

   This function creates manual records only.
   ============================================= */

export async function createManualCompletionHistory(
    workspaceId,
    values
) {
    await verifyWorkspaceAccess(workspaceId);

    validateObject(values);

    const allowedFields = [
        'title',
        'description',
        'notes',
        'final_status',
        'scheduled_at',
        'started_at',
        'finished_at',
        'estimated_minutes',
        'actual_minutes',
        'active_minutes',
        'passive_minutes',
        'physical_effort',
        'mental_effort',
        'energy_before',
        'energy_after',
        'reschedule_count',
        'completion_percentage'
    ];

    const payload = {
        workspace_id: workspaceId,
        source_type: 'manual'
    };

    for (const [field, value] of Object.entries(values)) {
        if (!allowedFields.includes(field)) {
            throw new Error(
                `HISTORY_FIELD_NOT_EDITABLE: ${field}`
            );
        }

        switch (field) {
            case 'title':
                payload[field] = validateText(
                    value,
                    250,
                    true
                );
                break;

            case 'description':
            case 'notes':
                payload[field] = validateText(
                    value,
                    20000
                );
                break;

            case 'final_status':
                if (!HISTORY_STATUSES.includes(value)) {
                    throw new Error(
                        'INVALID_HISTORY_STATUS'
                    );
                }

                payload[field] = value;
                break;

            case 'scheduled_at':
            case 'started_at':
            case 'finished_at':
                payload[field] = value === null
                    ? null
                    : validateTimestamp(value);
                break;

            case 'estimated_minutes':
            case 'actual_minutes':
            case 'active_minutes':
            case 'passive_minutes':
                payload[field] = value === null
                    ? null
                    : validateInteger(
                        value,
                        0,
                        2147483647,
                        'INVALID_HISTORY_DURATION'
                    );
                break;

            case 'physical_effort':
            case 'mental_effort':
                payload[field] = value === null
                    ? null
                    : validateInteger(
                        value,
                        0,
                        5,
                        'INVALID_HISTORY_EFFORT'
                    );
                break;

            case 'energy_before':
            case 'energy_after':
                payload[field] = value === null
                    ? null
                    : validateInteger(
                        value,
                        0,
                        100,
                        'INVALID_HISTORY_ENERGY'
                    );
                break;

            case 'completion_percentage':
                payload[field] = validateInteger(
                    value,
                    0,
                    100,
                    'INVALID_COMPLETION_PERCENTAGE'
                );
                break;

            case 'reschedule_count':
                payload[field] = validateInteger(
                    value,
                    0,
                    2147483647,
                    'INVALID_RESCHEDULE_COUNT'
                );
                break;
        }
    }

    if (!payload.title) {
        throw new Error('HISTORY_TITLE_REQUIRED');
    }

    payload.final_status =
        payload.final_status ?? 'completed';

    if (payload.final_status === 'completed') {
        payload.completion_percentage =
            payload.completion_percentage ?? 100;

        if (payload.completion_percentage !== 100) {
            throw new Error(
                'INVALID_COMPLETION_PERCENTAGE'
            );
        }

        payload.finished_at =
            payload.finished_at ??
            new Date().toISOString();

    } else if (payload.final_status === 'partial') {
        validateInteger(
            payload.completion_percentage,
            1,
            99,
            'INVALID_COMPLETION_PERCENTAGE'
        );

    } else {
        payload.completion_percentage =
            payload.completion_percentage ?? 0;

        if (payload.completion_percentage !== 0) {
            throw new Error(
                'INVALID_COMPLETION_PERCENTAGE'
            );
        }
    }

    if (
        payload.started_at &&
        payload.finished_at &&
        payload.finished_at < payload.started_at
    ) {
        throw new Error('INVALID_HISTORY_DATE_RANGE');
    }

    const { data, error } = await supabase
        .from(TABLE)
        .insert(payload)
        .select(HISTORY_FIELDS)
        .single();

    if (error) {
        throw error;
    }

    return data;
}

/* =============================================
   HISTORY STATISTICS
   ============================================= */

export async function getCompletionStatistics(
    workspaceId,
    options = {}
) {
    const records = [];
    const pageSize = 500;

    let offset = 0;

    while (true) {
        const page = await getCompletionHistory(
            workspaceId,
            {
                ...options,
                limit: pageSize,
                offset
            }
        );

        records.push(...page);

        if (page.length < pageSize) {
            break;
        }

        offset += pageSize;
    }

    const statistics = {
        total: records.length,
        completed: 0,
        partial: 0,
        cancelled: 0,
        missed: 0,
        skipped: 0,
        totalEstimatedMinutes: 0,
        totalActualMinutes: 0,
        totalActiveMinutes: 0,
        totalPassiveMinutes: 0,
        totalReschedules: 0,
        completionRate: 0,
        averageCompletionPercentage: null,
        averageActualMinutes: null,
        averagePhysicalEffort: null,
        averageMentalEffort: null,
        averageEnergyBefore: null,
        averageEnergyAfter: null
    };

    const averages = {
        completion_percentage: [],
        actual_minutes: [],
        physical_effort: [],
        mental_effort: [],
        energy_before: [],
        energy_after: []
    };

    for (const record of records) {
        if (HISTORY_STATUSES.includes(record.final_status)) {
            statistics[record.final_status]++;
        }

        statistics.totalEstimatedMinutes +=
            record.estimated_minutes ?? 0;

        statistics.totalActualMinutes +=
            record.actual_minutes ?? 0;

        statistics.totalActiveMinutes +=
            record.active_minutes ?? 0;

        statistics.totalPassiveMinutes +=
            record.passive_minutes ?? 0;

        statistics.totalReschedules +=
            record.reschedule_count ?? 0;

        for (const field of Object.keys(averages)) {
            if (Number.isFinite(record[field])) {
                averages[field].push(record[field]);
            }
        }
    }

    function average(values) {
        if (values.length === 0) {
            return null;
        }

        return Math.round(
            values.reduce((sum, value) => sum + value, 0)
            / values.length * 100
        ) / 100;
    }

    if (statistics.total > 0) {
        statistics.completionRate = Math.round(
            statistics.completed /
            statistics.total * 10000
        ) / 100;
    }

    statistics.averageCompletionPercentage =
        average(averages.completion_percentage);

    statistics.averageActualMinutes =
        average(averages.actual_minutes);

    statistics.averagePhysicalEffort =
        average(averages.physical_effort);

    statistics.averageMentalEffort =
        average(averages.mental_effort);

    statistics.averageEnergyBefore =
        average(averages.energy_before);

    statistics.averageEnergyAfter =
        average(averages.energy_after);

    return statistics;
}

/* =============================================
   DELETE HISTORY RECORD
   ============================================= */

export async function deleteCompletionHistory(
    workspaceId,
    historyId
) {
    await verifyWorkspaceAccess(workspaceId);

    validateId(historyId, 'INVALID_HISTORY_ID');

    const { data, error } = await supabase
        .from(TABLE)
        .delete()
        .eq('workspace_id', workspaceId)
        .eq('id', historyId)
        .select('id')
        .single();

    if (error) {
        throw error;
    }

    return data;
}
