/* =============================================
   STRUCTURA LIFE
   052.12.1 - Calendar Service
   ============================================= */

import { supabase } from '../config/supabase.js';

import {
    requireAuthentication
} from '../core/session.js';


/* =============================================
   CALENDAR CONFIGURATION
   ============================================= */

const CALENDAR_FIELDS = [
    'id',
    'workspace_id',
    'created_by',
    'name',
    'description',
    'calendar_type',
    'icon',
    'color',
    'timezone',
    'is_default',
    'is_visible',
    'is_archived',
    'sort_order',
    'created_at',
    'updated_at'
].join(',');

const CATEGORY_FIELDS = [
    'id',
    'workspace_id',
    'created_by',
    'name',
    'description',
    'icon',
    'color',
    'is_favorite',
    'is_archived',
    'sort_order',
    'created_at',
    'updated_at'
].join(',');

const EVENT_FIELDS = [
    'id',
    'workspace_id',
    'calendar_id',
    'category_id',
    'task_id',
    'created_by',
    'title',
    'description',
    'event_type',
    'status',
    'priority',
    'scheduling_mode',
    'icon',
    'color',
    'timezone',
    'all_day',
    'start_date',
    'end_date',
    'starts_at',
    'ends_at',
    'location',
    'notes',
    'preparation_minutes',
    'travel_before_minutes',
    'travel_after_minutes',
    'is_locked',
    'completed_at',
    'created_at',
    'updated_at'
].join(',');


/* =============================================
   AUTHORIZED CALENDAR FIELDS
   ============================================= */

const CALENDAR_INSERT_FIELDS = Object.freeze([
    'name',
    'description',
    'calendar_type',
    'icon',
    'color',
    'timezone',
    'is_visible',
    'sort_order'
]);

const CALENDAR_UPDATE_FIELDS = Object.freeze([
    'name',
    'description',
    'icon',
    'color',
    'timezone',
    'is_visible',
    'is_archived',
    'sort_order'
]);


/* =============================================
   AUTHORIZED CATEGORY FIELDS
   ============================================= */

const CATEGORY_INSERT_FIELDS = Object.freeze([
    'name',
    'description',
    'icon',
    'color',
    'is_favorite',
    'sort_order'
]);

const CATEGORY_UPDATE_FIELDS = Object.freeze([
    'name',
    'description',
    'icon',
    'color',
    'is_favorite',
    'is_archived',
    'sort_order'
]);


/* =============================================
   AUTHORIZED EVENT FIELDS
   ============================================= */

const EVENT_EDITABLE_FIELDS = Object.freeze([
    'calendar_id',
    'category_id',
    'task_id',
    'title',
    'description',
    'event_type',
    'status',
    'priority',
    'scheduling_mode',
    'icon',
    'color',
    'timezone',
    'all_day',
    'start_date',
    'end_date',
    'starts_at',
    'ends_at',
    'location',
    'notes',
    'preparation_minutes',
    'travel_before_minutes',
    'travel_after_minutes',
    'is_locked'
]);


/* =============================================
   VALIDATION CONFIGURATION
   ============================================= */

const BOOLEAN_FIELDS = Object.freeze([
    'is_visible',
    'is_archived',
    'is_favorite',
    'all_day',
    'is_locked'
]);

const INTEGER_FIELDS = Object.freeze([
    'sort_order',
    'preparation_minutes',
    'travel_before_minutes',
    'travel_after_minutes'
]);

const UUID_FIELDS = Object.freeze([
    'calendar_id',
    'category_id',
    'task_id'
]);

const DATE_FIELDS = Object.freeze([
    'start_date',
    'end_date'
]);

const TIMESTAMP_FIELDS = Object.freeze([
    'starts_at',
    'ends_at'
]);

const REQUIRED_TEXT_FIELDS = Object.freeze([
    'name',
    'title',
    'icon',
    'calendar_type',
    'event_type',
    'status',
    'priority',
    'scheduling_mode',
    'timezone'
]);


/* =============================================
   UUID VALIDATION
   ============================================= */

function validateId(value, errorCode) {
    if (
        typeof value !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
            .test(value)
    ) {
        throw new Error(errorCode);
    }
}

function validateWorkspaceId(workspaceId) {
    validateId(
        workspaceId,
        'INVALID_WORKSPACE_ID'
    );
}

function validateCalendarId(calendarId) {
    validateId(
        calendarId,
        'INVALID_CALENDAR_ID'
    );
}

function validateCategoryId(categoryId) {
    validateId(
        categoryId,
        'INVALID_CATEGORY_ID'
    );
}

function validateEventId(eventId) {
    validateId(
        eventId,
        'INVALID_EVENT_ID'
    );
}


/* =============================================
   DATE VALIDATION
   ============================================= */

function validateDate(value) {
    if (
        typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        throw new Error('INVALID_DATE');
    }

    const date = new Date(
        `${value}T00:00:00.000Z`
    );

    if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value
    ) {
        throw new Error('INVALID_DATE');
    }

    return value;
}

function validateTimestamp(value) {
    if (
        typeof value !== 'string' ||
        !/T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
    ) {
        throw new Error('INVALID_TIMESTAMP');
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        throw new Error('INVALID_TIMESTAMP');
    }

    return date.toISOString();
}


/* =============================================
   TIMEZONE VALIDATION
   ============================================= */

function validateTimezone(value) {
    try {
        new Intl.DateTimeFormat('en-CA', {
            timeZone: value
        });

        return value;

    } catch {
        throw new Error('INVALID_TIMEZONE');
    }
}


/* =============================================
   PAYLOAD VALIDATION
   ============================================= */

function preparePayload(
    values,
    allowedFields,
    {
        allowEmpty = false,
        nullableColor = false
    } = {}
) {
    if (
        !values ||
        typeof values !== 'object' ||
        Array.isArray(values)
    ) {
        throw new TypeError('INVALID_PAYLOAD');
    }

    const payload = {};

    for (
        const [field, value]
        of Object.entries(values)
    ) {
        if (!allowedFields.includes(field)) {
            throw new Error(
                `FIELD_NOT_EDITABLE: ${field}`
            );
        }

        if (BOOLEAN_FIELDS.includes(field)) {
            if (typeof value !== 'boolean') {
                throw new Error(
                    `INVALID_BOOLEAN: ${field}`
                );
            }

            payload[field] = value;
            continue;
        }

        if (INTEGER_FIELDS.includes(field)) {
            if (
                !Number.isSafeInteger(value) ||
                value < 0 ||
                value > 2147483647
            ) {
                throw new Error(
                    `INVALID_INTEGER: ${field}`
                );
            }

            payload[field] = value;
            continue;
        }

        if (UUID_FIELDS.includes(field)) {
            if (
                value === null &&
                field !== 'calendar_id'
            ) {
                payload[field] = null;
                continue;
            }

            validateId(
                value,
                `INVALID_ID: ${field}`
            );

            payload[field] = value;
            continue;
        }

        if (DATE_FIELDS.includes(field)) {
            payload[field] =
                value === null
                    ? null
                    : validateDate(value);

            continue;
        }

        if (TIMESTAMP_FIELDS.includes(field)) {
            payload[field] =
                value === null
                    ? null
                    : validateTimestamp(value);

            continue;
        }

        if (field === 'color') {
            if (
                value === null &&
                nullableColor
            ) {
                payload.color = null;
                continue;
            }

            if (
                typeof value !== 'string' ||
                !/^#[0-9a-f]{6}$/i.test(value)
            ) {
                throw new Error('INVALID_COLOR');
            }

            payload.color = value.toUpperCase();
            continue;
        }

        if (typeof value !== 'string') {
            throw new Error(
                `INVALID_TEXT: ${field}`
            );
        }

        const text = value.trim();

        if (
            REQUIRED_TEXT_FIELDS.includes(field) &&
            !text
        ) {
            throw new Error(
                `REQUIRED_FIELD: ${field}`
            );
        }

        if (field === 'timezone') {
            payload.timezone =
                validateTimezone(text);

            continue;
        }

        payload[field] = text;
    }

    if (
        !allowEmpty &&
        Object.keys(payload).length === 0
    ) {
        throw new Error('EMPTY_PAYLOAD');
    }

    return payload;
}


/* =============================================
   GET CALENDARS
   ============================================= */

export async function getCalendars(
    workspaceId,
    {
        includeArchived = false
    } = {}
) {
    requireAuthentication();
    validateWorkspaceId(workspaceId);

    let query = supabase
        .from('calendars')
        .select(CALENDAR_FIELDS)
        .eq('workspace_id', workspaceId);

    if (!includeArchived) {
        query = query.eq(
            'is_archived',
            false
        );
    }

    const { data, error } = await query
        .order('is_default', {
            ascending: false
        })
        .order('sort_order', {
            ascending: true
        })
        .order('name', {
            ascending: true
        });

    if (error) {
        throw error;
    }

    return data ?? [];
}


/* =============================================
   GET SPECIFIC CALENDAR
   ============================================= */

export async function getCalendar(
    workspaceId,
    calendarId
) {
    requireAuthentication();
    validateWorkspaceId(workspaceId);
    validateCalendarId(calendarId);

    const { data, error } = await supabase
        .from('calendars')
        .select(CALENDAR_FIELDS)
        .eq('workspace_id', workspaceId)
        .eq('id', calendarId)
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   GET DEFAULT CALENDAR
   ============================================= */

export async function getDefaultCalendar(
    workspaceId
) {
    requireAuthentication();
    validateWorkspaceId(workspaceId);

    const { data, error } = await supabase
        .from('calendars')
        .select(CALENDAR_FIELDS)
        .eq('workspace_id', workspaceId)
        .eq('is_default', true)
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data ?? null;
}


/* =============================================
   CREATE CALENDAR
   ============================================= */

export async function createCalendar(
    workspaceId,
    values
) {
    requireAuthentication();
    validateWorkspaceId(workspaceId);

    const payload = preparePayload(
        values,
        CALENDAR_INSERT_FIELDS
    );

    if (!payload.name) {
        throw new Error(
            'CALENDAR_NAME_REQUIRED'
        );
    }

    const { data, error } = await supabase
        .from('calendars')
        .insert({
            ...payload,
            workspace_id: workspaceId
        })
        .select(CALENDAR_FIELDS)
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   UPDATE CALENDAR
   ============================================= */

export async function updateCalendar(
    workspaceId,
    calendarId,
    updates
) {
    requireAuthentication();
    validateWorkspaceId(workspaceId);
    validateCalendarId(calendarId);

    const payload = preparePayload(
        updates,
        CALENDAR_UPDATE_FIELDS
    );

    let query = supabase
        .from('calendars')
        .update(payload)
        .eq('workspace_id', workspaceId)
        .eq('id', calendarId);

    if (payload.is_archived === true) {
        query = query.eq('is_default', false);
    }

    const { data, error } = await query
        .select(CALENDAR_FIELDS)
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   CALENDAR VISIBILITY
   ============================================= */

export async function setCalendarVisibility(
    workspaceId,
    calendarId,
    isVisible
) {
    return updateCalendar(
        workspaceId,
        calendarId,
        {
            is_visible: isVisible
        }
    );
}


/* =============================================
   ARCHIVE CALENDAR
   ============================================= */

export async function archiveCalendar(
    workspaceId,
    calendarId
) {
    return updateCalendar(
        workspaceId,
        calendarId,
        {
            is_archived: true
        }
    );
}


/* =============================================
   RESTORE CALENDAR
   ============================================= */

export async function restoreCalendar(
    workspaceId,
    calendarId
) {
    return updateCalendar(
        workspaceId,
        calendarId,
        {
            is_archived: false
        }
    );
}


/* =============================================
   DELETE CALENDAR
   ============================================= */

export async function deleteCalendar(
    workspaceId,
    calendarId
) {
    requireAuthentication();
    validateWorkspaceId(workspaceId);
    validateCalendarId(calendarId);

    const { data, error } = await supabase
        .from('calendars')
        .delete()
        .eq('workspace_id', workspaceId)
        .eq('id', calendarId)
        .eq('is_default', false)
        .select('id')
        .maybeSingle();

    if (error) {
        throw error;
    }

    if (!data) {
        throw new Error(
            'CALENDAR_DELETE_NOT_ALLOWED'
        );
    }

    return data;
}


/* =============================================
   GET CALENDAR CATEGORIES
   ============================================= */

export async function getCalendarCategories(
    workspaceId,
    {
        includeArchived = false,
        favoritesOnly = false
    } = {}
) {
    requireAuthentication();
    validateWorkspaceId(workspaceId);

    let query = supabase
        .from('calendar_categories')
        .select(CATEGORY_FIELDS)
        .eq('workspace_id', workspaceId);

    if (!includeArchived) {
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

    const { data, error } = await query
        .order('is_favorite', {
            ascending: false
        })
        .order('sort_order', {
            ascending: true
        })
        .order('name', {
            ascending: true
        });

    if (error) {
        throw error;
    }

    return data ?? [];
}


/* =============================================
   GET SPECIFIC CATEGORY
   ============================================= */

export async function getCalendarCategory(
    workspaceId,
    categoryId
) {
    requireAuthentication();
    validateWorkspaceId(workspaceId);
    validateCategoryId(categoryId);

    const { data, error } = await supabase
        .from('calendar_categories')
        .select(CATEGORY_FIELDS)
        .eq('workspace_id', workspaceId)
        .eq('id', categoryId)
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   CREATE CATEGORY
   ============================================= */

export async function createCalendarCategory(
    workspaceId,
    values
) {
    requireAuthentication();
    validateWorkspaceId(workspaceId);

    const payload = preparePayload(
        values,
        CATEGORY_INSERT_FIELDS
    );

    if (!payload.name) {
        throw new Error(
            'CATEGORY_NAME_REQUIRED'
        );
    }

    const { data, error } = await supabase
        .from('calendar_categories')
        .insert({
            ...payload,
            workspace_id: workspaceId
        })
        .select(CATEGORY_FIELDS)
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   UPDATE CATEGORY
   ============================================= */

export async function updateCalendarCategory(
    workspaceId,
    categoryId,
    updates
) {
    requireAuthentication();
    validateWorkspaceId(workspaceId);
    validateCategoryId(categoryId);

    const payload = preparePayload(
        updates,
        CATEGORY_UPDATE_FIELDS
    );

    const { data, error } = await supabase
        .from('calendar_categories')
        .update(payload)
        .eq('workspace_id', workspaceId)
        .eq('id', categoryId)
        .select(CATEGORY_FIELDS)
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   CATEGORY FAVORITES
   ============================================= */

export async function setCategoryFavorite(
    workspaceId,
    categoryId,
    isFavorite
) {
    return updateCalendarCategory(
        workspaceId,
        categoryId,
        {
            is_favorite: isFavorite
        }
    );
}


/* =============================================
   ARCHIVE CATEGORY
   ============================================= */

export async function archiveCalendarCategory(
    workspaceId,
    categoryId
) {
    return updateCalendarCategory(
        workspaceId,
        categoryId,
        {
            is_archived: true
        }
    );
}


/* =============================================
   RESTORE CATEGORY
   ============================================= */

export async function restoreCalendarCategory(
    workspaceId,
    categoryId
) {
    return updateCalendarCategory(
        workspaceId,
        categoryId,
        {
            is_archived: false
        }
    );
}


/* =============================================
   DELETE CATEGORY
   ============================================= */

export async function deleteCalendarCategory(
    workspaceId,
    categoryId
) {
    requireAuthentication();
    validateWorkspaceId(workspaceId);
    validateCategoryId(categoryId);

    const { data, error } = await supabase
        .from('calendar_categories')
        .delete()
        .eq('workspace_id', workspaceId)
        .eq('id', categoryId)
        .select('id')
        .maybeSingle();

    if (error) {
        throw error;
    }

    if (!data) {
        throw new Error(
            'CATEGORY_DELETE_NOT_ALLOWED'
        );
    }

    return data;
}


/* =============================================
   GET CALENDAR EVENTS
   ============================================= */

export async function getCalendarEvents(
    workspaceId,
    {
        calendarId = null,
        categoryId = null,
        status = null,
        startDate = null,
        endDate = null,
        rangeStart = null,
        rangeEnd = null
    } = {}
) {
    requireAuthentication();
    validateWorkspaceId(workspaceId);

    let query = supabase
        .from('calendar_events')
        .select(EVENT_FIELDS)
        .eq('workspace_id', workspaceId);

    if (calendarId !== null) {
        validateCalendarId(calendarId);

        query = query.eq(
            'calendar_id',
            calendarId
        );
    }

    if (categoryId !== null) {
        validateCategoryId(categoryId);

        query = query.eq(
            'category_id',
            categoryId
        );
    }

    if (status !== null) {
        if (
            typeof status !== 'string' ||
            !status.trim()
        ) {
            throw new Error(
                'INVALID_EVENT_STATUS'
            );
        }

        query = query.eq('status', status);
    }

    const hasDateRange =
        startDate !== null ||
        endDate !== null;

    const hasTimeRange =
        rangeStart !== null ||
        rangeEnd !== null;

    if (hasDateRange || hasTimeRange) {
        if (
            !startDate ||
            !endDate ||
            !rangeStart ||
            !rangeEnd
        ) {
            throw new Error(
                'INCOMPLETE_CALENDAR_RANGE'
            );
        }

        const fromDate = validateDate(startDate);
        const toDate = validateDate(endDate);

        const fromTime =
            validateTimestamp(rangeStart);

        const toTime =
            validateTimestamp(rangeEnd);

        if (
            fromDate > toDate ||
            fromTime >= toTime
        ) {
            throw new Error(
                'INVALID_CALENDAR_RANGE'
            );
        }

        query = query.or([
            `and(all_day.eq.true,start_date.lte.${toDate},end_date.gte.${fromDate})`,
            `and(all_day.eq.true,end_date.is.null,start_date.gte.${fromDate},start_date.lte.${toDate})`,
            `and(all_day.eq.false,starts_at.lt.${toTime},ends_at.gt.${fromTime})`,
            `and(all_day.eq.false,ends_at.is.null,starts_at.gte.${fromTime},starts_at.lt.${toTime})`
        ].join(','));
    }

    const { data, error } = await query
        .order('start_date', {
            ascending: true,
            nullsFirst: false
        })
        .order('starts_at', {
            ascending: true,
            nullsFirst: false
        })
        .order('id', {
            ascending: true
        });

    if (error) {
        throw error;
    }

    return data ?? [];
}


/* =============================================
   GET SPECIFIC EVENT
   ============================================= */

export async function getCalendarEvent(
    workspaceId,
    eventId
) {
    requireAuthentication();
    validateWorkspaceId(workspaceId);
    validateEventId(eventId);

    const { data, error } = await supabase
        .from('calendar_events')
        .select(EVENT_FIELDS)
        .eq('workspace_id', workspaceId)
        .eq('id', eventId)
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   EVENT SCHEDULE VALIDATION
   ============================================= */

function validateEventSchedule(event) {
    if (event.all_day === true) {
        if (!event.start_date) {
            throw new Error(
                'EVENT_START_DATE_REQUIRED'
            );
        }

        if (
            event.end_date &&
            event.end_date < event.start_date
        ) {
            throw new Error(
                'INVALID_EVENT_DATE_RANGE'
            );
        }

    } else {
        if (!event.starts_at) {
            throw new Error(
                'EVENT_START_TIME_REQUIRED'
            );
        }

        if (
            event.ends_at &&
            new Date(event.ends_at).getTime() <=
            new Date(event.starts_at).getTime()
        ) {
            throw new Error(
                'INVALID_EVENT_TIME_RANGE'
            );
        }
    }
}


/* =============================================
   EVENT ASSOCIATION VALIDATION
   ============================================= */

async function validateEventAssociations(
    workspaceId,
    payload
) {
    if (payload.calendar_id) {
        await getCalendar(
            workspaceId,
            payload.calendar_id
        );
    }

    if (payload.category_id) {
        await getCalendarCategory(
            workspaceId,
            payload.category_id
        );
    }

    if (payload.task_id) {
        const { error } = await supabase
            .from('tasks')
            .select('id')
            .eq('workspace_id', workspaceId)
            .eq('id', payload.task_id)
            .single();

        if (error) {
            throw error;
        }
    }
}


/* =============================================
   CREATE CALENDAR EVENT
   ============================================= */

export async function createCalendarEvent(
    workspaceId,
    values
) {
    requireAuthentication();
    validateWorkspaceId(workspaceId);

    const payload = preparePayload(
        values,
        EVENT_EDITABLE_FIELDS,
        {
            nullableColor: true
        }
    );

    if (!payload.title) {
        throw new Error(
            'EVENT_TITLE_REQUIRED'
        );
    }

    if (!payload.calendar_id) {
        const calendar =
            await getDefaultCalendar(
                workspaceId
            );

        if (!calendar) {
            throw new Error(
                'DEFAULT_CALENDAR_NOT_FOUND'
            );
        }

        payload.calendar_id = calendar.id;
    }

    validateEventSchedule(payload);

    await validateEventAssociations(
        workspaceId,
        payload
    );

    const { data, error } = await supabase
        .from('calendar_events')
        .insert({
            ...payload,
            workspace_id: workspaceId
        })
        .select(EVENT_FIELDS)
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   UPDATE CALENDAR EVENT
   ============================================= */

export async function updateCalendarEvent(
    workspaceId,
    eventId,
    updates
) {
    requireAuthentication();
    validateWorkspaceId(workspaceId);
    validateEventId(eventId);

    const payload = preparePayload(
        updates,
        EVENT_EDITABLE_FIELDS,
        {
            nullableColor: true
        }
    );

    const currentEvent =
        await getCalendarEvent(
            workspaceId,
            eventId
        );

    const unlockOnly =
        Object.keys(payload).length === 1 &&
        payload.is_locked === false;

    if (
        currentEvent.is_locked &&
        !unlockOnly
    ) {
        throw new Error('EVENT_IS_LOCKED');
    }

    validateEventSchedule({
        ...currentEvent,
        ...payload
    });

    await validateEventAssociations(
        workspaceId,
        payload
    );

    let query = supabase
        .from('calendar_events')
        .update(payload)
        .eq('workspace_id', workspaceId)
        .eq('id', eventId)
        .eq(
            'is_locked',
            currentEvent.is_locked
        );

    const { data, error } = await query
        .select(EVENT_FIELDS)
        .single();

    if (error) {
        throw error;
    }

    return data;
}


/* =============================================
   EVENT STATUS
   ============================================= */

export async function setCalendarEventStatus(
    workspaceId,
    eventId,
    status
) {
    return updateCalendarEvent(
        workspaceId,
        eventId,
        {
            status
        }
    );
}


/* =============================================
   EVENT LOCKING
   ============================================= */

export async function setCalendarEventLocked(
    workspaceId,
    eventId,
    isLocked
) {
    return updateCalendarEvent(
        workspaceId,
        eventId,
        {
            is_locked: isLocked
        }
    );
}


/* =============================================
   DELETE CALENDAR EVENT
   ============================================= */

export async function deleteCalendarEvent(
    workspaceId,
    eventId
) {
    requireAuthentication();
    validateWorkspaceId(workspaceId);
    validateEventId(eventId);

    const { data, error } = await supabase
        .from('calendar_events')
        .delete()
        .eq('workspace_id', workspaceId)
        .eq('id', eventId)
        .eq('is_locked', false)
        .select('id')
        .maybeSingle();

    if (error) {
        throw error;
    }

    if (!data) {
        throw new Error(
            'EVENT_DELETE_NOT_ALLOWED'
        );
    }

    return data;
}
