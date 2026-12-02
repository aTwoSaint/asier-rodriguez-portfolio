import {
    CanvasTexture, CylinderGeometry, DoubleSide, Group, MathUtils, Mesh, MeshBasicMaterial,
    PerspectiveCamera, RingGeometry, Scene, ShaderMaterial, SRGBColorSpace, WebGLRenderer,
} from './vendor/three.module.min.js';

const holeRadius = .115;
const thickness = .036;

const vertexShader = `
    varying vec2 discPoint;
    varying vec3 discNormal;
    varying vec3 viewRay;

    void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        discPoint = position.xy;
        discNormal = normalize(normalMatrix * normal);
        viewRay = normalize(-eye.xyz);
        gl_Position = projectionMatrix * eye;
    }
`;

const fragmentShader = `
    uniform sampler2D label;
    uniform float printAmount;
    uniform float tint;
    varying vec2 discPoint;
    varying vec3 discNormal;
    varying vec3 viewRay;

    void main() {
        float radius = length(discPoint);
        vec2 polar = discPoint / radius;
        vec3 reflection = reflect(-normalize(viewRay), normalize(discNormal));
        vec2 light = normalize(vec2(.66 + reflection.x, .38 + reflection.y));
        float angle = dot(polar, light);
        float beam = pow(abs(angle), 15.0);
        float secondBeam = pow(abs(dot(polar, vec2(-light.y, light.x))), 25.0);
        float wavelength = radius * 2.4 + angle * .75 + reflection.x * .66 + tint;
        vec3 diffraction = .54 + .46 * cos(6.28318 * (wavelength + vec3(.07, .36, .68)));
        float footprint = fwidth(radius);
        float track = sin(radius * 830.0) * .026 * (1.0 - smoothstep(.001, .0035, footprint));
        track += sin(radius * 342.0) * .018 * (1.0 - smoothstep(.003, .008, footprint));
        float sweep = smoothstep(-.85, 1.0, angle);
        vec3 metal = vec3(.20, .19, .28) + sweep * vec3(.35, .29, .41);
        metal += vec3(track) + diffraction * (.11 + beam * .30 + secondBeam * .16);

        vec4 ink = texture2D(label, discPoint * .5 + .5);
        float printEdge = smoothstep(.16, .23, radius) * (1.0 - smoothstep(.91, .973, radius));
        vec3 lacquer = ink.rgb + beam * diffraction * .105 + secondBeam * .035;
        vec3 color = mix(metal, lacquer, ink.a * printAmount * printEdge);

        float hub = 1.0 - smoothstep(.168, .234, radius);
        color = mix(color, vec3(.13, .11, .16) + sweep * .28 + beam * .25, hub);
        float innerEdge = 1.0 - smoothstep(.117, .132, radius);
        float rim = smoothstep(.964, .996, radius);
        color = mix(color, vec3(.53, .47, .61) + sweep * .23, max(rim, innerEdge));
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
    }
`;

function createLabel() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const brush = canvas.getContext('2d');
    brush.translate(256, 256);

    const ground = brush.createLinearGradient(-175, -220, 178, 200);
    ground.addColorStop(0, '#171128');
    ground.addColorStop(.33, '#503455');
    ground.addColorStop(.62, '#21172e');
    ground.addColorStop(1, '#0f0d1b');
    brush.fillStyle = ground;
    brush.fillRect(-256, -256, 512, 512);

    const light = brush.createRadialGradient(-132, -71, 0, -89, -29, 290);
    light.addColorStop(0, '#bc728c');
    light.addColorStop(.43, '#51357395');
    light.addColorStop(1, '#16122b00');
    brush.fillStyle = light;
    brush.fillRect(-256, -256, 512, 512);

    brush.lineWidth = 1;
    for (let index = 0; index < 19; index++) {
        brush.strokeStyle = index % 4 === 0 ? '#f5cab5a8' : '#dcc1ed42';
        brush.beginPath();
        brush.ellipse(-31 + index * 3.5, -12 - index, 81 + index * 8, 24 + index * 3, -.75 + index * .027, 0, Math.PI * 2);
        brush.stroke();
    }

    brush.fillStyle = '#fff4fa';
    brush.textAlign = 'center';
    brush.font = 'bold 63px sans-serif';
    brush.fillText('aTwoSaint', 0, 100, 362);
    brush.font = '12px monospace';
    brush.fillText('I N S T R U M E N T A L S', 0, 130);

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
}

export function createSaintDiscs(canvas) {
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    const camera = new PerspectiveCamera(35, 1, .1, 30);
    camera.position.z = 8;
    const scene = new Scene();
    const label = createLabel();
    const face = new RingGeometry(holeRadius, 1, 112);
    const rims = [
        new CylinderGeometry(1, 1, thickness, 112, 1, true),
        new CylinderGeometry(holeRadius, holeRadius, thickness, 48, 1, true),
    ];
    rims.forEach((rim) => rim.rotateX(Math.PI / 2));
    const edge = new MeshBasicMaterial({ color: '#9687a7', side: DoubleSide });

    const discs = [
        { x: .244, y: .25, z: -.65, radius: .205, pitch: .36, yaw: -.71, roll: -.42, phase: 1.7, tint: .23 },
        { x: -.259, y: -.22, z: -.50, radius: .166, pitch: -.34, yaw: .82, roll: .49, phase: 3.8, tint: .61 },
        { x: -.006, y: -.012, z: .40, radius: .332, pitch: -.10, yaw: .24, roll: .21, phase: 0, tint: .08 },
    ].map((pose, index) => {
        const front = new ShaderMaterial({
            uniforms: { label: { value: label }, printAmount: { value: index === 2 ? .95 : 0 }, tint: { value: pose.tint } },
            vertexShader,
            fragmentShader,
        });
        const back = front.clone();
        back.uniforms.label.value = label;
        back.uniforms.printAmount.value = 0;
        const frontFace = new Mesh(face, front);
        frontFace.position.z = thickness / 2;
        const backFace = new Mesh(face, back);
        backFace.rotation.y = Math.PI;
        backFace.position.z = -thickness / 2;
        const mesh = new Group();
        mesh.add(frontFace, backFace, ...rims.map((rim) => new Mesh(rim, edge)));
        scene.add(mesh);
        return { ...pose, mesh, front, back };
    });

    let viewWidth = 1;
    let viewHeight = 1;

    return {
        resize(width, height) {
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            renderer.setSize(width, height, false);
            viewHeight = 2 * camera.position.z * Math.tan(MathUtils.degToRad(camera.fov) / 2);
            viewWidth = viewHeight * camera.aspect;
        },
        render(progress, time, pointerX, pointerY) {
            const spread = MathUtils.smoothstep(progress, 0, .66);
            const swing = (progress - .5) * 2;
            const size = Math.min(viewWidth, viewHeight);
            for (const disc of discs) {
                const wave = time * .85 + disc.phase;
                disc.mesh.scale.setScalar(size * disc.radius);
                disc.mesh.position.set(
                    viewWidth * disc.x * (.72 + spread * .28) + size * (.055 * pointerX + .019 * Math.cos(wave * .9)),
                    viewHeight * (disc.y - .15 + spread * .15) + size * (.043 * Math.sin(wave) + .038 * pointerY),
                    disc.z + size * (.055 * swing + .026 * Math.cos(wave)),
                );
                disc.mesh.rotation.set(
                    disc.pitch + .16 * Math.sin(wave * .79) - pointerY * .25,
                    disc.yaw + .47 * swing + .23 * Math.cos(wave * .67) + pointerX * .27,
                    disc.roll + .26 * swing + .12 * Math.sin(wave * .53),
                );
            }
            renderer.render(scene, camera);
        },
        dispose() {
            face.dispose();
            rims.forEach((rim) => rim.dispose());
            discs.forEach(({ front, back }) => {
                front.dispose();
                back.dispose();
            });
            label.dispose();
            edge.dispose();
            renderer.dispose();
        },
    };
}
