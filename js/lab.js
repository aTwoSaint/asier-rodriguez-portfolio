import { createMonitorScene } from './monitor-scene.js';

const viewNames = {
    monitor: 'Arrastra para girar el monitor',
    layers: 'Capas del monitor',
    interface: 'Interfaz · React',
    api: 'API · Node.js',
    history: 'Histórico · SQLite',
};

const chapterAlignment = { monitor: 0, interface: .16, api: -.16, history: .16 };

export function mountLab(lab, monitor) {
    const viewport = monitor.querySelector('[data-device-view]');
    const canvas = viewport.querySelector('canvas');
    const caption = viewport.querySelector('[data-view-caption]');
    const tools = monitor.querySelector('[data-device-tools]');
    const rotate = tools.querySelector('[data-rotate]');
    const explode = tools.querySelector('[data-explode]');
    const announcement = monitor.querySelector('[data-view-announcement]');
    const temperature = monitor.querySelector('[data-temperature]');
    const stateLabel = monitor.querySelector('[data-reading-state]');
    const note = monitor.querySelector('[data-note]');
    const steps = [...lab.querySelectorAll('[data-lab-step]')];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const scrollStory = window.matchMedia('(min-width: 62rem) and (min-height: 43rem) and (prefers-reduced-motion: no-preference)');

    const getReading = () => ({
        temperature: Number(temperature.textContent),
        state: monitor.dataset.state,
        label: stateLabel.textContent,
        note: note.textContent,
    });

    let scene;
    let visibilityObserver;
    let selectedView = 'monitor';
    let activeStep = steps[0];
    let previousState = monitor.dataset.state;
    let pointer;
    let scrollFrame = 0;
    const events = new AbortController();
    const { signal } = events;

    function showFallback() {
        const moveFocus = tools.contains(document.activeElement);
        delete lab.dataset.enhanced;
        delete lab.dataset.chapter;
        delete monitor.dataset.renderer;
        viewport.hidden = true;
        tools.hidden = true;
        events.abort();
        visibilityObserver?.disconnect();
        scene?.dispose();
        cancelAnimationFrame(scrollFrame);
        if (moveFocus) monitor.querySelector('[data-trigger]').focus();
    }

    try {
        viewport.hidden = false;
        monitor.dataset.renderer = 'webgl';
        scene = createMonitorScene(canvas, getReading(), reducedMotion.matches);
    } catch {
        showFallback();
        return;
    }

    function selectView(view, announce = false) {
        selectedView = view;
        caption.textContent = viewNames[view];
        explode.setAttribute('aria-pressed', String(view !== 'monitor'));
        scene.setView(view === 'layers' ? 'history' : view);
        if (announce) {
            announcement.textContent = view === 'monitor' ? 'Carcasa cerrada.' : 'Carcasa abierta. Pantalla, placa y módulo de memoria separados.';
        }
    }

    function updateStory() {
        scrollFrame = 0;
        let next = steps[0];

        if (scrollStory.matches) {
            const readingLine = window.innerHeight * .61;
            for (const step of steps.slice(1)) {
                const { top, height } = step.getBoundingClientRect();
                if (top + height / 2 > readingLine) break;
                next = step;
            }
        }

        const chapter = next.dataset.labStep;
        if (next !== activeStep) {
            delete activeStep.dataset.active;
            next.dataset.active = '';
            activeStep = next;
            lab.dataset.chapter = chapter;
            if (monitor.dataset.state !== 'pending') selectView(chapter);
        }

        const height = window.innerHeight;
        const entry = reducedMotion.matches ? 1 : (height - lab.getBoundingClientRect().top) / (height * .8);
        scene.setComposition(entry, chapterAlignment[chapter]);
    }

    function onScroll() {
        if (!scrollFrame) scrollFrame = requestAnimationFrame(updateStory);
    }

    monitor.addEventListener('telemetrychange', () => {
        const reading = getReading();
        if (reading.state === 'pending' && previousState !== 'pending') selectView('monitor');
        previousState = reading.state;
        scene.setReading(reading);
    }, { signal });

    rotate.addEventListener('click', () => {
        scene.rotate(Math.PI / 2, 0);
        announcement.textContent = 'Monitor girado un cuarto de vuelta.';
    }, { signal });

    explode.addEventListener('click', () => {
        const expanded = selectedView !== 'monitor';
        const chapter = activeStep.dataset.labStep;
        selectView(expanded ? 'monitor' : chapter === 'monitor' ? 'layers' : chapter, true);
    }, { signal });

    canvas.addEventListener('pointerdown', (event) => {
        if (!event.isPrimary || event.button !== 0) return;
        pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
        canvas.setPointerCapture(event.pointerId);
    }, { signal });

    canvas.addEventListener('pointermove', (event) => {
        if (pointer?.id !== event.pointerId) return;
        const x = event.clientX;
        const y = event.clientY;
        scene.rotate((x - pointer.x) * .012, (y - pointer.y) * .008);
        pointer.x = x;
        pointer.y = y;
    }, { signal });

    canvas.addEventListener('lostpointercapture', () => { pointer = undefined; }, { signal });
    canvas.addEventListener('webglcontextlost', showFallback, { once: true, signal });
    reducedMotion.addEventListener('change', () => {
        scene.setReducedMotion(reducedMotion.matches);
        updateStory();
    }, { signal });
    scrollStory.addEventListener('change', updateStory, { signal });
    window.addEventListener('scroll', onScroll, { passive: true, signal });
    window.addEventListener('resize', onScroll, { signal });

    if ('IntersectionObserver' in window) {
        visibilityObserver = new IntersectionObserver(([entry]) => scene.setVisible(entry.isIntersecting));
        visibilityObserver.observe(viewport);
    }

    tools.hidden = false;
    lab.dataset.enhanced = '';
    updateStory();
}
