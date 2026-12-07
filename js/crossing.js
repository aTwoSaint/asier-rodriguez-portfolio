const crossing = document.querySelector('[data-crossing]');
const stage = crossing.querySelector('[data-crossing-stage]');
const canvas = stage.querySelector('[data-crossing-canvas]');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value) => Math.min(1, Math.max(0, value));
const smooth = (value) => value * value * (3 - 2 * value);

let scene;
let loadStarted = false;
let near = false;
let frame = 0;
let lastTime = 0;
let needsMeasurement = true;
let progress = 0;
let target = 0;
let pinPoint = 0;
let renderedProgress = -1;

function requestRender() {
    if (near && !motion.matches && !frame) frame = requestAnimationFrame(render);
}

function render(time) {
    frame = 0;
    if (needsMeasurement) {
        const height = stage.clientHeight;
        const lead = Number(getComputedStyle(crossing).getPropertyValue('--crossing-lead'));
        const runway = height * lead;
        const travel = crossing.offsetHeight - height;
        const span = travel + runway;
        pinPoint = runway / span;
        target = clamp((runway - crossing.getBoundingClientRect().top) / span);
        needsMeasurement = false;
    }

    const remaining = target - progress;
    const settling = target > 0 && target < 1 && Math.abs(remaining) > .001;
    const delta = time - (lastTime || time - 16);
    progress = settling ? progress + remaining * (1 - Math.exp(-delta / 120)) : target;
    lastTime = settling ? time : 0;

    stage.style.setProperty('--walker-x', `${(progress * 188 - 44).toFixed(2)}%`);
    const finish = smooth(clamp((progress - .77) / .23));
    stage.style.setProperty('--crossing-end', finish.toFixed(3));
    stage.style.setProperty('--crossing-title', smooth(clamp((progress - .04) / .24)).toFixed(3));
    stage.style.setProperty('--road-cover', smooth(clamp((target - pinPoint) / .18)).toFixed(3));

    if (scene && renderedProgress !== progress) {
        scene.render(progress);
        renderedProgress = progress;
        if (!stage.hasAttribute('data-renderer')) stage.dataset.renderer = 'webgl';
    }

    if (settling) requestRender();
}

function update() {
    needsMeasurement = true;
    requestRender();
}

function resize() {
    if (scene && stage.clientWidth && stage.clientHeight) {
        scene.resize(stage.clientWidth, stage.clientHeight);
        renderedProgress = -1;
    }
    update();
}

function load() {
    if (loadStarted || motion.matches || !('WebGL2RenderingContext' in window)) return;
    loadStarted = true;
    import('./dog-scene.js').then(({ createDogScene }) => {
        if (motion.matches) {
            loadStarted = false;
            return;
        }
        scene = createDogScene(canvas);
        canvas.hidden = false;
        resize();
    }).catch(() => {
        canvas.hidden = true;
    });
}

function syncMotion() {
    crossing.toggleAttribute('data-walk', !motion.matches);
    if (motion.matches) {
        cancelAnimationFrame(frame);
        frame = lastTime = 0;
        return;
    }

    if (near) load();
    resize();
}

canvas.addEventListener('webglcontextlost', () => {
    scene?.dispose();
    scene = undefined;
    canvas.hidden = true;
    delete stage.dataset.renderer;
}, { once: true });
window.addEventListener('scroll', update, { passive: true });
window.addEventListener('resize', resize, { passive: true });
motion.addEventListener('change', syncMotion);
syncMotion();

function setNear(inView) {
    near = inView;
    if (near) {
        load();
        update();
    } else {
        cancelAnimationFrame(frame);
        frame = lastTime = 0;
    }
}

if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: '220px 0px' });
    observer.observe(crossing);
} else {
    setNear(true);
}
