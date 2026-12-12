/* =============================================
   STRUCTURA LIFE
   052.13.1 - Calendar View Foundations
   ============================================= */

import {
    registerView
} from '../core/view-manager.js';

import {
    getUserContext,
    subscribeToUserContext
} from '../core/user-context.js';

import {
    getLanguage,
    subscribeToLanguage
} from '../core/i18n.js';

import {
    getCalendars
} from '../services/calendar.service.js';


/* =============================================
   CALENDAR CONFIGURATION
   ============================================= */

const CALENDAR_VIEWS = Object.freeze([
    'day',
    'week',
    'month',
    'year'
]);

const DEFAULT_VIEW = 'month';

const LABELS = Object.freeze({
    fr: {
        title: 'Calendrier',
        description: 'Organisez votre temps à votre façon.',
        today: "Aujourd’hui",
        previous: 'Période précédente',
        next: 'Période suivante',
        day: 'Jour',
        week: 'Semaine',
        month: 'Mois',
        year: 'Année',
        calendars: 'Mes calendriers',
        loading: 'Chargement des calendriers…',
        empty: 'Aucun calendrier disponible.',
        error: 'Impossible de charger les calendriers.',
        retry: 'Réessayer',
        noWorkspace: 'Aucun espace de travail disponible.',
        preview: 'La grille du calendrier sera intégrée à la prochaine étape.'
    },

    en: {
        title: 'Calendar',
        description: 'Organize your time your way.',
        today: 'Today',
        previous: 'Previous period',
        next: 'Next period',
        day: 'Day',
        week: 'Week',
        month: 'Month',
        year: 'Year',
        calendars: 'My calendars',
        loading: 'Loading calendars…',
        empty: 'No calendars available.',
        error: 'Unable to load calendars.',
        retry: 'Try again',
        noWorkspace: 'No workspace available.',
        preview: 'The calendar grid will be integrated in the next step.'
    }
});


/* =============================================
   TRANSLATION UTILITIES
   ============================================= */

function label(key) {
    const language = getLanguage();

    return LABELS[language]?.[key]
        ?? LABELS.fr[key]
        ?? key;
}

function getCalendarLocale() {
    return getLanguage() === 'en'
        ? 'en-CA'
        : 'fr-CA';
}


/* =============================================
   DATE UTILITIES
   ============================================= */

function createDate(year, month, day) {
    const date = new Date(0);

    date.setFullYear(year, month, day);
    date.setHours(12, 0, 0, 0);

    return date;
}

function getToday() {
    const now = new Date();

    return createDate(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );
}

function addDays(date, amount) {
    return createDate(
        date.getFullYear(),
        date.getMonth(),
        date.getDate() + amount
    );
}

function addMonths(date, amount) {
    const target = createDate(
        date.getFullYear(),
        date.getMonth() + amount,
        1
    );

    const lastDay = createDate(
        target.getFullYear(),
        target.getMonth() + 1,
        0
    ).getDate();

    return createDate(
        target.getFullYear(),
        target.getMonth(),
        Math.min(date.getDate(), lastDay)
    );
}

function getWeekStart(date, weekStartsOn = 1) {
    const difference =
        (date.getDay() - weekStartsOn + 7) % 7;

    return addDays(date, -difference);
}


/* =============================================
   CALENDAR PERIOD
   ============================================= */

export function getCalendarPeriod(
    date,
    view,
    weekStartsOn = 1
) {
    if (
        !(date instanceof Date) ||
        Number.isNaN(date.getTime())
    ) {
        throw new Error('INVALID_CALENDAR_DATE');
    }

    if (!CALENDAR_VIEWS.includes(view)) {
        throw new Error('INVALID_CALENDAR_VIEW');
    }

    if (
        !Number.isInteger(weekStartsOn) ||
        weekStartsOn < 0 ||
        weekStartsOn > 6
    ) {
        throw new Error('INVALID_WEEK_START');
    }

    const year = date.getFullYear();
    const month = date.getMonth();

    switch (view) {
        case 'day':
            return {
                start: createDate(
                    year,
                    month,
                    date.getDate()
                ),
                end: createDate(
                    year,
                    month,
                    date.getDate()
                )
            };

        case 'week': {
            const start = getWeekStart(
                date,
                weekStartsOn
            );

            return {
                start,
                end: addDays(start, 6)
            };
        }

        case 'month':
            return {
                start: createDate(year, month, 1),
                end: createDate(year, month + 1, 0)
            };

        case 'year':
            return {
                start: createDate(year, 0, 1),
                end: createDate(year, 11, 31)
            };
    }
}


/* =============================================
   PERIOD FORMATTING
   ============================================= */

function formatPeriod(state) {
    const locale = getCalendarLocale();

    const { start, end } = getCalendarPeriod(
        state.selectedDate,
        state.view,
        state.weekStartsOn
    );

    switch (state.view) {
        case 'day':
            return new Intl.DateTimeFormat(
                locale,
                {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                }
            ).format(start);

        case 'week': {
            const formatter =
                new Intl.DateTimeFormat(
                    locale,
                    {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                    }
                );

            return formatter.formatRange(
                start,
                end
            );
        }

        case 'month':
            return new Intl.DateTimeFormat(
                locale,
                {
                    month: 'long',
                    year: 'numeric'
                }
            ).format(start);

        case 'year':
            return String(start.getFullYear());
    }
}


/* =============================================
   CALENDAR STATE
   ============================================= */

function createCalendarState() {
    return {
        view: DEFAULT_VIEW,
        selectedDate: getToday(),
        weekStartsOn: 1,
        workspaceId: null,
        calendars: [],
        selectedCalendarIds: new Set(),
        loading: false,
        error: null,
        requestVersion: 0,
        destroyed: false
    };
}


/* =============================================
   DOM UTILITIES
   ============================================= */

function createElement(
    tag,
    className = '',
    text = null
) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== null) {
        element.textContent = text;
    }

    return element;
}

function createButton(
    text,
    className = 'button button-secondary'
) {
    const button = createElement(
        'button',
        className,
        text
    );

    button.type = 'button';

    return button;
}


/* =============================================
   PERIOD NAVIGATION
   ============================================= */

function movePeriod(state, direction) {
    switch (state.view) {
        case 'day':
            state.selectedDate = addDays(
                state.selectedDate,
                direction
            );
            break;

        case 'week':
            state.selectedDate = addDays(
                state.selectedDate,
                direction * 7
            );
            break;

        case 'month':
            state.selectedDate = addMonths(
                state.selectedDate,
                direction
            );
            break;

        case 'year':
            state.selectedDate = addMonths(
                state.selectedDate,
                direction * 12
            );
            break;
    }
}


/* =============================================
   PAGE HEADER
   ============================================= */

function createCalendarHeader() {
    const header = createElement(
        'header',
        'calendar-page-header'
    );

    const title = createElement(
        'h1',
        'calendar-page-title',
        label('title')
    );

    const description = createElement(
        'p',
        'calendar-page-description',
        label('description')
    );

    header.append(title, description);

    return header;
}


/* =============================================
   CALENDAR TOOLBAR
   ============================================= */

function createCalendarToolbar(
    state,
    refresh
) {
    const toolbar = createElement(
        'div',
        'calendar-toolbar'
    );

    const navigation = createElement(
        'div',
        'calendar-period-navigation'
    );

    const previousButton = createButton(
        '‹',
        'button button-icon calendar-previous'
    );

    previousButton.setAttribute(
        'aria-label',
        label('previous')
    );

    previousButton.title = label('previous');

    previousButton.addEventListener(
        'click',
        () => {
            movePeriod(state, -1);
            refresh();
        }
    );

    const nextButton = createButton(
        '›',
        'button button-icon calendar-next'
    );

    nextButton.setAttribute(
        'aria-label',
        label('next')
    );

    nextButton.title = label('next');

    nextButton.addEventListener(
        'click',
        () => {
            movePeriod(state, 1);
            refresh();
        }
    );

    const todayButton = createButton(
        label('today')
    );

    todayButton.addEventListener(
        'click',
        () => {
            state.selectedDate = getToday();
            refresh();
        }
    );

    const periodTitle = createElement(
        'h2',
        'calendar-period-title',
        formatPeriod(state)
    );

    periodTitle.setAttribute(
        'aria-live',
        'polite'
    );

    navigation.append(
        previousButton,
        todayButton,
        nextButton,
        periodTitle
    );

    const viewSelector = createElement(
        'div',
        'calendar-view-selector'
    );

    viewSelector.setAttribute(
        'role',
        'group'
    );

    viewSelector.setAttribute(
        'aria-label',
        label('title')
    );

    for (const view of CALENDAR_VIEWS) {
        const active = state.view === view;

        const button = createButton(
            label(view),
            active
                ? 'button button-primary calendar-view-button active'
                : 'button button-secondary calendar-view-button'
        );

        button.dataset.calendarView = view;

        button.setAttribute(
            'aria-pressed',
            String(active)
        );

        button.addEventListener(
            'click',
            () => {
                if (state.view === view) {
                    return;
                }

                state.view = view;
                refresh();
            }
        );

        viewSelector.append(button);
    }

    toolbar.append(
        navigation,
        viewSelector
    );

    return toolbar;
}


/* =============================================
   CALENDAR LIST
   ============================================= */

function createCalendarList(
    state,
    refresh,
    retry
) {
    const sidebar = createElement(
        'aside',
        'calendar-sidebar card'
    );

    const title = createElement(
        'h2',
        'calendar-sidebar-title',
        label('calendars')
    );

    sidebar.append(title);

    if (state.loading) {
        const message = createElement(
            'p',
            'calendar-loading',
            label('loading')
        );

        message.setAttribute('role', 'status');

        sidebar.append(message);

        return sidebar;
    }

    if (state.error) {
        const message = createElement(
            'p',
            'calendar-error',
            label('error')
        );

        message.setAttribute('role', 'alert');

        const retryButton = createButton(
            label('retry')
        );

        retryButton.addEventListener(
            'click',
            retry
        );

        sidebar.append(
            message,
            retryButton
        );

        return sidebar;
    }

    if (!state.workspaceId) {
        sidebar.append(
            createElement(
                'p',
                'calendar-empty',
                label('noWorkspace')
            )
        );

        return sidebar;
    }

    if (state.calendars.length === 0) {
        sidebar.append(
            createElement(
                'p',
                'calendar-empty',
                label('empty')
            )
        );

        return sidebar;
    }

    const list = createElement(
        'div',
        'calendar-list'
    );

    for (const calendar of state.calendars) {
        const item = createElement(
            'label',
            'calendar-list-item'
        );

        const checkbox =
            document.createElement('input');

        checkbox.type = 'checkbox';

        checkbox.checked =
            state.selectedCalendarIds.has(
                calendar.id
            );

        checkbox.addEventListener(
            'change',
            () => {
                if (checkbox.checked) {
                    state.selectedCalendarIds.add(
                        calendar.id
                    );
                } else {
                    state.selectedCalendarIds.delete(
                        calendar.id
                    );
                }

                refresh();
            }
        );

        const color = createElement(
            'span',
            'calendar-color-indicator'
        );

        const validColor =
            /^#[0-9a-f]{6}$/i.test(
                calendar.color ?? ''
            );

        color.style.backgroundColor =
            validColor
                ? calendar.color
                : '#10B981';

        color.setAttribute(
            'aria-hidden',
            'true'
        );

        const icon = createElement(
            'span',
            'calendar-list-icon',
            calendar.icon || '📅'
        );

        icon.setAttribute(
            'aria-hidden',
            'true'
        );

        const name = createElement(
            'span',
            'calendar-list-name',
            calendar.name
        );

        item.append(
            checkbox,
            color,
            icon,
            name
        );

        list.append(item);
    }

    sidebar.append(list);

    return sidebar;
}


/* =============================================
   CALENDAR CONTENT FOUNDATION
   ============================================= */

function createCalendarContent(state) {
    const content = createElement(
        'section',
        'calendar-main-content card'
    );

    content.dataset.calendarView = state.view;

    const period = getCalendarPeriod(
        state.selectedDate,
        state.view,
        state.weekStartsOn
    );

    const formatLocalDate = date => {
        const year = String(
            date.getFullYear()
        ).padStart(4, '0');

        const month = String(
            date.getMonth() + 1
        ).padStart(2, '0');

        const day = String(
            date.getDate()
        ).padStart(2, '0');

        return `${year}-${month}-${day}`;
    };

    content.dataset.periodStart =
        formatLocalDate(period.start);

    content.dataset.periodEnd =
        formatLocalDate(period.end);

    const grid = createElement(
        'div',
        `calendar-grid calendar-grid-${state.view}`
    );

    const placeholder = createElement(
        'div',
        'calendar-grid-placeholder'
    );

    const icon = createElement(
        'span',
        'calendar-placeholder-icon',
        '📅'
    );

    icon.setAttribute(
        'aria-hidden',
        'true'
    );

    const title = createElement(
        'h3',
        'calendar-placeholder-title',
        formatPeriod(state)
    );

    const message = createElement(
        'p',
        'calendar-placeholder-description',
        label('preview')
    );

    placeholder.append(
        icon,
        title,
        message
    );

    grid.append(placeholder);
    content.append(grid);

    return content;
}


/* =============================================
   LOAD WORKSPACE CALENDARS
   ============================================= */

async function loadWorkspaceCalendars(
    state,
    refresh
) {
    const version = ++state.requestVersion;

    const workspaceId = state.workspaceId;

    state.loading = Boolean(workspaceId);
    state.error = null;

    refresh();

    if (!workspaceId) {
        return;
    }

    try {
        const calendars = await getCalendars(
            workspaceId
        );

        if (
            state.destroyed ||
            version !== state.requestVersion
        ) {
            return;
        }

        state.calendars = calendars;

        state.selectedCalendarIds = new Set(
            calendars
                .filter(
                    calendar =>
                        calendar.is_visible !== false
                )
                .map(calendar => calendar.id)
        );

    } catch (error) {
        if (
            state.destroyed ||
            version !== state.requestVersion
        ) {
            return;
        }

        state.error = error;

        console.error(
            '[Structura Life] Calendar loading failed:',
            error
        );

    } finally {
        if (
            !state.destroyed &&
            version === state.requestVersion
        ) {
            state.loading = false;
            refresh();
        }
    }
}


/* =============================================
   RENDER CALENDAR VIEW
   ============================================= */

export function renderCalendarView({
    container
}) {
    const state = createCalendarState();

    const root = createElement(
        'section',
        'calendar-page page-container'
    );

    container.replaceChildren(root);

    function refresh() {
        if (state.destroyed) {
            return;
        }

        const header = createCalendarHeader();

        const toolbar = createCalendarToolbar(
            state,
            refresh
        );

        const layout = createElement(
            'div',
            'calendar-layout'
        );

        const sidebar = createCalendarList(
            state,
            refresh,
            () => loadWorkspaceCalendars(
                state,
                refresh
            )
        );

        const content = createCalendarContent(
            state
        );

        layout.append(
            sidebar,
            content
        );

        root.replaceChildren(
            header,
            toolbar,
            layout
        );
    }

    function synchronizeContext(context) {
        if (state.destroyed) {
            return;
        }

        const workspaceId =
            context?.activeWorkspace?.id ?? null;

        const weekStartsOn =
            context?.preferences?.week_starts_on;

        if (
            Number.isInteger(weekStartsOn) &&
            weekStartsOn >= 0 &&
            weekStartsOn <= 6
        ) {
            state.weekStartsOn = weekStartsOn;
        } else {
            state.weekStartsOn = 1;
        }

        if (workspaceId !== state.workspaceId) {
            state.workspaceId = workspaceId;
            state.calendars = [];
            state.selectedCalendarIds.clear();

            loadWorkspaceCalendars(
                state,
                refresh
            );

            return;
        }

        refresh();
    }

    synchronizeContext(
        getUserContext()
    );

    const unsubscribeContext =
        subscribeToUserContext(
            synchronizeContext
        );

    const unsubscribeLanguage =
        subscribeToLanguage(refresh);

    return function cleanupCalendarView() {
        state.destroyed = true;
        state.requestVersion++;

        unsubscribeContext?.();
        unsubscribeLanguage?.();

        root.replaceChildren();
        root.remove();
    };
}


/* =============================================
   REGISTER CALENDAR VIEW
   ============================================= */

export function registerCalendarView() {
    registerView(
        '/calendar',
        renderCalendarView
    );
}
