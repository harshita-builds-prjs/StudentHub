/**
 * Analytics & GPA Lab View
 * Interactive program performance charts, Honor Roll threshold explorer, and cohort breakdown.
 */
import { store } from '../store.js';
import { escapeHtml, gpaBadgeClass, exportStudentsToCsv, exportJsonFile } from '../ui.js';
import {
    renderProgramComparisonChart,
    renderGpaHistogram,
    renderStatusDonutChart,
} from '../charts.js';

export function renderAnalyticsView(root) {
    const stats = store.state.stats || {
        course_stats: [],
        gpa_buckets: [],
        status_stats: [],
        semester_stats: [],
        avg_gpa: 0,
        total_students: 0,
    };
    const students = store.state.students || [];

    root.innerHTML = `
        <div class="analytics-page">
            <div class="page-header-wrapper">
                <div class="page-title-block">
                    <div class="breadcrumb-trail">
                        <a href="/" data-link>Dashboard</a>
                        <i class="fa-solid fa-chevron-right"></i>
                        <span>Analytics Lab</span>
                    </div>
                    <h1 class="page-title">Academic Analytics &amp; GPA Lab</h1>
                    <p class="page-subtitle">Interactive HTML5 Canvas visualizations and live Honor Roll threshold simulator.</p>
                </div>
                <div class="page-actions-block">
                    <button type="button" class="btn btn-outline" id="btnAnalyticsCsv">
                        <i class="fa-solid fa-file-csv"></i> Export CSV Report
                    </button>
                    <button type="button" class="btn btn-primary" id="btnAnalyticsJson">
                        <i class="fa-solid fa-download"></i> Export Analytics JSON
                    </button>
                </div>
            </div>

            <div class="panel-card mb-4">
                <div class="panel-header">
                    <div>
                        <h3 class="panel-title"><i class="fa-solid fa-ranking-star"></i> Program Performance Comparison</h3>
                        <p class="panel-subtitle">Average GPA (bar length) and enrollment headcount per degree stream</p>
                    </div>
                </div>
                <div class="chart-canvas-wrap">
                    <canvas id="analyticsProgramChart"></canvas>
                </div>
            </div>

            <div class="dashboard-charts-grid">
                <div class="panel-card">
                    <div class="panel-header">
                        <div>
                            <h3 class="panel-title"><i class="fa-solid fa-chart-column"></i> Cohort GPA Histogram</h3>
                            <p class="panel-subtitle">Distribution across GPA tiers</p>
                        </div>
                    </div>
                    <div class="chart-canvas-wrap">
                        <canvas id="analyticsGpaChart"></canvas>
                    </div>
                </div>

                <div class="panel-card">
                    <div class="panel-header">
                        <div>
                            <h3 class="panel-title"><i class="fa-solid fa-chart-pie"></i> Enrollment Status Mix</h3>
                            <p class="panel-subtitle">Active vs On Leave vs Graduated</p>
                        </div>
                    </div>
                    <div class="chart-canvas-wrap">
                        <canvas id="analyticsStatusChart"></canvas>
                    </div>
                    <div class="chart-legend" id="analyticsStatusLegend"></div>
                </div>
            </div>

            <div class="panel-card mt-6">
                <div class="panel-header flex-between">
                    <div>
                        <h3 class="panel-title"><i class="fa-solid fa-sliders"></i> Interactive Honor Roll Threshold Explorer</h3>
                        <p class="panel-subtitle">Drag the slider to filter qualifying students in real time</p>
                    </div>
                    <span class="count-badge" id="honorCountBadge">0 qualifying</span>
                </div>
                <div class="threshold-slider-row">
                    <label for="honorSlider" class="form-label">Minimum GPA Cutoff: <strong id="honorCutoffValue">3.75</strong></label>
                    <input type="range" id="honorSlider" min="2.50" max="4.00" step="0.05" value="3.75" class="range-slider">
                </div>
                <div id="honorQualifiersList" class="honor-grid mt-4"></div>
            </div>
        </div>
    `;

    const drawAllCharts = () => {
        renderProgramComparisonChart(root.querySelector('#analyticsProgramChart'), stats.course_stats);
        renderGpaHistogram(root.querySelector('#analyticsGpaChart'), stats.gpa_buckets);
        renderStatusDonutChart(
            root.querySelector('#analyticsStatusChart'),
            stats.status_stats,
            root.querySelector('#analyticsStatusLegend')
        );
    };
    drawAllCharts();

    const onResize = () => drawAllCharts();
    window.addEventListener('resize', onResize);

    const slider = root.querySelector('#honorSlider');
    const updateHonorExplorer = () => {
        const cutoff = parseFloat(slider.value);
        root.querySelector('#honorCutoffValue').textContent = cutoff.toFixed(2);
        const matches = students
            .filter((s) => Number(s.gpa || 0) >= cutoff)
            .sort((a, b) => Number(b.gpa) - Number(a.gpa));

        root.querySelector('#honorCountBadge').textContent = `${matches.length} / ${students.length} qualify`;
        const listEl = root.querySelector('#honorQualifiersList');
        if (!matches.length) {
            listEl.innerHTML = `<p class="text-muted">No students meet a GPA cutoff of ${cutoff.toFixed(2)}.</p>`;
            return;
        }
        listEl.innerHTML = matches.map((s) => `
            <a href="/students/${s.id}" data-link class="honor-chip-card">
                <div>
                    <strong>${escapeHtml(s.name)}</strong>
                    <small>${escapeHtml(s.course)} &bull; ${escapeHtml(s.semester)}</small>
                </div>
                <span class="gpa-pill ${gpaBadgeClass(s.gpa)}">${Number(s.gpa).toFixed(2)}</span>
            </a>
        `).join('');
    };

    slider.addEventListener('input', updateHonorExplorer);
    updateHonorExplorer();

    root.querySelector('#btnAnalyticsCsv')?.addEventListener('click', () => {
        exportStudentsToCsv(students, 'studenthub-analytics-cohort.csv');
    });
    root.querySelector('#btnAnalyticsJson')?.addEventListener('click', () => {
        exportJsonFile(stats, 'studenthub-analytics-report.json');
    });

    return () => {
        window.removeEventListener('resize', onResize);
    };
}
