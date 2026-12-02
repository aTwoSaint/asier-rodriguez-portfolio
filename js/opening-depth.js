import {
    MathUtils, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene,
    SRGBColorSpace, Texture, WebGLRenderer,
} from './vendor/three.module.min.js';

const fieldOfView = 46;
const lens = Math.tan(MathUtils.degToRad(fieldOfView / 2));

function projectPhotograph(aspect) {
    const geometry = new PlaneGeometry(2, 2, 88, 64);
    const positions = geometry.attributes.position;

    // Reconstruye cada punto sobre el rayo de la cámara original.
    // El suelo se acerca hacia el borde inferior y el cielo permanece al fondo.
    for (let index = 0; index < positions.count; index++) {
        const x = positions.getX(index);
        const y = positions.getY(index);
        const row = (1 - y) / 2;
        const terrain = MathUtils.smoothstep(row, .42, .98);
        const depth = 1 / MathUtils.lerp(1 / 19, 1 / 3.65, terrain);
        positions.setXYZ(index, x * depth * lens * aspect, y * depth * lens, -depth);
    }

    return geometry;
}

export function createOpeningDepth(canvas, image) {
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    const camera = new PerspectiveCamera(fieldOfView, 1, .1, 60);
    const scene = new Scene();
    const aspect = image.naturalWidth / image.naturalHeight;
    const texture = new Texture(image);
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;

    const geometry = projectPhotograph(aspect);
    const material = new MeshBasicMaterial({ map: texture, toneMapped: false });
    scene.add(new Mesh(geometry, material));

    let renderedWidth = 0;
    let renderedHeight = 0;

    return {
        render(progress, width, height) {
            if (!width || !height) return;
            if (width !== renderedWidth || height !== renderedHeight) {
                renderedWidth = width;
                renderedHeight = height;
                renderer.setSize(width, height, false);
                camera.aspect = width / height;
                camera.zoom = Math.max(1, camera.aspect / aspect) * 1.075;
                camera.updateProjectionMatrix();
            }

            const travel = MathUtils.smoothstep(progress, 0, .9);
            camera.position.set(.13 * travel, -.115 * travel, -1.02 * travel);
            camera.rotation.y = MathUtils.degToRad(1.6) * travel;
            renderer.render(scene, camera);
        },
        dispose() {
            geometry.dispose();
            material.dispose();
            texture.dispose();
            renderer.dispose();
        },
    };
}
