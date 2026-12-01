/**
 * Pure JavaScript HTML5 Canvas & SVG Charting Engine
 * Renders interactive Donut Charts, GPA Histograms, Program Comparisons, and SVG Gauges.
 */
import { escapeHtml } from './ui.js';

function getChartTheme() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
        text: isDark ? '#e2e8f0' : '#1e293b',
        muted: isDark ? '#94a3b8' : '#64748b',
        grid: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(148, 163, 184, 0.25)',
        surface: isDark ? '#0f172a' : '#ffffff',
    };
}

function setupHiDpiCanvas(canvas, heightPx = 240) {
    const parentWidth = canvas.parentElement ? canvas.parentElement.clientWidth : 400;
    const width = Math.max(260, parentWidth);
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = heightPx * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${heightPx}px`;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height: heightPx };
}

/**
 * Renders an interactive Donut Chart on Canvas with hover highlight + center readout.
 */
export function renderStatusDonutChart(canvas, statusStats, legendEl) {
    if (!canvas) return;
    const palette = {
        Active: '#10b981',
        'On Leave': '#f59e0b',
        Graduated: '#6366f1',
    };
    const items = (statusStats || []).map((s) => ({
        label: s.status,
        value: Number(s.count || 0),
        color: palette[s.status] || '#06b6d4',
    }));
    const total = items.reduce((acc, i) => acc + i.value, 0);

    let hoveredIdx = -1;

    const draw = () => {
        const { ctx, width, height } = setupHiDpiCanvas(canvas, 230);
        const theme = getChartTheme();
        ctx.clearRect(0, 0, width, height);

        const cx = width / 2;
        const cy = height / 2;
        const outerR = Math.min(width, height) * 0.38;
        const innerR = outerR * 0.62;

        if (total === 0) {
            ctx.beginPath();
            ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
            ctx.strokeStyle = theme.grid;
            ctx.lineWidth = outerR - innerR;
            ctx.stroke();
            ctx.fillStyle = theme.muted;
            ctx.font = '600 13px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('No data', cx, cy + 4);
            return;
        }

        let angle = -Math.PI / 2;
        items.forEach((item, idx) => {
            const slice = (item.value / total) * Math.PI * 2;
            const isHovered = idx === hoveredIdx;
            const r = isHovered ? outerR + 6 : outerR;

            ctx.beginPath();
            ctx.arc(cx, cy, r, angle, angle + slice);
            ctx.arc(cx, cy, innerR, angle + slice, angle, true);
            ctx.closePath();
            ctx.fillStyle = item.color;
            ctx.fill();

            item._start = angle;
            item._end = angle + slice;
            angle += slice;
        });

        // Center metric label
        const activeItem = hoveredIdx >= 0 ? items[hoveredIdx] : null;
        ctx.fillStyle = theme.text;
        ctx.font = '800 24px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(activeItem ? String(activeItem.value) : String(total), cx, cy + 4);

        ctx.fillStyle = theme.muted;
        ctx.font = '600 11px Inter, sans-serif';
        ctx.fillText(activeItem ? activeItem.label.toUpperCase() : 'TOTAL STUDENTS', cx, cy + 22);
    };

    canvas.onmousemove = (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        const dist = Math.hypot(x, y);
        const outerR = Math.min(rect.width, rect.height) * 0.38;
        const innerR = outerR * 0.62;

        if (dist < innerR || dist > outerR + 10) {
            if (hoveredIdx !== -1) {
                hoveredIdx = -1;
                draw();
            }
            return;
        }

        let ang = Math.atan2(y, x);
        if (ang < -Math.PI / 2) ang += Math.PI * 2;
        const idx = items.findIndex((it) => ang >= it._start && ang <= it._end);
        if (idx !== hoveredIdx) {
            hoveredIdx = idx;
            draw();
        }
    };

    canvas.onmouseleave = () => {
        if (hoveredIdx !== -1) {
            hoveredIdx = -1;
            draw();
        }
    };

    if (legendEl) {
        legendEl.innerHTML = items
            .map((it) => {
                const pct = total ? Math.round((it.value / total) * 100) : 0;
                return `
                    <div class="chart-legend-item">
                        <span class="legend-swatch" style="background:${it.color}"></span>
                        <span class="legend-name">${escapeHtml(it.label)}</span>
                        <strong class="legend-val">${it.value} <small>(${pct}%)</small></strong>
                    </div>
                `;
            })
            .join('');
    }

    draw();
}

/**
 * Renders a Vertical Bar Chart for GPA Distribution Buckets.
 */
export function renderGpaHistogram(canvas, buckets) {
    if (!canvas) return;
    const data = buckets || [];
    const colors = ['#10b981', '#4f46e5', '#06b6d4', '#f59e0b'];
    let hovered = -1;

    const draw = () => {
        const { ctx, width, height } = setupHiDpiCanvas(canvas, 230);
        const theme = getChartTheme();
        ctx.clearRect(0, 0, width, height);

        const pad = { top: 24, right: 16, bottom: 42, left: 36 };
        const plotW = width - pad.left - pad.right;
        const plotH = height - pad.top - pad.bottom;
        const maxVal = Math.max(1, ...data.map((d) => d.count));

        // Horizontal grid lines
        ctx.strokeStyle = theme.grid;
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = pad.top + (plotH * i) / 4;
            ctx.beginPath();
            ctx.moveTo(pad.left, y);
            ctx.lineTo(width - pad.right, y);
            ctx.stroke();
        }

        const slotW = plotW / Math.max(1, data.length);
        const barW = Math.min(54, slotW * 0.56);

        data.forEach((d, idx) => {
            const barH = (d.count / maxVal) * (plotH - 8);
            const x = pad.left + idx * slotW + (slotW - barW) / 2;
            const y = pad.top + plotH - barH;
            const radius = Math.min(8, barH / 2);

            ctx.fillStyle = colors[idx % colors.length];
            ctx.globalAlpha = hovered === -1 || hovered === idx ? 1 : 0.45;

            ctx.beginPath();
            if (barH > 0) {
                ctx.roundRect(x, y, barW, barH, [radius, radius, 0, 0]);
            }
            ctx.fill();
            ctx.globalAlpha = 1;

            // Count above bar
            ctx.fillStyle = theme.text;
            ctx.font = '700 12px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(String(d.count), x + barW / 2, Math.max(14, y - 6));

            // X-axis short label
            ctx.fillStyle = theme.muted;
            ctx.font = '600 11px Inter, sans-serif';
            const shortLabel = d.label.split(' ')[0] === '<' ? '< 3.0' : d.label.split(' ')[0];
            ctx.fillText(shortLabel, x + barW / 2, height - 16);

            d._box = { x, y: pad.top, w: barW, h: plotH };
        });
    };

    canvas.onmousemove = (e) => {
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const idx = data.findIndex((d) => d._box && mx >= d._box.x - 8 && mx <= d._box.x + d._box.w + 8);
        if (idx !== hovered) {
            hovered = idx;
            draw();
        }
    };

    canvas.onmouseleave = () => {
        if (hovered !== -1) {
            hovered = -1;
            draw();
        }
    };

    draw();
}

/**
 * Renders an interactive Program Average GPA vs Enrollment Horizontal Chart.
 */
export function renderProgramComparisonChart(canvas, courseStats) {
    if (!canvas) return;
    const rows = courseStats || [];
    const heightPx = Math.max(220, rows.length * 46 + 40);

    const draw = () => {
        const { ctx, width, height } = setupHiDpiCanvas(canvas, heightPx);
        const theme = getChartTheme();
        ctx.clearRect(0, 0, width, height);

        if (!rows.length) {
            ctx.fillStyle = theme.muted;
            ctx.font = '600 13px Inter, sans-serif';
            ctx.fillText('No program metrics available.', 20, 40);
            return;
        }

        const labelW = 120;
        const rightPad = 76;
        const barAreaW = Math.max(80, width - labelW - rightPad);

        rows.forEach((row, i) => {
            const y = 20 + i * 44;
            const gpa = Number(row.avg_gpa || 0);
            const pct = Math.min(1, gpa / 4.0);

            ctx.fillStyle = theme.text;
            ctx.font = '600 13px Inter, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(row.course, 8, y + 18);

            // Track
            ctx.fillStyle = theme.grid;
            ctx.beginPath();
            ctx.roundRect(labelW, y + 6, barAreaW, 14, 7);
            ctx.fill();

            // Fill gradient
            const grad = ctx.createLinearGradient(labelW, 0, labelW + barAreaW, 0);
            grad.addColorStop(0, '#4f46e5');
            grad.addColorStop(1, '#06b6d4');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.roundRect(labelW, y + 6, Math.max(10, barAreaW * pct), 14, 7);
            ctx.fill();

            ctx.fillStyle = theme.text;
            ctx.font = '700 12px Inter, sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(`${gpa.toFixed(2)} (${row.count})`, width - 6, y + 18);
        });
    };

    draw();
}

/**
 * Generates an inline SVG Semi-Circle Gauge for GPA Simulation.
 */
export function buildGpaGaugeSvg(gpaValue) {
    const gpa = Math.max(0, Math.min(4.0, Number(gpaValue || 0)));
    const pct = gpa / 4.0;
    const radius = 64;
    const circumference = Math.PI * radius;
    const dashOffset = circumference * (1 - pct);
    const strokeColor = gpa >= 3.8 ? '#10b981' : gpa >= 3.5 ? '#4f46e5' : gpa >= 3.0 ? '#06b6d4' : '#f59e0b';

    return `
        <svg viewBox="0 0 160 100" class="gpa-gauge-svg" aria-label="Projected GPA Gauge">
            <path d="M 16 84 A ${radius} ${radius} 0 0 1 144 84"
                fill="none" stroke="var(--slate-200)" stroke-width="12" stroke-linecap="round" />
            <path d="M 16 84 A ${radius} ${radius} 0 0 1 144 84"
                fill="none" stroke="${strokeColor}" stroke-width="12" stroke-linecap="round"
                stroke-dasharray="${circumference.toFixed(2)}"
                stroke-dashoffset="${dashOffset.toFixed(2)}" />
            <text x="80" y="70" text-anchor="middle" class="gauge-val">${gpa.toFixed(2)}</text>
            <text x="80" y="88" text-anchor="middle" class="gauge-sub">OUT OF 4.00</text>
        </svg>
    `;
}
