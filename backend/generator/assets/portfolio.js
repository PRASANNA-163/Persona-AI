(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- nav: scroll state, burger, active link, progress ---- */
  var nav = $('#nav'), burger = $('#burger'), links = $('#links'), bar = $('#progress');
  function onScroll() {
    var y = window.scrollY, h = document.documentElement.scrollHeight - window.innerHeight;
    nav.classList.toggle('scrolled', y > 24);
    if (bar) bar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (burger) {
    burger.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      burger.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open);
    });
    $$('a', links).forEach(function (a) {
      a.addEventListener('click', function () { links.classList.remove('open'); burger.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); });
    });
  }
  if ('IntersectionObserver' in window) {
    var secs = $$('main section[id]');
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) $$('a', links).forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (s) { spy.observe(s); });
  }

  /* ---- skill icons that failed before the handler existed ---- */
  $$('img.skill-img').forEach(function (i) { if (i.complete && i.naturalWidth === 0 && window.__ie) window.__ie(i); });

  /* ---- typing effect ---- */
  var typed = $('#typed');
  if (typed && typed.dataset.roles) {
    var roles = typed.dataset.roles.split('|').filter(Boolean), ri = 0, ci = 0, del = false;
    if (roles.length > 1 && !reduce) {
      (function tick() {
        var cur = roles[ri];
        typed.textContent = cur.slice(0, ci);
        if (!del && ci < cur.length) { ci++; setTimeout(tick, 70); }
        else if (!del) { del = true; setTimeout(tick, 1600); }
        else if (ci > 0) { ci--; setTimeout(tick, 35); }
        else { del = false; ri = (ri + 1) % roles.length; setTimeout(tick, 300); }
      })();
    }
  }

  /* ---- scroll reveal + counters ---- */
  var revealEls = $$('.sec .title, .sub, .about-text, .photo, .skill, .edu, .slide, .ci, .cform');
  function count(el) {
    var end = parseInt(el.dataset.count, 10) || 0, t0 = null;
    if (reduce || end === 0) { el.textContent = end + (end ? '+' : ''); return; }
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / 1100, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + (p === 1 ? '+' : '');
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window && !reduce) {
    revealEls.forEach(function (e) { e.classList.add('reveal'); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    revealEls.forEach(function (e) { io.observe(e); });
    var co = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { count(e.target); co.unobserve(e.target); } });
    }, { threshold: 0.6 });
    $$('[data-count]').forEach(function (e) { co.observe(e); });
  } else { $$('[data-count]').forEach(count); }

  /* ---- 3D tilt on cards (pointer devices only) ---- */
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    $$('.tilt').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'perspective(800px) rotateY(' + (x * 7) + 'deg) rotateX(' + (-y * 7) + 'deg) translateY(-3px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* ---- project carousel ---- */
  var track = $('#track'), dotsEl = $('#dots');
  if (track) {
    var slides = $$('.slide', track), per = 1, pages = 1, page = 0, timer;
    var step = function () { return slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : track.clientWidth; };
    function calc() {
      per = Math.max(1, Math.round(track.clientWidth / (slides[0].offsetWidth + 22)));
      pages = Math.max(1, slides.length - per + 1);
      if (dotsEl) {
        dotsEl.innerHTML = '';
        for (var i = 0; i < pages; i++) {
          (function (i) {
            var b = document.createElement('button');
            b.setAttribute('aria-label', 'Go to project ' + (i + 1));
            b.addEventListener('click', function () { go(i); restart(); });
            dotsEl.appendChild(b);
          })(i);
        }
      }
      mark();
    }
    function mark() { if (dotsEl) $$('button', dotsEl).forEach(function (b, i) { b.classList.toggle('on', i === page); }); }
    function go(i) { page = (i + pages) % pages; track.scrollTo({ left: page * step(), behavior: reduce ? 'auto' : 'smooth' }); mark(); }
    track.addEventListener('scroll', function () {
      var p = Math.round(track.scrollLeft / (step() || 1));
      if (p !== page && p >= 0 && p < pages) { page = p; mark(); }
    }, { passive: true });
    var prev = $('#prev'), next = $('#next');
    if (prev) prev.addEventListener('click', function () { go(page - 1); restart(); });
    if (next) next.addEventListener('click', function () { go(page + 1); restart(); });
    function restart() { clearInterval(timer); if (!reduce && pages > 1) timer = setInterval(function () { go(page + 1); }, 6000); }
    ['pointerenter', 'touchstart', 'focusin'].forEach(function (ev) { track.addEventListener(ev, function () { clearInterval(timer); }, { passive: true }); });
    ['pointerleave', 'touchend', 'focusout'].forEach(function (ev) { track.addEventListener(ev, restart, { passive: true }); });
    window.addEventListener('resize', function () { calc(); go(Math.min(page, pages - 1)); });
    calc(); restart();
  }

  /* ---- contact form -> mailto ---- */
  var form = $('#cform'), toast = $('#toast');
  function say(msg) { toast.textContent = msg; toast.classList.add('show'); setTimeout(function () { toast.classList.remove('show'); }, 3200); }
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var to = form.dataset.to, d = new FormData(form);
      if (!to) { say('The owner has not added an email address yet.'); return; }
      var body = d.get('message') + '\n\n' + d.get('name') + ' (' + d.get('email') + ')';
      window.location.href = 'mailto:' + to + '?subject=' + encodeURIComponent(d.get('subject')) + '&body=' + encodeURIComponent(body);
      say('Opening your email app...'); form.reset();
    });
  }

  /* ---- 3D background (three.js) ---- */
  function cssVar(n) { return getComputedStyle(document.body).getPropertyValue(n).trim() || '#8b5cf6'; }
  function init3d() {
    var canvas = $('#bg3d');
    if (!canvas || !window.THREE || reduce) return;
    var T = window.THREE, shape = document.body.dataset.shape || 'ico';
    var renderer;
    try { renderer = new T.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true }); } catch (e) { return; }
    var small = window.innerWidth < 700;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    var scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, 0.1, 100);
    cam.position.z = 14;
    var c1 = new T.Color(cssVar('--a1')), c2 = new T.Color(cssVar('--a2'));
    var group = new T.Group(); scene.add(group);
    var geos = {
      ico: function () { return new T.IcosahedronGeometry(1, 0); },
      knot: function () { return new T.TorusKnotGeometry(0.7, 0.22, 90, 12); },
      oct: function () { return new T.OctahedronGeometry(1, 0); },
      sphere: function () { return new T.SphereGeometry(0.9, 18, 14); },
      torus: function () { return new T.TorusGeometry(0.9, 0.28, 12, 28); },
      box: function () { return new T.BoxGeometry(1.3, 1.3, 1.3); }
    };
    var kinds = { ico: ['ico', 'oct'], knot: ['knot', 'torus'], oct: ['oct', 'ico'], sphere: ['sphere', 'torus'], torus: ['torus', 'knot'], box: ['box', 'oct'] }[shape] || ['ico'];
    var n = small ? 9 : 16, meshes = [];
    for (var i = 0; i < n; i++) {
      var g = geos[kinds[i % kinds.length]]();
      var mat = new T.MeshBasicMaterial({ color: i % 2 ? c1 : c2, wireframe: shape !== 'sphere', transparent: true, opacity: 0.55 });
      var m = new T.Mesh(g, mat), s = 0.5 + Math.random() * 1.4;
      m.scale.set(s, s, s);
      m.position.set((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 12 - 4);
      m.userData = { rx: (Math.random() - 0.5) * 0.012, ry: (Math.random() - 0.5) * 0.012, fy: Math.random() * 6, sp: 0.2 + Math.random() * 0.4, y0: m.position.y };
      group.add(m); meshes.push(m);
    }
    // particles
    var pc = small ? 120 : 260, pos = new Float32Array(pc * 3);
    for (var k = 0; k < pc * 3; k++) pos[k] = (Math.random() - 0.5) * 38;
    var pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3));
    var pts = new T.Points(pg, new T.PointsMaterial({ color: c1, size: 0.07, transparent: true, opacity: 0.8 }));
    scene.add(pts);
    function resize() {
      var w = window.innerWidth, h = window.innerHeight;
      renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    }
    resize(); window.addEventListener('resize', resize);
    var mx = 0, my = 0, sy = 0;
    window.addEventListener('pointermove', function (e) { mx = (e.clientX / window.innerWidth - 0.5); my = (e.clientY / window.innerHeight - 0.5); }, { passive: true });
    window.addEventListener('scroll', function () { sy = window.scrollY; }, { passive: true });
    var clock = new T.Clock(), visible = true;
    document.addEventListener('visibilitychange', function () { visible = !document.hidden; if (visible) loop(); });
    function loop() {
      if (!visible) return;
      var t = clock.getElapsedTime();
      meshes.forEach(function (m) {
        m.rotation.x += m.userData.rx; m.rotation.y += m.userData.ry;
        m.position.y = m.userData.y0 + Math.sin(t * m.userData.sp + m.userData.fy) * 0.8;
      });
      pts.rotation.y = t * 0.02;
      group.rotation.y += (mx * 0.5 - group.rotation.y) * 0.03;
      group.rotation.x += (my * 0.3 - group.rotation.x) * 0.03;
      cam.position.y = -sy * 0.004;
      renderer.render(scene, cam);
      requestAnimationFrame(loop);
    }
    loop();
  }
  if (window.THREE) init3d(); else window.addEventListener('load', init3d);
})();
