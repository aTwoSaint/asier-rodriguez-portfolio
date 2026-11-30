'use strict';

const monitor = document.querySelector('#monitor-demo');

if (monitor) {
    const normalTemperature = 62;
    const simulatedTemperature = 94;
    const alertDelay = 5000;
    const temperature = monitor.querySelector('[data-temperature]');
    const reading = monitor.querySelector('meter');
    const state = monitor.querySelector('[data-reading-state]');
    const note = monitor.querySelector('[data-note]');
    const announcement = monitor.querySelector('[data-announcement]');
    const trigger = monitor.querySelector('[data-trigger]');
    const requiresJavaScript = monitor.querySelector('[data-demo-requires-js]');
    let timeoutId;
    let startedAt;

    function setTemperature(value) {
        temperature.textContent = value;
        reading.value = value;
        reading.textContent = `${value} de 100`;
    }

    function publishReading() {
        monitor.dispatchEvent(new Event('telemetrychange'));
    }

    // La demo solo anuncia los cambios de estado, sin leer cada segundo.
    function updateCountdown() {
        const remaining = alertDelay - (performance.now() - startedAt);

        if (remaining <= 0) {
            monitor.dataset.state = 'alert';
            state.textContent = 'Alerta crítica';
            note.textContent = '5 s por encima del umbral';
            announcement.textContent = 'Alerta crítica. La temperatura lleva cinco segundos por encima de 88 grados.';
            publishReading();
            return;
        }

        note.textContent = `Alerta crítica en ${Math.ceil(remaining / 1000)} s`;
        publishReading();
        timeoutId = window.setTimeout(updateCountdown, remaining % 1000 || 1000);
    }

    trigger.addEventListener('click', () => {
        if (monitor.dataset.state !== 'normal') {
            window.clearTimeout(timeoutId);
            monitor.dataset.state = 'normal';
            setTemperature(normalTemperature);
            state.textContent = 'Normal';
            note.textContent = 'Alerta tras 5 s por encima del umbral';
            announcement.textContent = 'Temperatura normal, 62 grados.';
            trigger.textContent = 'Simular sobrecalentamiento';
            publishReading();
            return;
        }

        startedAt = performance.now();
        monitor.dataset.state = 'pending';
        setTemperature(simulatedTemperature);
        state.textContent = 'Sobre el umbral';
        announcement.textContent = 'Temperatura simulada de 94 grados. La alerta se activa si se mantiene durante cinco segundos.';
        trigger.textContent = 'Restaurar temperatura';
        updateCountdown();
    });

    requiresJavaScript.hidden = true;
    trigger.hidden = false;
}

const lab = document.querySelector('[data-lab]');

if (lab && monitor && 'WebGL2RenderingContext' in window && 'ResizeObserver' in window) {
    function loadLab() {
        import('./lab.js').then(({ mountLab }) => mountLab(lab, monitor)).catch(() => {
            // La demo HTML sigue disponible si WebGL o los módulos no se pueden cargar.
        });
    }

    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            observer.disconnect();
            loadLab();
        }, { rootMargin: '220px 0px' });
        observer.observe(lab);
    } else {
        loadLab();
    }
}

const revealElements = document.querySelectorAll('[data-reveal]');

if (revealElements.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) {
            if (!isIntersecting) continue;
            target.dataset.revealed = '';
            observer.unobserve(target);
        }
    }, { threshold: .12 });

    document.documentElement.classList.add('motion-ready');
    revealElements.forEach((element) => observer.observe(element));
}

const notebook = document.querySelector('[data-notebook]');

if (notebook) {
    const pages = [...notebook.querySelectorAll('[data-page]')];
    const previous = notebook.querySelector('[data-page-prev]');
    const next = notebook.querySelector('[data-page-next]');
    const status = notebook.querySelector('[data-page-status]');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let page = 0;
    let animation;

    function showPage(index, direction) {
        const currentPage = pages[index];
        pages[page].hidden = true;
        animation?.cancel();
        currentPage.hidden = false;
        page = index;
        previous.disabled = page === 0;
        next.disabled = page === pages.length - 1;

        if (direction === 0) return;

        status.textContent = `Página ${page + 1} de ${pages.length}. ${currentPage.querySelector('h3').textContent}`;
        const focused = document.activeElement;
        if (focused === previous && previous.disabled) next.focus();
        if (focused === next && next.disabled) previous.focus();

        if (!reducedMotion.matches && currentPage.animate) {
            animation = currentPage.animate([
                { opacity: .35, transform: `rotateY(${direction * -32}deg)` },
                { opacity: 1, transform: 'rotateY(0deg)' },
            ], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' });
        }
    }

    previous.addEventListener('click', () => showPage(page - 1, -1));
    next.addEventListener('click', () => showPage(page + 1, 1));
    reducedMotion.addEventListener('change', () => {
        if (reducedMotion.matches) animation?.cancel();
    });
    notebook.hidden = false;
    showPage(0, 0);
}
