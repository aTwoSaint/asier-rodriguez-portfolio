'use strict';

const opening = document.querySelector('[data-opening]');

if (opening) {
    const stage = opening.querySelector('[data-opening-stage]');
    const photograph = stage.querySelector('.opening-landscape');
    const depthCanvas = stage.querySelector('[data-opening-depth]');
    const canvas = opening.querySelector('[data-opening-dust]');
    const brush = canvas.getContext('2d');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const words = [...stage.querySelectorAll('.opening-word')];
    const titleExit = .67;
    const motes = Array.from({ length: 68 }, (_, index) => ({
        x: (index * 47 % 89) / 89,
        y: (index * 37 % 97) / 97,
        depth: .22 + (index * 19 % 69) / 100,
    }));

    let glyphs = [];
    let depth = null;
    let depthLoading = false;
    let noWebGL = !('WebGL2RenderingContext' in window);
    let pointer = null;
    let lightChanged = false;
    let frame = 0;
    let lastFrame = 0;
    let progress = 0;
    let targetProgress = 0;
    let departure = 0;
    let previousFade = -1;
    let needsMeasurement = true;
    let previousProgress = -1;
    let width = 0;
    let height = 0;

    function letterTitle() {
        let beat = 0;

        for (const word of words) {
            const letters = Array.from(word.textContent);
            const spans = letters.map((character, index) => {
                const letter = document.createElement('span');
                const ink = document.createElement('span');

                letter.className = 'opening-letter';
                letter.style.setProperty('--glyph', String(index));
                letter.style.setProperty('--beat', String(beat++));
                ink.className = 'opening-ink';
                ink.textContent = character;
                letter.append(ink);
                return letter;
            });

            word.replaceChildren(...spans);
            word.dataset.lettered = '';
        }

        glyphs = [...stage.querySelectorAll('.opening-letter')];
    }

    const clamp = (value) => Math.min(1, Math.max(0, value));
    const ease = (value) => value * value * (3 - 2 * value);
    const cameraTravel = (value) => ease(clamp(value / .96));

    function drawDust(progress, travel) {
        if (!brush) return;

        brush.clearRect(0, 0, width, height);
        const arrival = ease(clamp((progress - .05) / .26));
        const departure = ease(clamp((.98 - progress) / .17));
        const visibility = arrival * departure;
        if (!visibility) return;

        brush.fillStyle = '#c9ffa3';
        for (const mote of motes) {
            const x = (mote.x + travel * mote.depth * .17) * width;
            const y = (mote.y + travel * mote.depth * .25) * height;
            const size = .5 + mote.depth * 1.65;
            brush.globalAlpha = visibility * (.14 + mote.depth * .44);
            brush.fillRect(x, y, size, size);
        }
        brush.globalAlpha = 1;
    }

    function drawLight() {
        lightChanged = false;
        if (!pointer) {
            stage.style.removeProperty('--light-x');
            stage.style.removeProperty('--light-y');
            glyphs.forEach((glyph) => glyph.style.removeProperty('--glyph-light'));
            return;
        }

        const { left, top } = stage.getBoundingClientRect();
        const radius = Math.max(130, Math.min(width * .29, height * .42));
        const intensities = glyphs.map((glyph) => {
            const bounds = glyph.getBoundingClientRect();
            const distance = Math.hypot(
                bounds.left + bounds.width / 2 - pointer.x,
                bounds.top + bounds.height / 2 - pointer.y,
            );
            return ease(clamp(1 - distance / radius));
        });

        stage.style.setProperty('--light-x', `${clamp((pointer.x - left) / width) * 100}%`);
        stage.style.setProperty('--light-y', `${clamp((pointer.y - top) / height) * 100}%`);
        glyphs.forEach((glyph, index) => glyph.style.setProperty('--glyph-light', intensities[index].toFixed(3)));
    }

    function releaseDepth() {
        delete stage.dataset.depth;
        depth?.dispose();
        depth = null;
    }

    function drawDepth(progress, travel) {
        if (depth) {
            if (progress < .99) depth.render(travel, width, height);
            return;
        }

        if (depthLoading || noWebGL || progress < .01 || progress >= .95) return;

        depthLoading = true;
        Promise.all([import('./opening-depth.js'), photograph.decode()]).then(([module]) => {
            if (motion.matches || previousProgress >= .95) return;
            depth = module.createOpeningDepth(depthCanvas, photograph);
            depth.render(cameraTravel(previousProgress), width, height);
            stage.dataset.depth = '';
        }).catch(() => {
            noWebGL = true;
            releaseDepth();
        }).finally(() => { depthLoading = false; });
    }

    function render(time) {
        frame = 0;
        if (needsMeasurement) {
            const bounds = opening.getBoundingClientRect();
            const distance = opening.offsetHeight - stage.offsetHeight;
            targetProgress = distance > 0 ? clamp(-bounds.top / distance) : 0;
            departure = clamp(1 - bounds.bottom / stage.offsetHeight);
            needsMeasurement = false;
        }

        const factor = 1 - Math.exp(-(time - (lastFrame || time - 16)) / 74);
        const settling = previousProgress !== -1 && Math.abs(progress - targetProgress) > .001;
        progress = settling ? progress + (targetProgress - progress) * factor : targetProgress;
        lastFrame = settling ? time : 0;
        const nightFade = .42 * ease(clamp((progress - .69) / .31)) + .58 * ease(departure);
        if (nightFade !== previousFade) {
            stage.style.setProperty('--night-fade', nightFade.toFixed(4));
            previousFade = nightFade;
        }
        const progressChanged = progress !== previousProgress;
        if (progressChanged) {
            const travel = cameraTravel(progress);
            stage.style.setProperty('--journey', progress.toFixed(4));
            stage.style.setProperty('--travel', travel.toFixed(4));
            stage.toggleAttribute('data-title-exited', progress >= titleExit);
            drawDust(progress, travel);
            previousProgress = progress;
            drawDepth(progress, travel);
        }

        if (lightChanged || (progressChanged && pointer && progress < titleExit)) drawLight();
        if (settling) frame = requestAnimationFrame(render);
    }

    function requestRender() {
        if (opening.hasAttribute('data-journey') && !frame) frame = requestAnimationFrame(render);
    }

    function resize() {
        width = stage.clientWidth;
        height = stage.clientHeight;
        if (brush) {
            const ratio = Math.min(window.devicePixelRatio || 1, 1.45);
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            brush.setTransform(ratio, 0, 0, ratio, 0, 0);
        }
        previousProgress = -1;
        needsMeasurement = true;
        requestRender();
    }

    function syncMotion() {
        if (motion.matches) {
            delete opening.dataset.journey;
            cancelAnimationFrame(frame);
            frame = lastFrame = 0;
            stage.style.removeProperty('--journey');
            stage.style.removeProperty('--travel');
            stage.style.removeProperty('--night-fade');
            previousFade = -1;
            stage.removeAttribute('data-title-exited');
            releaseDepth();
            pointer = null;
            drawLight();
            brush?.clearRect(0, 0, width, height);
            return;
        }

        if (!glyphs.length) letterTitle();
        opening.dataset.journey = '';
        resize();
    }

    stage.addEventListener('pointermove', (event) => {
        if (motion.matches || event.pointerType === 'touch') return;
        pointer = { x: event.clientX, y: event.clientY };
        if (previousProgress >= titleExit) return;
        lightChanged = true;
        requestRender();
    }, { passive: true });

    stage.addEventListener('pointerleave', () => {
        if (!pointer) return;
        pointer = null;
        lightChanged = true;
        requestRender();
    }, { passive: true });

    window.addEventListener('scroll', () => {
        needsMeasurement = true;
        requestRender();
    }, { passive: true });
    window.addEventListener('resize', () => {
        if (opening.hasAttribute('data-journey')) resize();
    });
    depthCanvas.addEventListener('webglcontextlost', () => {
        noWebGL = true;
        releaseDepth();
    });
    motion.addEventListener('change', syncMotion);
    syncMotion();
}
