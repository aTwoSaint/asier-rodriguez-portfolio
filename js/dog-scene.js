import {
    AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, DirectionalLight,
    ExtrudeGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera,
    PlaneGeometry, Scene, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector3, WebGLRenderer,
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

function loft(profile, material) {
    const geometry = newSurface();
    const centers = curve(profile.map(([x, y]) => new Vector3(x, y, 0)));
    const radii = curve(profile.map(([, , height, width]) => new Vector3(height, width)));
    shapeSurface(geometry, centers, radii);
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

function createEar(material) {
    const shape = new Shape();
    shape.moveTo(-.15, .16);
    shape.bezierCurveTo(.14, .29, .215, .035, .14, -.155);
    shape.bezierCurveTo(.10, -.29, -.022, -.38, -.144, -.296);
    shape.bezierCurveTo(-.26, -.21, -.29, .04, -.15, .16);
    return new Mesh(new ExtrudeGeometry(shape, {
        depth: .045, bevelSize: .038, bevelThickness: .034, bevelSegments: 3, steps: 1,
    }), material);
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
    const coat = new MeshStandardMaterial({ color: '#17171d', roughness: .54 });
    const farCoat = new MeshStandardMaterial({ color: '#101018', roughness: .57 });
    const earCoat = new MeshStandardMaterial({ color: '#12111a', roughness: .67 });
    const noseLeather = new MeshStandardMaterial({ color: '#0d0e12', roughness: .28 });
    const iris = new MeshStandardMaterial({ color: '#754827', roughness: .36 });
    const collarLeather = new MeshStandardMaterial({ color: '#714b47', roughness: .64 });
    const brass = new MeshStandardMaterial({ color: '#b98650', roughness: .33, metalness: .45 });

    function ellipsoid(material, x, y, z, width, height, depth) {
        const mesh = new Mesh(orb, material);
        mesh.scale.set(width, height, depth);
        mesh.position.set(x, y, z);
        return mesh;
    }

    const body = loft([
        [-1.46, 1.04, .02, .02], [-1.28, 1.08, .37, .31], [-.91, 1.09, .49, .43],
        [-.53, 1.10, .535, .51], [-.06, 1.10, .57, .54], [.48, 1.15, .59, .51],
        [.86, 1.21, .53, .43], [1.12, 1.27, .42, .34], [1.29, 1.39, .25, .23],
        [1.43, 1.47, .015, .015],
    ], coat);
    const face = loft([
        [-.43, -.045, .03, .03], [-.28, .04, .32, .27], [-.09, .09, .377, .356],
        [.12, .10, .36, .347], [.27, .04, .317, .316], [.39, -.062, .248, .284],
        [.53, -.106, .187, .252], [.67, -.11, .16, .221], [.76, -.105, .083, .137],
    ], coat);
    head.add(face, ellipsoid(noseLeather, .711, -.054, 0, .117, .100, .193));
    head.position.set(1.13, 1.52, 0);

    const ears = [-1, 1].map((side) => {
        const ear = createEar(earCoat);
        ear.position.set(-.13, .059, side * .283);
        ear.rotation.x = side * -.22;
        head.add(ear);
        head.add(
            ellipsoid(noseLeather, .246, .118, side * .302, .062, .046, .024),
            ellipsoid(iris, .260, .120, side * .322, .033, .027, .014),
            ellipsoid(noseLeather, .272, .119, side * .332, .017, .017, .008),
        );
        const mouth = loft([[.32, -.218, .004, .004], [.51, -.237, .015, .01], [.697, -.204, .006, .006]], noseLeather);
        mouth.position.z = side * .178;
        head.add(mouth);
        return ear;
    });

    const collar = new Mesh(new TorusGeometry(.334, .028, 10, 48), collarLeather);
    collar.position.set(1.117, 1.297, 0);
    collar.rotation.y = Math.PI / 2;
    collar.rotation.z = .29;
    collar.scale.x = 1.22;
    const tag = ellipsoid(brass, 1.192, 1.005, .291, .061, .082, .026);

    const tail = animatedSkin([[.146, .138], [.125, .119], [.079, .079], [.007, .007]], coat);
    torso.add(body, collar, tag, tail.mesh, head);
    const legs = [
        { x: -.96, z: -.319, phase: 0, front: false },
        { x: .79, z: -.333, phase: .75, front: true },
        { x: -.96, z: .319, phase: .50, front: false },
        { x: .79, z: .333, phase: .25, front: true },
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
            const stride = 1.34;
            const beat = distance / stride;
            const liftBody = .025 * Math.sin(beat * 4 * Math.PI);
            torso.position.y = liftBody;
            head.rotation.z = .024 * Math.sin(beat * 4 * Math.PI + .54);
            ears.forEach((ear, index) => {
                ear.rotation.z = -.095 + .06 * Math.sin(beat * 4 * Math.PI + index * .85);
            });
            const wag = Math.sin(beat * 3.2);
            tail.points[0].set(-1.27, 1.266, 0);
            tail.points[1].set(-1.6, 1.235, wag * .07);
            tail.points[2].set(-1.95, 1.09, wag * .24);
            tail.points[3].set(-2.24, 1.14 + .08 * wag, wag * .37);
            tail.update();

            for (const { x, z, phase: offset, front, skin, paw } of legs) {
                const step = beat + offset;
                const phase = step % 1;
                const swing = MathUtils.smoothstep(phase, .66, 1);
                const lift = .185 * Math.sin(swing * Math.PI);
                // Durante el apoyo, la pata compensa el avance del cuerpo.
                const footX = x + (Math.floor(step) + swing + .31 - step) * stride;
                const footY = .098 + lift;
                const bend = front ? -.12 : .245;
                skin.points[0].set(x, 1.15 + liftBody, z * .57);
                skin.points[1].set(x * .68 + footX * .32 + bend, .707 + lift * .45, z);
                skin.points[2].set(footX - .09, footY + .238 + lift * .12, z);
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
    const key = new DirectionalLight('#f0d7b8', 3.05);
    key.position.set(3.2, 4.7, 5);
    const rim = new DirectionalLight('#c3a6ff', 3.5);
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
            camera.position.set(1.55, centerY + .83, 10);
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
