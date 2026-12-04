import {
    AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3,
    DirectionalLight, ExtrudeGeometry, Group, MathUtils, Mesh, MeshBasicMaterial,
    MeshStandardMaterial, OrthographicCamera, PlaneGeometry, Scene, Shape, SRGBColorSpace,
    TubeGeometry, Vector3, WebGLRenderer,
} from './vendor/three.module.min.js';

const viewHeight = 3.78;
const thighLength = 1.37;
const shinLength = 1.44;
const rings = 37;
const sides = 48;

function fabricTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const brush = canvas.getContext('2d');
    const fabric = brush.createImageData(256, 256);

    for (let y = 0; y < 256; y++) {
        for (let x = 0; x < 256; x++) {
            const offset = (y * 256 + x) * 4;
            const grain = (x * 53 + y * 29 + x * y * 19) % 17;
            const twill = (x + y * 2) % 7 < 2 ? 11 : 0;
            const seam = x === 43 || x === 202 ? 30 : 0;
            const tone = 76 + grain + twill + seam;
            fabric.data.set([tone + 3, tone - 3, tone + 10, 255], offset);
        }
    }

    brush.putImageData(fabric, 0, 0);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
}

function trouserGeometry() {
    const geometry = new BufferGeometry();
    const points = new Float32Array(rings * (sides + 1) * 3);
    const uv = [];
    const faces = [];

    for (let row = 0; row < rings; row++) {
        for (let side = 0; side <= sides; side++) {
            uv.push(side / sides, row / (rings - 1));
            if (row === 0 || side === 0) continue;
            const end = row * (sides + 1) + side;
            const start = end - sides - 1;
            faces.push(start - 1, start, end - 1, end - 1, start, end);
        }
    }

    geometry.setAttribute('position', new BufferAttribute(points, 3));
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
    geometry.setIndex(faces);
    return geometry;
}

function updateTrouser(geometry, curve, bend) {
    const positions = geometry.attributes.position;
    const center = new Vector3();
    const tangent = new Vector3();

    for (let row = 0; row < rings; row++) {
        const along = row / (rings - 1);
        curve.getPoint(along, center);
        curve.getTangent(along, tangent);
        const outerX = -tangent.y;
        const outerY = tangent.x;
        const calf = MathUtils.smoothstep(along, .61, .94);
        const width = .395 - along * .129 + calf * .018;
        const kneeFold = Math.exp(-((along - .68) ** 2) / .006);
        const folds = .014 + bend * .028 * kneeFold;
        const cuff = .012 * Math.exp(-((along - .97) ** 2) / .0004);

        for (let side = 0; side <= sides; side++) {
            const angle = side / sides * Math.PI * 2;
            const pleat = (1 + Math.cos(angle - 1.25)) * kneeFold * Math.sin(along * 118 + angle * 1.3);
            const ripple = folds * (Math.cos(angle * 5 + along * 15) + .42 * Math.sin(angle * 9 - along * 24))
                + pleat * (.004 + bend * .012);
            const rim = (width + ripple + cuff) * Math.cos(angle);
            positions.setXYZ(
                row * (sides + 1) + side,
                center.x + outerX * rim,
                center.y + outerY * rim,
                center.z + (width * .80 + ripple + cuff) * Math.sin(angle),
            );
        }
    }

    positions.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
}

function shoePiece(points, depth, bevel, material) {
    const outline = new Shape();
    outline.moveTo(...points[0]);
    for (const point of points.slice(1)) outline.lineTo(...point);
    outline.closePath();

    const geometry = new ExtrudeGeometry(outline, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, steps: 1 });
    geometry.translate(0, 0, -depth / 2);
    return new Mesh(geometry, material);
}

function createShoe() {
    const shoe = new Group();
    const rubber = new MeshStandardMaterial({ color: '#302731', roughness: .88 });
    const foam = new MeshStandardMaterial({ color: '#e1cbb1', roughness: .81 });
    const leather = new MeshStandardMaterial({ color: '#c4b8ad', roughness: .63 });
    const mesh = new MeshStandardMaterial({ color: '#666071', roughness: .88 });
    const accent = new MeshStandardMaterial({ color: '#714642', roughness: .72 });

    shoe.add(
        shoePiece([[-.31, -.222], [-.25, -.258], [.57, -.258], [.75, -.206], [.72, -.166], [-.31, -.171]], .42, .025, rubber),
        shoePiece([[-.31, -.17], [-.23, -.201], [.53, -.196], [.74, -.155], [.71, -.092], [-.31, -.082]], .44, .039, foam),
        shoePiece([[-.27, -.098], [.57, -.115], [.69, -.083], [.62, -.003], [.43, .047],
            [.20, .123], [.06, .247], [-.08, .226], [-.22, .174], [-.28, .068]], .36, .061, leather),
    );

    const panelOutline = [[-.21, -.057], [.49, -.068], [.32, -.021], [.15, .076], [-.02, .129], [-.15, .073]];
    for (const side of [-1, 1]) {
        const panel = shoePiece(panelOutline, .013, .013, mesh);
        panel.position.z = side * .222;
        shoe.add(panel);

        const stripe = shoePiece([[-.13, -.027], [.03, -.039], [.225, .036], [.157, .067], [.03, .014], [-.10, .016]], .014, .009, accent);
        stripe.position.z = side * .242;
        shoe.add(stripe);
    }

    for (let index = 0; index < 5; index++) {
        const x = .079 + index * .078;
        const y = .234 - index * .038;
        const lace = new CatmullRomCurve3([
            new Vector3(x - .025, y - .055, -.175),
            new Vector3(x, y, 0),
            new Vector3(x + .04, y - .056, .182),
        ]);
        shoe.add(new Mesh(new TubeGeometry(lace, 10, .012, 6), foam));
    }

    shoe.rotation.order = 'ZYX';
    return shoe;
}

function floorShadow() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const brush = canvas.getContext('2d');
    const gradient = brush.createRadialGradient(32, 32, 2, 32, 32, 32);
    gradient.addColorStop(0, '#170c1dbb');
    gradient.addColorStop(.38, '#1b102546');
    gradient.addColorStop(1, '#1d132700');
    brush.fillStyle = gradient;
    brush.fillRect(0, 0, 64, 64);

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    const shadow = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    return shadow;
}

function poseLeg(leg, start, distance) {
    const { phaseOffset, lane, joints, trousers, curve, shoe, shadow } = leg;
    const stride = 2.18;
    const cycle = .28 + distance / stride;
    const step = cycle + phaseOffset;
    const phase = step % 1;
    const swing = MathUtils.smoothstep(phase, .61, 1);
    const toe = .23 * (1 - MathUtils.smoothstep(phase, 0, .20))
        - .34 * MathUtils.smoothstep(phase, .41, .69) + .57 * MathUtils.smoothstep(phase, .72, 1);
    const lift = .47 * Math.sin(swing * Math.PI);
    const hipX = start + distance;
    const hipY = 2.956 + .028 * Math.cos(cycle * Math.PI * 4);
    // El desfase alterna el apoyo. Al plantar el pie, su posición horizontal permanece fija.
    const footX = start + (Math.floor(step) + swing + .025 - phaseOffset) * stride;
    const footY = .273 + lift + Math.max(.71 * -toe, .26 * toe);
    const dx = footX - hipX;
    const dy = footY - hipY;
    const separation = Math.hypot(dx, dy);
    const along = (separation ** 2 + thighLength ** 2 - shinLength ** 2) / (2 * separation);
    const bend = Math.sqrt(Math.max(0, thighLength ** 2 - along ** 2));
    const kneeX = hipX + (dx * along - dy * bend) / separation;
    const kneeY = hipY + (dy * along + dx * bend) / separation;

    joints[0].set(hipX - .15, hipY + 1.38, lane * .86);
    joints[1].set(hipX, hipY, lane);
    joints[2].set(kneeX, kneeY, lane + .087);
    joints[3].set(footX, footY + .066, lane);
    updateTrouser(trousers.geometry, curve, lift);

    shoe.position.set(footX, footY, lane);
    shoe.rotation.set(0, -.10 + lane * .16, toe);
    shadow.position.set(footX + .16, -.013, lane);
    shadow.scale.set(1.48 + lift, .88 + lift, 1);
    shadow.material.opacity = .85 - lift;
}

export function createWalkScene(canvas) {
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    const camera = new OrthographicCamera(-1, 1, viewHeight / 2, -viewHeight / 2, .1, 30);
    camera.position.set(-.69, 2.5, 9);
    camera.lookAt(0, 1.58, 0);
    const scene = new Scene();
    const front = new DirectionalLight('#ffe3ca', 2.45);
    front.position.set(3.2, 4.5, 6);
    const rim = new DirectionalLight('#aa7de3', 3.0);
    rim.position.set(-4, 2.2, -3);
    scene.add(new AmbientLight('#b7a5d0', 1.22), front, rim);

    const fabric = fabricTexture();
    const shoeModel = createShoe();
    const shadowModel = floorShadow();
    const legs = [-.34, .34].map((lane, index) => {
        const trousers = new Mesh(trouserGeometry(), new MeshStandardMaterial({
            color: index === 0 ? '#bcb1c8' : '#f7ecf6', map: fabric, roughness: .92,
        }));
        const shoe = index === 0 ? shoeModel : shoeModel.clone();
        const shadow = index === 0 ? shadowModel : shadowModel.clone();
        if (index !== 0) shadow.material = shadowModel.material.clone();
        const joints = Array.from({ length: 4 }, () => new Vector3());
        const curve = new CatmullRomCurve3(joints);
        scene.add(shadow, trousers, shoe);
        return { phaseOffset: index * .5, lane, joints, trousers, curve, shoe, shadow };
    });
    let viewWidth = 1;

    return {
        resize(width, height) {
            const aspect = width / height;
            const distance = 1 + .23 * (1 - MathUtils.smoothstep(aspect, .58, 1));
            const frameHeight = viewHeight * distance;
            const centerY = 1.58 * distance;
            viewWidth = frameHeight * aspect;
            camera.left = -viewWidth / 2;
            camera.right = viewWidth / 2;
            camera.top = frameHeight / 2;
            camera.bottom = -frameHeight / 2;
            camera.position.y = centerY + .92;
            camera.lookAt(0, centerY, 0);
            camera.updateProjectionMatrix();
            renderer.setSize(width, height, false);
        },

        render(progress) {
            const distance = (viewWidth + 3.1) * progress;
            const start = -viewWidth / 2 - 1.55;
            legs.forEach((leg) => poseLeg(leg, start, distance));
            renderer.render(scene, camera);
        },

        dispose() {
            const geometries = new Set();
            const materials = new Set();
            const textures = new Set();
            scene.traverse((object) => {
                if (object.geometry) geometries.add(object.geometry);
                if (object.material) materials.add(object.material);
            });
            for (const geometry of geometries) geometry.dispose();
            for (const material of materials) {
                if (material.map) textures.add(material.map);
                material.dispose();
            }
            for (const texture of textures) texture.dispose();
            renderer.dispose();
        },
    };
}
