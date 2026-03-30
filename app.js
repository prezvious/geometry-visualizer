import * as THREE from 'https://esm.sh/three@0.160.0';
import { OrbitControls } from 'https://esm.sh/three@0.160.0/examples/jsm/controls/OrbitControls.js';

const STORAGE_KEY = 'pastel-geometry-studio-palettes';
const SVG_NS = 'http://www.w3.org/2000/svg';
const PASTEL_SWATCH_HUES = [12, 28, 48, 72, 104, 138, 176, 208, 244, 280, 316, 344];
const PREFERS_REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const COLOR_ROLES = {
    twoD: [
        { id: 'fill', label: 'Fill', description: 'Interior wash', defaultHue: 28, saturation: 74, lightness: 85 },
        { id: 'stroke', label: 'Outline', description: 'Primary contour', defaultHue: 210, saturation: 42, lightness: 60 },
        { id: 'accent', label: 'Measure', description: 'Dimension guides', defaultHue: 286, saturation: 58, lightness: 68 },
        { id: 'label', label: 'Labels', description: 'Text and markers', defaultHue: 24, saturation: 16, lightness: 30 },
    ],
    threeD: [
        { id: 'body', label: 'Body', description: 'Primary surface', defaultHue: 26, saturation: 58, lightness: 74 },
        { id: 'wireframe', label: 'Wireframe', description: 'Mesh overlay', defaultHue: 194, saturation: 44, lightness: 66 },
        { id: 'edges', label: 'Edges', description: 'Hard silhouette', defaultHue: 258, saturation: 42, lightness: 50 },
        { id: 'accent', label: 'Scene', description: 'Pedestal and glow', defaultHue: 334, saturation: 58, lightness: 78 },
    ],
};

const SHAPES_2D = [
    {
        id: 'rectangle',
        name: 'Rectangle',
        summary: 'Length, width, and a diagonal sit in one clean construction.',
        variables: [
            { symbolTex: 'l', meaning: 'length' },
            { symbolTex: 'w', meaning: 'width' },
        ],
        formulaGroups: [
            { title: 'Area', formulas: ['A = lw'] },
            { title: 'Perimeter', formulas: ['P = 2l + 2w'] },
            { title: 'Diagonal', formulas: ['d = \\sqrt{l^2 + w^2}'] },
        ],
        rendererType: 'svg',
        renderConfig: { kind: 'rectangle' },
        colorRoles: ['fill', 'stroke', 'accent', 'label'],
    },
    {
        id: 'square',
        name: 'Square',
        summary: 'Equal sides and a diagonal that grows by a square-root factor.',
        variables: [
            { symbolTex: 's', meaning: 'side' },
        ],
        formulaGroups: [
            { title: 'Area', formulas: ['A = s^2'] },
            { title: 'Perimeter', formulas: ['P = 4s'] },
            { title: 'Diagonal', formulas: ['d = s\\sqrt{2}'] },
        ],
        rendererType: 'svg',
        renderConfig: { kind: 'square' },
        colorRoles: ['fill', 'stroke', 'accent', 'label'],
    },
    {
        id: 'circle',
        name: 'Circle',
        summary: 'Radius and diameter share the same center-driven construction.',
        variables: [
            { symbolTex: 'r', meaning: 'radius' },
            { symbolTex: 'd', meaning: 'diameter' },
        ],
        formulaGroups: [
            { title: 'Diameter', formulas: ['d = 2r'] },
            { title: 'Radius', formulas: ['r = \\frac{d}{2}'] },
            { title: 'Area', formulas: ['A = \\pi r^2'] },
            { title: 'Circumference', formulas: ['C = 2\\pi r', 'C = \\pi d'] },
        ],
        rendererType: 'svg',
        renderConfig: { kind: 'circle' },
        colorRoles: ['fill', 'stroke', 'accent', 'label'],
    },
    {
        id: 'semicircle',
        name: 'Semicircle',
        summary: 'The half-disk keeps the diameter visible while the arc carries its own length.',
        variables: [
            { symbolTex: 'r', meaning: 'radius' },
            { symbolTex: 'd', meaning: 'diameter' },
        ],
        formulaGroups: [
            { title: 'Diameter', formulas: ['d = 2r'] },
            { title: 'Area', formulas: ['A = \\frac{1}{2}\\pi r^2'] },
            { title: 'Arc Length', formulas: ['s = \\pi r'] },
            { title: 'Perimeter', formulas: ['P = \\pi r + 2r'] },
        ],
        rendererType: 'svg',
        renderConfig: { kind: 'semicircle' },
        colorRoles: ['fill', 'stroke', 'accent', 'label'],
    },
    {
        id: 'sector-circle',
        name: 'Sector of Circle',
        summary: 'Two radii frame an angle while the arc length is visible as part of the boundary.',
        variables: [
            { symbolTex: 'r', meaning: 'radius' },
            { symbolTex: '\\theta', meaning: 'angle in radians' },
        ],
        formulaGroups: [
            { title: 'Area', formulas: ['A = \\frac{1}{2}\\theta r^2'] },
            { title: 'Arc Length', formulas: ['s = \\theta r'] },
            { title: 'Perimeter', formulas: ['P = 2r + \\theta r'] },
        ],
        rendererType: 'svg',
        renderConfig: { kind: 'sector' },
        colorRoles: ['fill', 'stroke', 'accent', 'label'],
    },
    {
        id: 'ellipse',
        name: 'Ellipse',
        summary: 'The semimajor and semiminor axes make the stretched circle readable at a glance.',
        variables: [
            { symbolTex: 'a', meaning: 'semimajor axis' },
            { symbolTex: 'b', meaning: 'semiminor axis' },
        ],
        formulaGroups: [
            { title: 'Area', formulas: ['A = \\pi ab'] },
            {
                title: 'Circumference',
                formulas: ['C \\approx \\pi \\left(3(a+b) - \\sqrt{(a+3b)(b+3a)}\\right)'],
                note: 'Ramanujan-style approximation.',
            },
        ],
        rendererType: 'svg',
        renderConfig: { kind: 'ellipse' },
        colorRoles: ['fill', 'stroke', 'accent', 'label'],
    },
    {
        id: 'annulus',
        name: 'Annulus',
        summary: 'Inner and outer radii define the ring while width and average radius stay visible.',
        variables: [
            { symbolTex: 'r', meaning: 'inner radius' },
            { symbolTex: 'R', meaning: 'outer radius' },
        ],
        formulaGroups: [
            { title: 'Average Radius', formulas: ['\\rho = \\frac{1}{2}(r+R)'] },
            { title: 'Width', formulas: ['w = R-r'] },
            { title: 'Area', formulas: ['A = \\pi (R^2 - r^2)', 'A = 2\\pi \\rho w'] },
        ],
        rendererType: 'svg',
        renderConfig: { kind: 'annulus' },
        colorRoles: ['fill', 'stroke', 'accent', 'label'],
    },
    {
        id: 'triangle',
        name: 'Triangle',
        summary: 'The base, height, and three sides cover both direct area and Heron-style area.',
        variables: [
            { symbolTex: 'a', meaning: 'side' },
            { symbolTex: 'b', meaning: 'base' },
            { symbolTex: 'c', meaning: 'side' },
            { symbolTex: 'h', meaning: 'height' },
        ],
        formulaGroups: [
            { title: 'Area', formulas: ['A = \\frac{1}{2}bh'] },
            { title: 'Perimeter', formulas: ['P = a+b+c'] },
            { title: 'Semiperimeter', formulas: ['p = \\frac{a+b+c}{2}'] },
            { title: 'Heron\'s Formula', formulas: ['A = \\sqrt{p(p-a)(p-b)(p-c)}'] },
        ],
        rendererType: 'svg',
        renderConfig: { kind: 'triangle' },
        colorRoles: ['fill', 'stroke', 'accent', 'label'],
    },
    {
        id: 'equilateral-triangle',
        name: 'Equilateral Triangle',
        summary: 'Equal sides simplify the height and area expressions into root-based forms.',
        variables: [
            { symbolTex: 's', meaning: 'side' },
        ],
        formulaGroups: [
            { title: 'Height', formulas: ['h = \\frac{\\sqrt{3}}{2}s'] },
            { title: 'Area', formulas: ['A = \\frac{\\sqrt{3}}{4}s^2'] },
            { title: 'Perimeter', formulas: ['P = 3s'] },
        ],
        rendererType: 'svg',
        renderConfig: { kind: 'equilateralTriangle' },
        colorRoles: ['fill', 'stroke', 'accent', 'label'],
    },
    {
        id: 'parallelogram',
        name: 'Parallelogram',
        summary: 'A slanted base-height frame keeps the side and base roles separate.',
        variables: [
            { symbolTex: 'b', meaning: 'base' },
            { symbolTex: 'h', meaning: 'height' },
            { symbolTex: 'a', meaning: 'side' },
        ],
        formulaGroups: [
            { title: 'Area', formulas: ['A = bh'] },
            { title: 'Perimeter', formulas: ['P = 2a + 2b'] },
        ],
        rendererType: 'svg',
        renderConfig: { kind: 'parallelogram' },
        colorRoles: ['fill', 'stroke', 'accent', 'label'],
    },
    {
        id: 'rhombus',
        name: 'Rhombus',
        summary: 'Equal sides meet crossing diagonals, so the area depends on diagonal lengths.',
        variables: [
            { symbolTex: 's', meaning: 'side' },
            { symbolTex: 'd_1', meaning: 'diagonal' },
            { symbolTex: 'd_2', meaning: 'diagonal' },
        ],
        formulaGroups: [
            { title: 'Area', formulas: ['A = \\frac{1}{2}d_1d_2'] },
            { title: 'Perimeter', formulas: ['P = 4s'] },
        ],
        rendererType: 'svg',
        renderConfig: { kind: 'rhombus' },
        colorRoles: ['fill', 'stroke', 'accent', 'label'],
    },
    {
        id: 'kite',
        name: 'Kite',
        summary: 'Two pairs of adjacent equal sides meet around diagonals that drive the area.',
        variables: [
            { symbolTex: 'a', meaning: 'adjacent equal side' },
            { symbolTex: 'b', meaning: 'adjacent equal side' },
            { symbolTex: 'd_1', meaning: 'diagonal' },
            { symbolTex: 'd_2', meaning: 'diagonal' },
        ],
        formulaGroups: [
            { title: 'Area', formulas: ['A = \\frac{1}{2}d_1d_2'] },
            { title: 'Perimeter', formulas: ['P = 2(a+b)'] },
        ],
        rendererType: 'svg',
        renderConfig: { kind: 'kite' },
        colorRoles: ['fill', 'stroke', 'accent', 'label'],
    },
    {
        id: 'trapezoid',
        name: 'Trapezoid',
        summary: 'Two bases and two nonparallel sides keep the height centered in the diagram.',
        variables: [
            { symbolTex: 'a', meaning: 'base' },
            { symbolTex: 'b', meaning: 'base' },
            { symbolTex: 'h', meaning: 'height' },
            { symbolTex: 'c', meaning: 'side' },
            { symbolTex: 'd', meaning: 'side' },
        ],
        formulaGroups: [
            { title: 'Area', formulas: ['A = \\frac{1}{2}(a+b)h'] },
            { title: 'Perimeter', formulas: ['P = a+b+c+d'] },
        ],
        rendererType: 'svg',
        renderConfig: { kind: 'trapezoid' },
        colorRoles: ['fill', 'stroke', 'accent', 'label'],
    },
    {
        id: 'regular-polygon',
        name: 'Regular Polygon',
        summary: 'Apothem, circumradius, side length, and side count describe the whole family.',
        variables: [
            { symbolTex: 's', meaning: 'side length' },
            { symbolTex: 'n', meaning: 'number of sides' },
        ],
        formulaGroups: [
            { title: 'Perimeter', formulas: ['P = ns'] },
            { title: 'Circumradius', formulas: ['R = \\frac{1}{2}s \\csc\\left(\\frac{\\pi}{n}\\right)'] },
            { title: 'Apothem', formulas: ['a = \\frac{s}{2\\tan\\left(\\frac{\\pi}{n}\\right)}'] },
            {
                title: 'Area',
                formulas: [
                    'A = \\frac{1}{4}ns^2 \\cot\\left(\\frac{\\pi}{n}\\right)',
                    'A = \\frac{1}{2}aP',
                    'A = \\frac{1}{2}nR^2 \\sin\\left(\\frac{2\\pi}{n}\\right)',
                ],
            },
        ],
        rendererType: 'svg',
        renderConfig: { kind: 'regularPolygon', sides: 8 },
        colorRoles: ['fill', 'stroke', 'accent', 'label'],
    },
    {
        id: 'regular-pentagon',
        name: 'Regular Pentagon',
        summary: 'A five-sided special case with its own closed-form area expression.',
        variables: [
            { symbolTex: 's', meaning: 'side length' },
        ],
        formulaGroups: [
            { title: 'Area', formulas: ['A = \\frac{1}{4}\\sqrt{5\\left(5+2\\sqrt{5}\\right)}\\,s^2'] },
            { title: 'Perimeter', formulas: ['P = 5s'] },
        ],
        rendererType: 'svg',
        renderConfig: { kind: 'regularPolygon', sides: 5 },
        colorRoles: ['fill', 'stroke', 'accent', 'label'],
    },
    {
        id: 'regular-hexagon',
        name: 'Regular Hexagon',
        summary: 'A six-sided regular polygon with area tied directly to the side length.',
        variables: [
            { symbolTex: 's', meaning: 'side length' },
        ],
        formulaGroups: [
            { title: 'Area', formulas: ['A = \\frac{3\\sqrt{3}}{2}s^2'] },
            { title: 'Perimeter', formulas: ['P = 6s'] },
        ],
        rendererType: 'svg',
        renderConfig: { kind: 'regularPolygon', sides: 6 },
        colorRoles: ['fill', 'stroke', 'accent', 'label'],
    },
];

const SHAPES_3D = [
    {
        id: 'rectangular-solid',
        name: 'Rectangular Solid',
        summary: 'The current cuboid model is renamed and updated to the requested rectangular-solid formulas.',
        variables: [
            { symbolTex: 'l', meaning: 'length' },
            { symbolTex: 'w', meaning: 'width' },
            { symbolTex: 'h', meaning: 'height' },
        ],
        formulaGroups: [
            { title: 'Volume', formulas: ['V = lwh'] },
            { title: 'Surface Area', formulas: ['S = 2lw + 2lh + 2wh'] },
        ],
        rendererType: 'three',
        renderConfig: { kind: 'rectangularSolid' },
        colorRoles: ['body', 'wireframe', 'edges', 'accent'],
    },
    {
        id: 'cube',
        name: 'Cube',
        summary: 'Equal edges make the volume and full surface area read immediately.',
        variables: [{ symbolTex: 's', meaning: 'side' }],
        formulaGroups: [
            { title: 'Volume', formulas: ['V = s^3'] },
            { title: 'Surface Area', formulas: ['S = 6s^2'] },
        ],
        rendererType: 'three',
        renderConfig: { kind: 'cube' },
        colorRoles: ['body', 'wireframe', 'edges', 'accent'],
    },
    {
        id: 'right-circular-cylinder',
        name: 'Right Circular Cylinder',
        summary: 'A circular base pair and a full lateral band make the surface-area split easy to read.',
        variables: [
            { symbolTex: 'r', meaning: 'radius' },
            { symbolTex: 'h', meaning: 'height' },
        ],
        formulaGroups: [
            { title: 'Volume', formulas: ['V = \\pi r^2 h'] },
            { title: 'Surface Area', formulas: ['S = 2\\pi rh + 2\\pi r^2'] },
        ],
        rendererType: 'three',
        renderConfig: { kind: 'cylinder' },
        colorRoles: ['body', 'wireframe', 'edges', 'accent'],
    },
    {
        id: 'right-circular-cone',
        name: 'Right Circular Cone',
        summary: 'The slant height stays implicit while the model keeps the single apex clear.',
        variables: [
            { symbolTex: 'r', meaning: 'radius' },
            { symbolTex: 'h', meaning: 'height' },
        ],
        formulaGroups: [
            { title: 'Volume', formulas: ['V = \\frac{1}{3}\\pi r^2 h'] },
            { title: 'Surface Area', formulas: ['S = \\pi r\\sqrt{r^2 + h^2} + \\pi r^2'] },
        ],
        rendererType: 'three',
        renderConfig: { kind: 'cone' },
        colorRoles: ['body', 'wireframe', 'edges', 'accent'],
    },
    {
        id: 'sphere',
        name: 'Sphere',
        summary: 'The rotationally symmetric solid stays simple, with an equator to anchor the silhouette.',
        variables: [{ symbolTex: 'r', meaning: 'radius' }],
        formulaGroups: [
            { title: 'Volume', formulas: ['V = \\frac{4}{3}\\pi r^3'] },
            { title: 'Surface Area', formulas: ['S = 4\\pi r^2'] },
        ],
        rendererType: 'three',
        renderConfig: { kind: 'sphere' },
        colorRoles: ['body', 'wireframe', 'edges', 'accent'],
    },
    {
        id: 'frustum-cone',
        name: 'Frustum of a Cone',
        summary: 'The truncated cone introduces two radii, a height, and a slant-height formula.',
        variables: [
            { symbolTex: 'r', meaning: 'top radius' },
            { symbolTex: 'R', meaning: 'base radius' },
            { symbolTex: 'h', meaning: 'height' },
            { symbolTex: 's', meaning: 'slant height' },
        ],
        formulaGroups: [
            { title: 'Volume', formulas: ['V = \\frac{\\pi}{3}(r^2 + rR + R^2)h'] },
            { title: 'Surface Area', formulas: ['S = \\pi s(R + r) + \\pi r^2 + \\pi R^2'] },
        ],
        rendererType: 'three',
        renderConfig: { kind: 'frustum' },
        colorRoles: ['body', 'wireframe', 'edges', 'accent'],
    },
    {
        id: 'square-pyramid',
        name: 'Square Pyramid',
        summary: 'A square base with four triangular faces gives the requested surface expression its visual context.',
        variables: [
            { symbolTex: 's', meaning: 'side' },
            { symbolTex: 'h', meaning: 'height' },
        ],
        formulaGroups: [
            { title: 'Volume', formulas: ['V = \\frac{1}{3}s^2 h'] },
            { title: 'Surface Area', formulas: ['S = s\\left(s + \\sqrt{s^2 + 4h^2}\\right)'] },
        ],
        rendererType: 'three',
        renderConfig: { kind: 'squarePyramid' },
        colorRoles: ['body', 'wireframe', 'edges', 'accent'],
    },
    {
        id: 'torus',
        name: 'Torus',
        summary: 'Two radii govern both the donut volume and the wrapped surface area.',
        variables: [
            { symbolTex: 'r', meaning: 'tube radius' },
            { symbolTex: 'R', meaning: 'torus radius' },
        ],
        formulaGroups: [
            { title: 'Volume', formulas: ['V = 2\\pi^2 r^2 R'] },
            { title: 'Surface Area', formulas: ['S = 4\\pi^2 rR'] },
        ],
        rendererType: 'three',
        renderConfig: { kind: 'torus' },
        colorRoles: ['body', 'wireframe', 'edges', 'accent'],
    },
    {
        id: 'regular-tetrahedron',
        name: 'Regular Tetrahedron',
        summary: 'Four congruent equilateral faces keep the edge network sharply legible.',
        variables: [{ symbolTex: 's', meaning: 'side' }],
        formulaGroups: [
            { title: 'Volume', formulas: ['V = \\frac{1}{12}\\sqrt{2}\\,s^3'] },
            { title: 'Surface Area', formulas: ['S = \\sqrt{3}\\,s^2'] },
        ],
        rendererType: 'three',
        renderConfig: { kind: 'tetrahedron' },
        colorRoles: ['body', 'wireframe', 'edges', 'accent'],
    },
    {
        id: 'solid-hemisphere',
        name: 'Solid Hemisphere',
        summary: 'An extra solid reference that keeps the curved cap and flat base separated.',
        variables: [{ symbolTex: 'r', meaning: 'radius' }],
        formulaGroups: [
            { title: 'Volume', formulas: ['V = \\frac{2}{3}\\pi r^3'] },
            { title: 'Curved Surface Area', formulas: ['S_C = 2\\pi r^2'] },
            { title: 'Total Surface Area', formulas: ['S_T = 3\\pi r^2'] },
        ],
        rendererType: 'three',
        renderConfig: { kind: 'solidHemisphere' },
        colorRoles: ['body', 'wireframe', 'edges', 'accent'],
    },
    {
        id: 'hollow-hemisphere',
        name: 'Hollow Hemisphere',
        summary: 'A thin-shell surface reference kept as an extra model, with no thickness-based volume claim.',
        variables: [{ symbolTex: 'r', meaning: 'radius' }],
        formulaGroups: [
            { title: 'Curved Surface Area', formulas: ['S_C = 2\\pi r^2'] },
            { title: 'Rim Circumference', formulas: ['C = 2\\pi r'] },
        ],
        note: 'Surface-only shell reference without a thickness parameter.',
        rendererType: 'three',
        renderConfig: { kind: 'hollowHemisphere' },
        colorRoles: ['body', 'wireframe', 'edges', 'accent'],
    },
];

const SECTIONS = {
    twoD: {
        catalog: SHAPES_2D,
        roles: COLOR_ROLES.twoD,
        selectorId: 'selector-2d',
        titleId: 'active-2d-name',
        summaryId: 'active-2d-summary',
        variablesId: 'variables-2d',
        formulasId: 'formulas-2d',
        colorsId: 'colors-2d',
        stageTitleId: 'canvas-2d-title',
        visualId: 'canvas-2d',
    },
    threeD: {
        catalog: SHAPES_3D,
        roles: COLOR_ROLES.threeD,
        selectorId: 'selector-3d',
        titleId: 'active-3d-name',
        summaryId: 'active-3d-summary',
        variablesId: 'variables-3d',
        formulasId: 'formulas-3d',
        colorsId: 'colors-3d',
        stageTitleId: 'canvas-3d-title',
    },
};

const state = {
    active: {
        twoD: SHAPES_2D[0].id,
        threeD: SHAPES_3D[0].id,
    },
    palettes: loadPaletteStore(),
};

const dom = {};
const threeState = {
    scene: null,
    camera: null,
    renderer: null,
    controls: null,
    currentMesh: null,
    grid: null,
    pedestal: null,
    halo: null,
    lights: {},
};

const SVG_RENDERERS = {
    rectangle: drawRectangle,
    square: drawSquare,
    circle: drawCircle,
    semicircle: drawSemicircle,
    sector: drawSector,
    ellipse: drawEllipse,
    annulus: drawAnnulus,
    triangle: drawTriangle,
    equilateralTriangle: drawEquilateralTriangle,
    parallelogram: drawParallelogram,
    rhombus: drawRhombus,
    kite: drawKite,
    trapezoid: drawTrapezoid,
    regularPolygon: drawRegularPolygon,
};

const THREE_RENDERERS = {
    rectangularSolid: createRectangularSolid,
    cube: createCube,
    cylinder: createCylinder,
    cone: createCone,
    sphere: createSphere,
    frustum: createFrustumCone,
    squarePyramid: createSquarePyramid,
    torus: createTorus,
    tetrahedron: createRegularTetrahedron,
    solidHemisphere: createSolidHemisphere,
    hollowHemisphere: createHollowHemisphere,
};

function loadPaletteStore() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch (error) {
        return {};
    }
}

function savePaletteStore() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.palettes));
    } catch (error) {
        // Ignore storage failures and keep the page usable.
    }
}

function cacheDom() {
    dom.navLinks = Array.from(document.querySelectorAll('.site-nav__link'));
    dom.count2d = document.getElementById('count-2d');
    dom.count3d = document.getElementById('count-3d');
    dom.threeCanvas = document.getElementById('three-canvas');
    dom.canvas3dStage = document.getElementById('canvas-3d-stage');

    Object.entries(SECTIONS).forEach(([_, section]) => {
        dom[section.selectorId] = document.getElementById(section.selectorId);
        dom[section.titleId] = document.getElementById(section.titleId);
        dom[section.summaryId] = document.getElementById(section.summaryId);
        dom[section.variablesId] = document.getElementById(section.variablesId);
        dom[section.formulasId] = document.getElementById(section.formulasId);
        dom[section.colorsId] = document.getElementById(section.colorsId);
        dom[section.stageTitleId] = document.getElementById(section.stageTitleId);
        if (section.visualId) {
            dom[section.visualId] = document.getElementById(section.visualId);
        }
    });
}

function wrapHue(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return 0;
    return ((Math.round(numeric) % 360) + 360) % 360;
}

function getRoleConfig(sectionKey, roleId) {
    return SECTIONS[sectionKey].roles.find((role) => role.id === roleId);
}

function paletteStorageKey(sectionKey, shapeId) {
    return `${sectionKey}:${shapeId}`;
}

function defaultPalette(sectionKey) {
    return Object.fromEntries(SECTIONS[sectionKey].roles.map((role) => [role.id, role.defaultHue]));
}

function getPalette(sectionKey, shapeId) {
    return {
        ...defaultPalette(sectionKey),
        ...(state.palettes[paletteStorageKey(sectionKey, shapeId)] || {}),
    };
}

function setPaletteHue(sectionKey, shapeId, roleId, hue) {
    const key = paletteStorageKey(sectionKey, shapeId);
    state.palettes[key] = {
        ...defaultPalette(sectionKey),
        ...(state.palettes[key] || {}),
        [roleId]: wrapHue(hue),
    };
    savePaletteStore();
}

function resetShapePalette(sectionKey, shapeId) {
    delete state.palettes[paletteStorageKey(sectionKey, shapeId)];
    savePaletteStore();
}

function resetAllPalettes() {
    state.palettes = {};
    savePaletteStore();
}
function hslToHex(hue, saturation, lightness) {
    const h = wrapHue(hue) / 360;
    const s = saturation / 100;
    const l = lightness / 100;
    const hueToRgb = (p, q, t) => {
        let adjusted = t;
        if (adjusted < 0) adjusted += 1;
        if (adjusted > 1) adjusted -= 1;
        if (adjusted < 1 / 6) return p + (q - p) * 6 * adjusted;
        if (adjusted < 1 / 2) return q;
        if (adjusted < 2 / 3) return p + (q - p) * (2 / 3 - adjusted) * 6;
        return p;
    };

    let r;
    let g;
    let b;

    if (s === 0) {
        r = l;
        g = l;
        b = l;
    } else {
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        r = hueToRgb(p, q, h + 1 / 3);
        g = hueToRgb(p, q, h);
        b = hueToRgb(p, q, h - 1 / 3);
    }

    const toHex = (channel) => Math.round(channel * 255).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const normalized = clean.length === 3 ? clean.split('').map((value) => value + value).join('') : clean;
    const numeric = Number.parseInt(normalized, 16);
    return {
        r: (numeric >> 16) & 255,
        g: (numeric >> 8) & 255,
        b: numeric & 255,
    };
}

function withAlpha(hex, alpha) {
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function resolveRoleColor(sectionKey, roleId, hue) {
    const role = getRoleConfig(sectionKey, roleId);
    return hslToHex(hue, role.saturation, role.lightness);
}

function countFormulaLines(shape) {
    return shape.formulaGroups.reduce((total, group) => total + group.formulas.length, 0);
}

function getShape(sectionKey, shapeId) {
    return SECTIONS[sectionKey].catalog.find((shape) => shape.id === shapeId);
}

function renderStats() {
    dom.count2d.textContent = String(SHAPES_2D.length);
    dom.count3d.textContent = String(SHAPES_3D.length);
}

function renderCatalog(sectionKey) {
    const section = SECTIONS[sectionKey];
    const container = dom[section.selectorId];
    container.innerHTML = '';

    section.catalog.forEach((shape) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'shape-card';
        button.classList.toggle('active', state.active[sectionKey] === shape.id);
        button.addEventListener('click', () => selectShape(sectionKey, shape.id));

        const title = document.createElement('span');
        title.className = 'shape-card__title';
        title.textContent = shape.name;

        const meta = document.createElement('span');
        meta.className = 'shape-card__meta';
        meta.textContent = `${shape.formulaGroups.length} groups / ${countFormulaLines(shape)} formulas`;

        button.append(title, meta);
        container.appendChild(button);
    });
}

function renderShapeSummary(sectionKey, shape) {
    const section = SECTIONS[sectionKey];
    dom[section.titleId].textContent = shape.name;
    dom[section.summaryId].textContent = shape.summary;
    dom[section.stageTitleId].textContent = shape.name;
}

function renderTex(target, tex, displayMode) {
    try {
        katex.render(tex, target, { displayMode, throwOnError: false });
    } catch (error) {
        target.textContent = tex;
    }
}

function renderVariables(sectionKey, variables) {
    const section = SECTIONS[sectionKey];
    const container = dom[section.variablesId];
    container.innerHTML = '';

    variables.forEach((variable) => {
        const chip = document.createElement('div');
        chip.className = 'variable-chip';

        const symbol = document.createElement('div');
        symbol.className = 'variable-chip__symbol';
        renderTex(symbol, variable.symbolTex, false);

        const meaning = document.createElement('div');
        meaning.className = 'variable-chip__meaning';
        meaning.textContent = variable.meaning;

        chip.append(symbol, meaning);
        container.appendChild(chip);
    });
}

function renderFormulaGroups(sectionKey, shape) {
    const section = SECTIONS[sectionKey];
    const container = dom[section.formulasId];
    container.innerHTML = '';

    shape.formulaGroups.forEach((group) => {
        const card = document.createElement('article');
        card.className = 'formula-group';

        const title = document.createElement('h5');
        title.className = 'formula-group__title';
        title.textContent = group.title;
        card.appendChild(title);

        group.formulas.forEach((formula) => {
            const formulaEl = document.createElement('div');
            formulaEl.className = 'formula-group__formula';
            renderTex(formulaEl, formula, true);
            card.appendChild(formulaEl);
        });

        if (group.note) {
            const note = document.createElement('p');
            note.className = 'formula-group__note';
            note.textContent = group.note;
            card.appendChild(note);
        }

        container.appendChild(card);
    });

    if (shape.note) {
        const noteCard = document.createElement('article');
        noteCard.className = 'formula-group';

        const title = document.createElement('h5');
        title.className = 'formula-group__title';
        title.textContent = 'Note';
        noteCard.appendChild(title);

        const body = document.createElement('p');
        body.className = 'formula-group__note';
        body.textContent = shape.note;
        noteCard.appendChild(body);
        container.appendChild(noteCard);
    }
}

function renderPaletteEditor(sectionKey, shape) {
    const section = SECTIONS[sectionKey];
    const container = dom[section.colorsId];
    const palette = getPalette(sectionKey, shape.id);
    container.innerHTML = '';

    const note = document.createElement('p');
    note.className = 'palette-note';
    note.textContent = 'Hue-only controls keep every role pastel while still letting you recolor the full figure.';
    container.appendChild(note);

    section.roles.forEach((role) => {
        const card = document.createElement('section');
        card.className = 'palette-role';
        card.dataset.roleId = role.id;

        const top = document.createElement('div');
        top.className = 'palette-role__top';

        const meta = document.createElement('div');
        meta.className = 'palette-role__meta';

        const label = document.createElement('div');
        label.className = 'palette-role__name';
        label.textContent = role.label;

        const desc = document.createElement('p');
        desc.className = 'palette-role__desc';
        desc.textContent = role.description;

        const preview = document.createElement('div');
        preview.className = 'palette-preview';

        meta.append(label, desc);
        top.append(meta, preview);
        card.appendChild(top);

        const swatches = document.createElement('div');
        swatches.className = 'palette-swatches';
        PASTEL_SWATCH_HUES.forEach((hue) => {
            const swatch = document.createElement('button');
            swatch.type = 'button';
            swatch.className = 'swatch-button';
            swatch.dataset.hue = String(hue);
            swatch.style.background = resolveRoleColor(sectionKey, role.id, hue);
            swatch.addEventListener('click', () => {
                setPaletteHue(sectionKey, shape.id, role.id, hue);
                syncPaletteControls(sectionKey, shape.id);
                updateVisual(sectionKey, true);
            });
            swatches.appendChild(swatch);
        });
        card.appendChild(swatches);

        const slider = document.createElement('input');
        slider.className = 'palette-slider';
        slider.type = 'range';
        slider.min = '0';
        slider.max = '359';
        slider.value = String(palette[role.id]);
        slider.addEventListener('input', () => {
            setPaletteHue(sectionKey, shape.id, role.id, slider.value);
            syncPaletteControls(sectionKey, shape.id);
            updateVisual(sectionKey, true);
        });
        card.appendChild(slider);

        const footer = document.createElement('div');
        footer.className = 'palette-role__footer';
        const cue = document.createElement('span');
        cue.textContent = 'Pastel hue';
        const value = document.createElement('span');
        value.className = 'palette-role__value';
        footer.append(cue, value);
        card.appendChild(footer);

        container.appendChild(card);
    });

    const actions = document.createElement('div');
    actions.className = 'palette-actions';

    const resetShapeButton = document.createElement('button');
    resetShapeButton.type = 'button';
    resetShapeButton.className = 'small-button';
    resetShapeButton.textContent = 'Reset this figure';
    resetShapeButton.addEventListener('click', () => {
        resetShapePalette(sectionKey, shape.id);
        renderSection(sectionKey);
    });

    const resetAllButton = document.createElement('button');
    resetAllButton.type = 'button';
    resetAllButton.className = 'small-button small-button--tint';
    resetAllButton.textContent = 'Reset all palettes';
    resetAllButton.addEventListener('click', () => {
        resetAllPalettes();
        renderSection('twoD');
        renderSection('threeD');
    });

    actions.append(resetShapeButton, resetAllButton);
    container.appendChild(actions);
    syncPaletteControls(sectionKey, shape.id);
}

function syncPaletteControls(sectionKey, shapeId) {
    const section = SECTIONS[sectionKey];
    const container = dom[section.colorsId];
    const palette = getPalette(sectionKey, shapeId);

    section.roles.forEach((role) => {
        const card = container.querySelector(`[data-role-id="${role.id}"]`);
        if (!card) return;
        const hue = palette[role.id];
        const color = resolveRoleColor(sectionKey, role.id, hue);
        card.querySelector('.palette-preview').style.background = color;
        card.querySelector('.palette-slider').value = String(hue);
        card.querySelector('.palette-role__value').textContent = `Hue ${hue}`;
        card.querySelectorAll('.swatch-button').forEach((swatch) => {
            swatch.classList.toggle('active', Number(swatch.dataset.hue) === hue);
        });
    });
}

function selectShape(sectionKey, shapeId) {
    state.active[sectionKey] = shapeId;
    renderSection(sectionKey);
}

function renderSection(sectionKey) {
    const shape = getShape(sectionKey, state.active[sectionKey]);
    renderCatalog(sectionKey);
    renderShapeSummary(sectionKey, shape);
    renderVariables(sectionKey, shape.variables);
    renderFormulaGroups(sectionKey, shape);
    renderPaletteEditor(sectionKey, shape);
    updateVisual(sectionKey);
}

function updateVisual(sectionKey, colorOnly = false) {
    const shape = getShape(sectionKey, state.active[sectionKey]);
    const palette = getPalette(sectionKey, shape.id);
    if (sectionKey === 'twoD') {
        render2DShape(shape, palette);
    } else if (colorOnly && threeState.currentMesh) {
        update3DColors(palette);
    } else {
        render3DShape(shape, palette);
    }
}

function initNavigation() {
    const sections = ['section-2d', 'section-3d'].map((id) => document.getElementById(id));
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                dom.navLinks.forEach((link) => {
                    link.classList.toggle('active', link.dataset.section === entry.target.id);
                });
            });
        },
        { rootMargin: '-40% 0px -45% 0px', threshold: 0.01 }
    );

    sections.forEach((section) => observer.observe(section));
}

function svgEl(tag, attrs = {}) {
    const element = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, value));
    return element;
}

function setSvgPalette(svg, palette) {
    const fill = resolveRoleColor('twoD', 'fill', palette.fill);
    const stroke = resolveRoleColor('twoD', 'stroke', palette.stroke);
    const accent = resolveRoleColor('twoD', 'accent', palette.accent);
    const label = resolveRoleColor('twoD', 'label', palette.label);

    svg.style.setProperty('--viz-fill-soft', withAlpha(fill, 0.6));
    svg.style.setProperty('--viz-stroke', stroke);
    svg.style.setProperty('--viz-accent', accent);
    svg.style.setProperty('--viz-accent-soft', withAlpha(accent, 0.24));
    svg.style.setProperty('--viz-label', label);
    svg.style.setProperty('--viz-hole', 'rgba(255, 250, 244, 0.94)');
}

function createSvgCanvas(palette) {
    const svg = svgEl('svg', {
        class: 'shape-svg',
        viewBox: '0 0 360 300',
        role: 'img',
        'aria-hidden': 'true',
    });
    setSvgPalette(svg, palette);
    return svg;
}

function appendLabel(svg, x, y, textValue, className = 'role-label', anchor = 'middle') {
    const text = svgEl('text', { x, y, class: className, 'text-anchor': anchor });
    text.textContent = textValue;
    svg.appendChild(text);
    return text;
}

function appendDot(svg, x, y, radius = 3.8) {
    svg.appendChild(svgEl('circle', { cx: x, cy: y, r: radius, class: 'role-dot' }));
}

function appendLine(svg, x1, y1, x2, y2, className = 'role-accent') {
    svg.appendChild(svgEl('line', { x1, y1, x2, y2, class: className }));
}

function appendPolygon(svg, points, className = 'role-fill') {
    svg.appendChild(svgEl('polygon', { points: points.map(([x, y]) => `${x},${y}`).join(' '), class: className }));
}

function appendPath(svg, d, className = 'role-fill') {
    svg.appendChild(svgEl('path', { d, class: className }));
}

function polarToCartesian(cx, cy, radius, angleDeg) {
    const radians = (angleDeg - 90) * (Math.PI / 180);
    return {
        x: cx + radius * Math.cos(radians),
        y: cy + radius * Math.sin(radians),
    };
}

function polygonPoints(sides, radius, cx = 180, cy = 150, rotationDeg = 0) {
    return Array.from({ length: sides }, (_, index) => {
        const angle = rotationDeg + (index * 360) / sides;
        const point = polarToCartesian(cx, cy, radius, angle);
        return [Number(point.x.toFixed(2)), Number(point.y.toFixed(2))];
    });
}

function drawRectangle(palette) {
    const svg = createSvgCanvas(palette);
    const x = 70;
    const y = 62;
    const width = 220;
    const height = 160;

    svg.appendChild(svgEl('rect', { x, y, width, height, rx: 8, class: 'role-fill' }));
    appendLine(svg, x, y + height, x + width, y, 'role-accent-solid');
    appendLine(svg, x, y - 20, x + width, y - 20, 'role-accent');
    appendLine(svg, x + width + 20, y, x + width + 20, y + height, 'role-accent');
    appendLabel(svg, x + width / 2, y - 28, 'l');
    appendLabel(svg, x + width + 32, y + height / 2 + 5, 'w', 'role-label', 'start');
    appendLabel(svg, x + width / 2 + 18, y + height / 2 - 8, 'd');
    [[x, y], [x + width, y], [x, y + height], [x + width, y + height]].forEach(([pointX, pointY]) => appendDot(svg, pointX, pointY));
    return svg;
}

function drawSquare(palette) {
    const svg = createSvgCanvas(palette);
    const x = 95;
    const y = 55;
    const side = 170;

    svg.appendChild(svgEl('rect', { x, y, width: side, height: side, rx: 10, class: 'role-fill' }));
    appendLine(svg, x, y + side, x + side, y, 'role-accent-solid');
    appendLine(svg, x, y - 18, x + side, y - 18, 'role-accent');
    appendLabel(svg, x + side / 2, y - 28, 's');
    appendLabel(svg, x + side + 18, y + side / 2 + 4, 's', 'role-label', 'start');
    appendLabel(svg, x + side / 2 + 18, y + side / 2 - 10, 'd');
    [[x, y], [x + side, y], [x, y + side], [x + side, y + side]].forEach(([pointX, pointY]) => appendDot(svg, pointX, pointY));
    return svg;
}

function drawCircle(palette) {
    const svg = createSvgCanvas(palette);
    const cx = 180;
    const cy = 150;
    const radius = 95;

    svg.appendChild(svgEl('circle', { cx, cy, r: radius, class: 'role-fill' }));
    appendLine(svg, cx, cy, cx + radius, cy, 'role-accent-solid');
    appendLine(svg, cx - radius, cy, cx + radius, cy, 'role-accent');
    appendLabel(svg, cx + radius / 2, cy - 12, 'r');
    appendLabel(svg, cx, cy + radius + 26, 'd');
    appendDot(svg, cx, cy, 4.2);
    return svg;
}
function drawSemicircle(palette) {
    const svg = createSvgCanvas(palette);
    const cx = 180;
    const cy = 220;
    const radius = 102;
    const left = cx - radius;
    const right = cx + radius;
    const top = cy - radius;
    const path = `M ${left} ${cy} A ${radius} ${radius} 0 0 1 ${right} ${cy} L ${left} ${cy} Z`;

    appendPath(svg, path, 'role-fill');
    appendLine(svg, left, cy, right, cy, 'role-accent');
    appendLine(svg, cx, cy, cx, top, 'role-accent-solid');
    appendLabel(svg, cx + 14, cy - radius / 2, 'r', 'role-label', 'start');
    appendLabel(svg, cx, cy + 28, 'd');
    appendLabel(svg, cx - 58, cy - 74, 's');
    appendDot(svg, cx, cy, 4.2);
    return svg;
}

function drawSector(palette) {
    const svg = createSvgCanvas(palette);
    const cx = 120;
    const cy = 200;
    const radius = 115;
    const startAngle = -50;
    const endAngle = 40;
    const start = polarToCartesian(cx, cy, radius, startAngle);
    const end = polarToCartesian(cx, cy, radius, endAngle);
    const path = `M ${cx} ${cy} L ${start.x} ${start.y} A ${radius} ${radius} 0 0 1 ${end.x} ${end.y} Z`;

    appendPath(svg, path, 'role-fill');
    appendLine(svg, cx, cy, start.x, start.y, 'role-accent-solid');
    appendLine(svg, cx, cy, end.x, end.y, 'role-accent-solid');
    const arcR = 32;
    const arcStart = polarToCartesian(cx, cy, arcR, startAngle);
    const arcEnd = polarToCartesian(cx, cy, arcR, endAngle);
    svg.appendChild(svgEl('path', {
        d: `M ${arcStart.x.toFixed(1)} ${arcStart.y.toFixed(1)} A ${arcR} ${arcR} 0 0 1 ${arcEnd.x.toFixed(1)} ${arcEnd.y.toFixed(1)}`,
        class: 'role-accent-fill',
    }));
    const midAngle = (startAngle + endAngle) / 2;
    const rLabelR = radius / 2;
    const rLabel1 = polarToCartesian(cx, cy, rLabelR, startAngle);
    const rLabel2 = polarToCartesian(cx, cy, rLabelR, endAngle);
    const thetaLabel = polarToCartesian(cx, cy, arcR + 14, midAngle);
    const sLabel = polarToCartesian(cx, cy, radius + 16, midAngle);
    appendLabel(svg, rLabel1.x.toFixed(0) - 12, rLabel1.y.toFixed(0) - 4, 'r');
    appendLabel(svg, Number(rLabel2.x.toFixed(0)) + 12, rLabel2.y.toFixed(0) - 4, 'r');
    appendLabel(svg, thetaLabel.x.toFixed(0), thetaLabel.y.toFixed(0), '\u03B8');
    appendLabel(svg, sLabel.x.toFixed(0), sLabel.y.toFixed(0), 's');
    appendDot(svg, cx, cy, 4.2);
    return svg;
}

function drawEllipse(palette) {
    const svg = createSvgCanvas(palette);
    const cx = 180;
    const cy = 150;
    const rx = 124;
    const ry = 78;

    svg.appendChild(svgEl('ellipse', { cx, cy, rx, ry, class: 'role-fill' }));
    appendLine(svg, cx, cy, cx + rx, cy, 'role-accent-solid');
    appendLine(svg, cx, cy, cx, cy - ry, 'role-accent-solid');
    appendLine(svg, cx - rx, cy, cx + rx, cy, 'role-accent');
    appendLine(svg, cx, cy - ry, cx, cy + ry, 'role-accent');
    appendLabel(svg, cx + rx / 2, cy - 10, 'a');
    appendLabel(svg, cx + 14, cy - ry / 2, 'b', 'role-label', 'start');
    appendDot(svg, cx, cy, 4.2);
    return svg;
}

function drawAnnulus(palette) {
    const svg = createSvgCanvas(palette);
    const cx = 180;
    const cy = 150;
    const outerRadius = 110;
    const innerRadius = 62;

    svg.appendChild(svgEl('circle', { cx, cy, r: outerRadius, class: 'role-fill' }));
    svg.appendChild(svgEl('circle', { cx, cy, r: innerRadius, class: 'role-hole' }));
    appendLine(svg, cx, cy, cx + outerRadius, cy, 'role-accent-solid');
    appendLine(svg, cx, cy, cx + innerRadius * 0.82, cy - innerRadius * 0.58, 'role-accent-solid');
    appendLine(svg, cx + innerRadius, cy, cx + outerRadius, cy, 'role-accent');
    appendLine(svg, cx, cy, cx + (innerRadius + outerRadius) / 2, cy + 46, 'role-accent');
    appendLabel(svg, cx + outerRadius / 2, cy - 12, 'R');
    appendLabel(svg, cx + innerRadius * 0.48, cy - innerRadius * 0.34 - 10, 'r');
    appendLabel(svg, cx + innerRadius + (outerRadius - innerRadius) / 2, cy - 12, 'w');
    appendLabel(svg, cx + (innerRadius + outerRadius) / 4, cy + 56, '\u03C1');
    appendDot(svg, cx, cy, 4.2);
    return svg;
}

function drawTriangle(palette) {
    const svg = createSvgCanvas(palette);
    const points = [[70, 238], [172, 62], [300, 238]];
    appendPolygon(svg, points, 'role-fill');
    appendLine(svg, 172, 62, 172, 238, 'role-accent');
    appendLabel(svg, 111, 142, 'a');
    appendLabel(svg, 183, 150, 'h', 'role-label', 'start');
    appendLabel(svg, 186, 250, 'b');
    appendLabel(svg, 242, 148, 'c');
    points.forEach(([x, y]) => appendDot(svg, x, y));
    return svg;
}

function drawEquilateralTriangle(palette) {
    const svg = createSvgCanvas(palette);
    const points = [[180, 58], [78, 236], [282, 236]];
    appendPolygon(svg, points, 'role-fill');
    appendLine(svg, 180, 58, 180, 236, 'role-accent');
    appendLabel(svg, 124, 142, 's');
    appendLabel(svg, 236, 142, 's');
    appendLabel(svg, 180, 250, 's');
    appendLabel(svg, 192, 152, 'h', 'role-label', 'start');
    points.forEach(([x, y]) => appendDot(svg, x, y));
    return svg;
}

function drawParallelogram(palette) {
    const svg = createSvgCanvas(palette);
    const points = [[104, 78], [286, 78], [242, 224], [60, 224]];
    appendPolygon(svg, points, 'role-fill');
    appendLine(svg, 144, 78, 144, 224, 'role-accent');
    appendLabel(svg, 196, 66, 'b');
    appendLabel(svg, 82, 152, 'a');
    appendLabel(svg, 156, 154, 'h', 'role-label', 'start');
    points.forEach(([x, y]) => appendDot(svg, x, y));
    return svg;
}

function drawRhombus(palette) {
    const svg = createSvgCanvas(palette);
    const points = [[180, 46], [286, 150], [180, 254], [74, 150]];
    appendPolygon(svg, points, 'role-fill');
    appendLine(svg, 74, 150, 286, 150, 'role-accent');
    appendLine(svg, 180, 46, 180, 254, 'role-accent-solid');
    appendLabel(svg, 180, 140, 'd\u2082');
    appendLabel(svg, 180, 170, 'd\u2081');
    appendLabel(svg, 238, 103, 's');
    points.forEach(([x, y]) => appendDot(svg, x, y));
    return svg;
}

function drawKite(palette) {
    const svg = createSvgCanvas(palette);
    const points = [[182, 34], [274, 146], [182, 258], [90, 146]];
    appendPolygon(svg, points, 'role-fill');
    appendLine(svg, 182, 34, 182, 258, 'role-accent');
    appendLine(svg, 90, 146, 274, 146, 'role-accent-solid');
    appendLabel(svg, 184, 142, 'd\u2081', 'role-label', 'start');
    appendLabel(svg, 182, 182, 'd\u2082');
    appendLabel(svg, 242, 96, 'a');
    appendLabel(svg, 240, 208, 'b');
    points.forEach(([x, y]) => appendDot(svg, x, y));
    return svg;
}

function drawTrapezoid(palette) {
    const svg = createSvgCanvas(palette);
    const points = [[110, 78], [248, 78], [300, 228], [60, 228]];
    appendPolygon(svg, points, 'role-fill');
    appendLine(svg, 146, 78, 146, 228, 'role-accent');
    appendLabel(svg, 180, 66, 'a');
    appendLabel(svg, 180, 244, 'b');
    appendLabel(svg, 88, 152, 'c');
    appendLabel(svg, 274, 152, 'd');
    appendLabel(svg, 158, 156, 'h', 'role-label', 'start');
    points.forEach(([x, y]) => appendDot(svg, x, y));
    return svg;
}

function drawRegularPolygon(palette, config) {
    const sides = config.sides;
    const svg = createSvgCanvas(palette);
    const radius = sides === 5 ? 108 : sides === 6 ? 104 : 102;
    const rotation = sides === 8 ? 22.5 : sides === 6 ? 30 : 0;
    const points = polygonPoints(sides, radius, 180, 150, rotation);
    appendPolygon(svg, points, 'role-fill');

    const centerX = 180;
    const centerY = 150;
    const firstVertex = points[0];
    const sideMidX = (points[0][0] + points[1][0]) / 2;
    const sideMidY = (points[0][1] + points[1][1]) / 2;

    if (sides === 8) {
        appendLine(svg, centerX, centerY, firstVertex[0], firstVertex[1], 'role-accent-solid');
        appendLine(svg, centerX, centerY, sideMidX, sideMidY, 'role-accent');
        appendLabel(svg, 236, 92, 's');
        appendLabel(svg, 138, 116, 'a');
        appendLabel(svg, 130, 78, 'R');
        appendLabel(svg, 180, 274, 'n');
        appendDot(svg, centerX, centerY, 4.2);
    } else if (sides === 5) {
        appendLabel(svg, 128, 232, 's');
    } else if (sides === 6) {
        appendLabel(svg, 232, 96, 's');
    }

    points.forEach(([x, y]) => appendDot(svg, x, y));
    return svg;
}

function render2DShape(shape, palette) {
    const container = dom['canvas-2d'];
    container.innerHTML = '';
    const renderer = SVG_RENDERERS[shape.renderConfig.kind];
    const svg = renderer(palette, shape.renderConfig);
    container.appendChild(svg);
}
function makeBodyMaterial(color, opacity = 0.94) {
    return new THREE.MeshPhysicalMaterial({
        color,
        transparent: opacity < 1,
        opacity,
        roughness: 0.42,
        metalness: 0.05,
        clearcoat: 1,
        clearcoatRoughness: 0.58,
        side: THREE.DoubleSide,
    });
}

function makeWireMaterial(color, opacity = 0.18) {
    return new THREE.MeshBasicMaterial({
        color,
        wireframe: true,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
    });
}

function makeEdgeMaterial(color, opacity = 0.88) {
    return new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity,
    });
}

function addSolidLayers(group, geometry, palette, options = {}) {
    const bodyColor = resolveRoleColor('threeD', 'body', palette.body);
    const wireColor = resolveRoleColor('threeD', 'wireframe', palette.wireframe);
    const edgeColor = resolveRoleColor('threeD', 'edges', palette.edges);

    group.add(new THREE.Mesh(geometry, makeBodyMaterial(bodyColor, options.bodyOpacity ?? 0.94)));

    if (options.includeWire !== false) {
        group.add(new THREE.Mesh(geometry, makeWireMaterial(wireColor, options.wireOpacity ?? 0.17)));
    }

    if (options.includeEdges !== false) {
        const edgeGeometry = new THREE.EdgesGeometry(geometry, options.edgeThreshold ?? 20);
        group.add(new THREE.LineSegments(edgeGeometry, makeEdgeMaterial(edgeColor, options.edgeOpacity ?? 0.88)));
    }
}

function createRectangularSolid(palette) {
    const group = new THREE.Group();
    addSolidLayers(group, new THREE.BoxGeometry(2.8, 1.8, 1.6), palette);
    return group;
}

function createCube(palette) {
    const group = new THREE.Group();
    addSolidLayers(group, new THREE.BoxGeometry(2.1, 2.1, 2.1), palette);
    return group;
}

function createCylinder(palette) {
    const group = new THREE.Group();
    addSolidLayers(group, new THREE.CylinderGeometry(1.02, 1.02, 2.35, 64), palette);
    return group;
}

function createCone(palette) {
    const group = new THREE.Group();
    addSolidLayers(group, new THREE.ConeGeometry(1.18, 2.55, 64), palette);
    return group;
}

function createSphere(palette) {
    const group = new THREE.Group();
    addSolidLayers(group, new THREE.SphereGeometry(1.55, 64, 36), palette, { includeEdges: false, wireOpacity: 0.14 });
    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.56, 0.03, 12, 100),
        new THREE.MeshBasicMaterial({
            color: resolveRoleColor('threeD', 'edges', palette.edges),
            transparent: true,
            opacity: 0.85,
        })
    );
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    return group;
}

function createFrustumCone(palette) {
    const group = new THREE.Group();
    addSolidLayers(group, new THREE.CylinderGeometry(0.72, 1.38, 2.3, 64), palette);
    return group;
}

function createSquarePyramid(palette) {
    const group = new THREE.Group();
    const geometry = new THREE.ConeGeometry(1.58, 2.55, 4);
    geometry.rotateY(Math.PI / 4);
    addSolidLayers(group, geometry, palette);
    return group;
}

function createTorus(palette) {
    const group = new THREE.Group();
    addSolidLayers(group, new THREE.TorusGeometry(1.22, 0.44, 32, 120), palette, { includeEdges: false, wireOpacity: 0.12 });
    const orbit = new THREE.Mesh(
        new THREE.TorusGeometry(1.22, 0.035, 12, 100),
        new THREE.MeshBasicMaterial({
            color: resolveRoleColor('threeD', 'edges', palette.edges),
            transparent: true,
            opacity: 0.88,
        })
    );
    orbit.rotation.x = Math.PI / 2;
    group.add(orbit);
    return group;
}

function createRegularTetrahedron(palette) {
    const group = new THREE.Group();
    addSolidLayers(group, new THREE.TetrahedronGeometry(1.75), palette);
    return group;
}

function createSolidHemisphere(palette) {
    const group = new THREE.Group();
    const bodyColor = resolveRoleColor('threeD', 'body', palette.body);
    const accentColor = resolveRoleColor('threeD', 'accent', palette.accent);
    const wireColor = resolveRoleColor('threeD', 'wireframe', palette.wireframe);
    const edgeColor = resolveRoleColor('threeD', 'edges', palette.edges);

    const hemisphere = new THREE.SphereGeometry(1.55, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2);
    group.add(new THREE.Mesh(hemisphere, makeBodyMaterial(bodyColor)));
    group.add(new THREE.Mesh(hemisphere, makeWireMaterial(wireColor, 0.14)));

    const base = new THREE.CircleGeometry(1.55, 64);
    base.rotateX(-Math.PI / 2);
    group.add(new THREE.Mesh(base, makeBodyMaterial(accentColor, 0.82)));

    const rim = new THREE.Mesh(
        new THREE.TorusGeometry(1.55, 0.03, 12, 96),
        new THREE.MeshBasicMaterial({ color: edgeColor, transparent: true, opacity: 0.88 })
    );
    rim.rotation.x = Math.PI / 2;
    group.add(rim);
    group.position.y = -0.22;
    return group;
}

function createHollowHemisphere(palette) {
    const group = new THREE.Group();
    const bodyColor = resolveRoleColor('threeD', 'body', palette.body);
    const accentColor = resolveRoleColor('threeD', 'accent', palette.accent);
    const wireColor = resolveRoleColor('threeD', 'wireframe', palette.wireframe);
    const edgeColor = resolveRoleColor('threeD', 'edges', palette.edges);

    const outerShell = new THREE.SphereGeometry(1.58, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2);
    group.add(new THREE.Mesh(outerShell, makeBodyMaterial(bodyColor, 0.42)));
    group.add(new THREE.Mesh(outerShell, makeWireMaterial(wireColor, 0.16)));

    const innerShell = new THREE.SphereGeometry(1.28, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2);
    const innerMaterial = makeBodyMaterial(accentColor, 0.28);
    innerMaterial.side = THREE.BackSide;
    group.add(new THREE.Mesh(innerShell, innerMaterial));

    const rim = new THREE.Mesh(
        new THREE.TorusGeometry(1.58, 0.03, 12, 96),
        new THREE.MeshBasicMaterial({ color: edgeColor, transparent: true, opacity: 0.88 })
    );
    rim.rotation.x = Math.PI / 2;
    group.add(rim);
    group.position.y = -0.22;
    return group;
}

function disposeObject3D(object) {
    if (!object) return;
    object.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
            const materials = Array.isArray(child.material) ? child.material : [child.material];
            materials.forEach((material) => material.dispose());
        }
    });
    if (object.parent) object.parent.remove(object);
}

function setCurrentMesh(nextMesh) {
    if (threeState.currentMesh) {
        disposeObject3D(threeState.currentMesh);
    }
    threeState.currentMesh = nextMesh;
    threeState.scene.add(nextMesh);
}

function resizeThreeRenderer() {
    if (!threeState.renderer) return;
    const width = dom.canvas3dStage.clientWidth;
    const height = dom.canvas3dStage.clientHeight;
    if (!width || !height) return;
    threeState.renderer.setSize(width, height, false);
    threeState.camera.aspect = width / height;
    threeState.camera.updateProjectionMatrix();
}

function animateThreeScene() {
    requestAnimationFrame(animateThreeScene);
    if (!threeState.renderer) return;
    threeState.controls.update();
    threeState.renderer.render(threeState.scene, threeState.camera);
}

function applySceneAccent(palette) {
    const bodyColor = resolveRoleColor('threeD', 'body', palette.body);
    const wireColor = resolveRoleColor('threeD', 'wireframe', palette.wireframe);
    const edgeColor = resolveRoleColor('threeD', 'edges', palette.edges);
    const accentColor = resolveRoleColor('threeD', 'accent', palette.accent);

    threeState.lights.key.color.set(bodyColor);
    threeState.lights.fill.color.set(wireColor);
    threeState.lights.rim.color.set(accentColor);
    threeState.pedestal.material.color.set(accentColor);
    threeState.halo.material.color.set(edgeColor);

    const gridMaterials = Array.isArray(threeState.grid.material) ? threeState.grid.material : [threeState.grid.material];
    if (gridMaterials[0]) gridMaterials[0].color.set(edgeColor);
    if (gridMaterials[1]) gridMaterials[1].color.set(wireColor);
}

function initThreeScene() {
    const renderer = new THREE.WebGLRenderer({ canvas: dom.threeCanvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0xffffff, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(4.25, 3.1, 4.9);

    const controls = new OrbitControls(camera, dom.threeCanvas);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3;
    controls.maxDistance = 10;
    controls.autoRotate = !PREFERS_REDUCED_MOTION;
    controls.autoRotateSpeed = 0.85;

    scene.add(new THREE.AmbientLight(0xffffff, 1.1));

    const key = new THREE.DirectionalLight(0xf0c3b1, 1.35);
    key.position.set(4, 6, 5);
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xc8deff, 1.0);
    fill.position.set(-5, 2.5, -3);
    scene.add(fill);

    const rim = new THREE.PointLight(0xe2d5fb, 1.0, 18);
    rim.position.set(0, -0.3, 2.6);
    scene.add(rim);

    const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1.95, 2.15, 0.2, 72),
        new THREE.MeshStandardMaterial({ color: 0xf0c3b1, transparent: true, opacity: 0.58, roughness: 0.88, metalness: 0.02 })
    );
    pedestal.position.y = -1.42;
    scene.add(pedestal);

    const halo = new THREE.Mesh(
        new THREE.TorusGeometry(2.26, 0.045, 12, 100),
        new THREE.MeshBasicMaterial({ color: 0xe2d5fb, transparent: true, opacity: 0.52 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = -1.34;
    scene.add(halo);

    const grid = new THREE.GridHelper(6.4, 14, 0xe2d5fb, 0xc8deff);
    grid.position.y = -1.34;
    const gridMaterials = Array.isArray(grid.material) ? grid.material : [grid.material];
    gridMaterials.forEach((material) => {
        material.transparent = true;
        material.opacity = 0.56;
    });
    scene.add(grid);

    threeState.scene = scene;
    threeState.camera = camera;
    threeState.renderer = renderer;
    threeState.controls = controls;
    threeState.grid = grid;
    threeState.pedestal = pedestal;
    threeState.halo = halo;
    threeState.lights = { key, fill, rim };

    resizeThreeRenderer();
    window.addEventListener('resize', resizeThreeRenderer);
    animateThreeScene();
}

function update3DColors(palette) {
    const bodyColor = resolveRoleColor('threeD', 'body', palette.body);
    const wireColor = resolveRoleColor('threeD', 'wireframe', palette.wireframe);
    const edgeColor = resolveRoleColor('threeD', 'edges', palette.edges);

    if (threeState.currentMesh) {
        threeState.currentMesh.traverse((child) => {
            if (child.isMesh && child.material) {
                if (child.material.wireframe) {
                    child.material.color.set(wireColor);
                } else {
                    child.material.color.set(bodyColor);
                }
            } else if (child.isLineSegments && child.material) {
                child.material.color.set(edgeColor);
            }
        });
    }
    applySceneAccent(palette);
}

function render3DShape(shape, palette) {
    const mesh = THREE_RENDERERS[shape.renderConfig.kind](palette);
    mesh.position.y = -0.05;
    setCurrentMesh(mesh);
    applySceneAccent(palette);
    threeState.camera.position.set(4.25, 3.1, 4.9);
    threeState.controls.target.set(0, 0, 0);
    threeState.controls.update();
}

function init() {
    cacheDom();
    renderStats();
    initThreeScene();
    renderSection('twoD');
    renderSection('threeD');
    initNavigation();
}

init();
