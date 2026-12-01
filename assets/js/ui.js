/**
 * Shared UI Utilities, Toasts, Modals, Command Palette & Exporters
 */
import { store } from './store.js';

export function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function initials(name) {
    const parts = String(name || 'ST').trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return String(name || 'ST').slice(0, 2).toUpperCase();
}

export function statusSlug(status) {
    return String(status || 'active').toLowerCase().replace(/\s+/g, '-');
}

export function gpaBadgeClass(gpa) {
    const val = Number(gpa || 0);
    if (val >= 3.8) return 'gpa-high';
    if (val >= 3.5) return 'gpa-mid';
    return 'gpa-normal';
}

export function gpaStandingLabel(gpa) {
    const val = Number(gpa || 0);
    if (val >= 3.8) return "A+ (Dean's List)";
    if (val >= 3.5) return 'A (Distinction)';
    if (val >= 3.0) return 'B+ (Good Standing)';
    return 'B (Satisfactory)';
}

export function showToast(message, type = 'success', duration = 3600) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const iconMap = {
        success: 'fa-circle-check',
        error: 'fa-circle-exclamation',
        info: 'fa-circle-info',
        warning: 'fa-triangle-exclamation',
    };

    const toast = document.createElement('div');
    toast.className = `flash-alert flash-${type}`;
    toast.setAttribute('role', 'alert');
    toast.innerHTML = `
        <div class="flash-content">
            <i class="fa-solid ${iconMap[type] || iconMap.info}"></i>
            <span>${escapeHtml(message)}</span>
        </div>
        <button class="flash-close" aria-label="Close notification">&times;</button>
    `;

    const closeBtn = toast.querySelector('.flash-close');
    closeBtn.addEventListener('click', () => toast.remove());

    container.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('flash-leaving');
        setTimeout(() => toast.remove(), 250);
    }, duration);
}

export function showConfirmModal({
    title = 'Confirm Action',
    subtitle = 'Please confirm before continuing.',
    bodyHtml = '',
    confirmLabel = 'Confirm',
    confirmClass = 'btn-danger',
    iconClass = 'fa-triangle-exclamation',
}) {
    return new Promise((resolve) => {
        const modalRoot = document.getElementById('modalRoot');
        if (!modalRoot) return resolve(false);

        modalRoot.innerHTML = `
            <div class="modal-backdrop" id="activeModalBackdrop">
                <div class="modal-dialog" role="dialog" aria-modal="true">
                    <div class="modal-header">
                        <div class="modal-danger-icon"><i class="fa-solid ${iconClass}"></i></div>
                        <div>
                            <h3 class="modal-title">${escapeHtml(title)}</h3>
                            <p class="modal-subtitle">${escapeHtml(subtitle)}</p>
                        </div>
                        <button type="button" class="modal-close-btn" data-action="cancel">&times;</button>
                    </div>
                    <div class="modal-body">${bodyHtml}</div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-ghost" data-action="cancel">Cancel</button>
                        <button type="button" class="btn ${confirmClass}" data-action="confirm">
                            ${escapeHtml(confirmLabel)}
                        </button>
                    </div>
                </div>
            </div>
        `;

        const cleanup = (result) => {
            document.removeEventListener('keydown', onKeyDown);
            modalRoot.innerHTML = '';
            resolve(result);
        };

        const onKeyDown = (e) => {
            if (e.key === 'Escape') cleanup(false);
        };

        document.addEventListener('keydown', onKeyDown);
        modalRoot.querySelector('#activeModalBackdrop').addEventListener('click', (e) => {
            if (e.target.id === 'activeModalBackdrop') cleanup(false);
            const action = e.target.closest('[data-action]')?.dataset.action;
            if (action === 'cancel') cleanup(false);
            if (action === 'confirm') cleanup(true);
        });
    });
}

export function animateCounters(root = document) {
    root.querySelectorAll('[data-count-to]').forEach((el) => {
        const target = parseFloat(el.dataset.countTo);
        const decimals = Number(el.dataset.decimals || 0);
        const suffix = el.dataset.suffix || '';
        if (Number.isNaN(target)) return;

        const duration = 650;
        const startTime = performance.now();

        function tick(now) {
            const progress = Math.min(1, (now - startTime) / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = target * eased;
            el.textContent = `${current.toFixed(decimals)}${suffix}`;
            if (progress < 1) {
                requestAnimationFrame(tick);
            } else {
                el.textContent = `${target.toFixed(decimals)}${suffix}`;
            }
        }
        requestAnimationFrame(tick);
    });
}

export function exportStudentsToCsv(students, filename = 'studenthub-records.csv') {
    if (!students || !students.length) {
        showToast('No student records available to export.', 'warning');
        return;
    }

    const headers = [
        'Student Code', 'Name', 'Email', 'Phone', 'Course',
        'Semester', 'Status', 'GPA', 'Enrollment Date', 'Address',
    ];
    const escapeCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

    const rows = students.map((s) => [
        s.student_code, s.name, s.email, s.phone || '', s.course,
        s.semester, s.status, Number(s.gpa || 0).toFixed(2),
        s.enrollment_date || '', s.address || '',
    ].map(escapeCsv).join(','));

    const csv = [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
    downloadBlob(csv, filename, 'text/csv;charset=utf-8;');
    showToast(`Exported ${students.length} record(s) to CSV.`, 'success');
}

export function exportJsonFile(data, filename = 'studenthub-export.json') {
    downloadBlob(JSON.stringify(data, null, 2), filename, 'application/json;charset=utf-8;');
    showToast(`Downloaded ${filename}.`, 'info');
}

function downloadBlob(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

/**
 * Global Command Palette (Ctrl+K / Cmd+K)
 * Lets users jump to any page, theme toggle, CSV export, or student dossier instantaneously.
 */
export function openCommandPalette(navigate) {
    const root = document.getElementById('paletteRoot');
    if (!root) return;

    const staticActions = [
        { label: 'Go to Dashboard', hint: 'Overview & live KPIs', icon: 'fa-chart-pie', action: () => navigate('/') },
        { label: 'Open Student Directory', hint: 'Search, filter & bulk edit', icon: 'fa-user-graduate', action: () => navigate('/students') },
        { label: 'Register New Student', hint: 'Add student & live ID preview', icon: 'fa-user-plus', action: () => navigate('/students/add') },
        { label: 'Open Analytics Lab', hint: 'Charts & institutional GPA simulator', icon: 'fa-chart-line', action: () => navigate('/analytics') },
        { label: 'System Aim & API Playground', hint: 'Project mission & live REST tester', icon: 'fa-code', action: () => navigate('/about') },
        { label: 'Toggle Dark / Light Theme', hint: 'Switch UI appearance', icon: 'fa-circle-half-stroke', action: () => store.toggleTheme() },
        { label: 'Export Directory to CSV', hint: 'Download all student records', icon: 'fa-file-csv', action: () => exportStudentsToCsv(store.state.students) },
    ];

    root.innerHTML = `
        <div class="palette-backdrop" id="paletteBackdrop">
            <div class="palette-box" role="dialog" aria-modal="true" aria-label="Command Palette">
                <div class="palette-search-row">
                    <i class="fa-solid fa-magnifying-glass"></i>
                    <input type="text" id="paletteInput" placeholder="Jump to student, page, or action..." autocomplete="off">
                    <kbd>ESC</kbd>
                </div>
                <div class="palette-results" id="paletteResults"></div>
            </div>
        </div>
    `;

    const input = root.querySelector('#paletteInput');
    const resultsEl = root.querySelector('#paletteResults');
    let activeIndex = 0;
    let currentItems = [];

    const close = () => {
        document.removeEventListener('keydown', onKey);
        root.innerHTML = '';
    };

    const renderList = (query = '') => {
        const q = query.trim().toLowerCase();
        const studentItems = store.state.students
            .filter((s) => !q || `${s.name} ${s.student_code} ${s.course} ${s.email}`.toLowerCase().includes(q))
            .slice(0, 6)
            .map((s) => ({
                label: `${s.name} (${s.student_code})`,
                hint: `${s.course} • ${s.semester} • GPA ${Number(s.gpa || 0).toFixed(2)}`,
                icon: 'fa-id-card',
                action: () => navigate(`/students/${s.id}`),
            }));

        const actionItems = staticActions.filter(
            (a) => !q || `${a.label} ${a.hint}`.toLowerCase().includes(q)
        );

        currentItems = [...studentItems, ...actionItems];
        activeIndex = 0;

        if (!currentItems.length) {
            resultsEl.innerHTML = `<div class="palette-empty">No matching students or commands found.</div>`;
            return;
        }

        resultsEl.innerHTML = currentItems
            .map((item, idx) => `
                <button type="button" class="palette-item ${idx === activeIndex ? 'active' : ''}" data-idx="${idx}">
                    <span class="palette-item-icon"><i class="fa-solid ${item.icon}"></i></span>
                    <span class="palette-item-text">
                        <strong>${escapeHtml(item.label)}</strong>
                        <small>${escapeHtml(item.hint)}</small>
                    </span>
                    <i class="fa-solid fa-arrow-turn-down palette-enter-hint"></i>
                </button>
            `)
            .join('');
    };

    const executeActive = () => {
        const item = currentItems[activeIndex];
        close();
        if (item) item.action();
    };

    const onKey = (e) => {
        if (e.key === 'Escape') {
            close();
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (currentItems.length) {
                activeIndex = (activeIndex + 1) % currentItems.length;
                highlightActive();
            }
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (currentItems.length) {
                activeIndex = (activeIndex - 1 + currentItems.length) % currentItems.length;
                highlightActive();
            }
        } else if (e.key === 'Enter') {
            e.preventDefault();
            executeActive();
        }
    };

    const highlightActive = () => {
        resultsEl.querySelectorAll('.palette-item').forEach((el, idx) => {
            el.classList.toggle('active', idx === activeIndex);
            if (idx === activeIndex) el.scrollIntoView({ block: 'nearest' });
        });
    };

    input.addEventListener('input', (e) => renderList(e.target.value));
    resultsEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.palette-item');
        if (!btn) return;
        activeIndex = Number(btn.dataset.idx);
        executeActive();
    });
    root.querySelector('#paletteBackdrop').addEventListener('click', (e) => {
        if (e.target.id === 'paletteBackdrop') close();
    });

    document.addEventListener('keydown', onKey);
    renderList('');
    input.focus();
}
