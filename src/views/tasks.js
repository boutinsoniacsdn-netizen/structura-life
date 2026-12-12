/* =============================================
   STRUCTURA LIFE
   052.15.1 - Task Management View
   ============================================= */

import {
    registerView
} from '../core/view-manager.js';

import {
    getUserContext,
    subscribeToUserContext
} from '../core/user-context.js';

import {
    t,
    getLanguage,
    subscribeToLanguage
} from '../core/i18n.js';

import {
    getTasks,
    createTask,
    updateTask,
    deleteTask,
    completeTask,
    reopenTask,
    archiveTask,
    restoreTask,
    setTaskFavorite,
    TASK_STATUSES,
    TASK_PRIORITIES,
    TASK_SCHEDULING_MODES,
    TASK_EFFORT_LEVELS
} from '../services/task.service.js';


/* =============================================
   LOCAL TRANSLATIONS
   ============================================= */

const LABELS = Object.freeze({

    fr: {
        subtitle: 'Organise tes tâches selon tes besoins.',
        allTasks: 'Toutes les tâches',
        activeTasks: 'Tâches actives',
        completedTasks: 'Tâches terminées',
        archivedTasks: 'Archives',
        favorites: 'Favoris',
        search: 'Rechercher une tâche...',
        allStatuses: 'Tous les statuts',
        allPriorities: 'Toutes les priorités',
        newTask: 'Nouvelle tâche',
        editTask: 'Modifier la tâche',
        earliestStart: 'Début au plus tôt',
        schedulingMode: 'Mode de planification',
        minutes: 'minutes',
        total: 'Total',
        active: 'Actives',
        completed: 'Terminées',
        overdue: 'En retard',
        noResults: 'Aucune tâche correspondante.',
        noWorkspace: 'Aucun espace de travail disponible.',
        loadError: 'Impossible de charger les tâches.',
        saveError: 'Impossible d’enregistrer la tâche.',
        actionError: 'Impossible de réaliser cette action.',
        deleteConfirm: 'Supprimer définitivement cette tâche ?',
        titleRequired: 'Le nom de la tâche est obligatoire.',
        invalidDates: 'La date limite doit être après le début.',
        addFavorite: 'Ajouter aux favoris',
        removeFavorite: 'Retirer des favoris',
        refresh: 'Actualiser',
        saving: 'Enregistrement...',
        saved: 'Tâche enregistrée.',
        deleted: 'Tâche supprimée.',
        updated: 'Tâche mise à jour.',
        locked: 'Verrouiller la planification',
        details: 'Informations générales',
        planning: 'Planification',
        duration: 'Durées',
        effort: 'Efforts',
        additional: 'Informations complémentaires',
        color: 'Couleur',
        icon: 'Icône',
        useColor: 'Utiliser une couleur personnalisée',
        actualDuration: 'Durée réelle',
        noDate: 'Sans échéance',
        loadMore: 'Charger la suite'
    },

    en: {
        subtitle: 'Organize your tasks according to your needs.',
        allTasks: 'All tasks',
        activeTasks: 'Active tasks',
        completedTasks: 'Completed tasks',
        archivedTasks: 'Archives',
        favorites: 'Favourites',
        search: 'Search for a task...',
        allStatuses: 'All statuses',
        allPriorities: 'All priorities',
        newTask: 'New task',
        editTask: 'Edit task',
        earliestStart: 'Earliest start',
        schedulingMode: 'Scheduling mode',
        minutes: 'minutes',
        total: 'Total',
        active: 'Active',
        completed: 'Completed',
        overdue: 'Overdue',
        noResults: 'No matching tasks.',
        noWorkspace: 'No workspace available.',
        loadError: 'Unable to load tasks.',
        saveError: 'Unable to save task.',
        actionError: 'Unable to complete this action.',
        deleteConfirm: 'Permanently delete this task?',
        titleRequired: 'A task name is required.',
        invalidDates: 'The due date must be after the start date.',
        addFavorite: 'Add to favourites',
        removeFavorite: 'Remove from favourites',
        refresh: 'Refresh',
        saving: 'Saving...',
        saved: 'Task saved.',
        deleted: 'Task deleted.',
        updated: 'Task updated.',
        locked: 'Lock scheduling',
        details: 'General information',
        planning: 'Scheduling',
        duration: 'Durations',
        effort: 'Effort',
        additional: 'Additional information',
        color: 'Colour',
        icon: 'Icon',
        useColor: 'Use a custom colour',
        actualDuration: 'Actual duration',
        noDate: 'No due date',
        loadMore: 'Load more'
    }

});


/* =============================================
   CONFIGURATION
   ============================================= */

const PAGE_SIZE = 100;

const ACTIVE_STATUSES = Object.freeze([
    'pending',
    'scheduled',
    'in_progress',
    'postponed'
]);

const STATUS_KEYS = Object.freeze({
    pending: 'tasks.pending',
    scheduled: 'tasks.scheduled',
    in_progress: 'tasks.inProgress',
    completed: 'tasks.completed',
    cancelled: 'tasks.cancelled',
    postponed: 'tasks.postponed',
    missed: 'tasks.missed'
});

const PRIORITY_ORDER = Object.freeze({
    essential: 0,
    urgent: 1,
    high: 2,
    normal: 3,
    low: 4
});


/* =============================================
   TRANSLATION HELPERS
   ============================================= */

function label(key) {
    const language = getLanguage();

    return LABELS[language]?.[key] ??
        LABELS.fr[key] ??
        key;
}

function statusLabel(status) {
    return t(
        STATUS_KEYS[status] ??
        'tasks.pending'
    );
}

function priorityLabel(priority) {
    return t(`priority.${priority}`);
}

function schedulingLabel(mode) {
    return t(`tasks.${mode}`);
}


/* =============================================
   DOM UTILITIES
   ============================================= */

function createElement(
    tag,
    className = '',
    content = ''
) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (content !== '') {
        element.textContent = String(content);
    }

    return element;
}

function createButton(
    text,
    className,
    handler
) {
    const button = createElement(
        'button',
        className,
        text
    );

    button.type = 'button';

    if (handler) {
        button.addEventListener(
            'click',
            handler
        );
    }

    return button;
}

function createSelect(
    options,
    selectedValue = ''
) {
    const select = createElement(
        'select',
        'task-input'
    );

    options.forEach(([value, text]) => {
        const option = createElement(
            'option',
            '',
            text
        );

        option.value = String(value);

        select.append(option);
    });

    select.value = String(selectedValue);

    return select;
}

function createField(
    text,
    input
) {
    const field = createElement(
        'label',
        'task-form-field'
    );

    const title = createElement(
        'span',
        'task-field-label',
        text
    );

    field.append(title, input);

    return field;
}

function createInput(
    type,
    value = ''
) {
    const input = createElement(
        'input',
        'task-input'
    );

    input.type = type;
    input.value = value ?? '';

    return input;
}

function createTextarea(
    value = '',
    maxLength = 20000
) {
    const textarea = createElement(
        'textarea',
        'task-input task-textarea'
    );

    textarea.value = value ?? '';
    textarea.maxLength = maxLength;
    textarea.rows = 4;

    return textarea;
}

function createNumberInput(
    value = 0,
    nullable = false
) {
    const input = createInput(
        'number',
        value ?? ''
    );

    input.min = '0';
    input.max = '2147483647';
    input.step = '1';

    if (!nullable) {
        input.required = true;
    }

    return input;
}

function createCheckbox(checked = false) {
    const input = createInput('checkbox');

    input.checked = Boolean(checked);

    return input;
}

function createSection(title) {
    const section = createElement(
        'section',
        'task-form-section'
    );

    section.append(
        createElement(
            'h3',
            'task-section-title',
            title
        )
    );

    return section;
}


/* =============================================
   DATE UTILITIES
   ============================================= */

function toLocalInputValue(value) {
    if (!value) {
        return '';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '';
    }

    const pad = number =>
        String(number).padStart(2, '0');

    return [
        date.getFullYear(),
        '-',
        pad(date.getMonth() + 1),
        '-',
        pad(date.getDate()),
        'T',
        pad(date.getHours()),
        ':',
        pad(date.getMinutes())
    ].join('');
}

function toTimestamp(value) {
    if (!value) {
        return null;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        throw new Error('INVALID_TASK_DATE');
    }

    return date.toISOString();
}

function displayDate(value) {
    if (!value) {
        return label('noDate');
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return label('noDate');
    }

    return new Intl.DateTimeFormat(
        getLanguage() === 'en'
            ? 'en-CA'
            : 'fr-CA',
        {
            dateStyle: 'medium',
            timeStyle: 'short'
        }
    ).format(date);
}

function isOverdue(task) {
    return Boolean(
        !task.is_archived &&
        ACTIVE_STATUSES.includes(task.status) &&
        task.due_at &&
        new Date(task.due_at).getTime() < Date.now()
    );
}


/* =============================================
   TASK VIEW
   ============================================= */

export function renderTasksView({ container }) {

    const root = createElement(
        'section',
        'tasks-page page-container'
    );

    container.replaceChildren(root);

    const state = {
        workspaceId: null,
        tasks: [],
        loading: false,
        busy: false,
        error: '',
        message: '',
        search: '',
        status: '',
        priority: '',
        tab: 'all',
        offset: 0,
        hasMore: false,
        requestVersion: 0,
        destroyed: false
    };

    let activeDialog = null;

    const subscriptions = [];


    /* =========================================
       VIEW STRUCTURE
       ========================================= */

    const header = createElement(
        'header',
        'tasks-page-header'
    );

    const statistics = createElement(
        'div',
        'tasks-statistics'
    );

    const toolbar = createElement(
        'div',
        'tasks-toolbar'
    );

    const feedback = createElement(
        'div',
        'tasks-feedback'
    );

    feedback.setAttribute(
        'aria-live',
        'polite'
    );

    const list = createElement(
        'div',
        'tasks-list'
    );

    root.append(
        header,
        statistics,
        toolbar,
        feedback,
        list
    );


    /* =========================================
       FEEDBACK
       ========================================= */

    function renderFeedback() {
        feedback.replaceChildren();

        if (state.error) {
            const error = createElement(
                'div',
                'task-error',
                state.error
            );

            error.setAttribute('role', 'alert');

            feedback.append(error);
        }

        if (state.message) {
            feedback.append(
                createElement(
                    'div',
                    'task-success',
                    state.message
                )
            );
        }
    }


    /* =========================================
       LOAD TASKS
       ========================================= */

    async function loadTasks(append = false) {

        if (
            state.destroyed ||
            !state.workspaceId
        ) {
            return;
        }

        const workspaceId = state.workspaceId;

        const version = ++state.requestVersion;

        const offset = append
            ? state.offset
            : 0;

        state.loading = true;
        state.error = '';

        if (!append) {
            state.tasks = [];
            state.offset = 0;
            state.hasMore = false;
        }

        renderStatistics();
        renderFeedback();
        renderList();

        try {

            const tasks = await getTasks(
                workspaceId,
                {
                    includeArchived: true,
                    limit: PAGE_SIZE,
                    offset
                }
            );

            if (
                state.destroyed ||
                version !== state.requestVersion ||
                workspaceId !== state.workspaceId
            ) {
                return;
            }

            if (append) {
                const existingIds = new Set(
                    state.tasks.map(task => task.id)
                );

                state.tasks.push(
                    ...tasks.filter(
                        task => !existingIds.has(task.id)
                    )
                );

            } else {
                state.tasks = tasks;
            }

            state.offset = offset + tasks.length;

            state.hasMore =
                tasks.length === PAGE_SIZE;

        } catch (error) {

            if (
                state.destroyed ||
                version !== state.requestVersion
            ) {
                return;
            }

            console.error(
                '[Structura Life] Task loading failed:',
                error
            );

            state.error = label('loadError');

        } finally {

            if (
                !state.destroyed &&
                version === state.requestVersion
            ) {
                state.loading = false;

                renderStatistics();
                renderFeedback();
                renderList();
            }
        }
    }


    /* =========================================
       TASK FILTERING
       ========================================= */

    function getFilteredTasks() {

        const search = state.search
            .trim()
            .toLocaleLowerCase();

        return state.tasks
            .filter(task => {

                if (state.tab === 'archived') {
                    if (!task.is_archived) {
                        return false;
                    }

                } else if (task.is_archived) {
                    return false;
                }

                if (
                    state.tab === 'active' &&
                    !ACTIVE_STATUSES.includes(task.status)
                ) {
                    return false;
                }

                if (
                    state.tab === 'completed' &&
                    task.status !== 'completed'
                ) {
                    return false;
                }

                if (
                    state.tab === 'favorites' &&
                    !task.is_favorite
                ) {
                    return false;
                }

                if (
                    state.status &&
                    task.status !== state.status
                ) {
                    return false;
                }

                if (
                    state.priority &&
                    task.priority !== state.priority
                ) {
                    return false;
                }

                if (search) {
                    const content = [
                        task.title,
                        task.description,
                        task.instructions,
                        task.notes
                    ]
                        .filter(Boolean)
                        .join(' ')
                        .toLocaleLowerCase();

                    if (!content.includes(search)) {
                        return false;
                    }
                }

                return true;
            })
            .sort((first, second) => {

                const firstCompleted =
                    first.status === 'completed';

                const secondCompleted =
                    second.status === 'completed';

                if (
                    firstCompleted !== secondCompleted
                ) {
                    return firstCompleted ? 1 : -1;
                }

                const priorityDifference =
                    (PRIORITY_ORDER[first.priority] ?? 5) -
                    (PRIORITY_ORDER[second.priority] ?? 5);

                if (priorityDifference !== 0) {
                    return priorityDifference;
                }

                const firstDate = first.due_at
                    ? new Date(first.due_at).getTime()
                    : Infinity;

                const secondDate = second.due_at
                    ? new Date(second.due_at).getTime()
                    : Infinity;

                if (firstDate !== secondDate) {
                    return firstDate < secondDate
                        ? -1
                        : 1;
                }

                return (
                    (first.sort_order ?? 0) -
                    (second.sort_order ?? 0)
                );
            });
    }


    /* =========================================
       HEADER
       ========================================= */

    function renderHeader() {

        const heading = createElement(
            'div',
            'tasks-heading'
        );

        heading.append(
            createElement(
                'h1',
                'tasks-title',
                t('tasks.title')
            ),
            createElement(
                'p',
                'tasks-subtitle',
                label('subtitle')
            )
        );

        const actions = createElement(
            'div',
            'tasks-header-actions'
        );

        const refreshButton = createButton(
            '↻ ' + label('refresh'),
            'button button-secondary',
            () => {
                if (!state.busy) {
                    loadTasks();
                }
            }
        );

        const newButton = createButton(
            '＋ ' + label('newTask'),
            'button button-primary',
            () => openTaskEditor()
        );

        refreshButton.disabled =
            !state.workspaceId;

        newButton.disabled =
            !state.workspaceId;

        actions.append(
            refreshButton,
            newButton
        );

        header.replaceChildren(
            heading,
            actions
        );
    }


    /* =========================================
       STATISTICS
       ========================================= */

    function renderStatistics() {

        const tasks = state.tasks.filter(
            task => !task.is_archived
        );

        const values = [
            [
                label('total'),
                tasks.length,
                'total'
            ],
            [
                label('active'),
                tasks.filter(
                    task => ACTIVE_STATUSES.includes(
                        task.status
                    )
                ).length,
                'active'
            ],
            [
                label('completed'),
                tasks.filter(
                    task => task.status === 'completed'
                ).length,
                'completed'
            ],
            [
                label('overdue'),
                tasks.filter(isOverdue).length,
                'overdue'
            ]
        ];

        statistics.replaceChildren();

        values.forEach(([title, value, type]) => {

            const card = createElement(
                'article',
                `task-stat-card task-stat-${type}`
            );

            card.append(
                createElement(
                    'span',
                    'task-stat-label',
                    title
                ),
                createElement(
                    'strong',
                    'task-stat-value',
                    state.loading && !state.tasks.length
                        ? '…'
                        : `${value}${state.hasMore ? '+' : ''}`
                )
            );

            statistics.append(card);
        });
    }


    /* =========================================
       FILTER TOOLBAR
       ========================================= */

    function renderToolbar() {

        const tabs = createElement(
            'div',
            'tasks-tabs'
        );

        const tabOptions = [
            ['all', 'allTasks'],
            ['active', 'activeTasks'],
            ['completed', 'completedTasks'],
            ['favorites', 'favorites'],
            ['archived', 'archivedTasks']
        ];

        tabOptions.forEach(([value, key]) => {

            const button = createButton(
                label(key),
                'task-tab',
                () => {
                    state.tab = value;

                    renderToolbar();
                    renderList();
                }
            );

            button.classList.toggle(
                'active',
                state.tab === value
            );

            button.setAttribute(
                'aria-pressed',
                String(state.tab === value)
            );

            tabs.append(button);
        });

        const filters = createElement(
            'div',
            'tasks-filters'
        );

        const search = createInput(
            'search',
            state.search
        );

        search.placeholder = label('search');

        search.setAttribute(
            'aria-label',
            label('search')
        );

        search.addEventListener(
            'input',
            () => {
                state.search = search.value;
                renderList();
            }
        );

        const status = createSelect(
            [
                ['', label('allStatuses')],
                ...TASK_STATUSES.map(
                    value => [
                        value,
                        statusLabel(value)
                    ]
                )
            ],
            state.status
        );

        status.setAttribute(
            'aria-label',
            t('tasks.status')
        );

        status.addEventListener(
            'change',
            () => {
                state.status = status.value;
                renderList();
            }
        );

        const priority = createSelect(
            [
                ['', label('allPriorities')],
                ...TASK_PRIORITIES.map(
                    value => [
                        value,
                        priorityLabel(value)
                    ]
                )
            ],
            state.priority
        );

        priority.setAttribute(
            'aria-label',
            t('tasks.priority')
        );

        priority.addEventListener(
            'change',
            () => {
                state.priority = priority.value;
                renderList();
            }
        );

        filters.append(
            search,
            status,
            priority
        );

        toolbar.replaceChildren(
            tabs,
            filters
        );
    }


    /* =========================================
       TASK ACTIONS
       ========================================= */

    async function performAction(action) {

        if (
            state.busy ||
            state.destroyed ||
            !state.workspaceId
        ) {
            return;
        }

        const workspaceId = state.workspaceId;

        state.busy = true;
        state.error = '';
        state.message = '';

        renderFeedback();
        renderList();

        try {

            await action(workspaceId);

            if (
                state.destroyed ||
                workspaceId !== state.workspaceId
            ) {
                return;
            }

            state.message = label('updated');

            await loadTasks();

        } catch (error) {

            if (
                state.destroyed ||
                workspaceId !== state.workspaceId
            ) {
                return;
            }

            console.error(
                '[Structura Life] Task action failed:',
                error
            );

            state.error = label('actionError');

        } finally {

            state.busy = false;

            if (!state.destroyed) {
                renderFeedback();
                renderList();
            }
        }
    }


    /* =========================================
       DELETE CONFIRMATION
       ========================================= */

    function confirmDelete(task) {

        if (
            state.busy ||
            !window.confirm(
                `${label('deleteConfirm')}\n\n${task.title}`
            )
        ) {
            return;
        }

        performAction(
            workspaceId =>
                deleteTask(workspaceId, task.id)
        );
    }


    /* =========================================
       TASK CARD
       ========================================= */

    function createTaskCard(task) {

        const card = createElement(
            'article',
            'task-card'
        );

        card.dataset.taskId = task.id;

        card.classList.toggle(
            'is-completed',
            task.status === 'completed'
        );

        card.classList.toggle(
            'is-overdue',
            isOverdue(task)
        );

        card.classList.toggle(
            'is-archived',
            task.is_archived
        );

        if (
            task.color &&
            /^#[0-9a-f]{6}$/i.test(task.color)
        ) {
            card.style.setProperty(
                '--task-accent',
                task.color
            );
        }

        const main = createElement(
            'div',
            'task-card-main'
        );

        const checkbox = createCheckbox(
            task.status === 'completed'
        );

        checkbox.className =
            'task-completion-checkbox';

        checkbox.disabled =
            state.busy ||
            task.is_archived;

        checkbox.setAttribute(
            'aria-label',
            task.status === 'completed'
                ? t('tasks.markIncomplete')
                : t('tasks.markComplete')
        );

        checkbox.addEventListener(
            'change',
            () => {

                const checked = checkbox.checked;

                performAction(
                    workspaceId => checked
                        ? completeTask(
                            workspaceId,
                            task.id
                        )
                        : reopenTask(
                            workspaceId,
                            task.id
                        )
                );
            }
        );

        const icon = createElement(
            'span',
            'task-card-icon',
            task.icon || '☑'
        );

        icon.setAttribute(
            'aria-hidden',
            'true'
        );

        const content = createElement(
            'div',
            'task-card-content'
        );

        content.append(
            createElement(
                'h3',
                'task-card-title',
                task.title
            )
        );

        if (task.description) {
            content.append(
                createElement(
                    'p',
                    'task-card-description',
                    task.description
                )
            );
        }

        const metadata = createElement(
            'div',
            'task-card-metadata'
        );

        const status = createElement(
            'span',
            `task-badge task-status-${task.status}`,
            statusLabel(task.status)
        );

        const priority = createElement(
            'span',
            `task-badge task-priority-${task.priority}`,
            priorityLabel(task.priority)
        );

        const date = createElement(
            'span',
            'task-card-date',
            `📅 ${displayDate(task.due_at)}`
        );

        metadata.append(
            status,
            priority,
            date
        );

        if (task.estimated_minutes > 0) {
            metadata.append(
                createElement(
                    'span',
                    'task-card-duration',
                    `◷ ${task.estimated_minutes} min`
                )
            );
        }

        if (task.is_locked) {
            metadata.append(
                createElement(
                    'span',
                    'task-card-lock',
                    '🔒'
                )
            );
        }

        content.append(metadata);

        main.append(
            checkbox,
            icon,
            content
        );

        const actions = createElement(
            'div',
            'task-card-actions'
        );

        const favoriteButton = createButton(
            task.is_favorite ? '★' : '☆',
            'task-action task-favorite',
            () => performAction(
                workspaceId => setTaskFavorite(
                    workspaceId,
                    task.id,
                    !task.is_favorite
                )
            )
        );

        favoriteButton.title = task.is_favorite
            ? label('removeFavorite')
            : label('addFavorite');

        favoriteButton.setAttribute(
            'aria-label',
            favoriteButton.title
        );

        favoriteButton.setAttribute(
            'aria-pressed',
            String(task.is_favorite)
        );

        const editButton = createButton(
            t('common.edit'),
            'task-action',
            () => openTaskEditor(task)
        );

        const archiveButton = createButton(
            task.is_archived
                ? t('common.restore')
                : t('common.archive'),
            'task-action',
            () => performAction(
                workspaceId => task.is_archived
                    ? restoreTask(
                        workspaceId,
                        task.id
                    )
                    : archiveTask(
                        workspaceId,
                        task.id
                    )
            )
        );

        const deleteButton = createButton(
            t('common.delete'),
            'task-action task-action-danger',
            () => confirmDelete(task)
        );

        [
            favoriteButton,
            editButton,
            archiveButton,
            deleteButton
        ].forEach(button => {
            button.disabled = state.busy;
        });

        actions.append(
            favoriteButton,
            editButton,
            archiveButton,
            deleteButton
        );

        card.append(main, actions);

        return card;
    }


    /* =========================================
       RENDER TASK LIST
       ========================================= */

    function renderList() {

        list.replaceChildren();

        if (!state.workspaceId) {
            list.append(
                createElement(
                    'div',
                    'tasks-empty',
                    label('noWorkspace')
                )
            );

            return;
        }

        if (
            state.loading &&
            !state.tasks.length
        ) {
            list.append(
                createElement(
                    'div',
                    'tasks-loading',
                    t('common.loading')
                )
            );

            return;
        }

        const tasks = getFilteredTasks();

        if (!tasks.length && !state.error) {
            list.append(
                createElement(
                    'div',
                    'tasks-empty',
                    label('noResults')
                )
            );
        }

        tasks.forEach(task => {
            list.append(
                createTaskCard(task)
            );
        });

        if (state.hasMore) {

            const more = createButton(
                state.loading
                    ? t('common.loading')
                    : label('loadMore'),
                'button button-secondary task-load-more',
                () => loadTasks(true)
            );

            more.disabled =
                state.loading ||
                state.busy;

            list.append(more);
        }
    }


    /* =========================================
       CLOSE TASK EDITOR
       ========================================= */

    function closeTaskEditor() {

        if (!activeDialog) {
            return;
        }

        if (activeDialog.open) {
            activeDialog.close();
        }

        activeDialog.remove();
        activeDialog = null;
    }


    /* =========================================
       OPEN TASK EDITOR
       ========================================= */

    function openTaskEditor(task = null) {

        if (
            state.busy ||
            !state.workspaceId ||
            state.destroyed
        ) {
            return;
        }

        closeTaskEditor();

        const workspaceId = state.workspaceId;

        const dialog = createElement(
            'dialog',
            'task-editor-dialog'
        );

        activeDialog = dialog;

        const form = createElement(
            'form',
            'task-editor-form'
        );

        const dialogHeader = createElement(
            'header',
            'task-editor-header'
        );

        const closeButton = createButton(
            '×',
            'task-editor-close',
            closeTaskEditor
        );

        closeButton.setAttribute(
            'aria-label',
            t('common.close')
        );

        dialogHeader.append(
            createElement(
                'h2',
                '',
                task
                    ? label('editTask')
                    : label('newTask')
            ),
            closeButton
        );

        const body = createElement(
            'div',
            'task-editor-body'
        );

        const formError = createElement(
            'div',
            'task-form-error'
        );

        formError.setAttribute(
            'role',
            'alert'
        );


        /* GENERAL INFORMATION */

        const details = createSection(
            label('details')
        );

        const title = createInput(
            'text',
            task?.title ?? ''
        );

        title.required = true;
        title.maxLength = 250;

        const description = createTextarea(
            task?.description ?? ''
        );

        const icon = createInput(
            'text',
            task?.icon ?? '☑️'
        );

        icon.required = true;

        const useColor = createCheckbox(
            Boolean(task?.color)
        );

        const color = createInput(
            'color',
            task?.color ?? '#047857'
        );

        color.disabled = !useColor.checked;

        useColor.addEventListener(
            'change',
            () => {
                color.disabled = !useColor.checked;
            }
        );

        details.append(
            createField(
                t('tasks.name'),
                title
            ),
            createField(
                t('tasks.description'),
                description
            ),
            createField(
                label('icon'),
                icon
            ),
            createField(
                label('useColor'),
                useColor
            ),
            createField(
                label('color'),
                color
            )
        );


        /* SCHEDULING */

        const planning = createSection(
            label('planning')
        );

        const status = createSelect(
            TASK_STATUSES.map(
                value => [
                    value,
                    statusLabel(value)
                ]
            ),
            task?.status ?? 'pending'
        );

        const priority = createSelect(
            TASK_PRIORITIES.map(
                value => [
                    value,
                    priorityLabel(value)
                ]
            ),
            task?.priority ?? 'normal'
        );

        const schedulingMode = createSelect(
            TASK_SCHEDULING_MODES.map(
                value => [
                    value,
                    schedulingLabel(value)
                ]
            ),
            task?.scheduling_mode ?? 'manual'
        );

        const earliestStart = createInput(
            'datetime-local',
            toLocalInputValue(
                task?.earliest_start_at
            )
        );

        const dueDate = createInput(
            'datetime-local',
            toLocalInputValue(task?.due_at)
        );

        const locked = createCheckbox(
            task?.is_locked ?? false
        );

        planning.append(
            createField(
                t('tasks.status'),
                status
            ),
            createField(
                t('tasks.priority'),
                priority
            ),
            createField(
                label('schedulingMode'),
                schedulingMode
            ),
            createField(
                label('earliestStart'),
                earliestStart
            ),
            createField(
                t('tasks.dueDate'),
                dueDate
            ),
            createField(
                label('locked'),
                locked
            )
        );


        /* DURATIONS */

        const duration = createSection(
            `${label('duration')} (${label('minutes')})`
        );

        const estimatedMinutes = createNumberInput(
            task?.estimated_minutes ?? 0
        );

        const activeMinutes = createNumberInput(
            task?.active_minutes ?? 0
        );

        const passiveMinutes = createNumberInput(
            task?.passive_minutes ?? 0
        );

        const actualMinutes = createNumberInput(
            task?.actual_minutes ?? null,
            true
        );

        duration.append(
            createField(
                t('tasks.estimatedDuration'),
                estimatedMinutes
            ),
            createField(
                t('tasks.activeDuration'),
                activeMinutes
            ),
            createField(
                t('tasks.passiveDuration'),
                passiveMinutes
            ),
            createField(
                label('actualDuration'),
                actualMinutes
            )
        );


        /* EFFORT */

        const effort = createSection(
            label('effort')
        );

        const effortOptions = TASK_EFFORT_LEVELS.map(
            value => [
                value,
                `${value} / 5`
            ]
        );

        const physicalEffort = createSelect(
            effortOptions,
            task?.physical_effort ?? 0
        );

        const mentalEffort = createSelect(
            effortOptions,
            task?.mental_effort ?? 0
        );

        effort.append(
            createField(
                t('tasks.physicalEffort'),
                physicalEffort
            ),
            createField(
                t('tasks.mentalEffort'),
                mentalEffort
            )
        );


        /* ADDITIONAL INFORMATION */

        const additional = createSection(
            label('additional')
        );

        const instructions = createTextarea(
            task?.instructions ?? '',
            50000
        );

        const notes = createTextarea(
            task?.notes ?? ''
        );

        additional.append(
            createField(
                t('tasks.instructions'),
                instructions
            ),
            createField(
                t('tasks.notes'),
                notes
            )
        );

        body.append(
            formError,
            details,
            planning,
            duration,
            effort,
            additional
        );


        /* EDITOR FOOTER */

        const footer = createElement(
            'footer',
            'task-editor-footer'
        );

        const cancelButton = createButton(
            t('common.cancel'),
            'button button-secondary',
            closeTaskEditor
        );

        const saveButton = createButton(
            t('common.save'),
            'button button-primary'
        );

        saveButton.type = 'submit';

        footer.append(
            cancelButton,
            saveButton
        );


        /* SAVE TASK */

        form.addEventListener(
            'submit',
            async event => {

                event.preventDefault();

                if (
                    state.busy ||
                    state.destroyed ||
                    workspaceId !== state.workspaceId
                ) {
                    return;
                }

                formError.textContent = '';

                if (!title.value.trim()) {
                    formError.textContent =
                        label('titleRequired');

                    title.focus();

                    return;
                }

                if (
                    earliestStart.value &&
                    dueDate.value &&
                    new Date(dueDate.value) <
                    new Date(earliestStart.value)
                ) {
                    formError.textContent =
                        label('invalidDates');

                    return;
                }

                state.busy = true;

                const controls = Array.from(
                    form.elements
                );

                const disabledStates = controls.map(
                    control => control.disabled
                );

                controls.forEach(control => {
                    control.disabled = true;
                });

                saveButton.textContent =
                    label('saving');

                try {

                    const payload = {
                        title: title.value.trim(),
                        description: description.value,
                        icon: icon.value.trim(),
                        color: useColor.checked
                            ? color.value
                            : null,
                        status: status.value,
                        priority: priority.value,
                        scheduling_mode:
                            schedulingMode.value,
                        earliest_start_at:
                            toTimestamp(
                                earliestStart.value
                            ),
                        due_at:
                            toTimestamp(dueDate.value),
                        estimated_minutes:
                            Number(estimatedMinutes.value),
                        active_minutes:
                            Number(activeMinutes.value),
                        passive_minutes:
                            Number(passiveMinutes.value),
                        actual_minutes:
                            actualMinutes.value === ''
                                ? null
                                : Number(actualMinutes.value),
                        physical_effort:
                            Number(physicalEffort.value),
                        mental_effort:
                            Number(mentalEffort.value),
                        instructions: instructions.value,
                        notes: notes.value,
                        is_locked: locked.checked
                    };

                    if (task) {

                        await updateTask(
                            workspaceId,
                            task.id,
                            payload
                        );

                    } else {

                        await createTask(
                            workspaceId,
                            payload
                        );
                    }

                    if (
                        state.destroyed ||
                        workspaceId !== state.workspaceId
                    ) {
                        return;
                    }

                    if (activeDialog === dialog) {
                        closeTaskEditor();
                    }

                    state.message = label('saved');

                    await loadTasks();

                } catch (error) {

                    console.error(
                        '[Structura Life] Task save failed:',
                        error
                    );

                    if (
                        !state.destroyed &&
                        activeDialog === dialog
                    ) {
                        formError.textContent =
                            label('saveError');
                    }

                } finally {

                    state.busy = false;

                    if (
                        !state.destroyed &&
                        activeDialog === dialog
                    ) {
                        controls.forEach(
                            (control, index) => {
                                control.disabled =
                                    disabledStates[index];
                            }
                        );

                        saveButton.textContent =
                            t('common.save');
                    }

                    if (!state.destroyed) {
                        renderList();
                    }
                }
            }
        );


        /* DIALOG LIFECYCLE */

        dialog.addEventListener(
            'cancel',
            event => {

                event.preventDefault();

                if (!state.busy) {
                    closeTaskEditor();
                }
            }
        );

        form.append(
            dialogHeader,
            body,
            footer
        );

        dialog.append(form);

        root.append(dialog);

        dialog.showModal();

        title.focus();
    }


    /* =========================================
       RENDER COMPLETE VIEW
       ========================================= */

    function render() {

        if (state.destroyed) {
            return;
        }

        renderHeader();
        renderStatistics();
        renderToolbar();
        renderFeedback();
        renderList();
    }


    /* =========================================
       WORKSPACE MANAGEMENT
       ========================================= */

    function handleContextChange() {

        if (state.destroyed) {
            return;
        }

        const context = getUserContext();

        const workspaceId =
            context.activeWorkspace?.id ?? null;

        if (workspaceId === state.workspaceId) {
            return;
        }

        closeTaskEditor();

        state.requestVersion += 1;
        state.workspaceId = workspaceId;
        state.tasks = [];
        state.loading = false;
        state.error = '';
        state.message = '';
        state.offset = 0;
        state.hasMore = false;
        state.search = '';
        state.status = '';
        state.priority = '';
        state.tab = 'all';

        render();

        if (workspaceId) {
            loadTasks();
        }
    }


    /* =========================================
       LANGUAGE MANAGEMENT
       ========================================= */

    function handleLanguageChange() {

        if (state.destroyed) {
            return;
        }

        render();
    }


    /* =========================================
       INITIALIZATION
       ========================================= */

    render();

    subscriptions.push(
        subscribeToUserContext(
            handleContextChange
        ),
        subscribeToLanguage(
            handleLanguageChange
        )
    );

    handleContextChange();

    const refreshInterval = window.setInterval(
        () => {

            if (
                !state.destroyed &&
                !state.busy
            ) {
                renderStatistics();
                renderList();
            }
        },
        60000
    );


    /* =========================================
       CLEANUP
       ========================================= */

    return function destroyTasksView() {

        state.destroyed = true;

        state.requestVersion += 1;

        window.clearInterval(
            refreshInterval
        );

        closeTaskEditor();

        subscriptions.splice(0).forEach(
            unsubscribe => {

                if (
                    typeof unsubscribe === 'function'
                ) {
                    unsubscribe();
                }
            }
        );

        root.remove();
    };
}


/* =============================================
   REGISTER TASK VIEW
   ============================================= */

export function registerTasksView() {

    registerView(
        '/tasks',
        renderTasksView
    );
}
