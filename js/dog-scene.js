import {
    AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, DirectionalLight,
    Group, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera,
    PlaneGeometry, Scene, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderer,
} from './vendor/three.module.min.js';

const sides = 28;
const rings = 26;

function newSurface() {
    const geometry = new BufferGeometry();
    const faces = [];

    for (let row = 0; row < rings - 1; row++) {
        for (let side = 0; side < sides; side++) {
            const start = row * sides + side;
            const next = row * sides + (side + 1) % sides;
            faces.push(start, next, start + sides, next, next + sides, start + sides);
        }
    }

    geometry.setAttribute('position', new BufferAttribute(new Float32Array(rings * sides * 3), 3));
    geometry.setIndex(faces);
    return geometry;
}

function shapeSurface(geometry, centers, radii) {
    const vertex = geometry.attributes.position;
    const center = new Vector3();
    const dimensions = new Vector3();
    const tangent = new Vector3();
    const across = new Vector3();
    const up = new Vector3();

    for (let row = 0; row < rings; row++) {
        const t = row / (rings - 1);
        centers.getPoint(t, center);
        centers.getTangent(t, tangent);
        radii.getPoint(t, dimensions);
        across.set(0, 0, 1).cross(tangent).normalize();
        up.crossVectors(tangent, across);
        for (let side = 0; side < sides; side++) {
            const angle = side / sides * Math.PI * 2;
            const a = Math.cos(angle) * Math.max(.002, dimensions.x);
            const b = Math.sin(angle) * Math.max(.002, dimensions.y);
            vertex.setXYZ(row * sides + side,
                center.x + across.x * a + up.x * b,
                center.y + across.y * a + up.y * b,
                center.z + across.z * a + up.z * b);
        }
    }

    vertex.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
}

function curve(points) {
    return new CatmullRomCurve3(points, false, 'catmullrom', .45);
}

function loft(profile, material, roundness = 1) {
    const geometry = newSurface();
    const outline = curve(profile.map(([x, lower, upper]) => new Vector3(x, lower, upper)));
    const widths = curve(profile.map(([, , , width]) => new Vector3(width, 0, 0)));
    const coordinates = geometry.attributes.position;
    for (let row = 0; row < rings; row++) {
        const t = row / (rings - 1);
        const { x, y: lower, z: upper } = outline.getPoint(t);
        const width = Math.max(.002, widths.getPoint(t).x);
        for (let side = 0; side < sides; side++) {
            const angle = side / sides * Math.PI * 2;
            const height = Math.cos(angle);
            const cross = Math.sin(angle);
            coordinates.setXYZ(row * sides + side, x,
                (lower + upper) / 2 + (upper - lower) / 2 * Math.sign(height) * Math.abs(height) ** roundness,
                width * Math.sign(cross) * Math.abs(cross) ** roundness);
        }
    }
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return new Mesh(geometry, material);
}

function animatedSkin(widths, material) {
    const geometry = newSurface();
    const points = Array.from({ length: widths.length }, () => new Vector3());
    const centers = curve(points);
    const radii = curve(widths.map(([x, y]) => new Vector3(x, y)));

    return {
        mesh: new Mesh(geometry, material),
        points,
        update() { shapeSurface(geometry, centers, radii); },
    };
}

function createEar(material, side) {
    const ear = animatedSkin([[.026, .016], [.153, .046], [.145, .043], [.096, .027], [.005, .006]], material);
    ear.points[0].set(-.045, .045, 0);
    ear.points[1].set(-.095, -.077, side * .058);
    ear.points[2].set(-.097, -.237, side * .098);
    ear.points[3].set(-.026, -.363, side * .112);
    ear.points[4].set(.047, -.417, side * .085);
    ear.update();
    return ear.mesh;
}

function createShadow() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const brush = canvas.getContext('2d');
    const ink = brush.createRadialGradient(32, 32, 1, 32, 32, 32);
    ink.addColorStop(0, '#09070bd9');
    ink.addColorStop(.45, '#100b1870');
    ink.addColorStop(1, '#100b1800');
    brush.fillStyle = ink;
    brush.fillRect(0, 0, 64, 64);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    const shadow = new Mesh(new PlaneGeometry(4.65, 1.48), new MeshBasicMaterial({
        map, transparent: true, depthWrite: false,
    }));
    shadow.rotation.x = -Math.PI / 2;
    return shadow;
}

function createDog() {
    const root = new Group();
    const torso = new Group();
    const head = new Group();
    const orb = new SphereGeometry(1, 28, 20);
    const coat = new MeshStandardMaterial({ color: '#18191d', roughness: .74 });
    const farCoat = new MeshStandardMaterial({ color: '#131417', roughness: .76 });
    const earCoat = new MeshStandardMaterial({ color: '#141518', roughness: .79 });
    const noseLeather = new MeshStandardMaterial({ color: '#101113', roughness: .37 });
    const nostril = new MeshStandardMaterial({ color: '#07080b', roughness: .8 });
    const iris = new MeshStandardMaterial({ color: '#69492e', roughness: .44 });

    function ellipsoid(material, x, y, z, width, height, depth) {
        const mesh = new Mesh(orb, material);
        mesh.scale.set(width, height, depth);
        mesh.position.set(x, y, z);
        return mesh;
    }

    const body = loft([
        [-1.44, 1.12, 1.14, .018], [-1.33, .90, 1.56, .28], [-1.13, .73, 1.66, .40],
        [-.80, .78, 1.69, .449], [-.40, .689, 1.69, .498], [.05, .622, 1.71, .52],
        [.48, .592, 1.76, .49], [.75, .637, 1.794, .428], [.94, .76, 1.845, .367],
        [1.13, 1.035, 1.95, .309], [1.26, 1.32, 1.985, .267], [1.41, 1.56, 1.84, .105],
        [1.46, 1.68, 1.71, .009],
    ], coat);
    const face = loft([
        [-.38, -.083, -.069, .015], [-.275, -.255, .145, .251],
        [-.124, -.277, .263, .355], [.06, -.275, .262, .354], [.231, -.24, .228, .318],
        [.325, -.222, .108, .274], [.401, -.247, .025, .248],
        [.537, -.242, .011, .227], [.663, -.207, .017, .195], [.71, -.161, -.019, .13],
    ], coat, .77);
    const snout = loft([
        [.58, -.126, -.027, .11], [.648, -.158, .012, .192],
        [.721, -.152, -.004, .173], [.755, -.122, -.035, .119], [.763, -.075, -.068, .013],
    ], noseLeather, .75);
    head.add(face, snout);
    head.position.set(1.12, 1.84, 0);

    const ears = [-1, 1].map((side) => {
        const ear = createEar(earCoat, side);
        ear.position.set(-.081, .134, side * .297);
        ear.rotation.x = side * -.08;
        head.add(ear);
        head.add(
            ellipsoid(nostril, .725, -.065, side * .131, .028, .023, .013),
            ellipsoid(nostril, .243, .071, side * .29, .064, .032, .027),
            ellipsoid(iris, .256, .072, side * .308, .03, .021, .014),
            ellipsoid(nostril, .270, .073, side * .317, .016, .017, .008),
        );
        const mouth = animatedSkin([[.003, .003], [.010, .008], [.006, .006], [.003, .003]], nostril);
        mouth.points[0].set(.312, -.196, side * .190);
        mouth.points[1].set(.441, -.187, side * .216);
        mouth.points[2].set(.571, -.180, side * .195);
        mouth.points[3].set(.679, -.156, side * .156);
        mouth.update();
        head.add(mouth.mesh);
        return ear;
    });

    const tail = animatedSkin([[.149, .142], [.131, .123], [.078, .080], [.018, .017]], coat);
    torso.add(body, tail.mesh, head);
    const legs = [
        { x: -.96, z: -.319, phase: 0, front: false },
        { x: .67, z: -.333, phase: .75, front: true },
        { x: -.96, z: .319, phase: .50, front: false },
        { x: .67, z: .333, phase: .25, front: true },
    ].map((leg) => {
        const material = leg.z < 0 ? farCoat : coat;
        const skin = animatedSkin(leg.front
            ? [[.205, .176], [.153, .124], [.088, .081], [.091, .094]]
            : [[.251, .197], [.179, .145], [.082, .082], [.089, .092]], material);
        const paw = ellipsoid(material, 0, 0, 0, .173, .094, .123);
        root.add(skin.mesh, paw);
        return { ...leg, skin, paw };
    });
    root.add(torso);

    return {
        root,
        pose(distance) {
            const stride = 1.52;
            const beat = distance / stride;
            const liftBody = .025 * Math.sin(beat * 4 * Math.PI);
            torso.position.y = liftBody;
            head.rotation.z = .019 * Math.sin(beat * 4 * Math.PI + .54);
            ears.forEach((ear, index) => {
                ear.rotation.z = -.17 + .045 * Math.sin(beat * 4 * Math.PI + index * .85);
            });
            const wag = Math.sin(beat * 3.2);
            tail.points[0].set(-1.233, 1.425, 0);
            tail.points[1].set(-1.62, 1.395, wag * .092);
            tail.points[2].set(-1.97, 1.35, wag * .218);
            tail.points[3].set(-2.28, 1.36 + .05 * wag, wag * .325);
            tail.update();

            for (const { x, z, phase: offset, front, skin, paw } of legs) {
                const step = beat + offset;
                const phase = step % 1;
                const swing = MathUtils.smoothstep(phase, .66, 1);
                const lift = .185 * Math.sin(swing * Math.PI);
                // Durante el apoyo, la pata compensa el avance del cuerpo.
                const footX = x + (Math.floor(step) + swing + .31 - step) * stride;
                const footY = .098 + lift;
                const bend = front ? -.08 : .225;
                skin.points[0].set(x, 1.24 + liftBody, z * .57);
                skin.points[1].set(x * .72 + footX * .28 + bend, (front ? .688 : .785) + lift * .45, z);
                skin.points[2].set(footX - (front ? .045 : .155), footY + .265 + lift * .12, z);
                skin.points[3].set(footX - .048, footY + .025, z);
                skin.update();
                paw.position.set(footX + .029, footY, z);
                paw.rotation.z = -.24 * Math.sin(swing * Math.PI * 2);
            }
        },
    };
}

export function createDogScene(canvas) {
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 35);
    const scene = new Scene();
    const dog = createDog();
    const shadow = createShadow();
    const key = new DirectionalLight('#f5e5d7', 3.25);
    key.position.set(3.2, 4.7, 5);
    const rim = new DirectionalLight('#ccc1e6', 3.1);
    rim.position.set(-3.3, 3.8, -4.1);
    scene.add(dog.root, shadow, key, rim, new AmbientLight('#b7c8e4', 1.26));

    let viewWidth = 1;

    return {
        resize(width, height) {
            const aspect = width / height;
            viewWidth = Math.max(4.85, 3.84 * aspect);
            const frameHeight = viewWidth / aspect;
            const centerY = frameHeight * .356;
            camera.left = -viewWidth / 2;
            camera.right = viewWidth / 2;
            camera.top = frameHeight / 2;
            camera.bottom = -frameHeight / 2;
            camera.position.set(2.4, centerY + 1.0, 10);
            camera.lookAt(0, centerY, 0);
            camera.updateProjectionMatrix();
            renderer.setSize(width, height, false);
        },

        render(progress) {
            const distance = (viewWidth + 4.95) * progress;
            const x = -(viewWidth / 2 + 2.475) + distance;
            dog.pose(distance);
            dog.root.position.x = x;
            shadow.position.set(x - .11, -.009, 0);
            renderer.render(scene, camera);
        },

        dispose() {
            const geometries = new Set();
            const materials = new Set();
            scene.traverse((object) => {
                if (object.geometry) geometries.add(object.geometry);
                if (object.material) materials.add(object.material);
            });
            for (const geometry of geometries) geometry.dispose();
            for (const material of materials) {
                material.map?.dispose();
                material.dispose();
            }
            renderer.dispose();
        },
    };
}
