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
    let timeoutId;
    let startedAt;

    function setTemperature(value) {
        temperature.textContent = value;
        reading.value = value;
        reading.textContent = `${value} de 100`;
    }

    // La demo solo anuncia los cambios de estado, sin leer cada segundo.
    function updateCountdown() {
        const remaining = alertDelay - (performance.now() - startedAt);

        if (remaining <= 0) {
            monitor.dataset.state = 'alert';
            state.textContent = 'Alerta crítica';
            note.textContent = '5 s por encima del umbral';
            announcement.textContent = 'Alerta crítica. La temperatura lleva cinco segundos por encima de 88 grados.';
            return;
        }

        note.textContent = `Alerta crítica en ${Math.ceil(remaining / 1000)} s`;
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

    trigger.hidden = false;
}
