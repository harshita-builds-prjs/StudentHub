/**
 * Add / Edit Student Form View with Real-Time Validation & Interactive Live ID Badge Studio
 */
import { api } from '../api.js';
import { store } from '../store.js';
import { escapeHtml, initials, statusSlug, showToast } from '../ui.js';

const COURSES = ['BCA', 'BSc IT', 'B.Tech CS', 'Data Science', 'Cybersecurity', 'MCA', 'Business Admin'];

const DEMO_NAMES = [
    ['Kavya Krishnan', 'kavya.krishnan@example.edu', 'Data Science', 'Semester 4', '3.89', 'Focusing on NLP and interactive data visualization.'],
    ['Ishaan Malhotra', 'ishaan.malhotra@example.edu', 'B.Tech CS', 'Semester 6', '3.76', 'Building cloud-native microservices and developer tooling.'],
    ['Meera Deshmukh', 'meera.deshmukh@example.edu', 'Cybersecurity', 'Semester 4', '3.92', 'Researching zero-trust networks and application security.'],
];

export async function renderStudentFormView(root, { mode = 'add', studentId = null, navigate }) {
    let existing = null;
    if (mode === 'edit' && studentId) {
        try {
            const res = await api.getStudent(studentId);
            existing = res.data.student;
        } catch (err) {
            root.innerHTML = `
                <div class="panel-card text-center">
                    <h2>Student Not Found</h2>
                    <p class="text-muted mt-2">${escapeHtml(err.message)}</p>
                    <a href="/students" data-link class="btn btn-primary mt-4">Back to Directory</a>
                </div>
            `;
            return null;
        }
    }

    const val = (key, fallback = '') => escapeHtml(existing ? (existing[key] ?? fallback) : fallback);
    const currentStatus = existing ? existing.status : 'Active';
    const currentCourse = existing ? existing.course : 'BCA';
    const currentSemester = existing ? existing.semester : 'Semester 1';

    root.innerHTML = `
        <div class="form-page-container">
            <div class="page-header-wrapper">
                <div class="page-title-block">
                    <div class="breadcrumb-trail">
                        <a href="/" data-link>Dashboard</a>
                        <i class="fa-solid fa-chevron-right"></i>
                        <a href="/students" data-link>Students</a>
                        <i class="fa-solid fa-chevron-right"></i>
                        <span>${mode === 'edit' ? `Edit ${escapeHtml(existing.name)}` : 'Register Student'}</span>
                    </div>
                    <h1 class="page-title">${mode === 'edit' ? 'Edit Student Dossier' : 'Register New Student'}</h1>
                    <p class="page-subtitle">Real-time validation and live digital Student ID Card preview powered by JavaScript.</p>
                </div>
                <div class="page-actions-block">
                    ${mode === 'add' ? `
                        <button type="button" class="btn btn-outline" id="btnAutofillDemo">
                            <i class="fa-solid fa-wand-magic-sparkles"></i> Auto-Fill Demo
                        </button>
                    ` : ''}
                    <a href="${mode === 'edit' ? `/students/${existing.id}` : '/students'}" data-link class="btn btn-outline">
                        <i class="fa-solid fa-arrow-left"></i> Back
                    </a>
                </div>
            </div>

            <div class="form-preview-grid">
                <div class="panel-card form-panel">
                    <form id="studentForm" novalidate>
                        <div class="form-section">
                            <div class="section-title-row">
                                <span class="step-num">1</span>
                                <div>
                                    <h3 class="form-section-title">Personal Identity</h3>
                                    <p class="form-section-desc">Validated instantly as you type</p>
                                </div>
                            </div>
                            <div class="form-grid-2">
                                <div class="form-group">
                                    <label for="inputName" class="form-label required">Full Name</label>
                                    <div class="input-with-icon">
                                        <i class="fa-solid fa-user"></i>
                                        <input type="text" id="inputName" name="name" class="form-control" placeholder="e.g. Riya Sen" value="${val('name')}" required>
                                    </div>
                                    <span class="field-error" id="errName"></span>
                                </div>
                                <div class="form-group">
                                    <label for="inputEmail" class="form-label required">Institutional Email</label>
                                    <div class="input-with-icon">
                                        <i class="fa-solid fa-envelope"></i>
                                        <input type="email" id="inputEmail" name="email" class="form-control" placeholder="e.g. riya.sen@example.edu" value="${val('email')}" required>
                                    </div>
                                    <span class="field-error" id="errEmail"></span>
                                </div>
                            </div>

                            <div class="form-grid-2 mt-3">
                                <div class="form-group">
                                    <label for="inputPhone" class="form-label">Phone Number</label>
                                    <div class="input-with-icon">
                                        <i class="fa-solid fa-phone"></i>
                                        <input type="tel" id="inputPhone" name="phone" class="form-control" placeholder="+91 98765 12345" value="${val('phone')}">
                                    </div>
                                </div>
                                <div class="form-group">
                                    <label for="inputDob" class="form-label">Date of Birth</label>
                                    <div class="input-with-icon">
                                        <i class="fa-solid fa-calendar-days"></i>
                                        <input type="date" id="inputDob" name="dob" class="form-control" value="${val('dob')}">
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="form-section mt-5">
                            <div class="section-title-row">
                                <span class="step-num">2</span>
                                <div>
                                    <h3 class="form-section-title">Academic Enrollment</h3>
                                    <p class="form-section-desc">Program, semester level, GPA, and status</p>
                                </div>
                            </div>
                            <div class="form-grid-2">
                                <div class="form-group">
                                    <label for="inputCourse" class="form-label required">Program</label>
                                    <div class="input-with-icon">
                                        <i class="fa-solid fa-graduation-cap"></i>
                                        <select id="inputCourse" name="course" class="form-control" required>
                                            ${COURSES.map((c) => `<option value="${c}" ${currentCourse === c ? 'selected' : ''}>${c}</option>`).join('')}
                                        </select>
                                    </div>
                                </div>
                                <div class="form-group">
                                    <label for="inputSemester" class="form-label required">Semester</label>
                                    <div class="input-with-icon">
                                        <i class="fa-solid fa-layer-group"></i>
                                        <select id="inputSemester" name="semester" class="form-control" required>
                                            ${Array.from({ length: 8 }, (_, i) => `Semester ${i + 1}`).map((sem) => `
                                                <option value="${sem}" ${currentSemester === sem ? 'selected' : ''}>${sem}</option>
                                            `).join('')}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <div class="form-grid-3 mt-3">
                                <div class="form-group">
                                    <label for="inputGpa" class="form-label">GPA (0.00 - 4.00)</label>
                                    <div class="input-with-icon">
                                        <i class="fa-solid fa-star"></i>
                                        <input type="number" step="0.01" min="0" max="4" id="inputGpa" name="gpa" class="form-control" value="${existing ? Number(existing.gpa || 3.5).toFixed(2) : '3.70'}">
                                    </div>
                                    <span class="field-error" id="errGpa"></span>
                                </div>
                                <div class="form-group">
                                    <label for="inputStatus" class="form-label">Status</label>
                                    <div class="input-with-icon">
                                        <i class="fa-solid fa-toggle-on"></i>
                                        <select id="inputStatus" name="status" class="form-control">
                                            ${['Active', 'On Leave', 'Graduated'].map((st) => `
                                                <option value="${st}" ${currentStatus === st ? 'selected' : ''}>${st}</option>
                                            `).join('')}
                                        </select>
                                    </div>
                                </div>
                                <div class="form-group">
                                    <label for="inputEnrollmentDate" class="form-label">Enrollment Date</label>
                                    <div class="input-with-icon">
                                        <i class="fa-solid fa-calendar-check"></i>
                                        <input type="date" id="inputEnrollmentDate" name="enrollment_date" class="form-control" value="${val('enrollment_date', new Date().toISOString().slice(0, 10))}">
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="form-section mt-5">
                            <div class="section-title-row">
                                <span class="step-num">3</span>
                                <div>
                                    <h3 class="form-section-title">Residence, Guardian &amp; Bio</h3>
                                    <p class="form-section-desc">Emergency escalation details and advisor notes</p>
                                </div>
                            </div>
                            <div class="form-group">
                                <label for="inputAddress" class="form-label">Address</label>
                                <div class="input-with-icon">
                                    <i class="fa-solid fa-map-location-dot"></i>
                                    <input type="text" id="inputAddress" name="address" class="form-control" placeholder="Campus / Residential Address" value="${val('address')}">
                                </div>
                            </div>
                            <div class="form-grid-2 mt-3">
                                <div class="form-group">
                                    <label for="inputGuardianName" class="form-label">Guardian Name</label>
                                    <div class="input-with-icon">
                                        <i class="fa-solid fa-user-shield"></i>
                                        <input type="text" id="inputGuardianName" name="guardian_name" class="form-control" value="${val('guardian_name')}">
                                    </div>
                                </div>
                                <div class="form-group">
                                    <label for="inputGuardianPhone" class="form-label">Guardian Phone</label>
                                    <div class="input-with-icon">
                                        <i class="fa-solid fa-phone-volume"></i>
                                        <input type="tel" id="inputGuardianPhone" name="guardian_phone" class="form-control" value="${val('guardian_phone')}">
                                    </div>
                                </div>
                            </div>
                            <div class="form-group mt-3">
                                <label for="inputBio" class="form-label">Bio &amp; Academic Notes</label>
                                <textarea id="inputBio" name="bio" rows="3" class="form-control" placeholder="Academic interests, awards, or advisor notes...">${val('bio')}</textarea>
                            </div>
                        </div>

                        <div class="form-actions mt-5">
                            <button type="submit" class="btn btn-primary btn-lg" id="btnSubmitStudent">
                                <i class="fa-solid fa-floppy-disk"></i>
                                ${mode === 'edit' ? 'Save Changes via API' : 'Register Student via API'}
                            </button>
                            <a href="${mode === 'edit' ? `/students/${existing.id}` : '/students'}" data-link class="btn btn-ghost btn-lg">Cancel</a>
                        </div>
                    </form>
                </div>

                <div class="preview-panel">
                    <div class="preview-sticky">
                        <div class="preview-header">
                            <h4><i class="fa-solid fa-id-badge"></i> Live Digital ID Card</h4>
                            <span class="preview-live-tag"><span class="live-dot"></span> Keystroke Sync</span>
                        </div>

                        <div class="id-card-preview" id="idCardPreview">
                            <div class="id-card-top">
                                <div class="id-card-brand">
                                    <i class="fa-solid fa-graduation-cap"></i>
                                    <span>StudentHub Academy</span>
                                </div>
                                <span class="id-status-badge status-${statusSlug(currentStatus)}" id="previewStatusBadge">${escapeHtml(currentStatus)}</span>
                            </div>
                            <div class="id-card-body">
                                <div class="id-card-avatar" id="previewAvatar">${existing ? escapeHtml(initials(existing.name)) : 'ST'}</div>
                                <div class="id-card-info">
                                    <h3 class="id-name" id="previewName">${existing ? escapeHtml(existing.name) : 'Student Name'}</h3>
                                    <span class="id-code" id="previewCode">${existing ? escapeHtml(existing.student_code) : 'STU-AUTO'}</span>
                                    <div class="id-meta-item">
                                        <span class="id-meta-label">Program:</span>
                                        <span class="id-meta-val" id="previewCourse">${escapeHtml(currentCourse)}</span>
                                    </div>
                                    <div class="id-meta-item">
                                        <span class="id-meta-label">Level:</span>
                                        <span class="id-meta-val" id="previewSemester">${escapeHtml(currentSemester)}</span>
                                    </div>
                                    <div class="id-meta-item">
                                        <span class="id-meta-label">Email:</span>
                                        <span class="id-meta-val" id="previewEmail">${existing ? escapeHtml(existing.email) : 'student@example.edu'}</span>
                                    </div>
                                </div>
                            </div>
                            <div class="id-card-footer">
                                <div class="id-gpa-box">
                                    <span class="id-gpa-label">Cumulative GPA</span>
                                    <span class="id-gpa-val" id="previewGpa">${existing ? Number(existing.gpa || 3.5).toFixed(2) : '3.70'}</span>
                                </div>
                                <div class="id-barcode-mock">
                                    <div class="barcode-lines"></div>
                                    <span>OFFICIAL RECORD</span>
                                </div>
                            </div>
                        </div>

                        <div class="preview-tips">
                            <div class="tip-item">
                                <i class="fa-solid fa-circle-check text-success"></i>
                                <span>Submitted asynchronously via JSON REST API.</span>
                            </div>
                            <div class="tip-item">
                                <i class="fa-solid fa-circle-check text-success"></i>
                                <span>Automatically provisions course modules for the selected program.</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    const form = root.querySelector('#studentForm');
    const syncPreview = () => {
        const nameVal = form.name.value.trim() || 'Student Name';
        const emailVal = form.email.value.trim() || 'student@example.edu';
        const courseVal = form.course.value || 'Select Program';
        const semVal = form.semester.value || 'Semester 1';
        const statusVal = form.status.value || 'Active';
        const gpaNum = parseFloat(form.gpa.value);

        root.querySelector('#previewName').textContent = nameVal;
        root.querySelector('#previewAvatar').textContent = initials(nameVal);
        root.querySelector('#previewEmail').textContent = emailVal;
        root.querySelector('#previewCourse').textContent = courseVal;
        root.querySelector('#previewSemester').textContent = semVal;
        root.querySelector('#previewGpa').textContent = Number.isNaN(gpaNum) ? '0.00' : gpaNum.toFixed(2);

        const badge = root.querySelector('#previewStatusBadge');
        badge.textContent = statusVal;
        badge.className = `id-status-badge status-${statusSlug(statusVal)}`;
    };

    const validate = () => {
        let valid = true;
        const nameErr = root.querySelector('#errName');
        const emailErr = root.querySelector('#errEmail');
        const gpaErr = root.querySelector('#errGpa');

        nameErr.textContent = '';
        emailErr.textContent = '';
        gpaErr.textContent = '';

        if (form.name.value.trim().length < 2) {
            nameErr.textContent = 'Please enter at least 2 characters.';
            valid = false;
        }
        const email = form.email.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            emailErr.textContent = 'Enter a valid email address.';
            valid = false;
        }
        const gpa = parseFloat(form.gpa.value);
        if (Number.isNaN(gpa) || gpa < 0 || gpa > 4) {
            gpaErr.textContent = 'GPA must be between 0.00 and 4.00.';
            valid = false;
        }
        return valid;
    };

    form.addEventListener('input', syncPreview);
    form.addEventListener('change', syncPreview);

    root.querySelector('#btnAutofillDemo')?.addEventListener('click', () => {
        const pick = DEMO_NAMES[Math.floor(Math.random() * DEMO_NAMES.length)];
        const suffix = Math.floor(10 + Math.random() * 89);
        form.name.value = pick[0];
        form.email.value = pick[1].replace('@', `.${suffix}@`);
        form.phone.value = `+91 98${suffix}1 44510`;
        form.course.value = pick[2];
        form.semester.value = pick[3];
        form.gpa.value = pick[4];
        form.bio.value = pick[5];
        form.address.value = '42 Academic Avenue, Knowledge Park';
        form.guardian_name.value = 'Parent / Guardian';
        form.guardian_phone.value = '+91 98111 00999';
        syncPreview();
        showToast('Populated form with sample student data.', 'info');
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!validate()) {
            showToast('Please fix the highlighted validation errors.', 'error');
            return;
        }

        const btn = root.querySelector('#btnSubmitStudent');
        btn.disabled = true;

        const payload = {
            name: form.name.value.trim(),
            email: form.email.value.trim(),
            phone: form.phone.value.trim(),
            dob: form.dob.value,
            course: form.course.value,
            semester: form.semester.value,
            gpa: parseFloat(form.gpa.value),
            status: form.status.value,
            enrollment_date: form.enrollment_date.value,
            address: form.address.value.trim(),
            guardian_name: form.guardian_name.value.trim(),
            guardian_phone: form.guardian_phone.value.trim(),
            bio: form.bio.value.trim(),
        };

        try {
            if (mode === 'edit' && existing) {
                const res = await api.updateStudent(existing.id, payload);
                showToast(res.data.message, 'success');
                await store.refreshAll();
                navigate(`/students/${existing.id}`);
            } else {
                const res = await api.createStudent(payload);
                showToast(res.data.message, 'success');
                await store.refreshAll();
                navigate(`/students/${res.data.student.id}`);
            }
        } catch (err) {
            showToast(err.message, 'error');
            btn.disabled = false;
        }
    });

    return null;
}
