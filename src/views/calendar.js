/* =============================================
   STRUCTURA LIFE
   052.13.2 - Calendar Views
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
   CONFIGURATION
   ============================================= */

const CALENDAR_VIEWS = Object.freeze([
    'day',
    'week',
    'month',
    'year'
]);

const DEFAULT_VIEW = 'month';

const HOURS = Object.freeze(
    Array.from(
        { length: 24 },
        (_, index) => index
    )
);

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
        allDay: 'Toute la journée',
        time: 'Heure',
        selectedDate: 'Date sélectionnée',
        openDay: 'Afficher la journée',
        openMonth: 'Afficher le mois',
        selectAll: 'Tout sélectionner',
        deselectAll: 'Tout désélectionner',
        weekend: 'Fin de semaine'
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
        allDay: 'All day',
        time: 'Time',
        selectedDate: 'Selected date',
        openDay: 'Open day',
        openMonth: 'Open month',
        selectAll: 'Select all',
        deselectAll: 'Deselect all',
        weekend: 'Weekend'
    }
});


/* =============================================
   TRANSLATION
   ============================================= */

function label(key) {
    return LABELS[getLanguage()]?.[key]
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

function isSameDate(first, second) {
    return (
        first.getFullYear() === second.getFullYear() &&
        first.getMonth() === second.getMonth() &&
        first.getDate() === second.getDate()
    );
}

function isWeekend(date) {
    return [0, 6].includes(date.getDay());
}

function formatLocalDate(date) {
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
}

function formatFullDate(date) {
    return new Intl.DateTimeFormat(
        getCalendarLocale(),
        {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        }
    ).format(date);
}

function formatHour(hour, timeFormat = '24h') {
    const date = createDate(2026, 0, 1);

    date.setHours(hour, 0, 0, 0);

    return new Intl.DateTimeFormat(
        getCalendarLocale(),
        {
            hour: 'numeric',
            minute: '2-digit',
            hourCycle: timeFormat === '12h'
                ? 'h12'
                : 'h23'
        }
    ).format(date);
}


/* =============================================
   CALENDAR PERIODS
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
   MONTH GRID GENERATION
   ============================================= */

export function getMonthGridDates(
    date,
    weekStartsOn = 1
) {
    const { start } = getCalendarPeriod(
        date,
        'month',
        weekStartsOn
    );

    const gridStart = getWeekStart(
        start,
        weekStartsOn
    );

    return Array.from(
        { length: 42 },
        (_, index) => addDays(gridStart, index)
    );
}

export function getWeekDates(
    date,
    weekStartsOn = 1
) {
    const { start } = getCalendarPeriod(
        date,
        'week',
        weekStartsOn
    );

    return Array.from(
        { length: 7 },
        (_, index) => addDays(start, index)
    );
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
            return formatFullDate(start);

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

            if (
                typeof formatter.formatRange ===
                'function'
            ) {
                return formatter.formatRange(
                    start,
                    end
                );
            }

            return `${formatter.format(start)} – ${formatter.format(end)}`;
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
        timeFormat: '24h',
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
   DATE SELECTION
   ============================================= */

function selectDate(
    state,
    date,
    refresh,
    view = null
) {
    state.selectedDate = createDate(
        date.getFullYear(),
        date.getMonth(),
        date.getDate()
    );

    if (view && CALENDAR_VIEWS.includes(view)) {
        state.view = view;
    }

    refresh();
}

function applyDateClasses(
    element,
    date,
    state
) {
    element.dataset.date =
        formatLocalDate(date);

    element.classList.toggle(
        'is-today',
        isSameDate(date, getToday())
    );

    element.classList.toggle(
        'is-selected',
        isSameDate(date, state.selectedDate)
    );

    element.classList.toggle(
        'is-weekend',
        isWeekend(date)
    );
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

    header.append(
        createElement(
            'h1',
            'calendar-page-title',
            label('title')
        ),

        createElement(
            'p',
            'calendar-page-description',
            label('description')
        )
    );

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
                if (state.view !== view) {
                    state.view = view;
                    refresh();
                }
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
   CALENDAR SIDEBAR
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

    sidebar.append(
        createElement(
            'h2',
            'calendar-sidebar-title',
            label('calendars')
        )
    );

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

        sidebar.append(message, retryButton);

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

    const allSelected = state.calendars.every(
        calendar =>
            state.selectedCalendarIds.has(calendar.id)
    );

    const selectionButton = createButton(
        label(
            allSelected
                ? 'deselectAll'
                : 'selectAll'
        ),
        'button button-secondary calendar-select-all'
    );

    selectionButton.addEventListener(
        'click',
        () => {
            state.selectedCalendarIds =
                allSelected
                    ? new Set()
                    : new Set(
                        state.calendars.map(
                            calendar => calendar.id
                        )
                    );

            refresh();
        }
    );

    sidebar.append(selectionButton);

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

        color.style.backgroundColor =
            /^#[0-9a-f]{6}$/i.test(
                calendar.color ?? ''
            )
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
   WEEKDAY HEADERS
   ============================================= */

function createWeekdayHeaders(
    state,
    compact = false
) {
    const header = createElement(
        'div',
        'calendar-weekday-header'
    );

    const formatter = new Intl.DateTimeFormat(
        getCalendarLocale(),
        {
            weekday: compact
                ? 'narrow'
                : 'short'
        }
    );

    const dates = getWeekDates(
        state.selectedDate,
        state.weekStartsOn
    );

    for (const date of dates) {
        const cell = createElement(
            'div',
            'calendar-weekday',
            formatter.format(date)
        );

        cell.classList.toggle(
            'is-weekend',
            isWeekend(date)
        );

        cell.title =
            new Intl.DateTimeFormat(
                getCalendarLocale(),
                { weekday: 'long' }
            ).format(date);

        header.append(cell);
    }

    return header;
}


/* =============================================
   MONTH VIEW
   ============================================= */

function createMonthView(
    state,
    refresh
) {
    const wrapper = createElement(
        'div',
        'calendar-month-view'
    );

    wrapper.append(
        createWeekdayHeaders(state)
    );

    const grid = createElement(
        'div',
        'calendar-month-grid'
    );

    const dates = getMonthGridDates(
        state.selectedDate,
        state.weekStartsOn
    );

    for (const date of dates) {
        const cell = createElement(
            'div',
            'calendar-month-day'
        );

        applyDateClasses(
            cell,
            date,
            state
        );

        cell.classList.toggle(
            'is-outside-month',
            date.getMonth() !==
                state.selectedDate.getMonth()
        );

        const header = createElement(
            'div',
            'calendar-day-header'
        );

        const dayButton = createButton(
            String(date.getDate()),
            'calendar-day-number'
        );

        dayButton.setAttribute(
            'aria-label',
            `${label('openDay')} : ${formatFullDate(date)}`
        );

        if (isSameDate(date, getToday())) {
            dayButton.setAttribute(
                'aria-current',
                'date'
            );
        }

        dayButton.addEventListener(
            'click',
            () => selectDate(
                state,
                date,
                refresh,
                'day'
            )
        );

        header.append(dayButton);

        const events = createElement(
            'div',
            'calendar-day-events'
        );

        events.dataset.date =
            formatLocalDate(date);

        cell.append(header, events);

        cell.addEventListener(
            'click',
            event => {
                if (event.target.closest('button')) {
                    return;
                }

                selectDate(
                    state,
                    date,
                    refresh
                );
            }
        );

        grid.append(cell);
    }

    wrapper.append(grid);

    return wrapper;
}


/* =============================================
   TIMELINE DATE HEADERS
   ============================================= */

function createTimelineHeader(
    dates,
    state,
    refresh
) {
    const header = createElement(
        'div',
        'calendar-timeline-header'
    );

    header.style.gridTemplateColumns =
        `72px repeat(${dates.length}, minmax(0, 1fr))`;

    header.append(
        createElement(
            'div',
            'calendar-time-heading',
            label('time')
        )
    );

    const formatter =
        new Intl.DateTimeFormat(
            getCalendarLocale(),
            {
                weekday: 'short',
                day: 'numeric',
                month: 'short'
            }
        );

    for (const date of dates) {
        const cell = createElement(
            'div',
            'calendar-timeline-date'
        );

        applyDateClasses(
            cell,
            date,
            state
        );

        const button = createButton(
            formatter.format(date),
            'calendar-timeline-date-button'
        );

        button.setAttribute(
            'aria-label',
            `${label('openDay')} : ${formatFullDate(date)}`
        );

        if (isSameDate(date, getToday())) {
            button.setAttribute(
                'aria-current',
                'date'
            );
        }

        button.addEventListener(
            'click',
            () => selectDate(
                state,
                date,
                refresh,
                'day'
            )
        );

        cell.append(button);
        header.append(cell);
    }

    return header;
}


/* =============================================
   ALL-DAY EVENTS AREA
   ============================================= */

function createAllDayRow(
    dates,
    state
) {
    const row = createElement(
        'div',
        'calendar-all-day-row'
    );

    row.style.gridTemplateColumns =
        `72px repeat(${dates.length}, minmax(0, 1fr))`;

    row.append(
        createElement(
            'div',
            'calendar-all-day-label',
            label('allDay')
        )
    );

    for (const date of dates) {
        const cell = createElement(
            'div',
            'calendar-all-day-cell'
        );

        applyDateClasses(
            cell,
            date,
            state
        );

        row.append(cell);
    }

    return row;
}


/* =============================================
   HOURLY TIMELINE
   ============================================= */

function createHourlyTimeline(
    dates,
    state
) {
    const timeline = createElement(
        'div',
        'calendar-hourly-timeline'
    );

    const currentTime = new Date();

    for (const hour of HOURS) {
        const row = createElement(
            'div',
            'calendar-hour-row'
        );

        row.dataset.hour = String(hour);

        row.style.gridTemplateColumns =
            `72px repeat(${dates.length}, minmax(0, 1fr))`;

        const timeLabel = createElement(
            'div',
            'calendar-hour-label',
            formatHour(
                hour,
                state.timeFormat
            )
        );

        row.append(timeLabel);

        for (const date of dates) {
            const cell = createElement(
                'div',
                'calendar-hour-cell'
            );

            applyDateClasses(
                cell,
                date,
                state
            );

            cell.dataset.hour =
                String(hour);

            if (
                isSameDate(date, currentTime) &&
                currentTime.getHours() === hour
            ) {
                cell.classList.add(
                    'is-current-hour'
                );

                const indicator = createElement(
                    'div',
                    'calendar-current-time'
                );

                indicator.style.top =
                    `${currentTime.getMinutes() / 60 * 100}%`;

                indicator.setAttribute(
                    'aria-hidden',
                    'true'
                );

                cell.append(indicator);
            }

            row.append(cell);
        }

        timeline.append(row);
    }

    return timeline;
}


/* =============================================
   DAY AND WEEK TIMELINE
   ============================================= */

function createTimelineView(
    dates,
    state,
    refresh,
    view
) {
    const wrapper = createElement(
        'div',
        `calendar-timeline-view calendar-${view}-view`
    );

    wrapper.append(
        createTimelineHeader(
            dates,
            state,
            refresh
        ),

        createAllDayRow(
            dates,
            state
        ),

        createHourlyTimeline(
            dates,
            state
        )
    );

    return wrapper;
}


/* =============================================
   DAY VIEW
   ============================================= */

function createDayView(
    state,
    refresh
) {
    return createTimelineView(
        [state.selectedDate],
        state,
        refresh,
        'day'
    );
}


/* =============================================
   WEEK VIEW
   ============================================= */

function createWeekView(
    state,
    refresh
) {
    return createTimelineView(
        getWeekDates(
            state.selectedDate,
            state.weekStartsOn
        ),
        state,
        refresh,
        'week'
    );
}


/* =============================================
   MINI MONTH
   ============================================= */

function createMiniMonth(
    year,
    month,
    state,
    refresh
) {
    const date = createDate(
        year,
        month,
        1
    );

    const card = createElement(
        'section',
        'calendar-mini-month'
    );

    card.dataset.month =
        String(month + 1);

    const monthName =
        new Intl.DateTimeFormat(
            getCalendarLocale(),
            { month: 'long' }
        ).format(date);

    const title = createButton(
        monthName,
        'calendar-mini-month-title'
    );

    title.setAttribute(
        'aria-label',
        `${label('openMonth')} : ${monthName} ${year}`
    );

    title.addEventListener(
        'click',
        () => selectDate(
            state,
            date,
            refresh,
            'month'
        )
    );

    card.append(
        title,
        createWeekdayHeaders(state, true)
    );

    const grid = createElement(
        'div',
        'calendar-mini-month-grid'
    );

    const dates = getMonthGridDates(
        date,
        state.weekStartsOn
    );

    for (const day of dates) {
        if (day.getMonth() !== month) {
            const empty = createElement(
                'span',
                'calendar-mini-day is-empty'
            );

            empty.setAttribute(
                'aria-hidden',
                'true'
            );

            grid.append(empty);

            continue;
        }

        const button = createButton(
            String(day.getDate()),
            'calendar-mini-day'
        );

        applyDateClasses(
            button,
            day,
            state
        );

        button.setAttribute(
            'aria-label',
            formatFullDate(day)
        );

        if (isSameDate(day, getToday())) {
            button.setAttribute(
                'aria-current',
                'date'
            );
        }

        button.addEventListener(
            'click',
            () => selectDate(
                state,
                day,
                refresh,
                'day'
            )
        );

        grid.append(button);
    }

    card.append(grid);

    return card;
}


/* =============================================
   YEAR VIEW
   ============================================= */

function createYearView(
    state,
    refresh
) {
    const grid = createElement(
        'div',
        'calendar-year-grid'
    );

    const year =
        state.selectedDate.getFullYear();

    for (let month = 0; month < 12; month++) {
        grid.append(
            createMiniMonth(
                year,
                month,
                state,
                refresh
            )
        );
    }

    return grid;
}


/* =============================================
   CALENDAR CONTENT
   ============================================= */

function createCalendarContent(
    state,
    refresh
) {
    const content = createElement(
        'section',
        'calendar-main-content card'
    );

    content.dataset.calendarView =
        state.view;

    const period = getCalendarPeriod(
        state.selectedDate,
        state.view,
        state.weekStartsOn
    );

    content.dataset.periodStart =
        formatLocalDate(period.start);

    content.dataset.periodEnd =
        formatLocalDate(period.end);

    const grid = createElement(
        'div',
        `calendar-grid calendar-grid-${state.view}`
    );

    switch (state.view) {
        case 'day':
            grid.append(
                createDayView(
                    state,
                    refresh
                )
            );
            break;

        case 'week':
            grid.append(
                createWeekView(
                    state,
                    refresh
                )
            );
            break;

        case 'month':
            grid.append(
                createMonthView(
                    state,
                    refresh
                )
            );
            break;

        case 'year':
            grid.append(
                createYearView(
                    state,
                    refresh
                )
            );
            break;
    }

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

        const previousScroll =
            root.querySelector(
                '.calendar-hourly-timeline'
            )?.scrollTop ?? 0;

        const header =
            createCalendarHeader();

        const toolbar =
            createCalendarToolbar(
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
            state,
            refresh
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

        const timeline = root.querySelector(
            '.calendar-hourly-timeline'
        );

        if (timeline) {
            timeline.scrollTop = previousScroll;
        }
    }

    function synchronizeContext(context) {
        if (state.destroyed) {
            return;
        }

        const workspaceId =
            context?.activeWorkspace?.id ?? null;

        const preferences =
            context?.preferences ?? {};

        const weekStartsOn =
            preferences.week_starts_on;

        state.weekStartsOn =
            Number.isInteger(weekStartsOn) &&
            weekStartsOn >= 0 &&
            weekStartsOn <= 6
                ? weekStartsOn
                : 1;

        state.timeFormat =
            preferences.time_format === '12h'
                ? '12h'
                : '24h';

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

    const timer = window.setInterval(
        () => {
            if (
                state.view === 'day' ||
                state.view === 'week'
            ) {
                refresh();
            }
        },
        60000
    );

    return function cleanupCalendarView() {
        state.destroyed = true;
        state.requestVersion++;

        window.clearInterval(timer);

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
