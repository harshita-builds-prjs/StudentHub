/**
 * Client-Side History API Router for StudentHub
 * Intercepts internal [data-link] clicks and resolves route handlers without full page reloads.
 */

export function createRouter(routes, onNotFound) {
    let currentCleanup = null;

    function matchRoute(pathname) {
        for (const route of routes) {
            const match = pathname.match(route.pattern);
            if (match) {
                return { route, params: match.groups || {} };
            }
        }
        return null;
    }

    function updateActiveNav(routeKey) {
        document.querySelectorAll('.nav-link[data-route]').forEach((link) => {
            link.classList.toggle('active', link.dataset.route === routeKey);
        });
    }

    async function render(pathname, { pushState = false } = {}) {
        const cleanPath = pathname.replace(/\/+$/, '') || '/';
        if (pushState && window.location.pathname !== cleanPath) {
            window.history.pushState({}, '', cleanPath);
        }

        if (typeof currentCleanup === 'function') {
            try {
                currentCleanup();
            } catch {
                // ignore view cleanup error
            }
            currentCleanup = null;
        }

        const matched = matchRoute(cleanPath);
        const appRoot = document.getElementById('appRoot');
        if (!appRoot) return;

        // Close mobile menu on navigation
        const navLinks = document.getElementById('navLinks');
        if (navLinks) navLinks.classList.remove('open');

        if (!matched) {
            updateActiveNav('');
            currentCleanup = await onNotFound(appRoot, cleanPath);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        updateActiveNav(matched.route.navKey || '');
        document.title = matched.route.title || 'StudentHub | Student Management System';
        currentCleanup = await matched.route.handler(appRoot, matched.params);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function navigate(path) {
        return render(path, { pushState: true });
    }

    function init() {
        document.addEventListener('click', (e) => {
            const anchor = e.target.closest('a[data-link]');
            if (!anchor) return;
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            const href = anchor.getAttribute('href');
            if (href) navigate(href);
        });

        window.addEventListener('popstate', () => {
            render(window.location.pathname, { pushState: false });
        });

        render(window.location.pathname, { pushState: false });
    }

    return { init, navigate, refresh: () => render(window.location.pathname, { pushState: false }) };
}
