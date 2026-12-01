/**
 * System Aim, Architecture & Live REST API Playground View
 */
import { api } from '../api.js';
import { store } from '../store.js';
import { escapeHtml } from '../ui.js';

export function renderAboutView(root) {
    const totalStudents = store.state.students.length;
    const totalCourses = store.state.courses.length;

    root.innerHTML = `
        <div class="about-page">
            <section class="about-hero">
                <div class="hero-badge"><i class="fa-solid fa-bullseye"></i> SYSTEM AIM &amp; ARCHITECTURE</div>
                <h1 class="about-hero-title">StudentHub <span class="gradient-text">Student Management System</span></h1>
                <p class="about-hero-subtitle">
                    <strong>Aim:</strong> Provide educational institutions with a fast, JavaScript-driven Student Management &amp;
                    Academic Operations System that unifies student enrollment, live directory filtering, course module
                    gradebooks, attendance monitoring, and real-time GPA analytics in one zero-reload web application.
                </p>
                <div class="about-hero-actions">
                    <a href="/students" data-link class="btn btn-primary btn-lg">
                        <i class="fa-solid fa-users"></i> Explore Directory (${totalStudents})
                    </a>
                    <a href="/analytics" data-link class="btn btn-outline btn-lg">
                        <i class="fa-solid fa-chart-line"></i> Open Analytics Lab
                    </a>
                </div>
            </section>

            <section class="purpose-grid mt-6">
                <div class="purpose-card">
                    <div class="purpose-icon"><i class="fa-solid fa-bullseye"></i></div>
                    <h3>Primary Aim</h3>
                    <p>Replace slow, paper-heavy and static multi-page student forms with an interactive client-side command center backed by persistent SQLite storage.</p>
                    <ul class="purpose-list">
                        <li><i class="fa-solid fa-check"></i> Instant student lookup &amp; bulk status management</li>
                        <li><i class="fa-solid fa-check"></i> Automatic GPA calculation from module scores</li>
                        <li><i class="fa-solid fa-check"></i> Real-time enrollment &amp; retention visibility</li>
                    </ul>
                </div>

                <div class="purpose-card">
                    <div class="purpose-icon"><i class="fa-brands fa-js"></i></div>
                    <h3>JavaScript-First Architecture</h3>
                    <p>Built with modular Vanilla ES6+ JavaScript powering client-side routing, state management, HTML5 Canvas charts, and asynchronous REST calls.</p>
                    <ul class="purpose-list">
                        <li><i class="fa-solid fa-check"></i> History API SPA Router (zero page reloads)</li>
                        <li><i class="fa-solid fa-check"></i> Custom HTML5 Canvas &amp; SVG chart engine</li>
                        <li><i class="fa-solid fa-check"></i> Keyboard Command Palette (<code>Ctrl+K</code>)</li>
                    </ul>
                </div>

                <div class="purpose-card">
                    <div class="purpose-icon"><i class="fa-solid fa-database"></i></div>
                    <h3>Backend &amp; Persistence</h3>
                    <p>A clean Flask RESTful API manages ${totalStudents} students across ${totalCourses} academic programs with full CRUD, module tracking, and audit logs.</p>
                    <ul class="purpose-list">
                        <li><i class="fa-solid fa-check"></i> REST JSON endpoints (GET/POST/PUT/PATCH/DELETE)</li>
                        <li><i class="fa-solid fa-check"></i> Relational SQLite3 tables with foreign keys</li>
                        <li><i class="fa-solid fa-check"></i> One-click CSV &amp; JSON data export</li>
                    </ul>
                </div>
            </section>

            <section class="panel-card mt-6">
                <div class="panel-header flex-between">
                    <div>
                        <h3 class="panel-title"><i class="fa-solid fa-terminal"></i> Interactive REST API Playground</h3>
                        <p class="panel-subtitle">Click an endpoint to execute a live fetch() request and inspect the JSON response</p>
                    </div>
                    <span class="badge-subtle badge-emerald" id="apiPlaygroundMeta">Ready</span>
                </div>
                <div class="api-playground-buttons">
                    <button type="button" class="btn btn-outline btn-sm api-test-btn" data-endpoint="stats">GET /api/stats</button>
                    <button type="button" class="btn btn-outline btn-sm api-test-btn" data-endpoint="students">GET /api/students</button>
                    <button type="button" class="btn btn-outline btn-sm api-test-btn" data-endpoint="first-student">GET /api/students/1</button>
                </div>
                <pre class="api-json-output" id="apiJsonOutput">// Click any endpoint button above to run a live API call...</pre>
            </section>

            <section class="section-container mt-6" id="faqs">
                <div class="section-header text-center">
                    <span class="section-tag">SYSTEM GUIDE</span>
                    <h2 class="section-title">Frequently Asked Questions</h2>
                </div>
                <div class="faq-container">
                    <div class="faq-item">
                        <button class="faq-question" aria-expanded="false">
                            <span>How does StudentHub calculate GPA automatically?</span>
                            <i class="fa-solid fa-chevron-down faq-arrow"></i>
                        </button>
                        <div class="faq-answer">
                            <p>Whenever you update a module score or add/remove a course module inside a student's dossier, the REST API recalculates the credit-weighted cumulative GPA and updates the dashboard analytics immediately.</p>
                        </div>
                    </div>
                    <div class="faq-item">
                        <button class="faq-question" aria-expanded="false">
                            <span>What shortcuts and power features are available?</span>
                            <i class="fa-solid fa-chevron-down faq-arrow"></i>
                        </button>
                        <div class="faq-answer">
                            <p>Press <strong>Ctrl+K</strong> (or <strong>Cmd+K</strong> on macOS) anywhere to open the Command Palette, switch between Table and Card Grid views in the directory, toggle Dark Mode in the navbar, and export filtered records to CSV or JSON.</p>
                        </div>
                    </div>
                    <div class="faq-item">
                        <button class="faq-question" aria-expanded="false">
                            <span>Are changes saved persistently?</span>
                            <i class="fa-solid fa-chevron-down faq-arrow"></i>
                        </button>
                        <div class="faq-answer">
                            <p>Yes. Every registration, edit, status change, bulk update, and module adjustment persists in the local SQLite database (<code>instance/studenthub.db</code>) and records an entry in the live activity stream.</p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    `;

    // Live API Playground
    const outputEl = root.querySelector('#apiJsonOutput');
    const metaEl = root.querySelector('#apiPlaygroundMeta');
    root.querySelectorAll('.api-test-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const target = btn.dataset.endpoint;
            outputEl.textContent = 'Fetching live JSON payload...';
            try {
                let res;
                if (target === 'stats') res = await api.getStats();
                else if (target === 'students') res = await api.getStudents();
                else {
                    const firstId = store.state.students[0]?.id || 1;
                    res = await api.getStudent(firstId);
                }
                metaEl.textContent = `HTTP ${res.status} • ${res.latencyMs} ms`;
                outputEl.textContent = JSON.stringify(res.data, null, 2);
            } catch (err) {
                metaEl.textContent = 'Error';
                outputEl.textContent = JSON.stringify({ error: err.message }, null, 2);
            }
        });
    });

    // Interactive FAQ Accordion
    root.querySelectorAll('.faq-item').forEach((item) => {
        const question = item.querySelector('.faq-question');
        const answer = item.querySelector('.faq-answer');
        question.addEventListener('click', () => {
            const isOpen = item.classList.toggle('active');
            question.setAttribute('aria-expanded', String(isOpen));
            answer.style.maxHeight = isOpen ? `${answer.scrollHeight}px` : '0px';
        });
    });

    return null;
}
