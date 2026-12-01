import os
import sqlite3
from datetime import datetime, timezone
from flask import Flask, render_template, request, jsonify

app = Flask(__name__, template_folder='pages', static_folder='assets', static_url_path='/assets')
app.secret_key = 'studenthub-secret-key-2026'

DB_FOLDER = app.instance_path
DB_PATH = os.path.join(DB_FOLDER, 'studenthub.db')

VALID_STATUSES = {'Active', 'On Leave', 'Graduated'}

DEFAULT_MODULES_BY_COURSE = {
    'BCA': [
        ('CS-401', 'Advanced Database Systems & SQL', 4.0, 92, 95),
        ('CS-402', 'Modern JavaScript & Frontend Architecture', 4.0, 94, 96),
        ('CS-403', 'Data Structures & Algorithm Design', 3.0, 89, 91),
        ('CS-404', 'Cloud Services & Python Backends', 4.0, 90, 93),
    ],
    'BSc IT': [
        ('IT-301', 'Network Security & Cryptography', 4.0, 91, 94),
        ('IT-302', 'Cloud Infrastructure & Containerization', 4.0, 95, 97),
        ('IT-303', 'Enterprise Information Systems', 3.0, 87, 90),
        ('IT-304', 'Web Engineering & REST APIs', 3.0, 92, 95),
    ],
    'B.Tech CS': [
        ('CSE-201', 'Algorithms & Complexity Analysis', 4.0, 88, 92),
        ('CSE-202', 'Artificial Intelligence Foundations', 4.0, 91, 94),
        ('CSE-203', 'Operating Systems & Concurrency', 4.0, 85, 89),
        ('CSE-204', 'Software Engineering Studio', 3.0, 90, 93),
    ],
    'Data Science': [
        ('DS-301', 'Statistical Modeling & Inference', 4.0, 93, 96),
        ('DS-302', 'Applied Machine Learning', 4.0, 95, 95),
        ('DS-303', 'Big Data Pipelines & Visualization', 3.0, 90, 92),
        ('DS-304', 'Predictive Analytics Lab', 3.0, 92, 94),
    ],
    'Cybersecurity': [
        ('CYB-401', 'Ethical Hacking & Penetration Testing', 4.0, 94, 96),
        ('CYB-402', 'Applied Cryptography & PKI', 4.0, 89, 92),
        ('CYB-403', 'Threat Detection & Incident Response', 3.0, 91, 93),
        ('CYB-404', 'Digital Forensics & Compliance', 3.0, 88, 90),
    ],
    'MCA': [
        ('MCA-501', 'Distributed Systems Architecture', 4.0, 96, 98),
        ('MCA-502', 'Scalable Backend Engineering', 4.0, 94, 96),
        ('MCA-503', 'Advanced Cloud & Microservices', 4.0, 93, 95),
        ('MCA-504', 'Research Methodology & Seminar', 2.0, 95, 97),
    ],
}

FALLBACK_MODULES = [
    ('GEN-101', 'Core Quantitative Methods', 4.0, 88, 92),
    ('GEN-102', 'Systems Thinking & Digital Tools', 4.0, 90, 94),
    ('GEN-103', 'Applied Project Seminar', 3.0, 91, 95),
]


def get_db_connection():
    os.makedirs(DB_FOLDER, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA foreign_keys = ON')
    return conn


def utc_now_iso():
    return datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')


def log_activity(cursor, action, entity_name, details):
    cursor.execute(
        'INSERT INTO activity_log (action, entity_name, details, created_at) VALUES (?, ?, ?, ?)',
        (action, entity_name, details, utc_now_iso())
    )


def seed_modules_for_student(cursor, student_id, course, status='Active'):
    modules = DEFAULT_MODULES_BY_COURSE.get(course, FALLBACK_MODULES)
    mod_status = 'Completed' if status == 'Graduated' else 'In Progress'
    rows = [
        (student_id, code, title, credits, score, attendance, mod_status)
        for code, title, credits, score, attendance in modules
    ]
    cursor.executemany(
        '''
        INSERT INTO student_modules (student_id, code, title, credits, score, attendance, status)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ''',
        rows
    )


def score_to_gpa_points(score):
    if score >= 93:
        return 4.0
    if score >= 90:
        return 3.85
    if score >= 85:
        return 3.65
    if score >= 80:
        return 3.35
    if score >= 75:
        return 3.0
    if score >= 70:
        return 2.65
    if score >= 60:
        return 2.2
    return 1.5


def recalculate_student_gpa(cursor, student_id):
    cursor.execute('SELECT credits, score FROM student_modules WHERE student_id = ?', (student_id,))
    modules = cursor.fetchall()
    if not modules:
        return None
    total_credits = sum(float(m['credits'] or 0) for m in modules)
    if total_credits <= 0:
        return None
    weighted = sum(float(m['credits'] or 0) * score_to_gpa_points(int(m['score'] or 0)) for m in modules)
    new_gpa = round(min(4.0, max(0.0, weighted / total_credits)), 2)
    cursor.execute('UPDATE students SET gpa = ? WHERE id = ?', (new_gpa, student_id))
    return new_gpa


def init_db():
    os.makedirs(DB_FOLDER, exist_ok=True)
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_code TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            phone TEXT,
            course TEXT NOT NULL,
            semester TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'Active',
            gpa REAL DEFAULT 3.5,
            enrollment_date TEXT,
            dob TEXT,
            address TEXT,
            guardian_name TEXT,
            guardian_phone TEXT,
            bio TEXT
        )
    ''')

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS student_modules (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            code TEXT NOT NULL,
            title TEXT NOT NULL,
            credits REAL NOT NULL DEFAULT 3.0,
            score INTEGER NOT NULL DEFAULT 85,
            attendance INTEGER NOT NULL DEFAULT 92,
            status TEXT NOT NULL DEFAULT 'In Progress',
            FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
        )
    ''')

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS activity_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            action TEXT NOT NULL,
            entity_name TEXT NOT NULL,
            details TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    ''')
    conn.commit()

    cursor.execute('SELECT COUNT(*) FROM students')
    if cursor.fetchone()[0] == 0:
        seed_students = [
            (
                'STU-101', 'Rahul Sharma', 'rahul.sharma@example.edu', '+91 98765 43210',
                'BCA', 'Semester 4', 'Active', 3.82, '2024-08-15', '2003-04-12',
                '14 Connaught Place, New Delhi', 'Manoj Sharma', '+91 98765 43219',
                'Passionate about full-stack web development, Python, and cloud services.'
            ),
            (
                'STU-102', 'Ayesha Khan', 'ayesha.khan@example.edu', '+91 98123 45678',
                'BSc IT', 'Semester 6', 'Active', 3.91, '2023-08-10', '2002-11-20',
                '52 Marine Drive, Mumbai', 'Tariq Khan', '+91 98123 45670',
                'Specializing in cloud infrastructure, containerization, and network security.'
            ),
            (
                'STU-103', 'Arjun Mehta', 'arjun.mehta@example.edu', '+91 98345 67890',
                'B.Tech CS', 'Semester 2', 'Active', 3.65, '2025-01-12', '2004-07-08',
                '88 Indiranagar, Bengaluru', 'Suresh Mehta', '+91 98345 67899',
                'AI enthusiast and competitive programmer with strong algorithms background.'
            ),
            (
                'STU-104', 'Sneha Patel', 'sneha.patel@example.edu', '+91 98456 78901',
                'Data Science', 'Semester 4', 'Active', 3.88, '2024-08-15', '2003-09-15',
                '23 Navrangpura, Ahmedabad', 'Kirit Patel', '+91 98456 78900',
                'Focusing on statistical modeling, machine learning, and predictive analytics.'
            ),
            (
                'STU-105', 'Vikram Aditya', 'vikram.aditya@example.edu', '+91 98567 89012',
                'Cybersecurity', 'Semester 6', 'Active', 3.74, '2023-08-10', '2002-03-25',
                '104 Banjara Hills, Hyderabad', 'Ravi Aditya', '+91 98567 89010',
                'Certified ethical hacker focusing on threat detection and cryptography.'
            ),
            (
                'STU-106', 'Priya Nair', 'priya.nair@example.edu', '+91 98678 90123',
                'MCA', 'Semester 2', 'Active', 3.95, '2025-01-12', '2001-12-05',
                '77 Panampilly Nagar, Kochi', 'Mohan Nair', '+91 98678 90120',
                "Dean's Honor List awardee exploring distributed systems and scalable backends."
            ),
            (
                'STU-107', 'Devansh Roy', 'devansh.roy@example.edu', '+91 98789 01234',
                'BCA', 'Semester 6', 'Graduated', 3.52, '2023-01-10', '2002-06-18',
                '31 Salt Lake Sector V, Kolkata', 'Subhash Roy', '+91 98789 01230',
                'Graduated with honors, working on open-source educational management tools.'
            ),
            (
                'STU-108', 'Tanya Verma', 'tanya.verma@example.edu', '+91 98890 12345',
                'B.Tech CS', 'Semester 4', 'On Leave', 3.40, '2024-08-15', '2003-02-14',
                '19 Koregaon Park, Pune', 'Alok Verma', '+91 98890 12340',
                'Currently undertaking an accredited industrial internship in systems engineering.'
            )
        ]

        cursor.executemany('''
            INSERT INTO students (
                student_code, name, email, phone, course, semester,
                status, gpa, enrollment_date, dob, address,
                guardian_name, guardian_phone, bio
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', seed_students)
        conn.commit()

    # Ensure every existing student has course modules seeded
    cursor.execute('SELECT id, course, status FROM students')
    for stu in cursor.fetchall():
        cursor.execute('SELECT COUNT(*) FROM student_modules WHERE student_id = ?', (stu['id'],))
        if cursor.fetchone()[0] == 0:
            seed_modules_for_student(cursor, stu['id'], stu['course'], stu['status'])

    cursor.execute('SELECT COUNT(*) FROM activity_log')
    if cursor.fetchone()[0] == 0:
        log_activity(cursor, 'system', 'StudentHub Engine', 'Initialized academic database and verified 8 student dossiers.')
        log_activity(cursor, 'registered', 'Priya Nair (STU-106)', 'Enrolled in MCA - Semester 2 with 3.95 GPA.')
        log_activity(cursor, 'status_changed', 'Devansh Roy (STU-107)', 'Academic standing finalized as Graduated.')

    conn.commit()
    conn.close()


init_db()


def parse_student_payload(data):
    name = str(data.get('name', '')).strip()
    email = str(data.get('email', '')).strip()
    phone = str(data.get('phone', '')).strip()
    course = str(data.get('course', '')).strip()
    semester = str(data.get('semester', '')).strip()
    status = str(data.get('status', 'Active')).strip() or 'Active'
    if status not in VALID_STATUSES:
        status = 'Active'

    raw_gpa = data.get('gpa', 3.5)
    try:
        gpa = float(raw_gpa) if raw_gpa not in (None, '') else 3.5
    except (TypeError, ValueError):
        return None, 'GPA must be a valid numeric value between 0.00 and 4.00.'

    if gpa < 0.0 or gpa > 4.0:
        return None, 'GPA must be between 0.00 and 4.00.'

    if not name or not email or not course or not semester:
        return None, 'Name, Email, Course, and Semester are required fields.'

    if '@' not in email or '.' not in email.split('@')[-1]:
        return None, 'Please provide a valid institutional email address.'

    payload = {
        'name': name,
        'email': email,
        'phone': phone,
        'course': course,
        'semester': semester,
        'status': status,
        'gpa': round(gpa, 2),
        'enrollment_date': str(data.get('enrollment_date', '')).strip(),
        'dob': str(data.get('dob', '')).strip(),
        'address': str(data.get('address', '')).strip(),
        'guardian_name': str(data.get('guardian_name', '')).strip(),
        'guardian_phone': str(data.get('guardian_phone', '')).strip(),
        'bio': str(data.get('bio', '')).strip(),
    }
    return payload, None


# ---------------------------------------------------------------------------
# SPA Frontend Shell Routes (All UI rendered dynamically by JavaScript)
# ---------------------------------------------------------------------------
@app.route('/')
@app.route('/students')
@app.route('/students/add')
@app.route('/students/<int:student_id>')
@app.route('/students/<int:student_id>/edit')
@app.route('/analytics')
@app.route('/about')
def spa_shell(**kwargs):
    return render_template('index.html')


# ---------------------------------------------------------------------------
# RESTful JSON API Endpoints
# ---------------------------------------------------------------------------
@app.route('/api/students', methods=['GET'])
def api_list_students():
    search = request.args.get('search', '').strip()
    course = request.args.get('course', '').strip()
    status = request.args.get('status', '').strip()
    sort_col = request.args.get('sort', 'id')
    order = request.args.get('order', 'desc').lower()

    allowed_sorts = {'id', 'name', 'student_code', 'course', 'semester', 'gpa', 'status'}
    if sort_col not in allowed_sorts:
        sort_col = 'id'
    sort_dir = 'ASC' if order == 'asc' else 'DESC'

    conn = get_db_connection()
    cursor = conn.cursor()

    sql = 'SELECT * FROM students WHERE 1=1'
    params = []

    if search:
        sql += ' AND (name LIKE ? OR student_code LIKE ? OR email LIKE ? OR phone LIKE ?)'
        term = f'%{search}%'
        params.extend([term, term, term, term])
    if course:
        sql += ' AND course = ?'
        params.append(course)
    if status:
        sql += ' AND status = ?'
        params.append(status)

    sql += f' ORDER BY {sort_col} {sort_dir}'
    cursor.execute(sql, params)
    students = [dict(row) for row in cursor.fetchall()]

    cursor.execute('SELECT DISTINCT course FROM students ORDER BY course ASC')
    courses = [row['course'] for row in cursor.fetchall()]

    conn.close()
    return jsonify({
        'students': students,
        'courses': courses,
        'total': len(students),
    })


@app.route('/api/students', methods=['POST'])
def api_create_student():
    data = request.get_json(silent=True) or {}
    payload, error = parse_student_payload(data)
    if error:
        return jsonify({'error': error}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute('SELECT id FROM students WHERE LOWER(email) = LOWER(?)', (payload['email'],))
    if cursor.fetchone():
        conn.close()
        return jsonify({'error': 'A student with this email address already exists.'}), 409

    cursor.execute('SELECT MAX(id) FROM students')
    max_id = cursor.fetchone()[0] or 100
    student_code = f'STU-{max_id + 101 if max_id < 100 else max_id + 1}'
    # Ensure student_code is unique even if IDs have gaps
    cursor.execute('SELECT id FROM students WHERE student_code = ?', (student_code,))
    while cursor.fetchone():
        max_id += 1
        student_code = f'STU-{max_id + 101}'
        cursor.execute('SELECT id FROM students WHERE student_code = ?', (student_code,))

    cursor.execute(
        '''
        INSERT INTO students (
            student_code, name, email, phone, course, semester,
            status, gpa, enrollment_date, dob, address,
            guardian_name, guardian_phone, bio
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''',
        (
            student_code, payload['name'], payload['email'], payload['phone'],
            payload['course'], payload['semester'], payload['status'], payload['gpa'],
            payload['enrollment_date'], payload['dob'], payload['address'],
            payload['guardian_name'], payload['guardian_phone'], payload['bio']
        )
    )
    new_id = cursor.lastrowid
    seed_modules_for_student(cursor, new_id, payload['course'], payload['status'])
    log_activity(
        cursor,
        'registered',
        f"{payload['name']} ({student_code})",
        f"Enrolled in {payload['course']} ({payload['semester']}) with GPA {payload['gpa']:.2f}."
    )
    conn.commit()

    cursor.execute('SELECT * FROM students WHERE id = ?', (new_id,))
    student = dict(cursor.fetchone())
    conn.close()
    return jsonify({
        'student': student,
        'message': f"Student {student['name']} ({student['student_code']}) registered successfully."
    }), 201


@app.route('/api/students/<int:student_id>', methods=['GET'])
def api_get_student(student_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM students WHERE id = ?', (student_id,))
    row = cursor.fetchone()
    if row is None:
        conn.close()
        return jsonify({'error': 'Student record not found.'}), 404

    cursor.execute('SELECT * FROM student_modules WHERE student_id = ? ORDER BY id ASC', (student_id,))
    modules = [dict(m) for m in cursor.fetchall()]
    conn.close()
    return jsonify({'student': dict(row), 'modules': modules})


@app.route('/api/students/<int:student_id>', methods=['PUT'])
def api_update_student(student_id):
    data = request.get_json(silent=True) or {}
    payload, error = parse_student_payload(data)
    if error:
        return jsonify({'error': error}), 400

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM students WHERE id = ?', (student_id,))
    existing = cursor.fetchone()
    if existing is None:
        conn.close()
        return jsonify({'error': 'Student record not found.'}), 404

    cursor.execute(
        'SELECT id FROM students WHERE LOWER(email) = LOWER(?) AND id != ?',
        (payload['email'], student_id)
    )
    if cursor.fetchone():
        conn.close()
        return jsonify({'error': 'Another student is already using this email address.'}), 409

    cursor.execute(
        '''
        UPDATE students SET
            name = ?, email = ?, phone = ?, course = ?, semester = ?,
            status = ?, gpa = ?, enrollment_date = ?, dob = ?,
            address = ?, guardian_name = ?, guardian_phone = ?, bio = ?
        WHERE id = ?
        ''',
        (
            payload['name'], payload['email'], payload['phone'], payload['course'],
            payload['semester'], payload['status'], payload['gpa'],
            payload['enrollment_date'], payload['dob'], payload['address'],
            payload['guardian_name'], payload['guardian_phone'], payload['bio'],
            student_id
        )
    )
    log_activity(
        cursor,
        'updated',
        f"{payload['name']} ({existing['student_code']})",
        f"Updated academic dossier ({payload['course']}, {payload['semester']}, GPA {payload['gpa']:.2f})."
    )
    conn.commit()

    cursor.execute('SELECT * FROM students WHERE id = ?', (student_id,))
    updated = dict(cursor.fetchone())
    conn.close()
    return jsonify({
        'student': updated,
        'message': f"Updated dossier for {updated['name']}."
    })


@app.route('/api/students/<int:student_id>/status', methods=['PATCH'])
def api_patch_student_status(student_id):
    data = request.get_json(silent=True) or {}
    new_status = str(data.get('status', '')).strip()
    if new_status not in VALID_STATUSES:
        return jsonify({'error': 'Invalid status. Must be Active, On Leave, or Graduated.'}), 400

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM students WHERE id = ?', (student_id,))
    student = cursor.fetchone()
    if student is None:
        conn.close()
        return jsonify({'error': 'Student record not found.'}), 404

    cursor.execute('UPDATE students SET status = ? WHERE id = ?', (new_status, student_id))
    log_activity(
        cursor,
        'status_changed',
        f"{student['name']} ({student['student_code']})",
        f"Status changed from {student['status']} to {new_status}."
    )
    conn.commit()

    cursor.execute('SELECT * FROM students WHERE id = ?', (student_id,))
    updated = dict(cursor.fetchone())
    conn.close()
    return jsonify({'student': updated, 'message': f"{updated['name']} marked as {new_status}."})


@app.route('/api/students/<int:student_id>', methods=['DELETE'])
def api_delete_student(student_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT name, student_code FROM students WHERE id = ?', (student_id,))
    student = cursor.fetchone()
    if student is None:
        conn.close()
        return jsonify({'error': 'Student record not found.'}), 404

    cursor.execute('DELETE FROM students WHERE id = ?', (student_id,))
    log_activity(
        cursor,
        'deleted',
        f"{student['name']} ({student['student_code']})",
        'Student dossier permanently removed from registry.'
    )
    conn.commit()
    conn.close()
    return jsonify({
        'deleted_id': student_id,
        'message': f"Removed {student['name']} ({student['student_code']}) from StudentHub."
    })


@app.route('/api/students/bulk', methods=['POST'])
def api_bulk_students():
    data = request.get_json(silent=True) or {}
    action = data.get('action')
    ids = data.get('ids') or []
    if not isinstance(ids, list) or not ids:
        return jsonify({'error': 'Please select at least one student record.'}), 400

    clean_ids = [int(i) for i in ids if str(i).isdigit()]
    if not clean_ids:
        return jsonify({'error': 'Invalid student IDs provided.'}), 400

    placeholders = ','.join('?' for _ in clean_ids)
    conn = get_db_connection()
    cursor = conn.cursor()

    if action == 'delete':
        cursor.execute(f'DELETE FROM students WHERE id IN ({placeholders})', clean_ids)
        affected = cursor.rowcount
        log_activity(cursor, 'bulk_action', f'{affected} Students', f'Bulk deleted {affected} student records.')
        conn.commit()
        conn.close()
        return jsonify({'affected': affected, 'message': f'Deleted {affected} selected student record(s).'})

    if action == 'status':
        new_status = str(data.get('status', '')).strip()
        if new_status not in VALID_STATUSES:
            conn.close()
            return jsonify({'error': 'Invalid target status.'}), 400
        cursor.execute(
            f'UPDATE students SET status = ? WHERE id IN ({placeholders})',
            [new_status] + clean_ids
        )
        affected = cursor.rowcount
        log_activity(
            cursor,
            'bulk_action',
            f'{affected} Students',
            f'Bulk updated enrollment status to {new_status}.'
        )
        conn.commit()
        conn.close()
        return jsonify({'affected': affected, 'message': f'Updated {affected} student(s) to {new_status}.'})

    conn.close()
    return jsonify({'error': 'Unsupported bulk action.'}), 400


@app.route('/api/students/<int:student_id>/modules', methods=['POST'])
def api_add_module(student_id):
    data = request.get_json(silent=True) or {}
    code = str(data.get('code', '')).strip().upper()
    title = str(data.get('title', '')).strip()
    try:
        credits = float(data.get('credits', 3.0))
        score = int(data.get('score', 85))
        attendance = int(data.get('attendance', 90))
    except (TypeError, ValueError):
        return jsonify({'error': 'Credits, score, and attendance must be valid numbers.'}), 400

    if not code or not title:
        return jsonify({'error': 'Module code and title are required.'}), 400
    if not (0 <= score <= 100) or not (0 <= attendance <= 100):
        return jsonify({'error': 'Score and attendance must be between 0 and 100.'}), 400

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT name, student_code FROM students WHERE id = ?', (student_id,))
    student = cursor.fetchone()
    if not student:
        conn.close()
        return jsonify({'error': 'Student not found.'}), 404

    mod_status = str(data.get('status', 'In Progress')).strip() or 'In Progress'
    cursor.execute(
        '''
        INSERT INTO student_modules (student_id, code, title, credits, score, attendance, status)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ''',
        (student_id, code, title, credits, score, attendance, mod_status)
    )
    new_mod_id = cursor.lastrowid
    new_gpa = recalculate_student_gpa(cursor, student_id)
    log_activity(
        cursor,
        'module_updated',
        f"{student['name']} ({student['student_code']})",
        f"Added module {code} ({title}) with score {score}%."
    )
    conn.commit()

    cursor.execute('SELECT * FROM student_modules WHERE id = ?', (new_mod_id,))
    module = dict(cursor.fetchone())
    conn.close()
    return jsonify({'module': module, 'new_gpa': new_gpa, 'message': f'Module {code} added.'}), 201


@app.route('/api/modules/<int:module_id>', methods=['PATCH'])
def api_update_module(module_id):
    data = request.get_json(silent=True) or {}
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM student_modules WHERE id = ?', (module_id,))
    existing = cursor.fetchone()
    if not existing:
        conn.close()
        return jsonify({'error': 'Module not found.'}), 404

    try:
        score = int(data.get('score', existing['score']))
        attendance = int(data.get('attendance', existing['attendance']))
        credits = float(data.get('credits', existing['credits']))
    except (TypeError, ValueError):
        conn.close()
        return jsonify({'error': 'Numeric fields must be valid numbers.'}), 400

    if not (0 <= score <= 100) or not (0 <= attendance <= 100):
        conn.close()
        return jsonify({'error': 'Score and attendance must be between 0 and 100.'}), 400

    status = str(data.get('status', existing['status'])).strip() or existing['status']
    cursor.execute(
        'UPDATE student_modules SET score = ?, attendance = ?, credits = ?, status = ? WHERE id = ?',
        (score, attendance, credits, status, module_id)
    )
    new_gpa = recalculate_student_gpa(cursor, existing['student_id'])
    conn.commit()

    cursor.execute('SELECT * FROM student_modules WHERE id = ?', (module_id,))
    updated = dict(cursor.fetchone())
    conn.close()
    return jsonify({'module': updated, 'new_gpa': new_gpa, 'message': f"Updated {updated['code']}."})


@app.route('/api/modules/<int:module_id>', methods=['DELETE'])
def api_delete_module(module_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM student_modules WHERE id = ?', (module_id,))
    existing = cursor.fetchone()
    if not existing:
        conn.close()
        return jsonify({'error': 'Module not found.'}), 404

    cursor.execute('DELETE FROM student_modules WHERE id = ?', (module_id,))
    new_gpa = recalculate_student_gpa(cursor, existing['student_id'])
    conn.commit()
    conn.close()
    return jsonify({'deleted_id': module_id, 'new_gpa': new_gpa, 'message': f"Removed {existing['code']}."})


@app.route('/api/stats', methods=['GET'])
def api_stats():
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute('SELECT COUNT(*) FROM students')
    total_students = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM students WHERE status = 'Active'")
    active_students = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM students WHERE status = 'On Leave'")
    on_leave_students = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM students WHERE status = 'Graduated'")
    graduated_students = cursor.fetchone()[0]

    cursor.execute('SELECT COUNT(DISTINCT course) FROM students')
    total_courses = cursor.fetchone()[0]

    cursor.execute('SELECT AVG(gpa) FROM students')
    avg_gpa_val = cursor.fetchone()[0]
    avg_gpa = round(avg_gpa_val, 2) if avg_gpa_val else 0.0

    cursor.execute('''
        SELECT course, COUNT(*) AS count, ROUND(AVG(gpa), 2) AS avg_gpa
        FROM students
        GROUP BY course
        ORDER BY count DESC, avg_gpa DESC
    ''')
    course_stats = [dict(row) for row in cursor.fetchall()]

    cursor.execute('''
        SELECT status, COUNT(*) AS count
        FROM students
        GROUP BY status
        ORDER BY count DESC
    ''')
    status_stats = [dict(row) for row in cursor.fetchall()]

    cursor.execute('''
        SELECT semester, COUNT(*) AS count, ROUND(AVG(gpa), 2) AS avg_gpa
        FROM students
        GROUP BY semester
        ORDER BY semester ASC
    ''')
    semester_stats = [dict(row) for row in cursor.fetchall()]

    cursor.execute('SELECT gpa FROM students')
    gpas = [float(r['gpa'] or 0) for r in cursor.fetchall()]
    gpa_buckets = [
        {'label': '3.80 - 4.00 (Honors)', 'count': sum(1 for g in gpas if g >= 3.8)},
        {'label': '3.50 - 3.79 (Distinction)', 'count': sum(1 for g in gpas if 3.5 <= g < 3.8)},
        {'label': '3.00 - 3.49 (Good)', 'count': sum(1 for g in gpas if 3.0 <= g < 3.5)},
        {'label': '< 3.00 (Support)', 'count': sum(1 for g in gpas if g < 3.0)},
    ]

    cursor.execute('SELECT * FROM students ORDER BY gpa DESC LIMIT 5')
    top_students = [dict(row) for row in cursor.fetchall()]

    cursor.execute('SELECT * FROM students ORDER BY id DESC LIMIT 5')
    recent_students = [dict(row) for row in cursor.fetchall()]

    cursor.execute('SELECT * FROM activity_log ORDER BY id DESC LIMIT 12')
    activities = [dict(row) for row in cursor.fetchall()]

    conn.close()
    retention_rate = round((active_students / total_students) * 100) if total_students else 100

    return jsonify({
        'total_students': total_students,
        'active_students': active_students,
        'on_leave_students': on_leave_students,
        'graduated_students': graduated_students,
        'total_courses': total_courses,
        'avg_gpa': avg_gpa,
        'retention_rate': retention_rate,
        'course_stats': course_stats,
        'status_stats': status_stats,
        'semester_stats': semester_stats,
        'gpa_buckets': gpa_buckets,
        'top_students': top_students,
        'recent_students': recent_students,
        'activities': activities,
    })


@app.errorhandler(404)
def not_found(e):
    if request.path.startswith('/api/'):
        return jsonify({'error': 'API endpoint not found.'}), 404
    return render_template('index.html'), 404


if __name__ == '__main__':
    app.run(debug=True, port=5000)
