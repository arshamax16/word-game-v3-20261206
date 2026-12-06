// The 3D scene: planet, orbiting letter orbs, the incoming comet, stars and
// launch bursts. Built on the vendored three.min.js (global THREE).
(function (global) {
  function letterTexture(letter, used) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2);
    g.fillStyle = used ? '#2a3355' : '#1c2a6b'; g.fill();
    g.lineWidth = 5; g.strokeStyle = used ? '#44507a' : '#ffd34d'; g.stroke();
    g.fillStyle = used ? '#5a6a9a' : '#ffffff';
    g.font = 'bold 64px Trebuchet MS, Verdana, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(letter, 64, 68);
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  function makeOrbit(canvas) {
    const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050514);
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 120);
    camera.position.set(0, 7.5, 15);
    camera.lookAt(0, 0.5, 0);

    scene.add(new THREE.AmbientLight(0x8899ff, 0.75));
    const sun = new THREE.PointLight(0xffffff, 1.4, 0);
    sun.position.set(6, 10, 8);
    scene.add(sun);

    // Stars.
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(420 * 3);
    for (let i = 0; i < 420; i++) {
      const r = 30 + Math.random() * 45;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      starPos[i * 3 + 1] = r * Math.cos(ph) * 0.6;
      starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18 })));

    // The planet.
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 40, 40),
      new THREE.MeshStandardMaterial({ color: 0x2a9d8f, roughness: 0.65, metalness: 0.15 }),
    );
    scene.add(planet);
    const planetWire = new THREE.Mesh(
      new THREE.SphereGeometry(2.32, 18, 18),
      new THREE.MeshBasicMaterial({ color: 0x7ef0d4, wireframe: true, transparent: true, opacity: 0.25 }),
    );
    scene.add(planetWire);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(3.1, 0.07, 10, 80),
      new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.6 }),
    );
    ring.rotation.x = Math.PI / 2.6;
    scene.add(ring);

    // The comet: a burning head, a light and a short trail.
    const cometHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 20, 20),
      new THREE.MeshStandardMaterial({ color: 0xff6a2a, emissive: 0xff4400, emissiveIntensity: 1.4 }),
    );
    scene.add(cometHead);
    const cometLight = new THREE.PointLight(0xff7733, 2.2, 12);
    scene.add(cometLight);
    const trailGeo = new THREE.BufferGeometry();
    const trailPos = new Float32Array(24 * 3);
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
    const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0xff9d4d, transparent: true, opacity: 0.8 }));
    scene.add(trail);
    const trailPts = [];

    // Launch burst particles.
    const burstGeo = new THREE.BufferGeometry();
    const burstPos = new Float32Array(40 * 3);
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
    const burst = new THREE.Points(burstGeo, new THREE.PointsMaterial({ color: 0xffd34d, size: 0.3, transparent: true, opacity: 0 }));
    scene.add(burst);
    let burstLife = 0;
    const burstVel = [];
    for (let i = 0; i < 40; i++) burstVel.push([0, 0, 0]);

    // The 12 letter orbs on two rings. Each orb is a small sphere (the accurate
    // raycast target) with its letter disc floating just in front of it: the
    // disc must sit outside the sphere's front surface, or the sphere hides
    // the letter (a sprite at the same spot is occluded by its own sphere).
    const orbs = [];
    for (let i = 0; i < 12; i++) {
      const inner = i < 6;
      const group = new THREE.Group();
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.52, 18, 18),
        new THREE.MeshStandardMaterial({ color: 0x223377, roughness: 0.4, metalness: 0.3, transparent: true }),
      );
      group.add(sphere);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: letterTexture('?', false), transparent: true }));
      sprite.scale.set(1.6, 1.6, 1);
      sprite.position.z = 0.75;
      group.add(sprite);
      scene.add(group);
      orbs.push({
        letter: '?', group: group, sphere: sphere, sprite: sprite,
        angle: (i % 6) * (Math.PI / 3) + (inner ? 0 : Math.PI / 6),
        radius: inner ? 4.4 : 6.0, speed: (inner ? 0.22 : -0.15) * (1 + (i % 3) * 0.08),
        used: false, baseY: inner ? 0.9 : -0.6,
      });
    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    function resize(w, h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    function setTray(tray) {
      for (let i = 0; i < orbs.length; i++) {
        const o = orbs[i];
        o.letter = tray[i];
        o.used = false;
        o.sprite.material.map = letterTexture(tray[i], false);
        o.sprite.material.opacity = 1;
        o.sphere.material.opacity = 1;
      }
    }

    function setUsed(index, used) {
      const o = orbs[index];
      if (!o) return;
      o.used = used;
      o.sprite.material.map = letterTexture(o.letter, used);
      o.sprite.material.opacity = used ? 0.3 : 1;
      o.sphere.material.opacity = used ? 0.25 : 1;
    }

    function launchBurst() {
      for (let i = 0; i < 40; i++) {
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        const sp = 3 + Math.random() * 5;
        burstVel[i] = [Math.sin(ph) * Math.cos(th) * sp, Math.cos(ph) * sp * 0.7 + 1.5, Math.sin(ph) * Math.sin(th) * sp];
        burstPos[i * 3] = 0; burstPos[i * 3 + 1] = 0.5; burstPos[i * 3 + 2] = 0;
      }
      burstGeo.attributes.position.needsUpdate = true;
      burst.material.opacity = 1;
      burstLife = 0.7;
    }

    // distance 0..100 -> comet position: 100 far away, 0 touching the planet.
    function cometPosition(distance) {
      const t = distance / 100;
      const far = { x: 10.5, y: 8.5, z: -5 };
      const near = { x: 2.0, y: 1.6, z: 0.5 };
      return {
        x: near.x + (far.x - near.x) * t,
        y: near.y + (far.y - near.y) * t,
        z: near.z + (far.z - near.z) * t,
      };
    }

    function setComet(distance) {
      const p = cometPosition(distance);
      cometHead.position.set(p.x, p.y, p.z);
      cometLight.position.set(p.x, p.y, p.z);
      trailPts.unshift({ x: p.x, y: p.y, z: p.z });
      if (trailPts.length > 24) trailPts.pop();
      for (let i = 0; i < 24; i++) {
        const q = trailPts[Math.min(i, trailPts.length - 1)] || p;
        trailPos[i * 3] = q.x; trailPos[i * 3 + 1] = q.y; trailPos[i * 3 + 2] = q.z;
      }
      trailGeo.attributes.position.needsUpdate = true;
    }

    // Pick an orb from a click: direct raycast first, else the orb whose screen
    // position is nearest the click (tolerant picking, the v2 lesson).
    function pick(clientX, clientY) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(orbs.map((o) => o.sphere));
      if (hits.length > 0) {
        const mesh = hits[0].object;
        return orbs.findIndex((o) => o.sphere === mesh);
      }
      let best = -1;
      let bestD = 70;
      const v = new THREE.Vector3();
      for (let i = 0; i < orbs.length; i++) {
        orbs[i].group.getWorldPosition(v);
        v.project(camera);
        const sx = ((v.x + 1) / 2) * rect.width;
        const sy = ((-v.y + 1) / 2) * rect.height;
        const d = Math.hypot(sx - (clientX - rect.left), sy - (clientY - rect.top));
        if (d < bestD) { bestD = d; best = i; }
      }
      return best;
    }

    function update(dt, time) {
      planet.rotation.y += dt * 0.12;
      planetWire.rotation.y -= dt * 0.05;
      ring.rotation.z += dt * 0.05;
      for (const o of orbs) {
        o.angle += o.speed * dt;
        o.group.position.set(
          Math.cos(o.angle) * o.radius,
          o.baseY + Math.sin(time * 0.9 + o.angle * 2) * 0.35,
          Math.sin(o.angle) * o.radius * 0.55,
        );
        o.group.scale.setScalar(o.used ? 0.85 : 1 + Math.sin(time * 2 + o.angle) * 0.04);
      }
      if (burstLife > 0) {
        burstLife -= dt;
        for (let i = 0; i < 40; i++) {
          burstPos[i * 3] += burstVel[i][0] * dt;
          burstPos[i * 3 + 1] += burstVel[i][1] * dt;
          burstPos[i * 3 + 2] += burstVel[i][2] * dt;
          burstVel[i][1] -= 4 * dt;
        }
        burstGeo.attributes.position.needsUpdate = true;
        burst.material.opacity = Math.max(0, burstLife / 0.7);
      }
    }

    function render() { renderer.render(scene, camera); }

    // Screen position of an orb's centre (for input tests and debugging).
    function screenPos(index) {
      const rect = renderer.domElement.getBoundingClientRect();
      const v = new THREE.Vector3();
      orbs[index].group.getWorldPosition(v);
      v.project(camera);
      return { x: ((v.x + 1) / 2) * rect.width, y: ((-v.y + 1) / 2) * rect.height };
    }

    return {
      resize: resize, setTray: setTray, setUsed: setUsed, setComet: setComet,
      launchBurst: launchBurst, pick: pick, update: update, render: render, orbs: orbs,
      screenPos: screenPos,
    };
  }

  global.WO_ORBIT = { makeOrbit: makeOrbit };
})(typeof window !== 'undefined' ? window : globalThis);
