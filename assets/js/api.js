/**
 * StudentHub REST API Client
 * Handles all JSON communication with the Flask backend and tracks request latency.
 */

const footerStatusEl = () => document.getElementById('footerApiStatus');

async function request(url, options = {}) {
    const start = performance.now();
    const config = {
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {}),
        },
        ...options,
    };

    const response = await fetch(url, config);
    const elapsed = Math.round(performance.now() - start);
    const statusLabel = footerStatusEl();
    if (statusLabel) {
        statusLabel.textContent = `REST API Synced (${elapsed} ms)`;
    }

    let payload = null;
    try {
        payload = await response.json();
    } catch {
        payload = null;
    }

    if (!response.ok) {
        const message = (payload && payload.error) || `Request failed with status ${response.status}`;
        const err = new Error(message);
        err.status = response.status;
        err.payload = payload;
        throw err;
    }

    return { data: payload, latencyMs: elapsed, status: response.status };
}

export const api = {
    async getStudents(params = {}) {
        const qs = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                qs.set(key, String(val));
            }
        });
        const suffix = qs.toString() ? `?${qs.toString()}` : '';
        return request(`/api/students${suffix}`);
    },

    async getStudent(id) {
        return request(`/api/students/${id}`);
    },

    async createStudent(studentData) {
        return request('/api/students', {
            method: 'POST',
            body: JSON.stringify(studentData),
        });
    },

    async updateStudent(id, studentData) {
        return request(`/api/students/${id}`, {
            method: 'PUT',
            body: JSON.stringify(studentData),
        });
    },

    async patchStudentStatus(id, status) {
        return request(`/api/students/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
        });
    },

    async deleteStudent(id) {
        return request(`/api/students/${id}`, {
            method: 'DELETE',
        });
    },

    async bulkAction(action, ids, extra = {}) {
        return request('/api/students/bulk', {
            method: 'POST',
            body: JSON.stringify({ action, ids, ...extra }),
        });
    },

    async addModule(studentId, moduleData) {
        return request(`/api/students/${studentId}/modules`, {
            method: 'POST',
            body: JSON.stringify(moduleData),
        });
    },

    async updateModule(moduleId, patchData) {
        return request(`/api/modules/${moduleId}`, {
            method: 'PATCH',
            body: JSON.stringify(patchData),
        });
    },

    async deleteModule(moduleId) {
        return request(`/api/modules/${moduleId}`, {
            method: 'DELETE',
        });
    },

    async getStats() {
        return request('/api/stats');
    },
};
