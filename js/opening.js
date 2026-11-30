'use strict';

const opening = document.querySelector('[data-opening]');

if (opening) {
    const stage = opening.querySelector('[data-opening-stage]');
    const canvas = opening.querySelector('[data-opening-dust]');
    const brush = canvas.getContext('2d');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const colors = ['#d7c1ff', '#a5baff', '#b8efd9'];
    const stars = Array.from({ length: 87 }, (_, index) => {
        const angle = index * 2.399963;
        return {
            x: Math.cos(angle),
            y: Math.sin(angle),
            orbit: .075 + (index * 29 % 83) / 100,
            depth: .24 + (index * 19 % 69) / 100,
            color: colors[index % colors.length],
        };
    });

    let frame = 0;
    let previousProgress = -1;
    let width = 0;
    let height = 0;

    function letterTitle() {
        for (const word of stage.querySelectorAll('.opening-word')) {
            if (word.hasAttribute('data-lettered')) continue;

            const letters = Array.from(word.textContent);
            const spans = letters.map((character, index) => {
                const letter = document.createElement('span');
                const ink = document.createElement('span');
                const side = (index / (letters.length - 1)) * 2 - 1;

                letter.className = 'opening-letter';
                letter.style.setProperty('--glyph', String(index));
                letter.style.setProperty('--side', String(side));
                letter.style.setProperty('--rise', String(index % 3 - 1));
                ink.className = 'opening-ink';
                ink.textContent = character;
                letter.append(ink);
                return letter;
            });

            word.replaceChildren(...spans);
            word.dataset.lettered = '';
        }
    }

    const clamp = (value) => Math.min(1, Math.max(0, value));
    const ease = (value) => value * value * (3 - 2 * value);

    function drawDust(progress) {
        if (!brush) return;

        brush.clearRect(0, 0, width, height);
        const arrival = ease(clamp((progress - .1) / .36));
        const departure = ease(clamp((.96 - progress) / .16));
        const visibility = arrival * departure;
        if (!visibility) return;

        const centerX = width * .51;
        const centerY = height * .52;
        const radius = Math.hypot(width, height) * .57;
        for (const star of stars) {
            const distance = radius * star.orbit * (.58 + progress * (1.2 + star.depth));
            const x = centerX + star.x * distance;
            const y = centerY + star.y * distance;
            if (x < 0 || y < 0 || x > width || y > height) continue;

            const tail = 1 + (4 + star.depth * 16) * arrival * progress;
            brush.lineWidth = .55 + star.depth * 1.1;
            brush.strokeStyle = star.color;
            brush.globalAlpha = visibility * (.18 + star.depth * .62);
            brush.beginPath();
            brush.moveTo(x - star.x * tail, y - star.y * tail);
            brush.lineTo(x, y);
            brush.stroke();
        }
        brush.globalAlpha = 1;
    }

    function render() {
        frame = 0;
        const distance = opening.offsetHeight - stage.offsetHeight;
        const progress = distance > 0 ? clamp(-opening.getBoundingClientRect().top / distance) : 0;
        if (progress === previousProgress) return;

        stage.style.setProperty('--journey', progress.toFixed(4));
        drawDust(progress);
        previousProgress = progress;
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
        requestRender();
    }

    function syncMotion() {
        if (motion.matches) {
            delete opening.dataset.journey;
            cancelAnimationFrame(frame);
            frame = 0;
            stage.style.removeProperty('--journey');
            brush?.clearRect(0, 0, width, height);
            return;
        }

        letterTitle();
        opening.dataset.journey = '';
        resize();
        cancelAnimationFrame(frame);
        render();
    }

    window.addEventListener('scroll', requestRender, { passive: true });
    window.addEventListener('resize', () => {
        if (opening.hasAttribute('data-journey')) resize();
    });
    motion.addEventListener('change', syncMotion);
    syncMotion();
}
