/**
 * EDO PERIOD STATE MAP — FUSHIKAI AESTHETIC
 * Minimalist Japanese generative art prototype
 */

// ===========================
// COLOR PALETTE
// ===========================
const COLORS = {
    bg: '#0F1A24',
    line: '#E5DCC4',
    sumi: '#2B2B2B',
    beni: '#B43A3A',
    aomidori: '#6A8E7F'
};

// ===========================
// GLOBAL STATE
// ===========================
const state = {
    year: 1603,
    baseParams: {},
    activeFactors: new Set(),
    factorDeltas: {},
    finalParams: {},
    animationTime: 0,
    transitionProgress: 1
};

// ===========================
// PARAMETER SYSTEM
// ===========================

/**
 * Calculate base parameters from historical year
 * Maps 1600-1868 to various Edo cultural dimensions
 */
function calculateBaseParams(year) {
    // Normalize year to 0-1 range
    const t = (year - 1600) / (1868 - 1600);

    // Historical curves for different parameters
    return {
        // Samurai power: starts high, gradually declines with brief resurgence
        samuraiPower: 0.9 - t * 0.3 + Math.sin(t * Math.PI * 2) * 0.05,

        // Merchant class: rises exponentially mid-period
        merchantInfluence: Math.pow(t, 1.5) * 0.8 + 0.1,

        // Urbanization: steady rise, accelerates after 1700
        urbanDensity: t > 0.37 ? 0.3 + (t - 0.37) * 1.1 : t * 0.8,

        // Censorship: peaks mid-period, loosens slightly late
        censorship: Math.sin(t * Math.PI) * 0.7 + 0.2,

        // Cultural openness: inverse of censorship with late surge
        culturalOpenness: 0.4 + (1 - Math.sin(t * Math.PI)) * 0.3 + (t > 0.8 ? (t - 0.8) * 2 : 0),

        // Social stability: high early, dips mid, crisis late
        socialStability: 0.85 - t * 0.5 - (t > 0.65 ? Math.pow((t - 0.65) * 3, 2) * 0.3 : 0),

        // Spiritual intensity: starts high, gradual decline
        spiritualIntensity: 0.8 - t * 0.4,

        // Rural vs Urban: shifts toward urban over time
        ruralUrbanBalance: 0.8 - t * 0.6,

        // Cultural refinement: peaks in golden age (1700s)
        culturalRefinement: Math.sin(t * Math.PI) * 0.6 + 0.3
    };
}

/**
 * Define factor deltas - how each factor button modifies parameters
 */
const FACTOR_DELTAS = {
    merchant: {
        merchantInfluence: 0.25,
        urbanDensity: 0.15,
        culturalOpenness: 0.1,
        samuraiPower: -0.1
    },
    censorship: {
        censorship: 0.3,
        culturalOpenness: -0.25,
        culturalRefinement: -0.15,
        socialStability: 0.05
    },
    samurai: {
        samuraiPower: -0.2,
        merchantInfluence: 0.1,
        socialStability: -0.1,
        culturalOpenness: 0.15
    },
    culture: {
        culturalOpenness: 0.3,
        culturalRefinement: 0.2,
        censorship: -0.2,
        urbanDensity: 0.1
    },
    instability: {
        socialStability: -0.3,
        censorship: 0.15,
        samuraiPower: -0.1,
        merchantInfluence: 0.1
    }
};

/**
 * Compute final parameters by applying factor deltas
 */
function computeFinalParams() {
    const final = { ...state.baseParams };

    // Apply each active factor's deltas
    state.activeFactors.forEach(factor => {
        const deltas = FACTOR_DELTAS[factor];
        if (deltas) {
            Object.keys(deltas).forEach(param => {
                final[param] = Math.max(0, Math.min(1, final[param] + deltas[param]));
            });
        }
    });

    return final;
}

/**
 * Smoothly interpolate between current and target parameters
 */
function interpolateParams(current, target, alpha) {
    const result = {};
    Object.keys(target).forEach(key => {
        const curr = current[key] || 0;
        result[key] = curr + (target[key] - curr) * alpha;
    });
    return result;
}

// ===========================
// UI CONTROLS
// ===========================

function initControls() {
    const slider = document.getElementById('timelineSlider');
    const yearDisplay = document.getElementById('yearDisplay');
    const factorButtons = document.querySelectorAll('.factor-btn');

    // Timeline slider
    slider.addEventListener('input', (e) => {
        state.year = parseInt(e.target.value);
        yearDisplay.textContent = state.year;
        state.baseParams = calculateBaseParams(state.year);
        state.transitionProgress = 0; // Trigger smooth transition
    });

    // Factor buttons
    factorButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const factor = btn.dataset.factor;

            if (state.activeFactors.has(factor)) {
                state.activeFactors.delete(factor);
                btn.classList.remove('active');
            } else {
                state.activeFactors.add(factor);
                btn.classList.add('active');
            }

            state.transitionProgress = 0; // Trigger smooth transition
            updateActiveFactorsDisplay();
        });
    });

    // Initialize
    state.baseParams = calculateBaseParams(state.year);
    state.finalParams = computeFinalParams();
}

function updateActiveFactorsDisplay() {
    const container = document.getElementById('activeFactors');
    container.innerHTML = '';

    state.activeFactors.forEach(factor => {
        const tag = document.createElement('div');
        tag.className = 'active-factor-tag';
        tag.textContent = factor;
        container.appendChild(tag);
    });
}

// ===========================
// STATE MAP CANVAS
// ===========================

class StateMap {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.resize();
        this.nodes = [];
        this.connections = [];
        this.time = 0;

        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        this.canvas.width = this.canvas.offsetWidth * window.devicePixelRatio;
        this.canvas.height = this.canvas.offsetHeight * window.devicePixelRatio;
        this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        this.width = this.canvas.offsetWidth;
        this.height = this.canvas.offsetHeight;
        this.centerX = this.width / 2;
        this.centerY = this.height / 2;
    }

    /**
     * Generate nodes based on parameters
     */
    generateNodes(params) {
        const nodes = [];
        const layers = 3 + Math.floor(params.urbanDensity * 2); // 3-5 layers

        for (let layer = 0; layer < layers; layer++) {
            const radius = 80 + layer * (60 + params.merchantInfluence * 40);
            const nodesInLayer = 4 + Math.floor(layer * (2 + params.urbanDensity * 3));

            // Symmetry influenced by samurai power (rigid) vs cultural openness (loose)
            const symmetry = params.samuraiPower * 0.8 + 0.2;
            const angleVariation = (1 - symmetry) * 0.3;

            for (let i = 0; i < nodesInLayer; i++) {
                const baseAngle = (i / nodesInLayer) * Math.PI * 2;
                const angleOffset = (Math.random() - 0.5) * angleVariation;
                const angle = baseAngle + angleOffset;

                const radiusVariation = (Math.random() - 0.5) * 20 * (1 - params.socialStability);

                nodes.push({
                    x: Math.cos(angle) * (radius + radiusVariation),
                    y: Math.sin(angle) * (radius + radiusVariation),
                    size: 2 + layer * 0.5 + params.culturalRefinement * 2,
                    layer: layer,
                    angle: angle,
                    speed: 0.05 + Math.random() * 0.05,
                    phase: Math.random() * Math.PI * 2
                });
            }
        }

        return nodes;
    }

    /**
     * Generate connections between nodes
     */
    generateConnections(nodes, params) {
        const connections = [];
        const density = 0.3 + params.merchantInfluence * 0.4;
        const maxConnections = Math.floor(nodes.length * density);

        for (let i = 0; i < nodes.length; i++) {
            const node1 = nodes[i];
            let connectionCount = 0;

            for (let j = i + 1; j < nodes.length && connectionCount < 3; j++) {
                const node2 = nodes[j];
                const dist = Math.hypot(node2.x - node1.x, node2.y - node1.y);

                // Connect based on distance and parameters
                const shouldConnect =
                    Math.random() < density &&
                    dist < 200 + params.culturalOpenness * 150;

                if (shouldConnect && connections.length < maxConnections) {
                    connections.push({
                        from: i,
                        to: j,
                        strength: 0.3 + params.culturalRefinement * 0.5,
                        curvature: (Math.random() - 0.5) * (1 - params.censorship)
                    });
                    connectionCount++;
                }
            }
        }

        return connections;
    }

    /**
     * Update animation
     */
    update(params, deltaTime) {
        this.time += deltaTime * (0.3 + params.culturalOpenness * 0.3);

        // Regenerate structure if parameters changed significantly
        if (this.nodes.length === 0 || state.transitionProgress < 0.5) {
            this.nodes = this.generateNodes(params);
            this.connections = this.generateConnections(this.nodes, params);
        }

        // Gentle breathing motion
        this.nodes.forEach(node => {
            const breathe = Math.sin(this.time * node.speed + node.phase) * 2;
            node.currentX = node.x + breathe * (1 - params.socialStability);
            node.currentY = node.y + breathe * (1 - params.socialStability) * 0.7;
        });
    }

    /**
     * Render the state map
     */
    render(params) {
        const ctx = this.ctx;

        // Clear
        ctx.clearRect(0, 0, this.width, this.height);

        ctx.save();
        ctx.translate(this.centerX, this.centerY);

        // Draw connections first (background)
        this.connections.forEach(conn => {
            const node1 = this.nodes[conn.from];
            const node2 = this.nodes[conn.to];

            if (!node1 || !node2) return;

            const alpha = conn.strength * (0.15 + params.culturalRefinement * 0.15);

            ctx.strokeStyle = `rgba(229, 220, 196, ${alpha})`;
            ctx.lineWidth = 1.3;
            ctx.lineCap = 'round';

            ctx.beginPath();
            ctx.moveTo(node1.currentX, node1.currentY);

            // Curved line (Bezier) for organic feel
            if (Math.abs(conn.curvature) > 0.1) {
                const midX = (node1.currentX + node2.currentX) / 2;
                const midY = (node1.currentY + node2.currentY) / 2;
                const cpX = midX + conn.curvature * 50;
                const cpY = midY + conn.curvature * 50;
                ctx.quadraticCurveTo(cpX, cpY, node2.currentX, node2.currentY);
            } else {
                ctx.lineTo(node2.currentX, node2.currentY);
            }

            ctx.stroke();
        });

        // Draw nodes (foreground)
        this.nodes.forEach(node => {
            const alpha = 0.6 + params.spiritualIntensity * 0.3;

            // Outer glow
            const gradient = ctx.createRadialGradient(
                node.currentX, node.currentY, 0,
                node.currentX, node.currentY, node.size * 3
            );
            gradient.addColorStop(0, `rgba(229, 220, 196, ${alpha * 0.3})`);
            gradient.addColorStop(1, 'rgba(229, 220, 196, 0)');

            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(node.currentX, node.currentY, node.size * 3, 0, Math.PI * 2);
            ctx.fill();

            // Core node
            ctx.fillStyle = `rgba(229, 220, 196, ${alpha})`;
            ctx.beginPath();
            ctx.arc(node.currentX, node.currentY, node.size, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.restore();
    }
}

// ===========================
// PARTICLE CREST CANVAS
// ===========================

class ParticleCrest {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.resize();
        this.particles = [];
        this.time = 0;

        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        this.canvas.width = this.canvas.offsetWidth * window.devicePixelRatio;
        this.canvas.height = this.canvas.offsetHeight * window.devicePixelRatio;
        this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        this.width = this.canvas.offsetWidth;
        this.height = this.canvas.offsetHeight;
        this.centerX = this.width / 2;
        this.centerY = this.height / 2;
    }

    /**
     * Generate particles based on parameters
     */
    generateParticles(params) {
        const particles = [];

        // Particle count influenced by cultural openness and merchant power
        const baseCount = 60;
        const count = Math.floor(baseCount * (0.7 + params.culturalOpenness * 0.5));

        // Radial symmetry patterns (kamon-inspired)
        const symmetryFolds = Math.floor(4 + params.samuraiPower * 4); // 4-8 folds

        for (let fold = 0; fold < symmetryFolds; fold++) {
            const baseAngle = (fold / symmetryFolds) * Math.PI * 2;

            const particlesPerFold = Math.floor(count / symmetryFolds);

            for (let i = 0; i < particlesPerFold; i++) {
                const t = i / particlesPerFold;

                // Spiral outward with curves
                const radius = 20 + t * (this.width * 0.35);
                const angleOffset = t * Math.PI * 0.5 * (params.culturalOpenness - 0.5);
                const angle = baseAngle + angleOffset;

                particles.push({
                    baseRadius: radius,
                    baseAngle: angle,
                    size: 1.5 + Math.random() * 1,
                    speed: 0.3 + Math.random() * 0.2,
                    phase: Math.random() * Math.PI * 2,
                    breathAmplitude: 2 + t * 5
                });
            }
        }

        return particles;
    }

    /**
     * Update animation
     */
    update(params, deltaTime) {
        this.time += deltaTime * (0.4 + params.merchantInfluence * 0.3);

        // Regenerate if needed
        if (this.particles.length === 0 || state.transitionProgress < 0.5) {
            this.particles = this.generateParticles(params);
        }

        // Animate particles along their paths
        this.particles.forEach(p => {
            // Breathing expansion/contraction
            const breathe = Math.sin(this.time * p.speed + p.phase) * p.breathAmplitude;
            p.currentRadius = p.baseRadius + breathe;

            // Slow rotation for openness
            const rotation = this.time * 0.05 * params.culturalOpenness;
            p.currentAngle = p.baseAngle + rotation;

            // Subtle vibration for instability
            const vibration = (1 - params.socialStability) * 0.5;
            p.vibrateX = (Math.random() - 0.5) * vibration;
            p.vibrateY = (Math.random() - 0.5) * vibration;
        });
    }

    /**
     * Render the particle crest
     */
    render(params) {
        const ctx = this.ctx;

        // Clear
        ctx.clearRect(0, 0, this.width, this.height);

        ctx.save();
        ctx.translate(this.centerX, this.centerY);

        // Draw particles
        this.particles.forEach(p => {
            const x = Math.cos(p.currentAngle) * p.currentRadius + p.vibrateX;
            const y = Math.sin(p.currentAngle) * p.currentRadius + p.vibrateY;

            const alpha = 0.4 + params.spiritualIntensity * 0.3;

            // Subtle glow
            const gradient = ctx.createRadialGradient(x, y, 0, x, y, p.size * 2);
            gradient.addColorStop(0, `rgba(229, 220, 196, ${alpha})`);
            gradient.addColorStop(1, 'rgba(229, 220, 196, 0)');

            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(x, y, p.size * 2, 0, Math.PI * 2);
            ctx.fill();

            // Core
            ctx.fillStyle = `rgba(229, 220, 196, ${alpha * 1.2})`;
            ctx.beginPath();
            ctx.arc(x, y, p.size, 0, Math.PI * 2);
            ctx.fill();
        });

        // Optional: Central circle (kamon core)
        ctx.strokeStyle = `rgba(229, 220, 196, 0.3)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
    }
}

// ===========================
// ANIMATION LOOP
// ===========================

let stateMap, particleCrest;
let lastTime = performance.now();

function animate(currentTime) {
    const deltaTime = (currentTime - lastTime) / 1000;
    lastTime = currentTime;

    // Update transition progress
    if (state.transitionProgress < 1) {
        state.transitionProgress = Math.min(1, state.transitionProgress + deltaTime / 2); // 2 second transition
    }

    // Smooth interpolation
    const targetParams = computeFinalParams();
    state.finalParams = interpolateParams(
        state.finalParams,
        targetParams,
        state.transitionProgress
    );

    // Update and render
    stateMap.update(state.finalParams, deltaTime);
    stateMap.render(state.finalParams);

    particleCrest.update(state.finalParams, deltaTime);
    particleCrest.render(state.finalParams);

    state.animationTime += deltaTime;

    requestAnimationFrame(animate);
}

// ===========================
// INITIALIZATION
// ===========================

function init() {
    // Initialize controls
    initControls();

    // Initialize canvases
    const stateMapCanvas = document.getElementById('stateMap');
    const particleCrestCanvas = document.getElementById('particleCrest');

    stateMap = new StateMap(stateMapCanvas);
    particleCrest = new ParticleCrest(particleCrestCanvas);

    // Start animation loop
    requestAnimationFrame(animate);

    console.log('Edo Period State Map initialized — Fushikai aesthetic');
}

// Start when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
