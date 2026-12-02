'use strict';

const interlude = document.querySelector('[data-interlude]');
const testLab = document.querySelector('[data-lab]');
const siteHeader = document.querySelector('.site-header-home');

if (interlude && testLab && siteHeader) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const link = interlude.querySelector('a');
    const clamp = (value) => Math.min(1, Math.max(0, value));
    const smooth = (start, end, value) => {
        const t = clamp((value - start) / (end - start));
        return t * t * (3 - 2 * t);
    };

    let frame = 0;
    let lastFrame = 0;
    let needsMeasurement = false;
    let arrival = 0;
    let passage = 0;
    let targetArrival = 0;
    let targetPassage = 0;

    function measure() {
        const height = window.innerHeight;
        targetArrival = Math.max(0, Math.min(2.4, (height - interlude.getBoundingClientRect().top) / height));
        targetPassage = Math.max(0, Math.min(1.16, (height - testLab.getBoundingClientRect().top) / height));
        needsMeasurement = false;
    }

    function paint() {
        const veil = smooth(.56, 1.13, passage);
        const controls = smooth(.56, .99, passage);
        const linkOut = smooth(.10, .45, passage);

        interlude.style.setProperty('--title-in', smooth(.11, .83, arrival).toFixed(3));
        interlude.style.setProperty('--word-in', smooth(.24, .97, arrival).toFixed(3));
        interlude.style.setProperty('--stars-in', smooth(.02, .62, arrival).toFixed(3));
        interlude.style.setProperty('--distance', (smooth(0, .85, arrival) * .28 + smooth(.06, 1.13, passage) * .72).toFixed(3));
        interlude.style.setProperty('--title-back', smooth(.13, 1.04, passage).toFixed(3));
        interlude.style.setProperty('--link-out', linkOut.toFixed(3));
        // Retira el enlace cuando el monitor ya lo cubre y conserva su foco si está activo.
        link.inert = targetPassage >= .49 && document.activeElement !== link;

        for (const element of [testLab, siteHeader]) {
            element.style.setProperty('--veil', veil.toFixed(3));
            element.style.setProperty('--controls-in', controls.toFixed(3));
        }
        testLab.style.setProperty('--ground', smooth(.97, 1.13, passage).toFixed(3));
    }

    function tick(time) {
        frame = 0;
        if (needsMeasurement) measure();
        if (arrival === targetArrival && passage === targetPassage) return;

        const factor = 1 - Math.exp(-(time - (lastFrame || time - 16)) / 86);
        lastFrame = time;
        arrival += (targetArrival - arrival) * factor;
        passage += (targetPassage - passage) * factor;
        const settling = Math.abs(targetArrival - arrival) + Math.abs(targetPassage - passage) > .001;

        if (!settling) {
            arrival = targetArrival;
            passage = targetPassage;
            lastFrame = 0;
        }
        paint();
        if (settling) frame = requestAnimationFrame(tick);
    }

    function update() {
        if (reducedMotion.matches) return;
        needsMeasurement = true;
        if (!frame) frame = requestAnimationFrame(tick);
    }

    function syncMotion() {
        const enabled = !reducedMotion.matches;
        for (const element of [interlude, testLab, siteHeader]) element.toggleAttribute('data-handoff', enabled);
        cancelAnimationFrame(frame);
        frame = lastFrame = 0;
        if (!enabled) {
            link.inert = false;
            return;
        }

        measure();
        arrival = targetArrival;
        passage = targetPassage;
        paint();
    }

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    link.addEventListener('blur', () => { link.inert = targetPassage >= .49 && !reducedMotion.matches; });
    reducedMotion.addEventListener('change', syncMotion);
    syncMotion();
}
