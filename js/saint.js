const saint = document.querySelector('[data-saint]');
const art = saint.querySelector('[data-saint-art]');
const canvas = art.querySelector('[data-saint-canvas]');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value) => Math.min(1, Math.max(0, value));

let scene;
let loadStarted = false;
let visible = false;
let frame = 0;
let lastTime = 0;
let elapsed = 0;
let progress = .56;
let targetProgress = .56;
let targetX = 0;
let targetY = 0;
let pointerX = 0;
let pointerY = 0;
let dirty = true;

function requestRender() {
    if (visible && !frame) frame = requestAnimationFrame(render);
}

function render(time) {
    frame = 0;
    const still = motion.matches;
    if (dirty) {
        const height = window.innerHeight;
        const { top, bottom, height: length } = saint.getBoundingClientRect();
        targetProgress = still ? .56 : clamp((height * .92 - top) / Math.max(height, length - height * .28));
        const exit = still ? 0 : clamp(1 - bottom / (height * .81));
        saint.style.setProperty('--saint-exit', (exit * exit * (3 - 2 * exit)).toFixed(3));
        dirty = false;
    }

    const delta = lastTime ? Math.min((time - lastTime) / 1000, .05) : 1 / 60;
    const ease = still ? 1 : 1 - Math.exp(-10 * delta);
    lastTime = time;
    progress += (targetProgress - progress) * ease;
    pointerX += (targetX - pointerX) * ease;
    pointerY += (targetY - pointerY) * ease;
    if (!still) elapsed += delta;

    const arrival = clamp(progress * 3.3);
    saint.style.setProperty('--arrival', (arrival * arrival * (3 - 2 * arrival)).toFixed(3));
    saint.style.setProperty('--orbit', progress.toFixed(3));

    if (scene) {
        scene.render(progress, still ? 0 : elapsed, pointerX, pointerY);
        if (!art.hasAttribute('data-renderer')) art.dataset.renderer = 'webgl';
    }

    if (!still && (scene || Math.abs(targetProgress - progress) > .001)) requestRender();
    else lastTime = 0;
}

function updateLayout() {
    dirty = true;
    requestRender();
}

function resize() {
    if (scene && art.clientWidth && art.clientHeight) scene.resize(art.clientWidth, art.clientHeight);
    updateLayout();
}

function load() {
    if (loadStarted || !('WebGL2RenderingContext' in window)) return;
    loadStarted = true;
    import('./saint-discs.js').then(({ createSaintDiscs }) => {
        scene = createSaintDiscs(canvas);
        canvas.hidden = false;
        resize();
    }).catch(() => {
        canvas.hidden = true;
    });
}

function syncMotion() {
    saint.toggleAttribute('data-orbit', !motion.matches);
    if (motion.matches) targetX = targetY = 0;
    updateLayout();
}

art.addEventListener('pointermove', (event) => {
    if (motion.matches || event.pointerType === 'touch') return;
    const bounds = art.getBoundingClientRect();
    targetX = clamp((event.clientX - bounds.left) / bounds.width) * 2 - 1;
    targetY = 1 - clamp((event.clientY - bounds.top) / bounds.height) * 2;
}, { passive: true });

art.addEventListener('pointerleave', () => { targetX = targetY = 0; }, { passive: true });
canvas.addEventListener('webglcontextlost', () => {
    scene?.dispose();
    scene = undefined;
    canvas.hidden = true;
    delete art.dataset.renderer;
}, { once: true });
window.addEventListener('scroll', updateLayout, { passive: true });
window.addEventListener('resize', resize, { passive: true });
motion.addEventListener('change', syncMotion);
syncMotion();

function setVisible(inView) {
    visible = inView;
    saint.toggleAttribute('data-orbit-visible', inView);
    if (inView) {
        load();
        updateLayout();
    } else {
        cancelAnimationFrame(frame);
        frame = lastTime = 0;
    }
}

if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(saint);
} else {
    setVisible(true);
}
