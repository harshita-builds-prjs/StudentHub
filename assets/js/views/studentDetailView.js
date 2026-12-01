/**
 * Student Dossier & Interactive Academic Tracker View
 * Includes live status switching, editable course modules/scores/attendance,
 * automatic GPA recalculation, and an interactive What-If GPA Simulator with SVG Gauge.
 */
import { api } from '../api.js';
import { store } from '../store.js';
import {
    escapeHtml,
    initials,
    statusSlug,
    gpaStandingLabel,
    showToast,
    showConfirmModal,
} from '../ui.js';
import { buildGpaGaugeSvg } from '../charts.js';

function gradeFromScore(score) {
    const s = Number(score || 0);
    if (s >= 93) return ['A+', 'badge-emerald'];
    if (s >= 90) return ['A', 'badge-emerald'];
    if (s >= 85) return ['A-', 'badge-blue'];
    if (s >= 80) return ['B+', 'badge-blue'];
    if (s >= 75) return ['B', 'badge-amber'];
    return ['C+', 'badge-amber'];
}

export async function renderStudentDetailView(root, { studentId, navigate }) {
    let student = null;
    let modules = [];

    const loadData = async () => {
        const res = await api.getStudent(studentId);
        student = res.data.student;
        modules = res.data.modules || [];
    };

    try {
        await loadData();
    } catch (err) {
        root.innerHTML = `
            <div class="panel-card text-center" style="max-width:600px;margin:48px auto;">
                <h2 class="mb-2">Student Record Not Found</h2>
                <p class="text-muted mb-4">${escapeHtml(err.message)}</p>
                <a href="/students" data-link class="btn btn-primary">Return to Directory</a>
            </div>
        `;
        return null;
    }

    const render = () => {
        const avgAttendance = modules.length
            ? (modules.reduce((acc, m) => acc + Number(m.attendance || 0), 0) / modules.length).toFixed(1)
            : '94.0';
        const totalCredits = modules.reduce((acc, m) => acc + Number(m.credits || 0), 0);

        root.innerHTML = `
            <div class="student-profile-page">
                <div class="breadcrumb-trail mb-3">
                    <a href="/" data-link>Dashboard</a>
                    <i class="fa-solid fa-chevron-right"></i>
                    <a href="/students" data-link>Students Directory</a>
                    <i class="fa-solid fa-chevron-right"></i>
                    <span>${escapeHtml(student.name)}</span>
                </div>

                <div class="profile-hero-card">
                    <div class="profile-hero-main">
                        <div class="profile-avatar-large">${escapeHtml(initials(student.name))}</div>
                        <div class="profile-hero-details">
                            <div class="profile-title-row">
                                <h1 class="profile-name">${escapeHtml(student.name)}</h1>
                                <span class="code-badge-lg">${escapeHtml(student.student_code)}</span>
                                <span class="status-pill status-${statusSlug(student.status)}" id="detailStatusPill">
                                    <span class="status-dot-sm"></span>${escapeHtml(student.status)}
                                </span>
                            </div>
                            <p class="profile-course-line">
                                <i class="fa-solid fa-graduation-cap"></i>
                                <strong>${escapeHtml(student.course)}</strong> &bull; ${escapeHtml(student.semester)}
                            </p>
                            <div class="profile-quick-contacts">
                                <span><i class="fa-solid fa-envelope"></i> <a href="mailto:${escapeHtml(student.email)}">${escapeHtml(student.email)}</a></span>
                                ${student.phone ? `<span><i class="fa-solid fa-phone"></i> ${escapeHtml(student.phone)}</span>` : ''}
                                ${student.address ? `<span><i class="fa-solid fa-location-dot"></i> ${escapeHtml(student.address)}</span>` : ''}
                            </div>
                        </div>
                    </div>

                    <div class="profile-hero-actions">
                        <select id="detailQuickStatus" class="inline-status-select" aria-label="Change status">
                            ${['Active', 'On Leave', 'Graduated'].map((st) => `
                                <option value="${st}" ${student.status === st ? 'selected' : ''}>Status: ${st}</option>
                            `).join('')}
                        </select>
                        <a href="/students/${student.id}/edit" data-link class="btn btn-primary">
                            <i class="fa-solid fa-pen-to-square"></i> Edit Dossier
                        </a>
                        <button type="button" class="btn btn-outline" id="btnPrintDossier">
                            <i class="fa-solid fa-print"></i> Print
                        </button>
                        <button type="button" class="btn btn-ghost text-danger" id="btnDeleteDossier">
                            <i class="fa-solid fa-trash-can"></i> Delete
                        </button>
                    </div>
                </div>

                <div class="stats-grid mt-4">
                    <div class="stat-card stat-amber">
                        <div class="stat-icon-wrapper"><i class="fa-solid fa-star"></i></div>
                        <div class="stat-info">
                            <span class="stat-label">Cumulative GPA</span>
                            <h2 class="stat-number" id="detailGpaDisplay">${Number(student.gpa || 0).toFixed(2)}</h2>
                            <div class="stat-meta"><span class="badge-subtle badge-amber">${gpaStandingLabel(student.gpa)}</span></div>
                        </div>
                    </div>
                    <div class="stat-card stat-emerald">
                        <div class="stat-icon-wrapper"><i class="fa-solid fa-calendar-check"></i></div>
                        <div class="stat-info">
                            <span class="stat-label">Avg Attendance</span>
                            <h2 class="stat-number" id="detailAttendanceDisplay">${avgAttendance}%</h2>
                            <div class="stat-meta"><span class="badge-subtle badge-emerald">${Number(avgAttendance) >= 75 ? 'Exam Eligible' : 'Attendance Alert'}</span></div>
                        </div>
                    </div>
                    <div class="stat-card stat-blue">
                        <div class="stat-icon-wrapper"><i class="fa-solid fa-layer-group"></i></div>
                        <div class="stat-info">
                            <span class="stat-label">Enrolled Credits</span>
                            <h2 class="stat-number">${totalCredits.toFixed(1)}</h2>
                            <div class="stat-meta"><span>${modules.length} active course modules</span></div>
                        </div>
                    </div>
                    <div class="stat-card stat-purple">
                        <div class="stat-icon-wrapper"><i class="fa-solid fa-calendar-days"></i></div>
                        <div class="stat-info">
                            <span class="stat-label">Enrollment Date</span>
                            <h2 class="stat-number-sm">${escapeHtml(student.enrollment_date || 'N/A')}</h2>
                            <div class="stat-meta"><span>Verified Registry Key</span></div>
                        </div>
                    </div>
                </div>

                <div class="profile-grid mt-4">
                    <div class="profile-main-col">
                        <div class="panel-card mb-4">
                            <div class="panel-header flex-between">
                                <div>
                                    <h3 class="panel-title"><i class="fa-solid fa-sliders"></i> Interactive Course Modules &amp; Gradebook</h3>
                                    <p class="panel-subtitle">Adjust scores or attendance directly &mdash; GPA recalculates automatically</p>
                                </div>
                                <button type="button" class="btn btn-outline btn-sm" id="btnToggleAddModule">
                                    <i class="fa-solid fa-plus"></i> Add Module
                                </button>
                            </div>

                            <form id="addModuleForm" class="inline-module-form" style="display:none;">
                                <input type="text" name="code" placeholder="Code (e.g. CS-405)" required>
                                <input type="text" name="title" placeholder="Course Module Title" required>
                                <input type="number" name="credits" step="0.5" min="1" max="6" value="3.0" title="Credits">
                                <input type="number" name="score" min="0" max="100" value="88" title="Score %">
                                <input type="number" name="attendance" min="0" max="100" value="94" title="Attendance %">
                                <button type="submit" class="btn btn-primary btn-sm">Save</button>
                            </form>

                            <div class="table-responsive">
                                <table class="data-table">
                                    <thead>
                                        <tr>
                                            <th>Code &amp; Subject</th>
                                            <th>Credits</th>
                                            <th>Score (%)</th>
                                            <th>Attendance (%)</th>
                                            <th>Grade</th>
                                            <th class="text-right">Remove</th>
                                        </tr>
                                    </thead>
                                    <tbody id="modulesTbody">
                                        ${modules.map((m) => {
                                            const [grade, cls] = gradeFromScore(m.score);
                                            return `
                                                <tr data-mod-id="${m.id}">
                                                    <td>
                                                        <strong>${escapeHtml(m.code)}</strong>
                                                        <div class="text-muted text-sm">${escapeHtml(m.title)}</div>
                                                    </td>
                                                    <td>${Number(m.credits).toFixed(1)}</td>
                                                    <td>
                                                        <input type="number" class="mod-inline-input mod-score-input"
                                                            min="0" max="100" value="${m.score}" data-id="${m.id}">
                                                    </td>
                                                    <td>
                                                        <input type="number" class="mod-inline-input mod-att-input"
                                                            min="0" max="100" value="${m.attendance}" data-id="${m.id}">
                                                    </td>
                                                    <td><span class="badge-subtle ${cls}">${grade} (${m.score}%)</span></td>
                                                    <td class="text-right">
                                                        <button type="button" class="btn-icon btn-icon-danger btn-del-mod" data-id="${m.id}" title="Remove module">
                                                            <i class="fa-solid fa-xmark"></i>
                                                        </button>
                                                    </td>
                                                </tr>
                                            `;
                                        }).join('') || `
                                            <tr><td colspan="6" class="text-center text-muted">No modules enrolled yet. Add one above!</td></tr>
                                        `}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div class="panel-card">
                            <div class="panel-header">
                                <div>
                                    <h3 class="panel-title"><i class="fa-solid fa-notes-medical"></i> Biographical &amp; Advisor Notes</h3>
                                </div>
                            </div>
                            <div class="bio-box">
                                ${student.bio
                                    ? `<p class="bio-text">"${escapeHtml(student.bio)}"</p>`
                                    : `<p class="text-muted">No counselor notes recorded yet.</p>`}
                            </div>
                        </div>
                    </div>

                    <div class="profile-side-col">
                        <div class="panel-card mb-4">
                            <div class="panel-header">
                                <div>
                                    <h3 class="panel-title"><i class="fa-solid fa-calculator"></i> What-If GPA Simulator</h3>
                                    <p class="panel-subtitle">Test target scores for next semester</p>
                                </div>
                            </div>
                            <div id="simGaugeWrap" class="sim-gauge-wrap">
                                ${buildGpaGaugeSvg(student.gpa)}
                            </div>
                            <div class="sim-controls">
                                <label class="form-label">Expected Next-Term GPA: <strong id="simTargetLabel">3.90</strong></label>
                                <input type="range" id="simNextTermGpa" min="1.5" max="4.0" step="0.05" value="3.90" class="range-slider">
                                <label class="form-label mt-3">Next-Term Credits: <strong id="simCreditsLabel">15</strong></label>
                                <input type="range" id="simNextCredits" min="3" max="24" step="1" value="15" class="range-slider">
                                <p class="sim-result-note" id="simResultNote">
                                    Projected standing updates instantaneously in JavaScript.
                                </p>
                            </div>
                        </div>

                        <div class="panel-card mb-4">
                            <div class="panel-header">
                                <h3 class="panel-title"><i class="fa-solid fa-address-book"></i> Contact &amp; Guardian</h3>
                            </div>
                            <div class="contact-card-list">
                                <div class="contact-item">
                                    <div class="contact-icon bg-indigo"><i class="fa-solid fa-envelope"></i></div>
                                    <div class="contact-info">
                                        <span class="contact-label">Email</span>
                                        <span class="contact-val">${escapeHtml(student.email)}</span>
                                    </div>
                                </div>
                                <div class="contact-item">
                                    <div class="contact-icon bg-cyan"><i class="fa-solid fa-phone"></i></div>
                                    <div class="contact-info">
                                        <span class="contact-label">Direct Phone</span>
                                        <span class="contact-val">${escapeHtml(student.phone || 'Not provided')}</span>
                                    </div>
                                </div>
                                <div class="contact-item">
                                    <div class="contact-icon bg-rose"><i class="fa-solid fa-user-shield"></i></div>
                                    <div class="contact-info">
                                        <span class="contact-label">Guardian</span>
                                        <span class="contact-val">${escapeHtml(student.guardian_name || 'Not recorded')} (${escapeHtml(student.guardian_phone || 'N/A')})</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        bindEvents(totalCredits);
    };

    const bindEvents = (currentCredits) => {
        root.querySelector('#btnPrintDossier')?.addEventListener('click', () => window.print());

        root.querySelector('#detailQuickStatus')?.addEventListener('change', async (e) => {
            try {
                const res = await api.patchStudentStatus(student.id, e.target.value);
                student = res.data.student;
                showToast(res.data.message, 'success');
                await store.refreshAll();
                render();
            } catch (err) {
                showToast(err.message, 'error');
            }
        });

        root.querySelector('#btnDeleteDossier')?.addEventListener('click', async () => {
            const ok = await showConfirmModal({
                title: 'Confirm Record Deletion',
                subtitle: 'This permanently deletes the student dossier and enrolled modules.',
                bodyHtml: `<p>Remove <strong>${escapeHtml(student.name)}</strong> (<span class="code-badge">${escapeHtml(student.student_code)}</span>)?</p>`,
                confirmLabel: 'Permanently Delete',
            });
            if (!ok) return;
            try {
                const res = await api.deleteStudent(student.id);
                showToast(res.data.message, 'info');
                await store.refreshAll();
                navigate('/students');
            } catch (err) {
                showToast(err.message, 'error');
            }
        });

        const addModForm = root.querySelector('#addModuleForm');
        root.querySelector('#btnToggleAddModule')?.addEventListener('click', () => {
            addModForm.style.display = addModForm.style.display === 'none' ? 'grid' : 'none';
        });

        addModForm?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(addModForm);
            try {
                const res = await api.addModule(student.id, {
                    code: fd.get('code'),
                    title: fd.get('title'),
                    credits: parseFloat(fd.get('credits')),
                    score: parseInt(fd.get('score'), 10),
                    attendance: parseInt(fd.get('attendance'), 10),
                });
                showToast(`${res.data.message} GPA updated.`, 'success');
                await loadData();
                await store.refreshAll();
                render();
            } catch (err) {
                showToast(err.message, 'error');
            }
        });

        root.querySelector('#modulesTbody')?.addEventListener('change', async (e) => {
            const input = e.target;
            const modId = Number(input.dataset.id);
            if (!modId) return;
            const patch = {};
            if (input.classList.contains('mod-score-input')) patch.score = Number(input.value);
            if (input.classList.contains('mod-att-input')) patch.attendance = Number(input.value);

            try {
                const res = await api.updateModule(modId, patch);
                showToast(`${res.data.message} Recalculated GPA: ${Number(res.data.new_gpa || student.gpa).toFixed(2)}`, 'info');
                await loadData();
                await store.refreshAll();
                render();
            } catch (err) {
                showToast(err.message, 'error');
            }
        });

        root.querySelector('#modulesTbody')?.addEventListener('click', async (e) => {
            const btn = e.target.closest('.btn-del-mod');
            if (!btn) return;
            try {
                const res = await api.deleteModule(Number(btn.dataset.id));
                showToast(res.data.message, 'info');
                await loadData();
                await store.refreshAll();
                render();
            } catch (err) {
                showToast(err.message, 'error');
            }
        });

        // Interactive What-If GPA Simulator
        const simTermInput = root.querySelector('#simNextTermGpa');
        const simCredInput = root.querySelector('#simNextCredits');
        const updateSim = () => {
            const nextGpa = parseFloat(simTermInput.value);
            const nextCredits = parseInt(simCredInput.value, 10);
            const baseCredits = Math.max(12, currentCredits || 15);
            const baseGpa = Number(student.gpa || 3.5);
            const projected = ((baseGpa * baseCredits) + (nextGpa * nextCredits)) / (baseCredits + nextCredits);

            root.querySelector('#simTargetLabel').textContent = nextGpa.toFixed(2);
            root.querySelector('#simCreditsLabel').textContent = String(nextCredits);
            root.querySelector('#simGaugeWrap').innerHTML = buildGpaGaugeSvg(projected);
            const delta = projected - baseGpa;
            const sign = delta >= 0 ? '+' : '';
            root.querySelector('#simResultNote').innerHTML = `
                Projected GPA: <strong>${projected.toFixed(2)}</strong>
                (${sign}${delta.toFixed(2)}) &bull; Standing: <strong>${gpaStandingLabel(projected)}</strong>
            `;
        };
        simTermInput?.addEventListener('input', updateSim);
        simCredInput?.addEventListener('input', updateSim);
        updateSim();
    };

    render();
    return null;
}
