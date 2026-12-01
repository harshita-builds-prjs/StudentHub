# StudentHub — Student Management & Academic Analytics System

**StudentHub** is a JavaScript-driven Student Management System designed to streamline student enrollment, manage academic records, track course modules and attendance, and visualize cohort performance in real time.

## Aim

To provide educational institutions and academic administrators with a fast, interactive, single-page Student Management System that eliminates static page reloads and unifies student dossiers, GPA calculation, and live analytics in one cohesive platform.

---

## Key Features

- **JavaScript Single-Page Application (SPA)**: Client-side History API router (`assets/js/router.js`) and reactive state store (`assets/js/store.js`) for instant navigation across all views.
- **Command Center Dashboard**: Animated KPI cards, live enrollment status donut chart and GPA distribution histogram rendered on HTML5 Canvas, Dean's List spotlight, and an audit activity stream.
- **Interactive Student Directory**: Instant client-side search, multi-filter (program, status, minimum GPA), sortable columns, Table / Card Grid view toggle, pagination, CSV export, and bulk selection actions.
- **Student Registration & Live Digital ID Studio**: Real-time field validation, sample demo autofill, and a keystroke-synced Student ID badge preview.
- **Student Dossier & Gradebook**: Quick status cycling, editable course modules with score/attendance inputs that automatically recalculate cumulative GPA, plus a **What-If GPA Simulator** with an SVG gauge.
- **Academic Analytics Lab**: Program-by-program GPA comparison chart and an interactive Honor Roll threshold slider.
- **Power Utilities**: Global `Ctrl+K` / `Cmd+K` Command Palette, Dark/Light theme toggle persisted in `localStorage`, and an interactive REST API Playground.

---

## Project Structure

```text
StudentHub/
├── app.py                     # Flask application, SQLite3 database & REST JSON API
├── requirements.txt           # Python dependencies
├── pages/
│   └── index.html             # Minimal SPA shell
└── assets/
    ├── style.css              # Design tokens, responsive layout & dark theme styles
    └── js/
        ├── app.js             # Entry point, theme & global shortcut initialization
        ├── api.js             # REST API client with response latency tracking
        ├── router.js          # History API SPA router
        ├── store.js           # Reactive client-side state management
        ├── ui.js              # Toasts, modals, CSV/JSON export & Command Palette
        ├── charts.js          # HTML5 Canvas & SVG data visualizations
        └── views/
            ├── dashboardView.js
            ├── studentsView.js
            ├── studentFormView.js
            ├── studentDetailView.js
            ├── analyticsView.js
            └── aboutView.js
```

---

## Tech Stack

- **Frontend**: Vanilla ES6+ JavaScript Modules, HTML5 Canvas & SVG, CSS3 (Custom Properties + Dark Mode)
- **Backend**: Python 3, Flask REST API
- **Database**: SQLite3 (`instance/studenthub.db`, auto-initialized with sample student records and course modules)

---

## Getting Started

1. **Clone the repository**
   ```bash
   git clone https://github.com/harshita-builds-prjs/StudentHub.git
   cd StudentHub
   ```

2. **Create a virtual environment & install dependencies**
   ```bash
   python -m venv .venv
   # Windows PowerShell:
   .\.venv\Scripts\Activate.ps1
   # macOS/Linux:
   # source .venv/bin/activate

   pip install -r requirements.txt
   ```

3. **Run the application**
   ```bash
   python app.py
   ```
   Open `http://127.0.0.1:5000` in your browser.

---

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/students` | List/filter/sort student records |
| `POST` | `/api/students` | Register a new student and seed course modules |
| `GET` | `/api/students/<id>` | Fetch student dossier and enrolled modules |
| `PUT` | `/api/students/<id>` | Update student details |
| `PATCH` | `/api/students/<id>/status` | Quick-update enrollment status |
| `DELETE` | `/api/students/<id>` | Delete student record |
| `POST` | `/api/students/bulk` | Bulk delete or bulk update status |
| `POST` | `/api/students/<id>/modules` | Add a course module and recalculate GPA |
| `PATCH` | `/api/modules/<id>` | Update module score/attendance and recalculate GPA |
| `DELETE` | `/api/modules/<id>` | Remove a course module |
| `GET` | `/api/stats` | Aggregated KPIs, distributions, top performers & activity feed |
