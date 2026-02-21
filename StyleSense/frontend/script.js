// Theme Toggle
const themeToggle = document.getElementById('themeToggle');
// Theme Toggle + UI helpers
(() => {
    const themeToggle = document.getElementById('themeToggle');
    const currentTheme = localStorage.getItem('theme') || 'light';
    if (currentTheme === 'dark') {
        document.body.classList.add('dark-theme');
        if (themeToggle) themeToggle.textContent = '☀️';
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const isDark = document.body.classList.toggle('dark-theme');
            localStorage.setItem('theme', isDark ? 'dark' : 'light');
            themeToggle.textContent = isDark ? '☀️' : '🌙';
        });
    }

    window.addEventListener('click', (event) => {
        const modal = document.getElementById('outfitModal');
        if (modal && event.target === modal) modal.style.display = 'none';
    });

    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });

    console.log('✨ StyleSense UI loaded');
})();

// Canvas background: layered particles, color cycling, and interactive effects
(function () {
    // Color palette UI: sync swatches and custom color picker with #colors input
    (function () {
        const palette = document.getElementById('colorPalette');
        const colorsInput = document.getElementById('colors');
        const customColor = document.getElementById('customColor');
        const clearBtn = document.getElementById('clearColors');
        if (!palette || !colorsInput) return;

        const normalize = (hex) => hex.trim().toLowerCase();
        const selected = new Set();

        function updateInput() {
            colorsInput.value = Array.from(selected).join(', ');
            updatePreview();
        }

        function hexToRgb(hex) {
            hex = hex.replace('#','');
            if (hex.length === 3) hex = hex.split('').map(c=>c+c).join('');
            const bigint = parseInt(hex, 16);
            return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
        }

        function luminance(r,g,b){
            const a = [r,g,b].map(v=>{ v/=255; return v<=0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055,2.4); });
            return 0.2126*a[0] + 0.7152*a[1] + 0.0722*a[2];
        }

        function updatePreview(){
            const preview = document.getElementById('colorPreview');
            if (!preview) return;
            const cols = Array.from(selected);
            if (cols.length === 0) {
                preview.style.background = '';
                preview.style.backgroundImage = '';
                return;
            }
            const used = cols.slice(0,3);
            if (used.length === 1) preview.style.background = used[0];
            else preview.style.background = `linear-gradient(135deg, ${used.join(', ')})`;
        }

        function toggleSwatch(swatch, color, markDynamic=false) {
            const key = normalize(color);
            if (selected.has(key)) {
                selected.delete(key);
                swatch.classList.remove('selected');
                if (markDynamic) swatch.remove();
            } else {
                selected.add(key);
                swatch.classList.add('selected');
            }
            updateInput();
        }

        // initialize preset swatches
        palette.querySelectorAll('.swatch').forEach(s => {
            const color = s.dataset.color || s.getAttribute('data-color') || s.style.background;
            s.addEventListener('click', (e) => {
                e.preventDefault();
                toggleSwatch(s, color, false);
            });
        });

        // custom color picker: add as temporary swatch and select
        if (customColor) {
            customColor.addEventListener('input', (e) => {
                const hex = normalize(e.target.value || '');
                if (!hex) return;
                // create a dynamic swatch
                const sw = document.createElement('button');
                sw.type = 'button';
                sw.className = 'swatch selected';
                sw.dataset.color = hex;
                sw.setAttribute('title', hex);
                sw.style.background = hex;
                // insert before the color input in palette
                palette.insertBefore(sw, customColor);
                selected.add(hex);
                sw.addEventListener('click', (ev) => {
                    ev.preventDefault();
                    // clicking custom swatch removes it
                    toggleSwatch(sw, hex, true);
                });
                updateInput();
            });
        }

        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                selected.clear();
                palette.querySelectorAll('.swatch').forEach(s => s.classList.remove('selected'));
                // remove dynamic swatches (those added after page load)
                palette.querySelectorAll('.swatch').forEach(s => {
                    if (!s.dataset || !s.dataset.color) return;
                    // presets have a title attribute; dynamic swatches we add also have title equal to hex, so remove swatches without a known preset color
                    const presetColors = ['#ff7aa2','#ffffff','#000000','#ffc857','#6be3b4','#8ec5ff','#9b84ff','#f093fb',
                                            '#f94144','#f3722c','#f9c74f','#90be6d','#43aa8b','#577590','#b5179e','#ffd6a5','#c4aead','#2a9d8f','#264653','#e76f51'];
                    if (!presetColors.includes((s.dataset.color||'').toLowerCase())) s.remove();
                });
                colorsInput.value = '';
                updatePreview();
            });
        }
    })();
    const canvas = document.getElementById('bg-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w = canvas.width = innerWidth;
    let h = canvas.height = innerHeight;

    const devicePixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * devicePixelRatio);
    canvas.height = Math.floor(h * devicePixelRatio);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.scale(devicePixelRatio, devicePixelRatio);

    const rnd = (min, max) => Math.random() * (max - min) + min;

    const layerConfigs = [
        {countFactor: 0.00006, minR: 30, maxR: 120, alpha: [0.08, 0.22], speed: 0.25},
        {countFactor: 0.00018, minR: 4, maxR: 18, alpha: [0.06, 0.18], speed: 0.6}
    ];

    const layers = layerConfigs.map(cfg => ({cfg, particles: []}));

    function setupParticles() {
        w = innerWidth; h = innerHeight;
        layers.forEach(layer => {
            const target = Math.max(6, Math.floor(w * h * layer.cfg.countFactor));
            layer.particles.length = 0;
            for (let i = 0; i < target; i++) {
                layer.particles.push({
                    x: rnd(0, w),
                    y: rnd(0, h),
                    r: rnd(layer.cfg.minR, layer.cfg.maxR),
                    vx: rnd(-layer.cfg.speed, layer.cfg.speed),
                    vy: rnd(-layer.cfg.speed * 0.4, layer.cfg.speed * 0.4),
                    phase: rnd(0, Math.PI * 2),
                    alpha: rnd(layer.cfg.alpha[0], layer.cfg.alpha[1])
                });
            }
        });
    }

    setupParticles();

    let mouse = {x: -9999, y: -9999, down:false};
    window.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
    window.addEventListener('mouseleave', () => { mouse.x = -9999; mouse.y = -9999; });
    window.addEventListener('resize', () => {
        w = innerWidth; h = innerHeight;
        canvas.width = Math.floor(w * devicePixelRatio);
        canvas.height = Math.floor(h * devicePixelRatio);
        canvas.style.width = w + 'px';
        canvas.style.height = h + 'px';
        ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
        setupParticles();
    });

    let hueBase = 260; // starting hue
    let last = performance.now();

    function draw(now) {
        const dt = (now - last) / 1000; last = now;
        hueBase = (hueBase + dt * 6) % 360; // slow hue rotation

        ctx.clearRect(0, 0, w, h);

        // background soft gradient wash
        const grd = ctx.createLinearGradient(0, 0, w, h);
        grd.addColorStop(0, `hsla(${(hueBase+10)%360},70%,10%,0.02)`);
        grd.addColorStop(1, `hsla(${(hueBase+60)%360},60%,10%,0.02)`);
        ctx.fillStyle = grd;
        ctx.fillRect(0,0,w,h);

        // draw layers: large orbs first
        layers.forEach((layer, li) => {
            for (let p of layer.particles) {
                p.x += p.vx * (1 + Math.sin(p.phase + now * 0.0004) * 0.6) * (li===0?0.45:1);
                p.y += p.vy * (1 + Math.cos(p.phase + now * 0.0006) * 0.4);
                p.phase += 0.002 + (li * 0.001);

                // wrap edges
                if (p.x - p.r > w) p.x = -p.r;
                if (p.x + p.r < 0) p.x = w + p.r;
                if (p.y - p.r > h) p.y = -p.r;
                if (p.y + p.r < 0) p.y = h + p.r;

                // mouse interaction: mild attract/repel
                const dx = p.x - mouse.x;
                const dy = p.y - mouse.y;
                const d2 = dx*dx + dy*dy;
                if (mouse.x > -1000 && d2 < 140000) {
                    const d = Math.sqrt(d2) || 1;
                    const force = (140000 - d2) / 140000;
                    p.x += (dx / d) * force * 6;
                    p.y += (dy / d) * force * 3;
                }

                // color
                const hue = (hueBase + (p.r % 100)) % 360;
                const a = p.alpha;

                // radial gradient
                const g = ctx.createRadialGradient(p.x, p.y, Math.max(2, p.r*0.18), p.x, p.y, p.r);
                g.addColorStop(0, `hsla(${hue},85%,70%,${Math.min(0.95, a*1.2)})`);
                g.addColorStop(0.45, `hsla(${(hue+20)%360},75%,60%,${a*0.7})`);
                g.addColorStop(1, `hsla(${(hue+40)%360},60%,50%,0)`);

                ctx.globalCompositeOperation = 'lighter';
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
                ctx.fill();
                ctx.closePath();
                ctx.globalCompositeOperation = 'source-over';
            }
        });

        // draw subtle connecting lines among smaller particles
        const smallLayer = layers[1];
        ctx.strokeStyle = `hsla(${hueBase},70%,70%,0.06)`;
        ctx.lineWidth = 1;
        for (let i = 0; i < smallLayer.particles.length; i++) {
            const p1 = smallLayer.particles[i];
            for (let j = i+1; j < smallLayer.particles.length; j++) {
                const p2 = smallLayer.particles[j];
                const dx = p1.x - p2.x; const dy = p1.y - p2.y;
                const d2 = dx*dx + dy*dy;
                if (d2 < 9000) {
                    ctx.beginPath();
                    ctx.moveTo(p1.x, p1.y);
                    ctx.lineTo(p2.x, p2.y);
                    ctx.stroke();
                    ctx.closePath();
                }
            }
        }

        requestAnimationFrame(draw);
    }

    requestAnimationFrame(draw);
})();

    // Localized lightweight animation for the form background
    (function initFormAnimation(){
        const fcanvas = document.getElementById('form-bg-canvas');
        const form = document.querySelector('.form-container');
        if (!fcanvas || !form) return;
        const ctxF = fcanvas.getContext('2d');

        function resizeFormCanvas(){
            const rect = form.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            fcanvas.width = Math.floor(rect.width * dpr);
            fcanvas.height = Math.floor(rect.height * dpr);
            fcanvas.style.width = rect.width + 'px';
            fcanvas.style.height = rect.height + 'px';
            ctxF.setTransform(dpr,0,0,dpr,0,0);
        }

        let wF=0, hF=0;
        const orbs = [];
        function initOrbs(){
            const rect = form.getBoundingClientRect();
            wF = rect.width; hF = rect.height;
            orbs.length = 0;
            const count = Math.max(4, Math.floor((wF*hF)/140000));
            for(let i=0;i<count;i++){
                orbs.push({
                    x: Math.random()*wF, y: Math.random()*hF,
                    r: Math.random()*36+20,
                    vx: (Math.random()-0.5)*0.2, vy: (Math.random()-0.5)*0.12,
                    hue: 250 + Math.random()*60, alpha: 0.08+Math.random()*0.22
                });
            }
        }

        resizeFormCanvas();
        initOrbs();
        window.addEventListener('resize', ()=>{ resizeFormCanvas(); initOrbs(); });

        function drawForm(now){
            ctxF.clearRect(0,0,wF,hF);
            for(let o of orbs){
                o.x += o.vx; o.y += o.vy;
                if (o.x - o.r > wF) o.x = -o.r;
                if (o.x + o.r < 0) o.x = wF + o.r;
                if (o.y - o.r > hF) o.y = -o.r;
                if (o.y + o.r < 0) o.y = hF + o.r;

                const g = ctxF.createRadialGradient(o.x, o.y, o.r*0.15, o.x, o.y, o.r);
                g.addColorStop(0, `hsla(${o.hue},80%,70%,${Math.min(0.95,o.alpha*1.2)})`);
                g.addColorStop(0.5, `hsla(${o.hue+20},70%,60%,${o.alpha})`);
                g.addColorStop(1, `hsla(${o.hue+40},60%,50%,0)`);
                ctxF.globalCompositeOperation = 'lighter';
                ctxF.fillStyle = g;
                ctxF.beginPath();
                ctxF.arc(o.x, o.y, o.r, 0, Math.PI*2);
                ctxF.fill();
                ctxF.closePath();
                ctxF.globalCompositeOperation = 'source-over';
            }
            requestAnimationFrame(drawForm);
        }

        requestAnimationFrame(drawForm);
    })();
