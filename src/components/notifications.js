/* =============================================
   STRUCTURA LIFE
   023 - Notifications Component
   ============================================= */

import {
    t
} from '../core/i18n.js';


/* =============================================
   NOTIFICATION CONFIGURATION
   ============================================= */

const NOTIFICATION_CONFIG = Object.freeze({
    defaultDuration: 5000,
    maximumVisible: 5
});

const NOTIFICATION_TYPES = Object.freeze({
    success: {
        icon: '✓',
        role: 'status'
    },

    error: {
        icon: '!',
        role: 'alert'
    },

    warning: {
        icon: '⚠',
        role: 'alert'
    },

    info: {
        icon: 'ℹ',
        role: 'status'
    }
});


/* =============================================
   NOTIFICATION STATE
   ============================================= */

let container = null;
let initialized = false;

const notifications = new Map();


/* =============================================
   INITIALIZE NOTIFICATION SYSTEM
   ============================================= */

export function initializeNotifications() {
    if (initialized) {
        return container;
    }

    container = document.getElementById(
        'notification-root'
    );

    if (!container) {
        throw new Error(
            'MISSING_NOTIFICATION_CONTAINER'
        );
    }

    container.classList.add(
        'notification-container'
    );

    container.setAttribute(
        'aria-live',
        'polite'
    );

    initialized = true;

    return container;
}


/* =============================================
   GENERATE NOTIFICATION ID
   ============================================= */

function generateNotificationId() {
    return `notification-${crypto.randomUUID()}`;
}


/* =============================================
   NORMALIZE NOTIFICATION TYPE
   ============================================= */

function normalizeType(type) {
    return Object.prototype.hasOwnProperty.call(
        NOTIFICATION_TYPES,
        type
    )
        ? type
        : 'info';
}


/* =============================================
   REMOVE NOTIFICATION
   ============================================= */

export function dismissNotification(id) {
    const notification =
        notifications.get(id);

    if (!notification) {
        return false;
    }

    if (notification.timer !== null) {
        clearTimeout(notification.timer);
    }

    notification.element.remove();

    notifications.delete(id);

    return true;
}


/* =============================================
   LIMIT VISIBLE NOTIFICATIONS
   ============================================= */

function enforceNotificationLimit() {
    while (
        notifications.size >=
        NOTIFICATION_CONFIG.maximumVisible
    ) {
        const oldestId =
            notifications.keys().next().value;

        dismissNotification(oldestId);
    }
}


/* =============================================
   CREATE NOTIFICATION ELEMENT
   ============================================= */

function createNotificationElement({
    id,
    type,
    title,
    message
}) {
    const configuration =
        NOTIFICATION_TYPES[type];

    const element =
        document.createElement('div');

    element.id = id;

    element.className =
        `notification notification-${type}`;

    element.setAttribute(
        'role',
        configuration.role
    );

    const icon =
        document.createElement('span');

    icon.className = 'notification-icon';

    icon.setAttribute(
        'aria-hidden',
        'true'
    );

    icon.textContent =
        configuration.icon;


    const content =
        document.createElement('div');

    content.className =
        'notification-content';


    if (title) {
        const titleElement =
            document.createElement('strong');

        titleElement.className =
            'notification-title';

        titleElement.textContent = title;

        content.append(titleElement);
    }


    const messageElement =
        document.createElement('p');

    messageElement.className =
        'notification-message';

    messageElement.textContent = message;

    content.append(messageElement);


    const closeButton =
        document.createElement('button');

    closeButton.type = 'button';

    closeButton.className =
        'notification-close';

    closeButton.textContent = '×';

    closeButton.setAttribute(
        'aria-label',
        t('common.close')
    );

    closeButton.addEventListener(
        'click',
        () => dismissNotification(id)
    );


    element.append(
        icon,
        content,
        closeButton
    );

    return element;
}


/* =============================================
   DISPLAY NOTIFICATION
   ============================================= */

export function showNotification(
    message,
    options = {}
) {
    initializeNotifications();

    if (
        typeof message !== 'string' ||
        !message.trim()
    ) {
        throw new Error(
            'INVALID_NOTIFICATION_MESSAGE'
        );
    }

    const type = normalizeType(
        options.type ?? 'info'
    );

    const title =
        typeof options.title === 'string'
            ? options.title.trim()
            : '';

    const requestedDuration =
        options.duration ??
        (
            type === 'error' ||
            type === 'warning'
                ? 0
                : NOTIFICATION_CONFIG.defaultDuration
        );

    const duration =
        Number.isFinite(requestedDuration) &&
        requestedDuration >= 0
            ? requestedDuration
            : NOTIFICATION_CONFIG.defaultDuration;

    enforceNotificationLimit();

    const id = generateNotificationId();

    const element =
        createNotificationElement({
            id,
            type,
            title,
            message: message.trim()
        });

    container.append(element);

    const notification = {
        id,
        type,
        element,
        timer: null
    };

    notifications.set(
        id,
        notification
    );

    if (duration > 0) {
        notification.timer = setTimeout(
            () => dismissNotification(id),
            duration
        );
    }

    return id;
}


/* =============================================
   SUCCESS NOTIFICATION
   ============================================= */

export function notifySuccess(
    message,
    options = {}
) {
    return showNotification(message, {
        ...options,
        type: 'success'
    });
}


/* =============================================
   ERROR NOTIFICATION
   ============================================= */

export function notifyError(
    message,
    options = {}
) {
    return showNotification(message, {
        ...options,
        type: 'error'
    });
}


/* =============================================
   WARNING NOTIFICATION
   ============================================= */

export function notifyWarning(
    message,
    options = {}
) {
    return showNotification(message, {
        ...options,
        type: 'warning'
    });
}


/* =============================================
   INFORMATION NOTIFICATION
   ============================================= */

export function notifyInfo(
    message,
    options = {}
) {
    return showNotification(message, {
        ...options,
        type: 'info'
    });
}


/* =============================================
   TRANSLATED NOTIFICATION
   ============================================= */

export function notifyTranslated(
    translationKey,
    options = {}
) {
    const {
        parameters = {},
        titleKey = null,
        ...notificationOptions
    } = options;

    return showNotification(
        t(translationKey, parameters),
        {
            ...notificationOptions,

            title: titleKey
                ? t(titleKey, parameters)
                : notificationOptions.title
        }
    );
}


/* =============================================
   GET NOTIFICATION COUNT
   ============================================= */

export function getNotificationCount() {
    return notifications.size;
}


/* =============================================
   CLEAR ALL NOTIFICATIONS
   ============================================= */

export function clearNotifications() {
    for (const id of [...notifications.keys()]) {
        dismissNotification(id);
    }
}


/* =============================================
   DESTROY NOTIFICATION SYSTEM
   ============================================= */

export function destroyNotifications() {
    clearNotifications();

    container = null;

    initialized = false;
}
