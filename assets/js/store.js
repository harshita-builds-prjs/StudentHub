/**
 * Reactive Client-Side State Store for StudentHub
 * Centralizes student records, dashboard stats, filters, sorting, pagination, and theme.
 */
import { api } from './api.js';

const listeners = new Set();

const savedTheme = localStorage.getItem('studenthub_theme') || 'light';
const savedViewMode = localStorage.getItem('studenthub_view_mode') || 'table';

export const store = {
    state: {
        students: [],
        courses: [],
        stats: null,
        loading: false,
        theme: savedTheme,
        viewMode: savedViewMode,
        selectedIds: new Set(),
        filters: {
            search: '',
            course: '',
            status: '',
            minGpa: 0,
        },
        sort: {
            column: 'id',
            order: 'desc',
        },
        pagination: {
            page: 1,
            pageSize: 6,
        },
    },

    subscribe(fn) {
        listeners.add(fn);
        return () => listeners.delete(fn);
    },

    notify() {
        listeners.forEach((fn) => fn(this.state));
    },

    setTheme(theme) {
        this.state.theme = theme;
        localStorage.setItem('studenthub_theme', theme);
        document.documentElement.setAttribute('data-theme', theme);
        this.notify();
    },

    toggleTheme() {
        this.setTheme(this.state.theme === 'dark' ? 'light' : 'dark');
    },

    setViewMode(mode) {
        this.state.viewMode = mode;
        localStorage.setItem('studenthub_view_mode', mode);
        this.notify();
    },

    setFilter(patch) {
        this.state.filters = { ...this.state.filters, ...patch };
        this.state.pagination.page = 1;
        this.notify();
    },

    resetFilters() {
        this.state.filters = { search: '', course: '', status: '', minGpa: 0 };
        this.state.pagination.page = 1;
        this.notify();
    },

    setSort(column) {
        if (this.state.sort.column === column) {
            this.state.sort.order = this.state.sort.order === 'asc' ? 'desc' : 'asc';
        } else {
            this.state.sort.column = column;
            this.state.sort.order = column === 'gpa' ? 'desc' : 'asc';
        }
        this.state.pagination.page = 1;
        this.notify();
    },

    setPage(page) {
        this.state.pagination.page = Math.max(1, page);
        this.notify();
    },

    setPageSize(size) {
        this.state.pagination.pageSize = Number(size) || 6;
        this.state.pagination.page = 1;
        this.notify();
    },

    toggleSelection(id) {
        if (this.state.selectedIds.has(id)) {
            this.state.selectedIds.delete(id);
        } else {
            this.state.selectedIds.add(id);
        }
        this.notify();
    },

    selectAllVisible(ids, checked) {
        if (checked) {
            ids.forEach((id) => this.state.selectedIds.add(id));
        } else {
            ids.forEach((id) => this.state.selectedIds.delete(id));
        }
        this.notify();
    },

    clearSelection() {
        this.state.selectedIds.clear();
        this.notify();
    },

    getFilteredStudents() {
        const { search, course, status, minGpa } = this.state.filters;
        const q = search.trim().toLowerCase();

        let list = this.state.students.filter((s) => {
            if (q) {
                const hay = `${s.name} ${s.student_code} ${s.email} ${s.phone || ''} ${s.course}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            if (course && s.course !== course) return false;
            if (status && s.status !== status) return false;
            if (minGpa > 0 && Number(s.gpa || 0) < minGpa) return false;
            return true;
        });

        const { column, order } = this.state.sort;
        const dir = order === 'asc' ? 1 : -1;

        list = [...list].sort((a, b) => {
            const valA = a[column];
            const valB = b[column];
            if (column === 'gpa' || column === 'id') {
                return (Number(valA || 0) - Number(valB || 0)) * dir;
            }
            return String(valA || '').localeCompare(String(valB || ''), undefined, { numeric: true }) * dir;
        });

        return list;
    },

    async refreshAll() {
        this.state.loading = true;
        try {
            const [studentsRes, statsRes] = await Promise.all([
                api.getStudents(),
                api.getStats(),
            ]);
            this.state.students = studentsRes.data.students || [];
            this.state.courses = studentsRes.data.courses || [];
            this.state.stats = statsRes.data;
        } finally {
            this.state.loading = false;
            this.notify();
        }
    },
};
