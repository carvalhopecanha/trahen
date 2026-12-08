(() => {
    'use strict';

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const $ = (s, el = document) => el.querySelector(s);
    const $$ = (s, el = document) => [...el.querySelectorAll(s)];

    $('#year').textContent = new Date().getFullYear();

    /* ---------- Header sólido após o hero ---------- */
    const topbar = $('#topbar');
    const hero = $('.hero');

    /* ---------- Reveal ao entrar na tela ---------- */
    const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
            if (e.isIntersecting) {
                e.target.classList.add('is-in');
                io.unobserve(e.target);
            }
        });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal').forEach((el) => io.observe(el));

    /* ---------- Manifesto palavra por palavra ---------- */
    const manifesto = $('[data-words]');
    const words = manifesto.textContent.trim().split(/\s+/);
    manifesto.innerHTML = words.map((w) => `<span class="w">${w}</span>`).join(' ');
    const wordEls = $$('.w', manifesto);

    /* ---------- Trilha tracejada ---------- */
    const trail = $('.trail');
    const trailLine = $('#trailLine');
    const trailReveal = $('#trailReveal');
    let trailLength = 0;

    function buildTrail() {
        if (getComputedStyle($('.trail__path')).display === 'none') return;
        const box = trail.getBoundingClientRect();
        const pts = $$('[data-pin]', trail).map((pin) => {
            const r = pin.getBoundingClientRect();
            return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2];
        });
        // ponto inicial perto do título
        const head = $('.trail__head', trail).getBoundingClientRect();
        pts.unshift([head.left - box.left + 40, head.bottom - box.top + 10]);

        // Curva suave: Catmull-Rom → Bézier, com desvios para parecer trilha
        const wobble = (i) => (i % 2 ? 1 : -1) * Math.min(120, box.width * 0.08);
        let d = `M${pts[0][0]},${pts[0][1]}`;
        for (let i = 0; i < pts.length - 1; i++) {
            const p0 = pts[i - 1] || pts[i];
            const p1 = pts[i];
            const p2 = pts[i + 1];
            const p3 = pts[i + 2] || p2;
            const t = 0.35;
            const c1 = [p1[0] + (p2[0] - p0[0]) * t + wobble(i), p1[1] + (p2[1] - p0[1]) * t];
            const c2 = [p2[0] - (p3[0] - p1[0]) * t - wobble(i), p2[1] - (p3[1] - p1[1]) * t];
            d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
        }
        trailLine.setAttribute('d', d);
        trailReveal.setAttribute('d', d);
        trailLength = trailReveal.getTotalLength();
        trailReveal.style.strokeDasharray = trailLength;
        updateTrail();
    }

    function updateTrail() {
        if (!trailLength) return;
        const r = trail.getBoundingClientRect();
        const vh = window.innerHeight;
        const p = reduceMotion ? 1 : Math.min(1, Math.max(0, (vh * 0.75 - r.top) / r.height));
        trailReveal.style.strokeDashoffset = trailLength * (1 - p);
    }

    /* ---------- Parallax ---------- */
    const parallaxRoots = $$('[data-parallax-root]');

    function updateParallax() {
        parallaxRoots.forEach((root) => {
            const r = root.getBoundingClientRect();
            if (r.bottom < 0 || r.top > window.innerHeight) return;
            const offset = -r.top; // px rolados dentro da seção
            $$('[data-depth]', root).forEach((el) => {
                const depth = parseFloat(el.dataset.depth);
                el.style.transform = `translate3d(0, ${offset * depth}px, 0)`;
            });
            const content = $('.hero__content', root);
            if (root === hero) content.style.opacity = Math.max(0, 1 - offset / (r.height * 0.6));
        });
    }

    function updateManifesto() {
        const r = manifesto.getBoundingClientRect();
        const vh = window.innerHeight;
        const p = reduceMotion ? 1 : (vh * 0.85 - r.top) / (r.height + vh * 0.35);
        const n = Math.round(Math.min(1, Math.max(0, p)) * wordEls.length);
        wordEls.forEach((w, i) => w.classList.toggle('on', i < n));
    }

    let ticking = false;
    function onScroll() {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            topbar.classList.toggle('is-solid', window.scrollY > hero.offsetHeight - 80);
            if (!reduceMotion) updateParallax();
            updateManifesto();
            updateTrail();
            ticking = false;
        });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => { buildTrail(); onScroll(); });
    window.addEventListener('load', buildTrail);
    if (document.fonts) document.fonts.ready.then(buildTrail);

    buildTrail();
    onScroll();
    window.trahenReady = true;
})();
