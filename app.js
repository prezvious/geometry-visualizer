/* ============================================================
   Geometry Visualizer — app.js
   Three.js 3D shapes, SVG 2D shapes, KaTeX formula rendering
   ============================================================ */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ===== DATA =====

const SHAPES_2D = {
    rectangle: {
        name: 'Rectangle',
        formulas: [
            { label: 'Perimeter', tex: 'P = 2l + 2w' },
            { label: 'Area', tex: 'A = l \\cdot w' },
        ],
        svg: drawRectangle,
    },
    square: {
        name: 'Square',
        formulas: [
            { label: 'Perimeter', tex: 'P = 4s' },
            { label: 'Area', tex: 'A = s^2' },
        ],
        svg: drawSquare,
    },
    triangle: {
        name: 'Triangle',
        formulas: [
            { label: 'Perimeter', tex: 'P = a + b + c' },
            { label: 'Area', tex: 'A = \\tfrac{1}{2}\\,b h' },
            { label: 'Interior Angles', tex: 'A + B + C = 180^\\circ' },
        ],
        svg: drawTriangle,
    },
    'right-triangle': {
        name: 'Right Triangle',
        formulas: [
            { label: 'Pythagorean Theorem', tex: 'a^2 + b^2 = c^2' },
            { label: 'Area', tex: 'A = \\tfrac{1}{2}\\,a b' },
        ],
        svg: drawRightTriangle,
    },
    trapezoid: {
        name: 'Trapezoid',
        formulas: [
            { label: 'Perimeter', tex: 'P = a + b + c + d' },
            { label: 'Area', tex: 'A = \\tfrac{1}{2}\\,h\\,(b_1 + b_2)' },
        ],
        svg: drawTrapezoid,
    },
    parallelogram: {
        name: 'Parallelogram',
        formulas: [
            { label: 'Perimeter', tex: 'P = 2a + 2b' },
            { label: 'Area', tex: 'A = b \\cdot h' },
        ],
        svg: drawParallelogram,
    },
    circle: {
        name: 'Circle',
        formulas: [
            { label: 'Circumference', tex: 'C = 2\\pi r = \\pi d' },
            { label: 'Area', tex: 'A = \\pi r^2' },
        ],
        svg: drawCircle,
    },
};

const SHAPES_3D = {
    cuboid: {
        name: 'Cuboid',
        formulas: [
            { label: 'Volume', tex: 'V = l \\cdot w \\cdot h' },
            { label: 'Lateral Surface Area', tex: 'S_L = 2(l + b)h' },
            { label: 'Total Surface Area', tex: 'S_T = 2(lb + bh + hl)' },
        ],
        create: createCuboid,
    },
    cube: {
        name: 'Cube',
        formulas: [
            { label: 'Volume', tex: 'V = s^3' },
            { label: 'Lateral Surface Area', tex: 'S_L = 4s^2' },
            { label: 'Total Surface Area', tex: 'S_T = 6s^2' },
        ],
        create: createCube,
    },
    cylinder: {
        name: 'Right Circular Cylinder',
        formulas: [
            { label: 'Volume', tex: 'V = \\pi r^2 h' },
            { label: 'Curved Surface Area', tex: 'S_C = 2\\pi r h' },
            { label: 'Total Surface Area', tex: 'S_T = 2\\pi r(h + r)' },
        ],
        create: createCylinder,
    },
    cone: {
        name: 'Right Circular Cone',
        formulas: [
            { label: 'Volume', tex: 'V = \\tfrac{1}{3}\\pi r^2 h' },
            { label: 'Curved Surface Area', tex: 'S_C = \\pi r l' },
            { label: 'Total Surface Area', tex: 'S_T = \\pi r(l + r)' },
        ],
        create: createCone,
    },
    'square-pyramid': {
        name: 'Square Pyramid',
        formulas: [
            { label: 'Volume', tex: 'V = \\tfrac{1}{3}\\,s^2 h' },
            { label: 'Surface Area', tex: 'S = 2sl + s^2' },
        ],
        create: createSquarePyramid,
    },
    sphere: {
        name: 'Sphere',
        formulas: [
            { label: 'Volume', tex: 'V = \\tfrac{4}{3}\\pi r^3' },
            { label: 'Surface Area', tex: 'S = 4\\pi r^2' },
        ],
        create: createSphere,
    },
    'solid-hemisphere': {
        name: 'Solid Hemisphere',
        formulas: [
            { label: 'Volume', tex: 'V = \\tfrac{2}{3}\\pi r^3' },
            { label: 'Curved Surface Area', tex: 'S_C = 2\\pi r^2' },
            { label: 'Total Surface Area', tex: 'S_T = 3\\pi r^2' },
        ],
        create: createSolidHemisphere,
    },
    'hollow-hemisphere': {
        name: 'Hollow Hemisphere',
        formulas: [
            { label: 'Volume', tex: 'V = \\tfrac{2}{3}\\pi r^3' },
            { label: 'Curved Surface Area', tex: 'S_C = 2\\pi r^2' },
            { label: 'Total Surface Area', tex: 'S_T = 2\\pi r^2' },
        ],
        create: createHollowHemisphere,
    },
};

const MISC_FORMULAS = [
    {
        icon: '🏎️',
        title: 'Distance',
        formulas: [{ tex: 'd = r \\cdot t' }],
        desc: 'rate r, time t',
    },
    {
        icon: '📊',
        title: 'Percentage',
        formulas: [{ tex: 'p = b \\cdot r' }],
        desc: 'percentage p, base b, rate r',
    },
    {
        icon: '🌡️',
        title: 'Fahrenheit → Celsius',
        formulas: [{ tex: 'C = \\tfrac{5}{9}(F - 32)' }],
        desc: '',
    },
    {
        icon: '🌡️',
        title: 'Celsius → Fahrenheit',
        formulas: [{ tex: 'F = \\tfrac{9}{5}C + 32' }],
        desc: '',
    },
    {
        icon: '💰',
        title: 'Simple Interest',
        formulas: [{ tex: 'I = P \\cdot r \\cdot t' }],
        desc: 'principal P, rate r, time t',
    },
];

// ===== PARTICLES =====
function createParticles() {
    const container = document.getElementById('particles');
    const colors = ['#a78bfa', '#06b6d4', '#f472b6', '#34d399'];
    for (let i = 0; i < 30; i++) {
        const p = document.createElement('div');
        p.className = 'particle';
        p.style.left = Math.random() * 100 + '%';
        p.style.animationDuration = 8 + Math.random() * 12 + 's';
        p.style.animationDelay = Math.random() * 10 + 's';
        p.style.width = p.style.height = (2 + Math.random() * 3) + 'px';
        p.style.background = colors[Math.floor(Math.random() * colors.length)];
        container.appendChild(p);
    }
}

// ===== THREE.JS SETUP =====
let scene, camera, renderer, controls, currentMesh;

function initThree() {
    const canvas = document.getElementById('three-canvas');
    const container = document.getElementById('canvas-3d');

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);

    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(3, 2.5, 4);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 2;
    controls.maxDistance = 10;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.5;

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambient);

    const dir1 = new THREE.DirectionalLight(0xa78bfa, 0.8);
    dir1.position.set(5, 5, 5);
    scene.add(dir1);

    const dir2 = new THREE.DirectionalLight(0x06b6d4, 0.5);
    dir2.position.set(-5, 3, -3);
    scene.add(dir2);

    const point = new THREE.PointLight(0xf472b6, 0.3, 20);
    point.position.set(0, -3, 0);
    scene.add(point);

    // Grid helper
    const grid = new THREE.GridHelper(8, 16, 0x1a1a3e, 0x1a1a3e);
    grid.position.y = -1.5;
    scene.add(grid);

    resizeRenderer();
    window.addEventListener('resize', resizeRenderer);

    animate();
}

function resizeRenderer() {
    const container = document.getElementById('canvas-3d');
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w > 0 && h > 0) {
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    }
}

function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}

// ===== MATERIAL =====
function shapeMaterial() {
    return new THREE.MeshPhysicalMaterial({
        color: 0x7c3aed,
        metalness: 0.1,
        roughness: 0.35,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        clearcoat: 0.3,
        clearcoatRoughness: 0.4,
    });
}

function wireframeMaterial() {
    return new THREE.MeshBasicMaterial({
        color: 0x06b6d4,
        wireframe: true,
        transparent: true,
        opacity: 0.2,
    });
}

function edgeMaterial() {
    return new THREE.LineBasicMaterial({ color: 0xa78bfa });
}

function setMesh(mesh) {
    if (currentMesh) scene.remove(currentMesh);
    currentMesh = mesh;
    scene.add(mesh);
}

// ===== 3D SHAPE CREATORS =====
function createCuboid() {
    const group = new THREE.Group();
    const geo = new THREE.BoxGeometry(2.4, 1.6, 1.8);
    group.add(new THREE.Mesh(geo, shapeMaterial()));
    group.add(new THREE.Mesh(geo, wireframeMaterial()));
    const edges = new THREE.EdgesGeometry(geo);
    group.add(new THREE.LineSegments(edges, edgeMaterial()));
    return group;
}

function createCube() {
    const group = new THREE.Group();
    const geo = new THREE.BoxGeometry(2, 2, 2);
    group.add(new THREE.Mesh(geo, shapeMaterial()));
    group.add(new THREE.Mesh(geo, wireframeMaterial()));
    const edges = new THREE.EdgesGeometry(geo);
    group.add(new THREE.LineSegments(edges, edgeMaterial()));
    return group;
}

function createCylinder() {
    const group = new THREE.Group();
    const geo = new THREE.CylinderGeometry(1, 1, 2.2, 48);
    group.add(new THREE.Mesh(geo, shapeMaterial()));
    group.add(new THREE.Mesh(geo, wireframeMaterial()));
    const edges = new THREE.EdgesGeometry(geo);
    group.add(new THREE.LineSegments(edges, edgeMaterial()));
    return group;
}

function createCone() {
    const group = new THREE.Group();
    const geo = new THREE.ConeGeometry(1.2, 2.4, 48);
    group.add(new THREE.Mesh(geo, shapeMaterial()));
    group.add(new THREE.Mesh(geo, wireframeMaterial()));
    const edges = new THREE.EdgesGeometry(geo);
    group.add(new THREE.LineSegments(edges, edgeMaterial()));
    return group;
}

function createSquarePyramid() {
    const group = new THREE.Group();
    const geo = new THREE.ConeGeometry(1.4, 2.2, 4);
    geo.rotateY(Math.PI / 4);
    group.add(new THREE.Mesh(geo, shapeMaterial()));
    group.add(new THREE.Mesh(geo, wireframeMaterial()));
    const edges = new THREE.EdgesGeometry(geo);
    group.add(new THREE.LineSegments(edges, edgeMaterial()));
    return group;
}

function createSphere() {
    const group = new THREE.Group();
    const geo = new THREE.SphereGeometry(1.4, 48, 32);
    group.add(new THREE.Mesh(geo, shapeMaterial()));
    group.add(new THREE.Mesh(geo, wireframeMaterial()));
    return group;
}

function createSolidHemisphere() {
    const group = new THREE.Group();
    // Top hemisphere
    const hemiGeo = new THREE.SphereGeometry(1.4, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
    group.add(new THREE.Mesh(hemiGeo, shapeMaterial()));
    group.add(new THREE.Mesh(hemiGeo, wireframeMaterial()));
    // Bottom disk
    const diskGeo = new THREE.CircleGeometry(1.4, 48);
    diskGeo.rotateX(Math.PI / 2);
    const diskMat = shapeMaterial();
    diskMat.color.set(0x5b21b6);
    group.add(new THREE.Mesh(diskGeo, diskMat));
    return group;
}

function createHollowHemisphere() {
    const group = new THREE.Group();
    // Outer hemisphere shell
    const outerGeo = new THREE.SphereGeometry(1.4, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
    const outerMat = shapeMaterial();
    outerMat.opacity = 0.5;
    group.add(new THREE.Mesh(outerGeo, outerMat));
    group.add(new THREE.Mesh(outerGeo, wireframeMaterial()));
    // Inner hemisphere (slightly smaller)
    const innerGeo = new THREE.SphereGeometry(1.1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
    const innerMat = shapeMaterial();
    innerMat.color.set(0x06b6d4);
    innerMat.opacity = 0.35;
    innerMat.side = THREE.BackSide;
    group.add(new THREE.Mesh(innerGeo, innerMat));
    // Rim ring
    const ringGeo = new THREE.RingGeometry(1.1, 1.4, 48);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = shapeMaterial();
    ringMat.color.set(0xa78bfa);
    ringMat.opacity = 0.7;
    group.add(new THREE.Mesh(ringGeo, ringMat));
    return group;
}

// ===== 2D SVG DRAWING =====
const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
}

function makeSVG() {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 300 300');
    svg.setAttribute('class', 'shape-svg');
    return svg;
}

function drawRectangle() {
    const svg = makeSVG();
    const x = 50, y = 80, w = 200, h = 130;
    svg.appendChild(svgEl('rect', { x, y, width: w, height: h, class: 'shape-line' }));
    // dimension arrows
    svg.appendChild(svgEl('line', { x1: x, y1: y - 20, x2: x + w, y2: y - 20, class: 'shape-line-alt' }));
    svg.appendChild(svgEl('line', { x1: x + w + 20, y1: y, x2: x + w + 20, y2: y + h, class: 'shape-line-alt' }));
    // labels
    svg.appendChild(svgEl('text', { x: x + w / 2, y: y - 26, 'text-anchor': 'middle', class: 'shape-label' })).textContent = 'w';
    svg.appendChild(svgEl('text', { x: x + w + 32, y: y + h / 2 + 5, 'text-anchor': 'start', class: 'shape-label' })).textContent = 'l';
    // corner dots
    [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].forEach(([cx, cy]) => {
        svg.appendChild(svgEl('circle', { cx, cy, r: 3.5, class: 'shape-dot' }));
    });
    return svg;
}

function drawSquare() {
    const svg = makeSVG();
    const x = 75, y = 75, s = 150;
    svg.appendChild(svgEl('rect', { x, y, width: s, height: s, class: 'shape-line' }));
    svg.appendChild(svgEl('text', { x: x + s / 2, y: y - 12, 'text-anchor': 'middle', class: 'shape-label' })).textContent = 's';
    svg.appendChild(svgEl('text', { x: x + s + 14, y: y + s / 2 + 5, 'text-anchor': 'start', class: 'shape-label' })).textContent = 's';
    // right-angle marker
    const m = 15;
    svg.appendChild(svgEl('polyline', {
        points: `${x + m},${y} ${x + m},${y + m} ${x},${y + m}`,
        class: 'shape-angle', fill: 'none'
    }));
    // corner dots
    [[x, y], [x + s, y], [x, y + s], [x + s, y + s]].forEach(([cx, cy]) => {
        svg.appendChild(svgEl('circle', { cx, cy, r: 3.5, class: 'shape-dot' }));
    });
    return svg;
}

function drawTriangle() {
    const svg = makeSVG();
    const pts = '150,50 60,240 240,240';
    svg.appendChild(svgEl('polygon', { points: pts, class: 'shape-line' }));
    // height
    svg.appendChild(svgEl('line', { x1: 150, y1: 50, x2: 150, y2: 240, class: 'shape-line-alt' }));
    // labels
    svg.appendChild(svgEl('text', { x: 95, y: 140, 'text-anchor': 'middle', class: 'shape-label' })).textContent = 'a';
    svg.appendChild(svgEl('text', { x: 205, y: 140, 'text-anchor': 'middle', class: 'shape-label' })).textContent = 'b';
    svg.appendChild(svgEl('text', { x: 150, y: 262, 'text-anchor': 'middle', class: 'shape-label' })).textContent = 'c';
    svg.appendChild(svgEl('text', { x: 162, y: 155, 'text-anchor': 'start', class: 'shape-label-accent' })).textContent = 'h';
    // vertex dots
    [[150, 50], [60, 240], [240, 240]].forEach(([cx, cy]) => {
        svg.appendChild(svgEl('circle', { cx, cy, r: 3.5, class: 'shape-dot' }));
    });
    return svg;
}

function drawRightTriangle() {
    const svg = makeSVG();
    const pts = '60,230 60,70 240,230';
    svg.appendChild(svgEl('polygon', { points: pts, class: 'shape-line' }));
    // right angle
    const m = 18;
    svg.appendChild(svgEl('polyline', {
        points: `${60 + m},230 ${60 + m},${230 - m} 60,${230 - m}`,
        class: 'shape-angle', fill: 'none'
    }));
    // labels
    svg.appendChild(svgEl('text', { x: 42, y: 155, 'text-anchor': 'middle', class: 'shape-label' })).textContent = 'a';
    svg.appendChild(svgEl('text', { x: 155, y: 252, 'text-anchor': 'middle', class: 'shape-label' })).textContent = 'b';
    svg.appendChild(svgEl('text', { x: 165, y: 140, 'text-anchor': 'start', class: 'shape-label' })).textContent = 'c';
    // vertex dots
    [[60, 230], [60, 70], [240, 230]].forEach(([cx, cy]) => {
        svg.appendChild(svgEl('circle', { cx, cy, r: 3.5, class: 'shape-dot' }));
    });
    return svg;
}

function drawTrapezoid() {
    const svg = makeSVG();
    const pts = '100,80 200,80 260,220 40,220';
    svg.appendChild(svgEl('polygon', { points: pts, class: 'shape-line' }));
    // height
    svg.appendChild(svgEl('line', { x1: 150, y1: 80, x2: 150, y2: 220, class: 'shape-line-alt' }));
    // labels
    svg.appendChild(svgEl('text', { x: 150, y: 68, 'text-anchor': 'middle', class: 'shape-label' })).textContent = 'b₁';
    svg.appendChild(svgEl('text', { x: 150, y: 248, 'text-anchor': 'middle', class: 'shape-label' })).textContent = 'b₂';
    svg.appendChild(svgEl('text', { x: 160, y: 155, 'text-anchor': 'start', class: 'shape-label-accent' })).textContent = 'h';
    svg.appendChild(svgEl('text', { x: 57, y: 145, 'text-anchor': 'middle', class: 'shape-label' })).textContent = 'a';
    svg.appendChild(svgEl('text', { x: 242, y: 145, 'text-anchor': 'middle', class: 'shape-label' })).textContent = 'c';
    // vertex dots
    [[100, 80], [200, 80], [260, 220], [40, 220]].forEach(([cx, cy]) => {
        svg.appendChild(svgEl('circle', { cx, cy, r: 3.5, class: 'shape-dot' }));
    });
    return svg;
}

function drawParallelogram() {
    const svg = makeSVG();
    const pts = '100,80 260,80 200,220 40,220';
    svg.appendChild(svgEl('polygon', { points: pts, class: 'shape-line' }));
    // height
    svg.appendChild(svgEl('line', { x1: 150, y1: 80, x2: 150, y2: 220, class: 'shape-line-alt' }));
    // labels
    svg.appendChild(svgEl('text', { x: 180, y: 68, 'text-anchor': 'middle', class: 'shape-label' })).textContent = 'b';
    svg.appendChild(svgEl('text', { x: 57, y: 155, 'text-anchor': 'middle', class: 'shape-label' })).textContent = 'a';
    svg.appendChild(svgEl('text', { x: 160, y: 158, 'text-anchor': 'start', class: 'shape-label-accent' })).textContent = 'h';
    // vertex dots
    [[100, 80], [260, 80], [200, 220], [40, 220]].forEach(([cx, cy]) => {
        svg.appendChild(svgEl('circle', { cx, cy, r: 3.5, class: 'shape-dot' }));
    });
    return svg;
}

function drawCircle() {
    const svg = makeSVG();
    const cx = 150, cy = 150, r = 100;
    svg.appendChild(svgEl('circle', { cx, cy, r, class: 'shape-line' }));
    // radius
    svg.appendChild(svgEl('line', { x1: cx, y1: cy, x2: cx + r, y2: cy, class: 'shape-line-alt' }));
    // center dot
    svg.appendChild(svgEl('circle', { cx, cy, r: 4, class: 'shape-dot' }));
    // label
    svg.appendChild(svgEl('text', { x: cx + r / 2, y: cy - 10, 'text-anchor': 'middle', class: 'shape-label' })).textContent = 'r';
    // diameter line faint
    svg.appendChild(svgEl('line', {
        x1: cx - r, y1: cy, x2: cx + r, y2: cy,
        stroke: 'rgba(167,139,250,0.15)', 'stroke-width': 1, 'stroke-dasharray': '4 4'
    }));
    svg.appendChild(svgEl('text', { x: cx, y: cy + r + 22, 'text-anchor': 'middle', class: 'shape-label-accent' })).textContent = 'd = 2r';
    return svg;
}

// ===== FORMULA RENDERING =====
function renderFormulas(container, formulas) {
    container.innerHTML = '';
    formulas.forEach((f, i) => {
        const card = document.createElement('div');
        card.className = 'formula-card';
        card.style.animationDelay = (i * 0.06) + 's';

        if (f.label) {
            const label = document.createElement('div');
            label.className = 'label';
            label.textContent = f.label;
            card.appendChild(label);
        }

        const texEl = document.createElement('div');
        texEl.className = 'tex';
        try {
            katex.render(f.tex, texEl, { displayMode: true, throwOnError: false });
        } catch (e) {
            texEl.textContent = f.tex;
        }
        card.appendChild(texEl);

        container.appendChild(card);
    });
}

// ===== SECTION: 2D =====
function init2D() {
    const selectorEl = document.getElementById('selector-2d');
    const canvasEl = document.getElementById('canvas-2d');
    const formulasEl = document.getElementById('formulas-2d');

    function select(key) {
        const shape = SHAPES_2D[key];
        if (!shape) return;

        // Update buttons
        selectorEl.querySelectorAll('.shape-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.shape === key);
        });

        // Draw SVG
        canvasEl.innerHTML = '';
        const svg = shape.svg();
        canvasEl.appendChild(svg);

        // Shape title label
        const title = document.createElement('div');
        title.className = 'shape-title';
        title.textContent = shape.name;
        canvasEl.appendChild(title);

        // Formulas
        renderFormulas(formulasEl, shape.formulas);
    }

    selectorEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.shape-btn');
        if (btn) select(btn.dataset.shape);
    });

    select('rectangle');
}

// ===== SECTION: 3D =====
function init3D() {
    const selectorEl = document.getElementById('selector-3d');
    const formulasEl = document.getElementById('formulas-3d');
    const container = document.getElementById('canvas-3d');

    // Add hint
    const hint = document.createElement('div');
    hint.className = 'canvas-hint';
    hint.textContent = '🖱️ Drag to rotate';
    container.appendChild(hint);

    function select(key) {
        const shape = SHAPES_3D[key];
        if (!shape) return;

        selectorEl.querySelectorAll('.shape-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.shape === key);
        });

        // Create 3D mesh
        const mesh = shape.create();
        setMesh(mesh);

        // Reset camera
        camera.position.set(3, 2.5, 4);
        controls.target.set(0, 0, 0);
        controls.update();

        // Update title
        let titleEl = container.querySelector('.shape-title');
        if (!titleEl) {
            titleEl = document.createElement('div');
            titleEl.className = 'shape-title';
            container.appendChild(titleEl);
        }
        titleEl.textContent = shape.name;

        // Formulas
        renderFormulas(formulasEl, shape.formulas);
    }

    selectorEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.shape-btn');
        if (btn) select(btn.dataset.shape);
    });

    select('cuboid');
}

// ===== SECTION: MISC =====
function initMisc() {
    const grid = document.getElementById('misc-formulas');
    grid.innerHTML = '';

    MISC_FORMULAS.forEach((item) => {
        const card = document.createElement('div');
        card.className = 'misc-card';

        const icon = document.createElement('div');
        icon.className = 'card-icon';
        icon.textContent = item.icon;
        card.appendChild(icon);

        const title = document.createElement('div');
        title.className = 'card-title';
        title.textContent = item.title;
        card.appendChild(title);

        item.formulas.forEach((f) => {
            const fDiv = document.createElement('div');
            fDiv.className = 'card-formula';
            try {
                katex.render(f.tex, fDiv, { displayMode: true, throwOnError: false });
            } catch (e) {
                fDiv.textContent = f.tex;
            }
            card.appendChild(fDiv);
        });

        if (item.desc) {
            const desc = document.createElement('div');
            desc.className = 'card-desc';
            desc.textContent = item.desc;
            card.appendChild(desc);
        }

        grid.appendChild(card);
    });
}

// ===== NAVIGATION =====
function initNav() {
    const links = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('.section');
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    links.forEach((l) => l.classList.toggle('active', l.dataset.section === entry.target.id));
                }
            });
        },
        { rootMargin: '-40% 0px -50% 0px' }
    );
    sections.forEach((s) => observer.observe(s));
}

// ===== INIT =====
function init() {
    createParticles();
    initThree();
    init2D();
    init3D();
    initMisc();
    initNav();
}

init();
