/**
 * Dashboard Command Center View
 * Displays animated KPIs, interactive Canvas charts, Activity Feed, Top Performers, and Quick Actions.
 */
import { store } from '../store.js';
import { api } from '../api.js';
import {
    escapeHtml,
    initials,
    statusSlug,
    gpaBadgeClass,
    animateCounters,
    exportStudentsToCsv,
    exportJsonFile,
    showToast,
} from '../ui.js';
import { renderStatusDonutChart, renderGpaHistogram } from '../charts.js';

export function renderDashboardView(root, { navigate }) {
    const stats = store.state.stats || {
        total_students: 0,
        active_students: 0,
        total_courses: 0,
        avg_gpa: 0,
        retention_rate: 100,
        course_stats: [],
        status_stats: [],
        gpa_buckets: [],
        top_students: [],
        recent_students: [],
        activities: [],
    };

    root.innerHTML = `
        <div class="dashboard-page">
            <section class="hero-banner">
                <div class="hero-content">
                    <div class="hero-tag">
                        <span class="live-dot"></span> ACADEMIC COMMAND CENTER &bull; LIVE JS ENGINE
                    </div>
                    <h1 class="hero-title">Manage, Track &amp; Analyze Every Student in Real Time.</h1>
                    <p class="hero-desc">
                        <strong>StudentHub</strong> is an interactive Student Management &amp; Academic Analytics System
                        with instant client-side search, Canvas visualizations, module &amp; GPA tracking, and zero-reload workflows.
                    </p>
                    <div class="hero-actions">
                        <a href="/students" data-link class="btn btn-primary">
                            <i class="fa-solid fa-users"></i> Open Directory
                        </a>
                        <a href="/students/add" data-link class="btn btn-secondary">
                            <i class="fa-solid fa-user-plus"></i> Register Student
                        </a>
                        <a href="/analytics" data-link class="btn btn-ghost">
                            <i class="fa-solid fa-flask"></i> GPA &amp; Analytics Lab
                        </a>
                    </div>
                </div>
                <div class="hero-badge-card">
                    <div class="badge-card-icon"><i class="fa-solid fa-bolt"></i></div>
                    <div class="badge-card-info">
                        <span class="badge-card-title">System Aim &amp; Engine</span>
                        <span class="badge-card-status"><i class="fa-solid fa-circle-check"></i> Single-Page JS + REST API</span>
                        <span class="badge-card-meta">Press <kbd>Ctrl+K</kbd> anytime for Command Palette</span>
                    </div>
                </div>
            </section>

            <section class="stats-grid">
                <div class="stat-card stat-purple">
                    <div class="stat-icon-wrapper"><i class="fa-solid fa-users"></i></div>
                    <div class="stat-info">
                        <span class="stat-label">Total Students</span>
                        <h2 class="stat-number" data-count-to="${stats.total_students}" data-decimals="0">0</h2>
                        <div class="stat-meta"><span class="trend-up">Synced with SQLite</span></div>
                    </div>
                </div>
                <div class="stat-card stat-emerald">
                    <div class="stat-icon-wrapper"><i class="fa-solid fa-user-check"></i></div>
                    <div class="stat-info">
                        <span class="stat-label">Active Enrollments</span>
                        <h2 class="stat-number" data-count-to="${stats.active_students}" data-decimals="0">0</h2>
                        <div class="stat-meta">
                            <span class="badge-subtle badge-emerald">${stats.retention_rate}% Active Rate</span>
                        </div>
                    </div>
                </div>
                <div class="stat-card stat-blue">
                    <div class="stat-icon-wrapper"><i class="fa-solid fa-graduation-cap"></i></div>
                    <div class="stat-info">
                        <span class="stat-label">Academic Programs</span>
                        <h2 class="stat-number" data-count-to="${stats.total_courses}" data-decimals="0">0</h2>
                        <div class="stat-meta"><span>Active degree streams</span></div>
                    </div>
                </div>
                <div class="stat-card stat-amber">
                    <div class="stat-icon-wrapper"><i class="fa-solid fa-star"></i></div>
                    <div class="stat-info">
                        <span class="stat-label">Average GPA</span>
                        <h2 class="stat-number" data-count-to="${stats.avg_gpa}" data-decimals="2">0.00</h2>
                        <div class="stat-meta">
                            <span class="badge-subtle badge-amber"><i class="fa-solid fa-award"></i> 4.00 Scale</span>
                        </div>
                    </div>
                </div>
            </section>

            <section class="dashboard-charts-grid">
                <div class="panel-card">
                    <div class="panel-header">
                        <div>
                            <h3 class="panel-title"><i class="fa-solid fa-chart-pie"></i> Enrollment Status Mix</h3>
                            <p class="panel-subtitle">Hover slices for live segment count</p>
                        </div>
                    </div>
                    <div class="chart-canvas-wrap">
                        <canvas id="dashStatusDonut"></canvas>
                    </div>
                    <div class="chart-legend" id="dashStatusLegend"></div>
                </div>

                <div class="panel-card">
                    <div class="panel-header">
                        <div>
                            <h3 class="panel-title"><i class="fa-solid fa-chart-column"></i> GPA Distribution</h3>
                            <p class="panel-subtitle">Student performance across standing bands</p>
                        </div>
                        <a href="/analytics" data-link class="panel-link">Deep Dive <i class="fa-solid fa-arrow-right"></i></a>
                    </div>
                    <div class="chart-canvas-wrap">
                        <canvas id="dashGpaHist"></canvas>
                    </div>
                </div>
            </section>

            <section class="dashboard-split-grid mt-6">
                <div class="panel-card">
                    <div class="panel-header">
                        <div>
                            <h3 class="panel-title"><i class="fa-solid fa-trophy"></i> Dean's List &amp; Top Performers</h3>
                            <p class="panel-subtitle">Highest cumulative GPA records</p>
                        </div>
                        <button type="button" class="btn btn-outline btn-sm" id="btnDashExportCsv">
                            <i class="fa-solid fa-file-csv"></i> Export CSV
                        </button>
                    </div>
                    <div class="top-performers-list">
                        ${(stats.top_students || []).map((s, idx) => `
                            <a href="/students/${s.id}" data-link class="performer-row">
                                <span class="rank-badge">#${idx + 1}</span>
                                <div class="avatar-circle">${escapeHtml(initials(s.name))}</div>
                                <div class="performer-info">
                                    <strong>${escapeHtml(s.name)}</strong>
                                    <small>${escapeHtml(s.course)} &bull; ${escapeHtml(s.semester)}</small>
                                </div>
                                <span class="gpa-pill ${gpaBadgeClass(s.gpa)}">${Number(s.gpa || 0).toFixed(2)}</span>
                            </a>
                        `).join('') || '<p class="text-muted">No student records yet.</p>'}
                    </div>
                </div>

                <div class="panel-card">
                    <div class="panel-header">
                        <div>
                            <h3 class="panel-title"><i class="fa-solid fa-wave-square"></i> Live Activity Stream</h3>
                            <p class="panel-subtitle">Real-time audit log of registry operations</p>
                        </div>
                        <button type="button" class="btn btn-ghost btn-sm" id="btnDashExportJson">
                            <i class="fa-solid fa-code"></i> JSON
                        </button>
                    </div>
                    <div class="activity-feed">
                        ${(stats.activities || []).slice(0, 6).map((act) => `
                            <div class="activity-item">
                                <span class="activity-dot activity-${escapeHtml(act.action)}"></span>
                                <div class="activity-body">
                                    <div class="activity-title">
                                        <strong>${escapeHtml(act.entity_name)}</strong>
                                        <span class="activity-time">${escapeHtml(act.created_at)}</span>
                                    </div>
                                    <p>${escapeHtml(act.details)}</p>
                                </div>
                            </div>
                        `).join('') || '<p class="text-muted">No recent activity logged.</p>'}
                    </div>
                </div>
            </section>

            <section class="panel-card mt-6">
                <div class="panel-header flex-between">
                    <div>
                        <h3 class="panel-title"><i class="fa-solid fa-clock-rotate-left"></i> Recently Registered Students</h3>
                        <p class="panel-subtitle">Click status pills to cycle enrollment status immediately</p>
                    </div>
                    <div class="panel-actions">
                        <a href="/students" data-link class="btn btn-outline btn-sm">
                            <i class="fa-solid fa-table-list"></i> View All ${stats.total_students}
                        </a>
                        <a href="/students/add" data-link class="btn btn-primary btn-sm">
                            <i class="fa-solid fa-plus"></i> Add Student
                        </a>
                    </div>
                </div>
                <div class="table-responsive">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Student</th>
                                <th>ID Code</th>
                                <th>Program</th>
                                <th>Semester</th>
                                <th>GPA</th>
                                <th>Status (Quick Toggle)</th>
                                <th class="text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody id="dashRecentTbody">
                            ${(stats.recent_students || []).map((s) => `
                                <tr>
                                    <td>
                                        <div class="student-cell">
                                            <div class="avatar-circle">${escapeHtml(initials(s.name))}</div>
                                            <div class="student-meta">
                                                <a href="/students/${s.id}" data-link class="student-name">${escapeHtml(s.name)}</a>
                                                <span class="student-email">${escapeHtml(s.email)}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td><span class="code-badge">${escapeHtml(s.student_code)}</span></td>
                                    <td><span class="course-pill">${escapeHtml(s.course)}</span></td>
                                    <td><span class="semester-tag">${escapeHtml(s.semester)}</span></td>
                                    <td><span class="gpa-pill ${gpaBadgeClass(s.gpa)}">${Number(s.gpa || 0).toFixed(2)}</span></td>
                                    <td>
                                        <button type="button"
                                            class="status-pill status-toggle-btn status-${statusSlug(s.status)}"
                                            data-id="${s.id}"
                                            data-status="${escapeHtml(s.status)}"
                                            title="Click to cycle status">
                                            <span class="status-dot-sm"></span>${escapeHtml(s.status)}
                                        </button>
                                    </td>
                                    <td class="text-right">
                                        <div class="table-actions">
                                            <a href="/students/${s.id}" data-link class="btn-icon" title="Open Dossier">
                                                <i class="fa-solid fa-eye"></i>
                                            </a>
                                            <a href="/students/${s.id}/edit" data-link class="btn-icon" title="Edit Student">
                                                <i class="fa-solid fa-pen-to-square"></i>
                                            </a>
                                        </div>
                                    </td>
                                </tr>
                            `).join('') || `
                                <tr><td colspan="7" class="text-center text-muted">No student records found.</td></tr>
                            `}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    `;

    animateCounters(root);

    const drawCharts = () => {
        renderStatusDonutChart(
            root.querySelector('#dashStatusDonut'),
            stats.status_stats,
            root.querySelector('#dashStatusLegend')
        );
        renderGpaHistogram(root.querySelector('#dashGpaHist'), stats.gpa_buckets);
    };
    drawCharts();

    const onResize = () => drawCharts();
    window.addEventListener('resize', onResize);

    root.querySelector('#btnDashExportCsv')?.addEventListener('click', () => {
        exportStudentsToCsv(store.state.students);
    });

    root.querySelector('#btnDashExportJson')?.addEventListener('click', () => {
        exportJsonFile(stats, 'studenthub-stats.json');
    });

    const cycleOrder = ['Active', 'On Leave', 'Graduated'];
    root.querySelector('#dashRecentTbody')?.addEventListener('click', async (e) => {
        const btn = e.target.closest('.status-toggle-btn');
        if (!btn) return;
        const id = Number(btn.dataset.id);
        const current = btn.dataset.status;
        const nextStatus = cycleOrder[(cycleOrder.indexOf(current) + 1) % cycleOrder.length];

        try {
            const res = await api.patchStudentStatus(id, nextStatus);
            showToast(res.data.message, 'info');
            await store.refreshAll();
            navigate('/');
        } catch (err) {
            showToast(err.message, 'error');
        }
    });

    return () => {
        window.removeEventListener('resize', onResize);
    };
}
