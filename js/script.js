import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// --- Phase 2: 3D Environment Setup ---

const canvasContainer = document.getElementById('canvas-container');

// Scene, Camera, Renderer
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#050505', 0.02);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 2, 15);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
// Add subtle tone mapping for richer colors
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
canvasContainer.appendChild(renderer.domElement);

// Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.maxDistance = 35;
controls.minDistance = 3;
controls.enablePan = false;
controls.maxPolarAngle = Math.PI / 1.5; // restrict looking too far underneath

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
scene.add(ambientLight);

const mainLight = new THREE.DirectionalLight(0xffffff, 1.5);
mainLight.position.set(10, 20, 10);
scene.add(mainLight);

const pointLight1 = new THREE.PointLight(0x6C63FF, 50, 100);
pointLight1.position.set(5, 5, 5);
scene.add(pointLight1);

const pointLight2 = new THREE.PointLight(0xff0055, 40, 100);
pointLight2.position.set(-8, -5, 2);
scene.add(pointLight2);

// --- Phase 3: Interactive Elements (Projects in 3D) ---

// Floating Background Particles
const particlesGeometry = new THREE.BufferGeometry();
const particlesCount = 1500;
const posArray = new Float32Array(particlesCount * 3);

for(let i = 0; i < particlesCount * 3; i++) {
    posArray[i] = (Math.random() - 0.5) * 60;
}

particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
const particlesMaterial = new THREE.PointsMaterial({
    size: 0.06,
    color: 0x6C63FF,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false
});

const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
scene.add(particlesMesh);

// Group to hold all interactive project cards
const projectGroup = new THREE.Group();
scene.add(projectGroup);

// Project Data
const projects = [
    { 
        id: 1, title: "Neural OS Dashboard", 
        desc: "Implemented a fully dynamic React and Framer Motion frontend reducing load times by 40%.", 
        problem: "Existing SaaS dashboards were slow and lacked premium aesthetics.",
        tech: "React • Framer Motion", category: "Frontend", color: 0x6C63FF, link: "https://github.com", yOffset: 0, geo: 'box' 
    },
    { 
        id: 2, title: "VeriLearn Platform", 
        desc: "Built an AI-driven Node.js backend that analyzes learning behavior in real-time.", 
        problem: "Traditional grading evaluates outcomes, not the actual learning process.",
        tech: "Node.js • AI • Three.js", category: "AI & Backend", color: 0x00d2ff, link: "https://github.com", yOffset: 1, geo: 'torus' 
    },
    { 
        id: 3, title: "Quantum E-Commerce", 
        desc: "Integrated WebGL 3D product previews directly into a Vue-based storefront.", 
        problem: "Customers couldn't visualize products interactively before buying.",
        tech: "Vue • Tailwind • WebGL", category: "Fullstack 3D", color: 0xff0055, link: "https://github.com", yOffset: -1, geo: 'cone' 
    }
];

const cards = [];

projects.forEach((proj, index) => {
    // Dynamically generate different shapes based on the skill/project
    let geo;
    let wireframeGeo;
    
    if (proj.geo === 'box') {
        geo = new THREE.BoxGeometry(2, 2, 2);
        wireframeGeo = new THREE.BoxGeometry(2.05, 2.05, 2.05);
    } else if (proj.geo === 'torus') {
        geo = new THREE.TorusGeometry(1.2, 0.4, 16, 50);
        wireframeGeo = new THREE.TorusGeometry(1.25, 0.45, 16, 50);
    } else {
        geo = new THREE.ConeGeometry(1.5, 2.5, 32);
        wireframeGeo = new THREE.ConeGeometry(1.55, 2.6, 32);
    }
    // Main solid object
    const mat = new THREE.MeshPhysicalMaterial({ 
        color: proj.color,
        metalness: 0.5,
        roughness: 0.2,
        transmission: 0.5, // glass-like
        thickness: 0.5,
        envMapIntensity: 1.0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1
    });
    
    const mesh = new THREE.Mesh(geo, mat);
    
    // Wireframe glow
    const wireMat = new THREE.MeshBasicMaterial({
        color: proj.color,
        wireframe: true,
        transparent: true,
        opacity: 0.15,
        blending: THREE.AdditiveBlending
    });
    const wireMesh = new THREE.Mesh(wireframeGeo, wireMat);
    mesh.add(wireMesh);
    
    // Position them in a dynamic arc
    const angle = (index - 1) * 1.2; 
    const radius = 8;
    
    mesh.position.x = Math.sin(angle) * radius;
    mesh.position.y = proj.yOffset;
    mesh.position.z = Math.cos(angle) * radius - radius + 2;
    
    // Store data for interactions
    mesh.userData = { 
        ...proj, 
        baseY: mesh.position.y,
        baseRotationSpeed: (Math.random() * 0.01) + 0.005,
        rotDir: Math.random() > 0.5 ? 1 : -1
    };
    
    projectGroup.add(mesh);
    cards.push(mesh);
});

// --- Phase 4: Interaction (Raycaster & UI) ---

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

let hoveredCard = null;
let activeCard = null;

// UI Elements
const projectDetails = document.getElementById('project-details');
const projectTitle = document.getElementById('project-title');
const projectProblem = document.getElementById('project-problem');
const projectDesc = document.getElementById('project-desc');
const projectDemo = document.getElementById('project-demo');
const projectGithub = document.getElementById('project-github');
const projectBadges = document.getElementById('project-badges');
const closeBtn = document.getElementById('close-project');
const heroElements = document.querySelector('.landing');
const techTooltip = document.getElementById('tech-tooltip');
const tooltipText = document.getElementById('tooltip-text');

// Custom Cursor
const cursor = document.querySelector('.cursor');
const cursorFollower = document.querySelector('.cursor-follower');

// Add hover effect for clickable elements
document.querySelectorAll('a, button').forEach(el => {
    el.addEventListener('mouseenter', () => document.body.classList.add('interacting'));
    el.addEventListener('mouseleave', () => document.body.classList.remove('interacting'));
});

window.addEventListener('mousemove', (event) => {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    
    // Custom cursor movement
    if(cursor && cursorFollower) {
        gsap.to(cursor, { x: event.clientX, y: event.clientY, duration: 0.1 });
        gsap.to(cursorFollower, { x: event.clientX, y: event.clientY, duration: 0.3 });
    }

    // Interactive Light (Depth)
    gsap.to(mainLight.position, { x: 10 + mouse.x * 5, y: 20 + mouse.y * 5, duration: 0.5 });
    gsap.to(pointLight1.position, { x: 5 + mouse.x * 3, y: 5 + mouse.y * 3, duration: 0.5 });

    // Update tooltip position
    if (techTooltip) {
        techTooltip.style.left = event.clientX + 'px';
        techTooltip.style.top = event.clientY + 'px';
    }
});

// Handle Clicks
window.addEventListener('click', () => {
    if (hoveredCard && hoveredCard !== activeCard) {
        activeCard = hoveredCard;
        const data = activeCard.userData;
        
        // Show UI
        projectTitle.innerText = data.title;
        projectProblem.innerText = data.problem;
        projectDesc.innerText = data.desc;
        projectDemo.href = data.link;
        projectGithub.href = data.link;
        
        // Setup Badges
        projectBadges.innerHTML = '';
        data.tech.split('•').forEach(t => {
            const span = document.createElement('span');
            span.className = 'badge';
            span.innerText = t.trim();
            projectBadges.appendChild(span);
        });

        projectDetails.classList.add('active');
        
        // Hide tooltip
        techTooltip.classList.remove('visible');
        
        // Fade out hero text slightly
        gsap.to(heroElements, { opacity: 0, duration: 0.5, pointerEvents: 'none' });
        
        // Move camera to focus on object
        // We want object to be on the left side of the screen, so camera moves right
        gsap.to(camera.position, {
            x: activeCard.position.x + 3,
            y: activeCard.position.y + 1,
            z: activeCard.position.z + 6,
            duration: 1.5,
            ease: "power3.inOut"
        });
        
        gsap.to(controls.target, {
            x: activeCard.position.x,
            y: activeCard.position.y,
            z: activeCard.position.z,
            duration: 1.5,
            ease: "power3.inOut"
        });
    }
});

// Close Project View
closeBtn.addEventListener('click', (e) => {
    e.preventDefault();
    projectDetails.classList.remove('active');
    activeCard = null;
    
    // Bring back hero text
    gsap.to(heroElements, { opacity: 1, duration: 0.5, pointerEvents: 'auto', delay: 0.5 });
    
    // Reset camera
    gsap.to(camera.position, {
        x: 0,
        y: 2,
        z: 15,
        duration: 1.5,
        ease: "power3.inOut"
    });
    
    gsap.to(controls.target, {
        x: 0,
        y: 0,
        z: 0,
        duration: 1.5,
        ease: "power3.inOut"
    });
});

// --- Phase 5: Animation Loop ---

const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    
    const elapsedTime = clock.getElapsedTime();

    // Subtle background movement
    particlesMesh.rotation.y = elapsedTime * 0.02;
    particlesMesh.rotation.x = Math.sin(elapsedTime * 0.05) * 0.05;

    // Object animations
    cards.forEach((card, i) => {
        // Floating motion
        if (card !== activeCard) {
            card.position.y = card.userData.baseY + Math.sin(elapsedTime * 1.5 + i) * 0.3;
        } else {
            // Active card floats slightly higher and smoother
            card.position.y = THREE.MathUtils.lerp(card.position.y, card.userData.baseY + 0.5 + Math.sin(elapsedTime * 2) * 0.1, 0.05);
        }
        
        // Continuous rotation
        card.rotation.y += card.userData.baseRotationSpeed * card.userData.rotDir;
        card.rotation.x += card.userData.baseRotationSpeed * 0.5;
    });

    // Raycasting for hover (only if no active card or if we want to allow switching)
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(cards, false);

    if (intersects.length > 0) {
        if (hoveredCard !== intersects[0].object && !activeCard) {
            // Reset previous
            if (hoveredCard) {
                gsap.to(hoveredCard.scale, { x: 1, y: 1, z: 1, duration: 0.4, ease: "back.out(1.7)" });
                gsap.to(hoveredCard.children[0].material, { opacity: 0.15, duration: 0.3 });
            }
            
            // Set new
            hoveredCard = intersects[0].object;
            gsap.to(hoveredCard.scale, { x: 1.2, y: 1.2, z: 1.2, duration: 0.4, ease: "back.out(1.7)" });
            gsap.to(hoveredCard.children[0].material, { opacity: 0.5, duration: 0.3 });
            document.body.style.cursor = 'pointer';
            
            // Show tooltip
            tooltipText.innerHTML = `<strong>${hoveredCard.userData.category}</strong><br/>${hoveredCard.userData.tech}`;
            techTooltip.classList.add('visible');
        }
    } else {
        if (hoveredCard && !activeCard) {
            gsap.to(hoveredCard.scale, { x: 1, y: 1, z: 1, duration: 0.4, ease: "back.out(1.7)" });
            gsap.to(hoveredCard.children[0].material, { opacity: 0.15, duration: 0.3 });
            hoveredCard = null;
            document.body.style.cursor = 'default';
            
            // Hide tooltip
            techTooltip.classList.remove('visible');
        }
    }

    controls.update();
    renderer.render(scene, camera);
}

animate();

// --- Phase 5: Responsiveness ---

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// --- Phase 6: GSAP Entrance Animations & Navbar Scroll ---

// Animate hero text on load
gsap.fromTo('.gsap-reveal', 
    { y: 40, autoAlpha: 0 }, 
    { y: 0, autoAlpha: 1, duration: 1.2, stagger: 0.2, ease: "power3.out", delay: 0.5 }
);

// Navbar Blur & Parallax on Scroll
const navbar = document.querySelector('.navbar');
window.addEventListener('scroll', () => {
    // Navbar
    if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
    
    // Parallax stars
    particlesMesh.position.y = window.scrollY * 0.005;
});

// --- Phase 7: AI Chat & Terminal ---

// AI Chat
const aiChatBtn = document.getElementById('ai-chat-btn');
const aiChatWindow = document.getElementById('ai-chat-window');
const closeChat = document.getElementById('close-chat');
const chatInput = document.getElementById('chat-input');
const sendChat = document.getElementById('send-chat');
const chatBody = document.getElementById('chat-body');

aiChatBtn.addEventListener('click', () => aiChatWindow.classList.toggle('active'));
closeChat.addEventListener('click', () => aiChatWindow.classList.remove('active'));

function handleChat() {
    const val = chatInput.value.trim();
    if(!val) return;
    
    // User msg
    const userMsg = document.createElement('div');
    userMsg.className = 'msg user';
    userMsg.innerText = val;
    chatBody.appendChild(userMsg);
    chatInput.value = '';
    
    // AI response
    setTimeout(() => {
        const aiMsg = document.createElement('div');
        aiMsg.className = 'msg ai';
        let reply = "That's interesting! I'm an AI assistant. Samiran is currently focused on building next-generation web apps.";
        const text = val.toLowerCase();
        
        if(text.includes('skill')) reply = "Samiran specializes in React, Node.js, Three.js, GSAP, and AI Integrations.";
        else if(text.includes('project')) reply = "Check out the Neural OS Dashboard or VeriLearn Platform. Just click the floating 3D objects!";
        else if(text.includes('contact') || text.includes('hire') || text.includes('email')) reply = "You can reach out via the Contact section below!";
        
        aiMsg.innerText = reply;
        chatBody.appendChild(aiMsg);
        chatBody.scrollTop = chatBody.scrollHeight;
    }, 600);
}

sendChat.addEventListener('click', handleChat);
chatInput.addEventListener('keydown', (e) => { if(e.key === 'Enter') handleChat(); });

// Chat Suggestions binding
document.querySelectorAll('.suggestion-chip').forEach(chip => {
    chip.addEventListener('click', (e) => {
        chatInput.value = e.target.innerText;
        handleChat();
        e.target.style.display = 'none';
    });
});

// Skills Interaction
document.querySelectorAll('.skill-pill').forEach(pill => {
    pill.addEventListener('mouseenter', () => {
        // Spin all cards when hovering a skill pill
        cards.forEach((card, idx) => {
            gsap.to(card.rotation, { y: card.rotation.y + Math.PI, duration: 0.8, ease: "power2.out", delay: idx * 0.1 });
        });
    });
});

// Terminal Mode
const termToggle = document.getElementById('term-toggle');
const termOverlay = document.getElementById('terminal-overlay');
const closeTerm = document.getElementById('close-term');
const termInput = document.getElementById('term-input');
const termBody = document.getElementById('term-body');

termToggle.addEventListener('click', () => {
    termOverlay.classList.remove('hidden');
    document.body.classList.add('terminal-active');
    termInput.focus();
});

closeTerm.addEventListener('click', () => {
    termOverlay.classList.add('hidden');
    document.body.classList.remove('terminal-active');
});

termInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        const val = termInput.value.trim().toLowerCase();
        const newLine = document.createElement('div');
        newLine.innerHTML = `<span class="prompt">guest@portfolio:~$</span> ${val}`;
        termBody.insertBefore(newLine, termInput.closest('.term-line'));
        
        if (val === 'clear') { 
            termBody.innerHTML = ''; 
            termBody.appendChild(termInput.closest('.term-line')); 
            termInput.value = ''; 
            return; 
        }
        
        const response = document.createElement('div');
        if (val === 'help') response.innerText = "Available commands: about, projects, skills, clear";
        else if (val === 'about') response.innerText = "Hi, I'm Samiran. I build AI-powered web experiences. I started by tweaking game scripts and now I'm building magical interfaces.";
        else if (val === 'projects') response.innerText = "1. Neural OS\n2. VeriLearn\n3. Quantum E-Commerce\n(Exit terminal to see 3D views)";
        else if (val === 'skills') response.innerText = "React, Node.js, Three.js, GSAP, Tailwind CSS, Python";
        else if (val !== '') response.innerText = `Command not found: ${val}. Type 'help' for available commands.`;
        
        if (val !== '') termBody.insertBefore(response, termInput.closest('.term-line'));
        
        termInput.value = '';
        termBody.scrollTop = termBody.scrollHeight;
    }
});
