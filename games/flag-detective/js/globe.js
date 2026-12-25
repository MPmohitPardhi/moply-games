/* Home-screen globe (Three.js). Falls back to a CSS globe when WebGL/Three.js is unavailable or low-performance mode is on. */
(function () {
  const FD = (window.FD = window.FD || {});
  const EARTH_TEX = 'https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg';
  let state = null;

  function proceduralTexture(T) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const g = c.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#223a7a'); grad.addColorStop(0.5, '#1a2c63'); grad.addColorStop(1, '#17224f');
    g.fillStyle = grad; g.fillRect(0, 0, 1024, 512);
    g.strokeStyle = 'rgba(34,211,238,.28)'; g.lineWidth = 1.5;
    for (let x = 0; x <= 1024; x += 1024 / 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
    for (let y = 0; y <= 512; y += 512 / 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
    const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
  }

  function cssFallback(container) {
    container.innerHTML = '<div class="css-globe" role="img" aria-label="Rotating globe"><div class="css-globe-map"></div></div>';
    return { dispose() { container.innerHTML = ''; }, setActive() {} };
  }

  function mount(container) {
    unmount();
    const s = FD.Storage.data.settings, T = window.THREE;
    if (!T || s.lowPerf) { state = cssFallback(container); return; }
    let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch (e) { state = cssFallback(container); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 1, 0.1, 100); camera.position.set(0, 0.15, 3.6);
    const disposables = [], own = (o) => { disposables.push(o); return o; };

    const globe = new T.Group(); scene.add(globe);
    const mapTex = own(proceduralTexture(T));
    const earthMat = own(new T.MeshStandardMaterial({ map: mapTex, roughness: 0.85, metalness: 0.05 }));
    globe.add(new T.Mesh(own(new T.SphereGeometry(1, 64, 48)), earthMat));
    new T.TextureLoader().setCrossOrigin('anonymous').load(EARTH_TEX, (tex) => { if (state && state.alive) { tex.anisotropy = 4; earthMat.map = tex; earthMat.needsUpdate = true; own(tex); } else tex.dispose(); }, undefined, () => {});
    const atmo = new T.Mesh(own(new T.SphereGeometry(1.09, 48, 32)), own(new T.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.13, side: T.BackSide })));
    scene.add(atmo);
    scene.add(new T.AmbientLight(0xffffff, 0.75));
    const sun = new T.DirectionalLight(0xffffff, 1.1); sun.position.set(3, 2, 4); scene.add(sun);
    const rim = new T.PointLight(0x8b5cf6, 1.2, 12); rim.position.set(-3, -1, 2); scene.add(rim);

    // Stars
    const sp = new Float32Array(300 * 3); for (let i = 0; i < sp.length; i++) sp[i] = (Math.random() - 0.5) * 24;
    const sg = own(new T.BufferGeometry()); sg.setAttribute('position', new T.BufferAttribute(sp, 3));
    scene.add(new T.Points(sg, own(new T.PointsMaterial({ color: 0xa7b1cc, size: 0.03, transparent: true, opacity: 0.7 }))));

    // Floating flag cards (aspect ratio is taken from the real image, so flags are never distorted)
    const orbit = new T.Group(); scene.add(orbit);
    const codes = FD.Rng.shuffle(FD.COUNTRIES.filter((c) => c.tier <= 2 && c.status === 'un')).slice(0, 7).map((c) => c.code);
    const cards = [];
    codes.forEach((code, i) => {
      // SVG flags have no intrinsic size, so rasterise at their true 4:3 ratio first (keeps the artwork undistorted)
      const raster = new Image(); raster.crossOrigin = 'anonymous';
      raster.onload = () => {
        if (!state || !state.alive) return;
        const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240; cv.getContext('2d').drawImage(raster, 0, 0, 320, 240);
        const tex = new T.CanvasTexture(cv), ar = 4 / 3;
        const h = 0.26, geo = own(new T.PlaneGeometry(h * ar, h)), mat = own(new T.MeshBasicMaterial({ map: own(tex), side: T.DoubleSide }));
        const m = new T.Mesh(geo, mat), a = (i / codes.length) * Math.PI * 2, r = 1.55 + (i % 2) * 0.18;
        m.position.set(Math.cos(a) * r, (i % 3 - 1) * 0.45, Math.sin(a) * r); m.userData = { a, r, y: m.position.y, ph: i };
        orbit.add(m); cards.push(m);
      };
      raster.onerror = () => {}; raster.src = FD.flagUrl(code);
    });

    // Drag to rotate
    let drag = false, lastX = 0, vel = 0;
    const el = renderer.domElement; el.style.touchAction = 'pan-y'; el.style.cursor = 'grab';
    const down = (e) => { drag = true; lastX = e.clientX; el.setPointerCapture && el.setPointerCapture(e.pointerId); };
    const move = (e) => { if (!drag) return; const dx = e.clientX - lastX; lastX = e.clientX; globe.rotation.y += dx * 0.006; vel = dx * 0.006; };
    const up = () => { drag = false; };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);

    function resize() {
      const w = container.clientWidth || 300, h = container.clientHeight || 300;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      camera.position.z = w / h < 0.8 ? 4.4 : 3.6;
    }
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro && ro.observe(container); resize();

    let raf = 0, active = true, last = performance.now();
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!active || document.hidden) { last = now; return; }
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const motion = !FD.Storage.data.settings.reduceMotion;
      if (!drag) { vel *= 0.95; globe.rotation.y += (motion ? 0.12 * dt : 0) + vel * 0.5; }
      if (motion) {
        orbit.rotation.y -= 0.07 * dt;
        cards.forEach((m) => { m.position.y = m.userData.y + Math.sin(now / 900 + m.userData.ph) * 0.05; });
      }
      cards.forEach((m) => m.lookAt(camera.position));
      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(frame);

    state = {
      alive: true,
      setActive(v) { active = v; },
      dispose() {
        this.alive = false; cancelAnimationFrame(raf); ro && ro.disconnect();
        el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
        disposables.forEach((d) => d.dispose && d.dispose());
        renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss();
        if (el.parentNode) el.parentNode.removeChild(el);
      }
    };
  }
  function unmount() { if (state) { state.dispose(); state = null; } }
  FD.Globe = { mount, unmount, setActive: (v) => state && state.setActive(v) };
})();
