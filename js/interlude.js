'use strict';

const interlude = document.querySelector('[data-interlude]');
const testLab = document.querySelector('[data-lab]');

if (interlude && testLab) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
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
        const bounds = interlude.getBoundingClientRect();
        targetArrival = Math.min(2.5, Math.max(0, (height - bounds.top) / height));
        targetPassage = clamp((height - testLab.getBoundingClientRect().top) / height);
        interlude.toggleAttribute('data-stars-visible', bounds.top < height && bounds.bottom > 0);
        needsMeasurement = false;
    }

    function paint() {
        const titleOut = smooth(1.66, 2.45, arrival);

        interlude.style.setProperty('--title-in', smooth(.19, .80, arrival).toFixed(3));
        interlude.style.setProperty('--title-approach', smooth(.26, .98, arrival).toFixed(3));
        interlude.style.setProperty('--word-in', smooth(.31, .92, arrival).toFixed(3));
        interlude.style.setProperty('--stars-in', smooth(.02, .44, arrival).toFixed(3));
        interlude.style.setProperty('--distance', smooth(0, 2.5, arrival).toFixed(3));
        interlude.style.setProperty('--title-out', titleOut.toFixed(3));
        interlude.style.setProperty('--sky-out', smooth(.29, .92, passage).toFixed(3));
        testLab.style.setProperty('--scene-light', smooth(.04, .72, passage).toFixed(3));
        testLab.style.setProperty('--controls-in', smooth(.41, .78, passage).toFixed(3));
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
        for (const element of [interlude, testLab]) element.toggleAttribute('data-handoff', enabled);
        cancelAnimationFrame(frame);
        frame = lastFrame = 0;
        if (!enabled) {
            interlude.removeAttribute('data-stars-visible');
            for (const property of ['--stars-in', '--distance', '--sky-out']) interlude.style.removeProperty(property);
            testLab.style.removeProperty('--scene-light');
            return;
        }

        measure();
        arrival = targetArrival;
        passage = targetPassage;
        paint();
    }

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    reducedMotion.addEventListener('change', syncMotion);
    syncMotion();
}
