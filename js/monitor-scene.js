import {
    ACESFilmicToneMapping, BoxGeometry, CanvasTexture, CylinderGeometry,
    DirectionalLight, ExtrudeGeometry, Group, HemisphereLight, MathUtils, Mesh,
    MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera, PlaneGeometry,
    Scene, Shape, SRGBColorSpace, WebGLRenderer,
} from './vendor/three.module.min.js';

const poses = {
    monitor: {
        yaw: -.36, pitch: .15, zoom: 1,
        panel: [0, 0, 0], board: [0, 0, 0], memory: [0, 0, 0], rear: [0, 0, 0],
    },
    interface: {
        yaw: -.61, pitch: .16, zoom: .88, frameWidth: 5.55,
        panel: [-.82, .16, .69], board: [.24, 0, -.02], memory: [.51, -.06, -.14], rear: [.64, -.09, -.3],
    },
    api: {
        yaw: -.68, pitch: .21, zoom: .74, frameWidth: 6.72,
        panel: [-1.32, .23, .88], board: [.19, 0, .24], memory: [.78, -.1, -.14], rear: [1.18, -.26, -.63],
    },
    history: {
        yaw: -.51, pitch: .25, zoom: .74, frameWidth: 6.72,
        panel: [-1.12, .37, .32], board: [.21, .19, -.19], memory: [1.14, -.34, 1.25], rear: [.96, -.36, -.62],
    },
};

function material(color, roughness = .52, metalness = .08) {
    return new MeshStandardMaterial({ color, roughness, metalness });
}

function mesh(parent, geometry, surface, x = 0, y = 0, z = 0) {
    const part = new Mesh(geometry, surface);
    part.position.set(x, y, z);
    parent.add(part);
    return part;
}

function block(parent, surface, width, height, depth, x, y, z) {
    return mesh(parent, new BoxGeometry(width, height, depth), surface, x, y, z);
}

function shell(parent, surface, width, height, depth, radius, z) {
    const x = width / 2;
    const y = height / 2;
    const shape = new Shape();
    shape.moveTo(-x + radius, -y);
    shape.lineTo(x - radius, -y);
    shape.quadraticCurveTo(x, -y, x, -y + radius);
    shape.lineTo(x, y - radius);
    shape.quadraticCurveTo(x, y, x - radius, y);
    shape.lineTo(-x + radius, y);
    shape.quadraticCurveTo(-x, y, -x, y - radius);
    shape.lineTo(-x, -y + radius);
    shape.quadraticCurveTo(-x, -y, -x + radius, -y);

    const geometry = new ExtrudeGeometry(shape, {
        depth, steps: 1, curveSegments: 7,
        bevelThickness: .035, bevelSize: .035, bevelSegments: 3,
    });
    geometry.translate(0, 0, -depth / 2);
    return mesh(parent, geometry, surface, 0, 0, z);
}

function makeTexture(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return { context, texture };
}

function texturedPlate(parent, texture, width, height, x, y, z) {
    const surface = new MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false });
    return mesh(parent, new PlaneGeometry(width, height), surface, x, y, z);
}

function stamp(label, color, size = 44) {
    const { context, texture } = makeTexture(768, 96);
    context.fillStyle = color;
    context.font = `700 ${size}px monospace`;
    context.textBaseline = 'middle';
    context.fillText(label, 4, 48);
    texture.needsUpdate = true;
    return texture;
}

function addFasteners(parent, locations, radius, metal, slot) {
    const head = new CylinderGeometry(radius, radius, .018, 16);
    const groove = new BoxGeometry(radius * 1.28, .007, .005);
    for (const [x, y, z] of locations) {
        mesh(parent, head, metal, x, y, z).rotation.x = Math.PI / 2;
        mesh(parent, groove, slot, x, y, z + .009).rotation.z = Math.PI / 4;
    }
}

function assemble(root) {
    const panel = new Group();
    const board = new Group();
    const memory = new Group();
    const rear = new Group();
    root.add(rear, board, memory, panel);
    const graphite = material('#343d30');
    const inset = material('#17221b', .64);
    const enamel = material('#65715a', .38, .16);
    const nickel = material('#9caa91', .35, .56);
    const brass = material('#ccac55', .39, .5);
    const darkChip = material('#242c27');
    const indicator = new MeshBasicMaterial({ color: '#d4eb86', toneMapped: false });

    shell(rear, graphite, 3.56, 2.19, .38, .155, -.235);
    shell(rear, enamel, 3.32, 1.96, .075, .11, -.026);
    shell(rear, inset, 3.15, 1.79, .045, .08, .029);
    const rearPlate = texturedPlate(rear, stamp('AR / MONITOR INDUSTRIAL', '#c5ceba'), 2.05, .26, 0, .03, -.467);
    rearPlate.rotation.y = Math.PI;

    for (const x of [-1.77, 1.77]) {
        for (let row = 0; row < 8; row++) {
            block(rear, inset, .035, .09, .154, x, .72 - row * .2, -.255);
        }
    }
    for (const x of [-.4, .15, .59]) {
        block(rear, nickel, .3, .07, .17, x, -1.105, -.255);
        block(rear, inset, .225, .075, .115, x, -1.127, -.255);
    }

    block(board, material('#34604c', .45), 3.08, 1.75, .064, 0, 0, .065);
    const { context: pcb, texture: pcbMap } = makeTexture(960, 545);
    pcb.strokeStyle = '#c5b170';
    pcb.lineWidth = 2;
    for (let row = 0; row < 15; row++) {
        const y = 49 + row * 31;
        pcb.beginPath();
        pcb.moveTo(39, y);
        pcb.lineTo(135 + row * 9, y);
        pcb.lineTo(196 + row * 9, 266);
        pcb.lineTo(639 - row * 8, 266);
        pcb.lineTo(701 - row * 8, y);
        pcb.lineTo(922, y);
        pcb.stroke();
    }
    pcb.fillStyle = '#a9ccab';
    pcb.font = '700 38px monospace';
    pcb.fillText('NODE.JS / API', 38, 515);
    pcbMap.needsUpdate = true;
    texturedPlate(board, pcbMap, 3.08, 1.75, 0, 0, .108);

    const chips = [[.15, .02, .64, .64], [-.97, .38, .4, .32], [.95, .46, .34, .32], [.94, -.42, .31, .25]];
    for (const [x, y, width, height] of chips) {
        block(board, darkChip, width, height, .11, x, y, .16);
        for (let pin = 0; pin < 6; pin++) {
            const offset = (pin - 2.5) * width / 7;
            for (const side of [-1, 1]) {
                block(board, brass, .022, .081, .022, x + offset, y + side * height / 2, .116);
            }
        }
    }
    texturedPlate(board, stamp('NODE', '#caffaf', 64), .47, .065, .14, .04, .218);
    const capacitor = new CylinderGeometry(.078, .078, .115, 18);
    for (const x of [-1.19, -.96, -.73]) {
        mesh(board, capacitor, nickel, x, -.35, .162).rotation.x = Math.PI / 2;
    }
    block(board, indicator, .08, .08, .041, 1.23, -.625, .123);

    block(memory, material('#405f49'), 1.08, .54, .08, 0, 0, .09);
    block(memory, darkChip, .79, .40, .055, -.052, 0, .152);
    for (let pin = 0; pin < 9; pin++) {
        block(memory, brass, .067, .08, .016, -.435 + pin * .105, -.219, .14);
    }
    texturedPlate(memory, stamp('SQLite', '#dce9cc', 76), .78, .10, -.018, .025, .184);

    shell(panel, enamel, 3.58, 2.18, .19, .155, .197);
    shell(panel, graphite, 3.37, 1.805, .06, .105, .309);
    const glass = shell(panel, inset, 3.15, 1.51, .023, .059, .372);
    glass.position.y = .025;

    const screen = makeTexture(960, 454);
    texturedPlate(panel, screen.texture, 3.085, 1.462, 0, .025, .421);
    texturedPlate(panel, stamp('MONITOR INDUSTRIAL', '#e0e9d6', 65), 1.63, .126, -.77, 1.007, .334);
    for (let i = 0; i < 5; i++) {
        block(panel, inset, .043, .058, .019, 1.2 + i * .068, 1.002, .33);
    }
    const screws = [[-1.62, -1.01, .334], [1.62, -1.01, .334], [1.62, 1.006, .334]];
    addFasteners(panel, screws, .061, nickel, inset);
    block(panel, indicator, .077, .033, .017, 1.31, -1.003, .332);
    texturedPlate(panel, stamp('M-01', '#e0e9d6', 70), .48, .105, 1.34, -1.003, .338);

    return { parts: { panel, board, memory, rear }, screen };
}

function drawReading(screen, reading) {
    const { context: ctx, texture } = screen;
    const { temperature, state, label, note } = reading;
    const signal = state === 'normal' ? '#e5f39d' : '#ffcc9b';
    const backdrop = ctx.createLinearGradient(0, 0, 960, 454);
    backdrop.addColorStop(0, '#253c2c');
    backdrop.addColorStop(1, '#122019');
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, 960, 454);

    ctx.fillStyle = '#cbd8c6';
    ctx.font = '600 28px monospace';
    ctx.fillText('M-01  TEMPERATURA', 38, 57);
    ctx.textAlign = 'right';
    ctx.fillStyle = signal;
    ctx.fillText(label.toUpperCase(), 920, 57);
    ctx.textAlign = 'left';

    ctx.font = '700 177px monospace';
    ctx.fillText(temperature, 34, 249);
    const readingWidth = ctx.measureText(temperature).width;
    ctx.font = '600 52px monospace';
    ctx.fillText('°C', 54 + readingWidth, 245);

    ctx.fillStyle = '#cbd8c6';
    ctx.font = '600 29px monospace';
    ctx.fillText('UMBRAL 88 °C', 40, 303);
    ctx.fillStyle = '#455e47';
    ctx.fillRect(40, 331, 880, 12);
    ctx.fillStyle = signal;
    ctx.fillRect(40, 331, 880 * temperature / 100, 12);
    ctx.fillStyle = '#f2f5e9';
    ctx.fillRect(40 + 880 * .88, 326, 4, 22);
    ctx.fillStyle = '#cbd8c6';
    ctx.font = '400 25px monospace';
    ctx.fillText(note, 40, 405);

    ctx.strokeStyle = '#b7d4b445';
    ctx.lineWidth = 1;
    for (let x = 624; x <= 920; x += 37) {
        ctx.beginPath();
        ctx.moveTo(x, 120);
        ctx.lineTo(x, 257);
        ctx.stroke();
    }
    ctx.lineWidth = 4;
    ctx.strokeStyle = signal;
    const samples = state === 'normal' ? [62, 65, 58, 60, 57, 63, 61, 62] : [62, 68, 83, 94, 93, 94, 95, 94];
    ctx.beginPath();
    samples.forEach((value, i) => {
        const x = 624 + i * 42;
        const y = 243 - (value - 56) * 2.9;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.stroke();
    texture.needsUpdate = true;
}

function addLight(scene, color, intensity, x, y, z) {
    const light = new DirectionalLight(color, intensity);
    light.position.set(x, y, z);
    scene.add(light);
}

function createShadow(scene) {
    const { context, texture } = makeTexture(192, 96);
    const gradient = context.createRadialGradient(96, 48, 4, 96, 48, 46);
    gradient.addColorStop(0, '#050907ab');
    gradient.addColorStop(.62, '#05090748');
    gradient.addColorStop(1, '#05090700');
    context.save();
    context.scale(2, 1);
    context.translate(-48, 0);
    context.fillStyle = gradient;
    context.fillRect(0, 0, 192, 96);
    context.restore();
    return texturedPlate(scene, texture, 5.4, .59, 0, -1.24, -.8);
}

export function createMonitorScene(canvas, reading, reduceMotion) {
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
    renderer.setClearColor(0, 0);
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;

    const scene = new Scene();
    const camera = new OrthographicCamera(-2.25, 2.25, 1.5, -1.5, .1, 60);
    camera.position.set(0, .04, 11);
    scene.add(new HemisphereLight('#e6f3dd', '#344b3d', 2));
    addLight(scene, '#fff3d7', 3.1, -3.8, 5.5, 6);
    addLight(scene, '#bbd5a8', 2.4, 4, 1.6, -3);
    addLight(scene, '#d9ebec', 1.05, 3, -2, 4);

    const root = new Group();
    scene.add(root);
    const shadow = createShadow(scene);
    const { parts, screen } = assemble(root);
    drawReading(screen, reading);

    let pose = poses.monitor;
    const rotation = { yaw: pose.yaw, pitch: pose.pitch };
    let progress = 1;
    let alignment = 0;
    let reduced = reduceMotion;
    let visible = true;
    let frameId = 0;
    let previousTime = 0;
    root.rotation.set(rotation.pitch, rotation.yaw, -.022);

    function requestDraw() {
        if (visible && !frameId) frameId = requestAnimationFrame(draw);
    }

    function draw(time) {
        frameId = 0;
        const dt = previousTime ? Math.min((time - previousTime) / 1000, .05) : 1 / 60;
        previousTime = time;
        let settling = false;
        const toward = (current, target) => {
            if (reduced || Math.abs(current - target) < .001) return target;
            settling = true;
            return MathUtils.damp(current, target, 9, dt);
        };

        const hidden = 1 - MathUtils.smoothstep(progress, 0, 1);
        const extent = camera.right - camera.left;
        const frameWidth = pose.frameWidth ?? 4.05;
        const fittingZoom = extent * (1 - 2 * Math.abs(alignment)) / frameWidth;
        const zoom = toward(camera.zoom, Math.min(pose.zoom, fittingZoom) * (1 - .31 * hidden));
        root.position.x = toward(root.position.x, (alignment - .22 * hidden) * extent / zoom);
        root.position.y = toward(root.position.y, -1.82 * hidden);
        root.rotation.x = toward(root.rotation.x, rotation.pitch + .42 * hidden);
        root.rotation.y = toward(root.rotation.y, rotation.yaw + 2.82 * hidden);
        root.rotation.z = toward(root.rotation.z, -.022 - .58 * hidden);
        for (const [name, part] of Object.entries(parts)) {
            const [x, y, z] = pose[name];
            part.position.set(toward(part.position.x, x), toward(part.position.y, y), toward(part.position.z, z));
        }
        if (zoom !== camera.zoom) {
            camera.zoom = zoom;
            camera.updateProjectionMatrix();
        }
        shadow.scale.x = 1 / camera.zoom;
        shadow.position.x = root.position.x;
        shadow.material.opacity = 1 - hidden;

        renderer.render(scene, camera);
        if (settling) requestDraw();
        else previousTime = 0;
    }

    function resize() {
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        const aspect = width / height;
        const viewHeight = Math.max(2.8, 4.45 / aspect);
        camera.left = -viewHeight * aspect / 2;
        camera.right = viewHeight * aspect / 2;
        camera.top = viewHeight / 2;
        camera.bottom = -viewHeight / 2;
        camera.updateProjectionMatrix();
        requestDraw();
    }

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    return {
        setComposition(entry, offset) {
            const nextProgress = MathUtils.clamp(entry, 0, 1);
            if (progress === nextProgress && alignment === offset) return;
            progress = nextProgress;
            alignment = offset;
            requestDraw();
        },
        setView(view) {
            pose = poses[view];
            rotation.yaw = pose.yaw;
            rotation.pitch = pose.pitch;
            root.rotation.y = pose.yaw + MathUtils.euclideanModulo(root.rotation.y - pose.yaw + Math.PI, Math.PI * 2) - Math.PI;
            requestDraw();
        },
        rotate(horizontal, vertical) {
            rotation.yaw += horizontal;
            rotation.pitch = MathUtils.clamp(rotation.pitch + vertical, -.7, .55);
            requestDraw();
        },
        setReading(value) {
            drawReading(screen, value);
            requestDraw();
        },
        setVisible(inView) {
            visible = inView;
            if (inView) requestDraw();
            else {
                cancelAnimationFrame(frameId);
                frameId = 0;
                previousTime = 0;
            }
        },
        setReducedMotion(value) {
            reduced = value;
            requestDraw();
        },
        dispose() {
            cancelAnimationFrame(frameId);
            observer.disconnect();
            for (const { geometry, material: surface } of scene.getObjectsByProperty('isMesh', true)) {
                geometry.dispose();
                surface.map?.dispose();
                surface.dispose();
            }
            renderer.dispose();
        },
    };
}
