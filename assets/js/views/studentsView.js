/**
 * Student Directory View
 * Full client-side search, multi-filter, sortable columns, Table/Card Grid toggle,
 * Pagination, Bulk Actions, Quick Status toggle, and CSV Export.
 */
import { store } from '../store.js';
import { api } from '../api.js';
import {
    escapeHtml,
    initials,
    statusSlug,
    gpaBadgeClass,
    showToast,
    showConfirmModal,
    exportStudentsToCsv,
} from '../ui.js';

export function renderStudentsView(root, { navigate }) {
    const draw = () => {
        const filtered = store.getFilteredStudents();
        const { page, pageSize } = store.state.pagination;
        const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
        const safePage = Math.min(page, totalPages);
        if (safePage !== page) store.state.pagination.page = safePage;

        const startIdx = (safePage - 1) * pageSize;
        const pageItems = filtered.slice(startIdx, startIdx + pageSize);
        const visibleIds = pageItems.map((s) => s.id);
        const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => store.state.selectedIds.has(id));

        const { search, course, status, minGpa } = store.state.filters;
        const { column: sortCol, order: sortOrder } = store.state.sort;
        const viewMode = store.state.viewMode;
        const selectedCount = store.state.selectedIds.size;

        const sortArrow = (col) => {
            if (sortCol !== col) return '<i class="fa-solid fa-sort sort-muted"></i>';
            return sortOrder === 'asc'
                ? '<i class="fa-solid fa-sort-up sort-active"></i>'
                : '<i class="fa-solid fa-sort-down sort-active"></i>';
        };

        root.innerHTML = `
            <div class="directory-page">
                <div class="page-header-wrapper">
                    <div class="page-title-block">
                        <div class="breadcrumb-trail">
                            <a href="/" data-link>Dashboard</a>
                            <i class="fa-solid fa-chevron-right"></i>
                            <span>Student Directory</span>
                        </div>
                        <h1 class="page-title">Student Directory</h1>
                        <p class="page-subtitle">Instant client-side filtering, sorting, bulk operations, and quick dossiers.</p>
                    </div>
                    <div class="page-actions-block">
                        <button type="button" class="btn btn-outline" id="btnDirExportCsv">
                            <i class="fa-solid fa-file-csv"></i> Export CSV
                        </button>
                        <a href="/students/add" data-link class="btn btn-primary">
                            <i class="fa-solid fa-user-plus"></i> Add Student
                        </a>
                    </div>
                </div>

                <section class="filter-toolbar" aria-label="Filter students">
                    <div class="filter-form">
                        <div class="search-input-wrapper">
                            <i class="fa-solid fa-magnifying-glass search-icon"></i>
                            <input type="search" id="dirSearchInput" value="${escapeHtml(search)}"
                                placeholder="Live search by name, STU code, email, phone, or course...">
                        </div>
                        <div class="filter-selects">
                            <div class="select-wrapper">
                                <select id="dirCourseFilter" aria-label="Filter by course">
                                    <option value="">All Courses</option>
                                    ${store.state.courses.map((c) => `
                                        <option value="${escapeHtml(c)}" ${course === c ? 'selected' : ''}>${escapeHtml(c)}</option>
                                    `).join('')}
                                </select>
                            </div>
                            <div class="select-wrapper">
                                <select id="dirStatusFilter" aria-label="Filter by status">
                                    <option value="">All Statuses</option>
                                    ${['Active', 'On Leave', 'Graduated'].map((st) => `
                                        <option value="${st}" ${status === st ? 'selected' : ''}>${st}</option>
                                    `).join('')}
                                </select>
                            </div>
                            <div class="select-wrapper">
                                <select id="dirGpaFilter" aria-label="Minimum GPA">
                                    <option value="0" ${minGpa === 0 ? 'selected' : ''}>Any GPA</option>
                                    <option value="3.8" ${minGpa === 3.8 ? 'selected' : ''}>GPA &ge; 3.80 (Honors)</option>
                                    <option value="3.5" ${minGpa === 3.5 ? 'selected' : ''}>GPA &ge; 3.50</option>
                                    <option value="3.0" ${minGpa === 3.0 ? 'selected' : ''}>GPA &ge; 3.00</option>
                                </select>
                            </div>
                            ${(search || course || status || minGpa > 0) ? `
                                <button type="button" class="btn btn-outline btn-sm" id="btnDirClear">Clear</button>
                            ` : ''}
                        </div>
                    </div>

                    <div class="toolbar-right-controls">
                        <span class="count-badge"><strong>${filtered.length}</strong> match${filtered.length === 1 ? '' : 'es'}</span>
                        <div class="view-toggle-group" role="group" aria-label="View mode">
                            <button type="button" class="view-toggle-btn ${viewMode === 'table' ? 'active' : ''}" data-view="table" title="Table View">
                                <i class="fa-solid fa-table-list"></i>
                            </button>
                            <button type="button" class="view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}" data-view="grid" title="Card Grid View">
                                <i class="fa-solid fa-grip"></i>
                            </button>
                        </div>
                    </div>
                </section>

                ${selectedCount > 0 ? `
                    <div class="bulk-action-bar">
                        <span><strong>${selectedCount}</strong> student(s) selected</span>
                        <div class="bulk-buttons">
                            <button type="button" class="btn btn-outline btn-sm" data-bulk="Active">Mark Active</button>
                            <button type="button" class="btn btn-outline btn-sm" data-bulk="On Leave">Mark On Leave</button>
                            <button type="button" class="btn btn-outline btn-sm" data-bulk="Graduated">Mark Graduated</button>
                            <button type="button" class="btn btn-outline btn-sm" id="btnBulkCsv">Export Selected</button>
                            <button type="button" class="btn btn-danger btn-sm" data-bulk="delete">
                                <i class="fa-solid fa-trash-can"></i> Delete Selected
                            </button>
                            <button type="button" class="btn btn-ghost btn-sm" id="btnBulkClear">Deselect</button>
                        </div>
                    </div>
                ` : ''}

                <section class="panel-card mt-4">
                    ${pageItems.length ? (
                        viewMode === 'table' ? `
                            <div class="table-responsive">
                                <table class="data-table">
                                    <thead>
                                        <tr>
                                            <th style="width:36px;">
                                                <input type="checkbox" id="selectAllCheckbox" ${allVisibleSelected ? 'checked' : ''} aria-label="Select all on page">
                                            </th>
                                            <th class="sortable-th" data-sort="name">Student ${sortArrow('name')}</th>
                                            <th class="sortable-th" data-sort="course">Program ${sortArrow('course')}</th>
                                            <th class="sortable-th" data-sort="semester">Semester ${sortArrow('semester')}</th>
                                            <th class="sortable-th" data-sort="status">Status ${sortArrow('status')}</th>
                                            <th class="sortable-th" data-sort="gpa">GPA ${sortArrow('gpa')}</th>
                                            <th class="text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${pageItems.map((s) => `
                                            <tr>
                                                <td>
                                                    <input type="checkbox" class="row-select-cb" data-id="${s.id}" ${store.state.selectedIds.has(s.id) ? 'checked' : ''}>
                                                </td>
                                                <td>
                                                    <div class="student-cell">
                                                        <div class="avatar-circle">${escapeHtml(initials(s.name))}</div>
                                                        <div class="student-meta">
                                                            <a href="/students/${s.id}" data-link class="student-name">${escapeHtml(s.name)}</a>
                                                            <span class="student-email">${escapeHtml(s.email)} &bull; <span class="code-badge">${escapeHtml(s.student_code)}</span></span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td><span class="course-pill">${escapeHtml(s.course)}</span></td>
                                                <td><span class="semester-tag">${escapeHtml(s.semester)}</span></td>
                                                <td>
                                                    <span class="status-pill status-${statusSlug(s.status)}">
                                                        <span class="status-dot-sm"></span>${escapeHtml(s.status)}
                                                    </span>
                                                </td>
                                                <td><span class="gpa-pill ${gpaBadgeClass(s.gpa)}">${Number(s.gpa || 0).toFixed(2)}</span></td>
                                                <td class="text-right">
                                                    <div class="table-actions">
                                                        <a href="/students/${s.id}" data-link class="btn-icon" title="View Dossier">
                                                            <i class="fa-solid fa-eye"></i>
                                                        </a>
                                                        <a href="/students/${s.id}/edit" data-link class="btn-icon" title="Edit">
                                                            <i class="fa-solid fa-pen-to-square"></i>
                                                        </a>
                                                        <button type="button" class="btn-icon btn-icon-danger btn-row-delete" data-id="${s.id}" data-name="${escapeHtml(s.name)}" title="Delete">
                                                            <i class="fa-solid fa-trash-can"></i>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        ` : `
                            <div class="students-card-grid">
                                ${pageItems.map((s) => `
                                    <article class="student-grid-card">
                                        <div class="grid-card-top">
                                            <label class="grid-check">
                                                <input type="checkbox" class="row-select-cb" data-id="${s.id}" ${store.state.selectedIds.has(s.id) ? 'checked' : ''}>
                                                <span class="code-badge">${escapeHtml(s.student_code)}</span>
                                            </label>
                                            <span class="status-pill status-${statusSlug(s.status)}">
                                                <span class="status-dot-sm"></span>${escapeHtml(s.status)}
                                            </span>
                                        </div>
                                        <div class="grid-card-identity">
                                            <div class="avatar-circle avatar-lg">${escapeHtml(initials(s.name))}</div>
                                            <div>
                                                <a href="/students/${s.id}" data-link class="student-name">${escapeHtml(s.name)}</a>
                                                <p class="student-email">${escapeHtml(s.email)}</p>
                                            </div>
                                        </div>
                                        <div class="grid-card-meta">
                                            <span class="course-pill">${escapeHtml(s.course)}</span>
                                            <span class="semester-tag">${escapeHtml(s.semester)}</span>
                                            <span class="gpa-pill ${gpaBadgeClass(s.gpa)}">GPA ${Number(s.gpa || 0).toFixed(2)}</span>
                                        </div>
                                        <div class="grid-card-actions">
                                            <a href="/students/${s.id}" data-link class="btn btn-outline btn-sm">Open Dossier</a>
                                            <a href="/students/${s.id}/edit" data-link class="btn btn-ghost btn-sm"><i class="fa-solid fa-pen"></i> Edit</a>
                                        </div>
                                    </article>
                                `).join('')}
                            </div>
                        `
                    ) : `
                        <div class="empty-state">
                            <i class="fa-solid fa-users-slash empty-icon"></i>
                            <h3>No matching students found</h3>
                            <p>Adjust your live search keywords or reset the active filters.</p>
                            <button type="button" class="btn btn-primary btn-sm mt-3" id="btnEmptyReset">Reset Filters</button>
                        </div>
                    `}

                    ${filtered.length > 0 ? `
                        <div class="pagination-bar">
                            <div class="pagination-info">
                                Showing <strong>${startIdx + 1}&ndash;${Math.min(startIdx + pageSize, filtered.length)}</strong> of <strong>${filtered.length}</strong>
                                &bull; Per page:
                                <select id="dirPageSize" class="inline-select">
                                    ${[6, 10, 20].map((n) => `<option value="${n}" ${pageSize === n ? 'selected' : ''}>${n}</option>`).join('')}
                                </select>
                            </div>
                            <div class="pagination-controls">
                                <button type="button" class="btn btn-outline btn-sm" id="btnPrevPage" ${safePage <= 1 ? 'disabled' : ''}>
                                    <i class="fa-solid fa-chevron-left"></i> Prev
                                </button>
                                <span class="page-indicator">Page ${safePage} of ${totalPages}</span>
                                <button type="button" class="btn btn-outline btn-sm" id="btnNextPage" ${safePage >= totalPages ? 'disabled' : ''}>
                                    Next <i class="fa-solid fa-chevron-right"></i>
                                </button>
                            </div>
                        </div>
                    ` : ''}
                </section>
            </div>
        `;

        bindEvents(visibleIds, filtered, safePage, totalPages);
    };

    const bindEvents = (visibleIds, filtered, safePage, totalPages) => {
        const searchInput = root.querySelector('#dirSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                const pos = e.target.selectionStart;
                store.setFilter({ search: e.target.value });
                draw();
                const refocused = root.querySelector('#dirSearchInput');
                if (refocused) {
                    refocused.focus();
                    refocused.setSelectionRange(pos, pos);
                }
            });
        }

        root.querySelector('#dirCourseFilter')?.addEventListener('change', (e) => {
            store.setFilter({ course: e.target.value });
            draw();
        });

        root.querySelector('#dirStatusFilter')?.addEventListener('change', (e) => {
            store.setFilter({ status: e.target.value });
            draw();
        });

        root.querySelector('#dirGpaFilter')?.addEventListener('change', (e) => {
            store.setFilter({ minGpa: parseFloat(e.target.value) || 0 });
            draw();
        });

        root.querySelector('#btnDirClear')?.addEventListener('click', () => {
            store.resetFilters();
            draw();
        });

        root.querySelector('#btnEmptyReset')?.addEventListener('click', () => {
            store.resetFilters();
            draw();
        });

        root.querySelector('#btnDirExportCsv')?.addEventListener('click', () => {
            exportStudentsToCsv(filtered, 'studenthub-filtered-directory.csv');
        });

        root.querySelectorAll('.view-toggle-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                store.setViewMode(btn.dataset.view);
                draw();
            });
        });

        root.querySelectorAll('.sortable-th').forEach((th) => {
            th.addEventListener('click', () => {
                store.setSort(th.dataset.sort);
                draw();
            });
        });

        root.querySelector('#selectAllCheckbox')?.addEventListener('change', (e) => {
            store.selectAllVisible(visibleIds, e.target.checked);
            draw();
        });

        root.querySelectorAll('.row-select-cb').forEach((cb) => {
            cb.addEventListener('change', () => {
                store.toggleSelection(Number(cb.dataset.id));
                draw();
            });
        });

        root.querySelector('#btnBulkClear')?.addEventListener('click', () => {
            store.clearSelection();
            draw();
        });

        root.querySelector('#btnBulkCsv')?.addEventListener('click', () => {
            const selected = store.state.students.filter((s) => store.state.selectedIds.has(s.id));
            exportStudentsToCsv(selected, 'studenthub-selected.csv');
        });

        root.querySelectorAll('[data-bulk]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const action = btn.dataset.bulk;
                const ids = Array.from(store.state.selectedIds);
                if (!ids.length) return;

                if (action === 'delete') {
                    const ok = await showConfirmModal({
                        title: 'Bulk Delete Students',
                        subtitle: 'This action permanently deletes all selected student records.',
                        bodyHtml: `<p>Delete <strong>${ids.length}</strong> selected student dossier(s)? This cannot be undone.</p>`,
                        confirmLabel: `Delete ${ids.length} Student(s)`,
                    });
                    if (!ok) return;
                    try {
                        const res = await api.bulkAction('delete', ids);
                        store.clearSelection();
                        showToast(res.data.message, 'info');
                        await store.refreshAll();
                        draw();
                    } catch (err) {
                        showToast(err.message, 'error');
                    }
                } else {
                    try {
                        const res = await api.bulkAction('status', ids, { status: action });
                        store.clearSelection();
                        showToast(res.data.message, 'success');
                        await store.refreshAll();
                        draw();
                    } catch (err) {
                        showToast(err.message, 'error');
                    }
                }
            });
        });

        root.querySelectorAll('.btn-row-delete').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const id = Number(btn.dataset.id);
                const name = btn.dataset.name;
                const ok = await showConfirmModal({
                    title: 'Delete Student Dossier',
                    subtitle: 'This permanently removes the student and their modules.',
                    bodyHtml: `<p>Are you sure you want to remove <strong>${escapeHtml(name)}</strong>?</p>`,
                    confirmLabel: 'Permanently Delete',
                });
                if (!ok) return;
                try {
                    const res = await api.deleteStudent(id);
                    store.state.selectedIds.delete(id);
                    showToast(res.data.message, 'info');
                    await store.refreshAll();
                    draw();
                } catch (err) {
                    showToast(err.message, 'error');
                }
            });
        });

        root.querySelector('#dirPageSize')?.addEventListener('change', (e) => {
            store.setPageSize(e.target.value);
            draw();
        });

        root.querySelector('#btnPrevPage')?.addEventListener('click', () => {
            if (safePage > 1) {
                store.setPage(safePage - 1);
                draw();
            }
        });

        root.querySelector('#btnNextPage')?.addEventListener('click', () => {
            if (safePage < totalPages) {
                store.setPage(safePage + 1);
                draw();
            }
        });
    };

    draw();
    return null;
}
