/**
 * StudentHub Application Entry Point
 * Bootstraps theme, global keyboard shortcuts, responsive navbar, initial API sync, and SPA router.
 */
import { store } from './store.js';
import { createRouter } from './router.js';
import { openCommandPalette, showToast, escapeHtml } from './ui.js';
import { renderDashboardView } from './views/dashboardView.js';
import { renderStudentsView } from './views/studentsView.js';
import { renderStudentFormView } from './views/studentFormView.js';
import { renderStudentDetailView } from './views/studentDetailView.js';
import { renderAnalyticsView } from './views/analyticsView.js';
import { renderAboutView } from './views/aboutView.js';

function updateThemeButtonIcon(theme) {
    const btn = document.getElementById('themeToggleBtn');
    if (!btn) return;
    btn.innerHTML = theme === 'dark'
        ? '<i class="fa-solid fa-sun"></i>'
        : '<i class="fa-solid fa-moon"></i>';
}

async function bootstrap() {
    // Apply saved theme immediately
    store.setTheme(store.state.theme);
    updateThemeButtonIcon(store.state.theme);

    let router = null;
    const navigate = (path) => router && router.navigate(path);

    const routes = [
        {
            pattern: /^\/$/,
            navKey: 'dashboard',
            title: 'Dashboard | StudentHub',
            handler: (root) => renderDashboardView(root, { navigate }),
        },
        {
            pattern: /^\/students$/,
            navKey: 'students',
            title: 'Student Directory | StudentHub',
            handler: (root) => renderStudentsView(root, { navigate }),
        },
        {
            pattern: /^\/students\/add$/,
            navKey: 'students',
            title: 'Register Student | StudentHub',
            handler: (root) => renderStudentFormView(root, { mode: 'add', navigate }),
        },
        {
            pattern: /^\/students\/(?<id>\d+)\/edit$/,
            navKey: 'students',
            title: 'Edit Student | StudentHub',
            handler: (root, params) => renderStudentFormView(root, {
                mode: 'edit',
                studentId: Number(params.id),
                navigate,
            }),
        },
        {
            pattern: /^\/students\/(?<id>\d+)$/,
            navKey: 'students',
            title: 'Student Dossier | StudentHub',
            handler: (root, params) => renderStudentDetailView(root, {
                studentId: Number(params.id),
                navigate,
            }),
        },
        {
            pattern: /^\/analytics$/,
            navKey: 'analytics',
            title: 'Analytics Lab | StudentHub',
            handler: (root) => renderAnalyticsView(root, { navigate }),
        },
        {
            pattern: /^\/about$/,
            navKey: 'about',
            title: 'System Aim & API | StudentHub',
            handler: (root) => renderAboutView(root, { navigate }),
        },
    ];

    const renderNotFound = (root, badPath) => {
        root.innerHTML = `
            <div class="panel-card text-center" style="max-width:580px;margin:48px auto;padding:48px 28px;">
                <div style="font-size:64px;font-weight:800;color:var(--primary-600);font-family:var(--font-heading);">404</div>
                <h2 class="mb-2">Route Not Found</h2>
                <p class="text-muted mb-4">No view matches <code>${escapeHtml(badPath)}</code> in StudentHub.</p>
                <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
                    <a href="/" data-link class="btn btn-primary">Return to Dashboard</a>
                    <a href="/students" data-link class="btn btn-outline">Open Directory</a>
                </div>
            </div>
        `;
        return null;
    };

    // Global UI Controls
    document.getElementById('themeToggleBtn')?.addEventListener('click', () => {
        store.toggleTheme();
        updateThemeButtonIcon(store.state.theme);
    });

    document.getElementById('mobileMenuBtn')?.addEventListener('click', () => {
        document.getElementById('navLinks')?.classList.toggle('open');
    });

    document.getElementById('cmdPaletteBtn')?.addEventListener('click', () => {
        openCommandPalette(navigate);
    });

    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            openCommandPalette(navigate);
        }
    });

    try {
        await store.refreshAll();
    } catch (err) {
        showToast(`Failed to connect to StudentHub API: ${err.message}`, 'error', 6000);
    }

    router = createRouter(routes, renderNotFound);
    router.init();
}

bootstrap();
