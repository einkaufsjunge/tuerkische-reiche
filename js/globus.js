/* 3D-Globus neben dem Zeitstrahl. Aufbau nach der Komponente „3D Globe“ (manuarora700, 21st.dev), hier in reinem JavaScript mit three.js.
   Das gewählte Reich wird farbig auf die Erde gelegt, die Kamera dreht dorthin. Die Flächen sind grobe, schematische Umrisse der größten Ausdehnung. */
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';

var mount = document.querySelector('.zs-globe');

/* Umrisse als [Längengrad, Breitengrad]. Nur Näherungen, keine exakten Grenzen. */
var REGIONS = {
  'xiongnu': { name: 'Xiongnu', note: 'um 200 v. Chr.', color: '#e0584a', pts: [[85,50],[110,52],[125,50],[125,42],[118,39],[108,37],[100,38],[90,42],[80,45]] },
  'hunnen': { name: 'Hunnen', note: 'um 440', color: '#d9822b', pts: [[12,44],[12,50],[25,54],[50,52],[58,48],[45,45],[28,44]] },
  'hephthaliten': { name: 'Hephthaliten', note: 'um 500', color: '#c9a227', pts: [[58,42],[75,43],[78,36],[75,30],[68,26],[62,28],[58,34]] },
  'goektuerken': { name: 'Göktürken', note: 'um 570', color: '#4aa3df', pts: [[28,50],[60,54],[100,56],[125,50],[125,42],[105,40],[88,38],[70,36],[55,38],[45,44],[35,46]] },
  'awaren': { name: 'Awaren', note: 'um 600', color: '#8e6bd1', pts: [[15,45],[15,48.5],[20,49.5],[26,48],[28,45],[23,43.5],[18,44]] },
  'chasaren': { name: 'Chasaren', note: 'um 800', color: '#3fb8a5', pts: [[36,50],[50,51],[52,46],[48,42],[44,41.5],[38,44],[34,46]] },
  'uiguren': { name: 'Uiguren', note: 'um 750', color: '#d96aa7', pts: [[88,50],[110,52],[120,48],[118,42],[105,40],[92,42]] },
  'karachaniden': { name: 'Karachaniden', note: 'um 1000', color: '#7bbf4a', pts: [[62,46],[80,48],[90,44],[85,38],[75,36],[65,38]] },
  'gaznawiden': { name: 'Gaznawiden', note: 'um 1030', color: '#e0a13a', pts: [[52,38],[68,38],[75,35],[78,30],[72,25],[62,26],[54,30]] },
  'seldschuken': { name: 'Großseldschuken', note: '1092', color: '#36b3c9', pts: [[28,40],[36,41],[42,42],[55,41],[65,40],[72,38],[68,32],[62,25],[56,26],[50,28],[45,24],[38,30],[36,33],[30,37]] },
  'choresm': { name: 'Choresm-Schahs', note: 'um 1220', color: '#b8cf45', pts: [[50,42],[68,45],[75,42],[75,36],[68,32],[58,25],[52,28],[46,34],[45,38]] },
  'goldene-horde': { name: 'Goldene Horde', note: 'um 1300', color: '#e8c33c', pts: [[28,48],[40,54],[60,58],[85,54],[80,46],[60,44],[50,42],[40,44],[30,46]] },
  'osmanen': { name: 'Osmanisches Reich', note: 'um 1683', color: '#e0584a', pts: [[17,48],[26,48.5],[34,46],[41,43],[45,40],[48,33],[48,29],[43,27],[36,28],[33,22],[30,20],[24,25],[12,31],[8,36],[4,36.5],[12,38],[18,40],[22,36.5],[22,40],[19,44]] },
  'timuriden': { name: 'Timuriden', note: 'um 1405', color: '#5fa0e8', pts: [[26,40],[38,41],[48,43],[60,46],[78,46],[80,40],[78,34],[72,30],[64,24],[56,26],[48,27],[44,32],[38,36],[30,38]] },
  'mogulreich': { name: 'Mogulreich', note: 'um 1700', color: '#c76ad9', pts: [[62,34],[72,36],[80,34],[88,28],[92,24],[88,20],[82,14],[78,8],[72,16],[68,24],[66,28]] },
  'republik': { name: 'Republik Türkei', note: 'heute', color: '#e0584a', pts: [[26,41],[28.5,41.5],[35,42],[41.5,41.2],[44.5,40],[44.5,37.3],[42,37],[36.5,36.5],[36,36],[34,36],[29,36.5],[26.5,38.5]] }
};

function latLng(lat, lng, r) {
  var phi = (90 - lat) * Math.PI / 180, theta = (lng + 180) * Math.PI / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

function init() {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var R = 2, DIST = 7;
  var renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  mount.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', 'Drehbarer Globus, das gewählte Reich ist farbig markiert');

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, DIST);

  scene.add(new THREE.AmbientLight(0xffffff, 0.9));
  var sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(10, 4, 10); scene.add(sun);
  var fill = new THREE.DirectionalLight(0x88ccff, 0.5); fill.position.set(-6, 2, -4); scene.add(fill);

  var earth = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 96), new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0, color: 0x888888 }));
  scene.add(earth);
  new THREE.TextureLoader().load('img/globus-erde.jpg', function (tex) {
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    earth.material.map = tex; earth.material.color.set(0xffffff); earth.material.needsUpdate = true;
  });

  /* Farbfläche: eigene Hülle knapp über der Erde, Textur wird bei jedem Wechsel neu gezeichnet */
  var ov = document.createElement('canvas'); ov.width = 2048; ov.height = 1024;
  var ctx = ov.getContext('2d');
  var ovTex = new THREE.CanvasTexture(ov); ovTex.colorSpace = THREE.SRGBColorSpace;
  var shell = new THREE.Mesh(new THREE.SphereGeometry(R * 1.003, 96, 96), new THREE.MeshBasicMaterial({ map: ovTex, transparent: true, depthWrite: false }));
  scene.add(shell);

  /* Atmosphäre wie in der Vorlage */
  var atmo = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 32), new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color('#4da6ff') }, k: { value: 0.9 } },
    vertexShader: 'varying vec3 n; varying vec3 p; void main(){ n = normalize(normalMatrix * normal); p = (modelViewMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 c; uniform float k; varying vec3 n; varying vec3 p; void main(){ float f = pow(1.0 - abs(dot(n, normalize(-p))), 3.0); gl_FragColor = vec4(c, f * k); }',
    side: THREE.BackSide, transparent: true, depthWrite: false
  }));
  atmo.scale.setScalar(1.12); scene.add(atmo);

  var controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false; controls.enableZoom = false; controls.enableDamping = true; controls.dampingFactor = 0.1; controls.rotateSpeed = 0.4;
  renderer.domElement.style.touchAction = 'pan-y';

  var label = document.createElement('div'); label.className = 'zs-globe-label'; mount.appendChild(label);
  var target = null;
  controls.addEventListener('start', function () { target = null; });

  function draw(key) {
    ctx.clearRect(0, 0, ov.width, ov.height);
    var reg = REGIONS[key];
    if (!reg) { ovTex.needsUpdate = true; return; }
    ctx.beginPath();
    reg.pts.forEach(function (p, i) {
      var x = (p[0] + 180) / 360 * ov.width, y = (90 - p[1]) / 180 * ov.height;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    });
    ctx.closePath();
    ctx.globalAlpha = 0.55; ctx.fillStyle = reg.color; ctx.fill();
    ctx.globalAlpha = 0.95; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.globalAlpha = 1;
    ovTex.needsUpdate = true;
  }

  function select(key) {
    var reg = REGIONS[key];
    draw(key);
    if (!reg) { label.textContent = ''; return; }
    label.innerHTML = '<strong></strong><span></span>';
    label.firstChild.textContent = reg.name; label.lastChild.textContent = 'Größte Ausdehnung ' + reg.note + ', schematisch';
    var lat = 0, lng = 0;
    reg.pts.forEach(function (p) { lng += p[0]; lat += p[1]; });
    var dir = latLng(lat / reg.pts.length, lng / reg.pts.length, 1).normalize();
    if (reduce) { camera.position.copy(dir).multiplyScalar(DIST); controls.update(); target = null; }
    else target = dir;
  }

  function resize() {
    var w = mount.clientWidth, h = mount.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(mount); resize();

  document.addEventListener('zs:change', function (e) { select(e.detail.id); });
  if (window.zsCurrent) select(window.zsCurrent);
  mount.classList.add('zs-globe-on');

  renderer.setAnimationLoop(function () {
    if (target) {
      var cur = camera.position.clone().normalize();
      cur.lerp(target, 0.07).normalize();
      camera.position.copy(cur.multiplyScalar(DIST));
      if (cur.distanceTo(target) < 0.002) target = null;
    }
    controls.update();
    renderer.render(scene, camera);
  });
}

if (mount) init();
