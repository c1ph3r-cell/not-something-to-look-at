// CUBE MASTERS 2026 • site configuration
// Set an HTTPS form URL and registrationOpen together. Dates include their IST offset.
(() => {
'use strict';
const EVENT_CONFIG = {
  eventName: "Cube Masters 2026",
  schoolName: "Lotus Valley International School",
  eventDate: "2026-12-28T00:00:00+05:30",
  eventEnd: "2026-12-29T00:00:00+05:30",
  registrationURL: "https://docs.google.com/forms/d/e/1FAIpQLScY4ULkbJBKH99rY14VPBiN7FBLt84B7WrIsP9P-yNdVU8XDQ/viewform?usp=dialog",
  registrationOpen: true,
  registrationDeadline: null,
  venue: "AI & Robo Lab, Ground Floor, Near Pickleball Court",
  reportingTime: "To be announced",
  reportingTimeConfirmed: false, // Set to true once the reporting time is final.
  eligibility: "Classes VI–VIII",
  category: "Individual 3×3",
  showOrganisers: false,
  formatConfirmed: true,
  dateConfirmed: false, // Switch to true once the competition date is final.
  scheduleConfirmed: false,
  procedures: {}, // Optional entries for inspection time, penalties, equipment, attempts and ties.
  organisers: []
};
// Each winner receives both items listed for their place.
// Optional imageURL / modelURL overrides for the podium require a CORS-enabled host.
const PRIZES = [
  {position:1, title:"Champion", medal:"Gold", imageURL:null, modelURL:null, accentColor:"#FFD779", confirmed:true,
    items:[
      {name:"MoYu RS3M v5 SE", note:"Magnetic 3×3 cube", photo:0, page:"moyu-rs3m-v5-se-magnetic"},
      {name:"Cubicle Labs Lubes", note:"One pack of DNM-37, Mystic and Silk · 5 ml each", photo:1, page:"cubicle-labs-lube"}
    ]},
  {position:2, title:"Second place", medal:"Silver", imageURL:null, modelURL:null, accentColor:"#D5E5FF", confirmed:true,
    items:[
      {name:"Drift 2M 2×2 Magnetic", note:"Magnetic 2×2 cube", photo:2, page:"cubelelo-drift-2m-2x2-magnetic"},
      {name:"Drift OLL PLL Algorithm Cards", note:"One set of last-layer reference cards", photo:3, page:"drift-oll-pll-algorithm-cards"}
    ]},
  {position:3, title:"Third place", medal:"Bronze", imageURL:null, modelURL:null, accentColor:"#FFB486", confirmed:true,
    items:[
      {name:"Drift 3×3 Keychain", note:"Miniature 3×3 cube with a key ring", photo:4, page:"drift-3x3-keychain"},
      {name:"Speedcubing Stickers", note:"One pack of assorted stickers", photo:5, page:"freebie-stickers"}
    ]}
];
const GRAPHICS_CONFIG = { pixelRatio:[1,1.25,1.65,2], shadows:[0,512,1024,2048], motion:1, maxPixels:4200000 };
const chapters = ['Overview','Championship','Format','Practice','Prizes','Schedule','Rules','FAQs','Register'];
const $ = (q, root=document) => root.querySelector(q);
const $$ = (q, root=document) => Array.from(root.querySelectorAll(q));
const lerp = (a,b,t) => a + (b-a)*t;
const clamp = (x,min=0,max=1) => Math.min(max,Math.max(min,x));
function smooth(a,b,x) { const t=clamp((x-a)/(b-a)); return t*t*(3-2*t); }
function scramble(count=20) {
  const result=[];
  for(let i=0;i<count;i++){
    // Disallow repeated faces and redundant turns across opposite faces.
    let face;
    do { face='RLUDFB'[Math.floor(Math.random()*6)]; }
    while(face===result[i-1]?.[0] || (i>1 && face===result[i-2][0] && ['RL','UD','FB'].some(axis=>axis.includes(face)&&axis.includes(result[i-1][0]))));
    result.push(face + ['',"'","2"][Math.floor(Math.random()*3)]);
  }
  return result;
}
const prefs = {
  get(key,def){try{return localStorage.getItem('cm:'+key)??def;}catch{return def;}},
  set(key,val){try{localStorage.setItem('cm:'+key,val);}catch{}}
};
const media = matchMedia('(prefers-reduced-motion: reduce)');
let still=prefs.get('motion','auto')==='auto'?media.matches:prefs.get('motion')==='off';
const reducedMotion = () => still;
let THREE, RoundedBoxGeometry, GLTFLoader, EffectComposer, RenderPass, OutputPass, ShaderPass;
let gsap,ScrollTrigger,Flip,Draggable,CustomEase,Lenis,scroller;
let graphics, timer, tournament, viewer, controller, intro, audio;
const portrait = () => innerWidth/innerHeight<=1.05;
const touchScreen = matchMedia('(pointer:coarse)');
const compactGraphics = () => touchScreen.matches || portrait() || innerWidth<=1100;
const root=document.documentElement;
const number = n => String(n).padStart(2,'0');
let messageTimer;
function announce(text){
  $('#status').textContent=text;
  clearTimeout(messageTimer);
  messageTimer=setTimeout(()=>$('#status').textContent='',1800);
}



// The first model is a single puzzle. Later models illustrate a full field.
// The same five rounds drive the scroll sequence, the stage buttons and the schedule.
const TOURNAMENT_DATA = [
  {
    count: 27, label: 'Trial 1', name: 'Qualification', schedule: 'Trial 1', time: null,
    metric: '2 solves · Average under 1:30',
    detail: 'Complete two solves. To reach Trial 2, your average must be under 1 minute 30 seconds. An average of exactly 1:30 does not qualify.'
  },
  {
    count: 16, label: 'Trial 2', name: 'Top 16 selection', schedule: 'Trial 2', time: null,
    metric: '2 solves · Up to 16 advance',
    detail: 'Complete two more solves. Up to 16 competitors advance, ranked by their Trial 2 averages. Only Trial 1 qualifiers are eligible.'
  },
  {
    count: 16, label: 'A & B', name: 'Groups A & B', schedule: 'Groups A & B', time: null,
    metric: '2 groups of 8 · Top 4 in each',
    detail: 'The top 16 split into Groups A and B. The four competitors with the fastest averages in each group advance to the crossover round.'
  },
  {
    count: 8, label: 'C & D', name: 'Crossover groups', schedule: 'Crossover groups C & D', time: null,
    metric: '2 groups of 4 · Top 2 in each',
    detail: 'Groups C and D each include faster and slower qualifiers. The two competitors with the fastest averages in each group reach the Grand Final.'
  },
  {
    count: 4, label: 'Final', name: 'Grand Final', schedule: 'Grand Final', time: null,
    metric: '4 finalists · 5 solves each',
    detail: 'Discard each finalist’s fastest and slowest times, then average the other three. The finalist with the lowest average of five (Ao5) wins.'
  }
];

class Tournament {
  constructor() {
    const list = $('#stages');
    this.diagram = $('#format .round-model');
    this.title = $('#stage-detail h3');
    this.copy = $('#stage-detail p');
    this.metric = $('#stage-metric');
    $('#format-label').textContent = EVENT_CONFIG.formatConfirmed ? 'Competition format' : 'Proposed format';
    list.setAttribute('role', 'group');
    this.buttons = TOURNAMENT_DATA.map(({ label, name }, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.setAttribute('aria-label', label + ' · ' + name);
      button.setAttribute('aria-controls', 'stage-detail');
      button.addEventListener('click', () => jumpStage(clamp(i / (TOURNAMENT_DATA.length-1), .015, .985)));
      list.append(button);
      return button;
    });
    this.select(0, true);
  }

  select(index, reduced) {
    if (this.index === index) return;
    this.index = index;
    const { name, detail, metric } = TOURNAMENT_DATA[index];
    this.metric.textContent=metric;
    this.buttons.forEach((button, i) => {
      if (i === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    const number = document.createElement('span');
    number.textContent = String(index + 1).padStart(2, '0');
    this.title.replaceChildren(number, ' ' + name);
    this.copy.textContent = detail;
    if (!reduced) this.title.parentElement.animate?.(
      [{ clipPath: 'inset(0 0 95% 0)' }, { clipPath: 'inset(0)' }],
      { duration: 340, easing: 'cubic-bezier(.17,.8,.21,1)' }
    );
    if (!this.scene) this.drawDiagram();
  }

  drawDiagram() {
    const svg = this.diagram.querySelector('svg');
    svg.setAttribute('viewBox', '0 0 480 260');
    const n = this.index ? TOURNAMENT_DATA[this.index].count : 1;
    const grouped = this.index===2 || this.index===3;
    const cols = grouped?2:n===16?4:n===4?2:1;
    const rows = n / cols / (grouped?2:1);
    const unit = Math.min(420 / cols, (grouped?208:248) / rows);
    const gold = this.index === TOURNAMENT_DATA.length-1;
    const color = gold ? '#ffcf74' : '#5e96ff';
    let markup = '';
    if(grouped) {
      const labels=this.index===2?['A','B']:['C','D'];
      labels.forEach((label,k)=>{
        const cx=k?356:124;
        markup+='<rect x="'+(cx-108)+'" y="4" width="216" height="250" rx="25" fill="#142446" fill-opacity=".38" stroke="#668beb" stroke-opacity=".55"/>'+
          '<text x="'+cx+'" y="31" fill="#e2ebff" text-anchor="middle" font-family="monospace" font-size="18">GROUP '+label+'</text>';
      });
    }
    for (let i = 0; i < n; i++) {
      const second=grouped&&i>=n/2;
      const x = (grouped?(second?356:124):240) + ((i % cols) - (cols - 1) * .5) * (grouped?93:unit*1.25);
      const y = (grouped?143:130) + (Math.floor(i / cols)%rows - (rows - 1) * .5) * unit;
      const ivory=this.index===3?(i%4===0||i%4===3):second;
      const face = gold ? '#efb74b' : ivory ? '#c6d5eb' : '#3764ff';
      markup += '<g transform="translate(' + x + ' ' + y + ') scale(' + unit / 100 + ')">' +
        '<ellipse cy="33" rx="41" ry="15" fill="#172134" stroke="' + color + '"/>' +
        '<ellipse cy="29" rx="40" ry="15" fill="#0d1220" stroke="#778499"/>' +
        '<ellipse cy="29" rx="31" ry="11" fill="none" stroke="' + color + '"/>' +
        '<use href="#mark" color="' + face + '" x="-28" y="-42" width="56" height="63"/>' +
        '<path fill="#000" opacity=".27" d="M1-11 28-25V6L1 21Z"/>' +
        '<path fill="#fff" opacity=".26" d="M0-42 26-28 0-14-26-28Z"/></g>';
    }
    svg.innerHTML = markup;
  }

  attach(environment, quality) {
    this.dispose();
    this.diagram.hidden = true;
    this.scene = new THREE.Scene();
    this.scene.environment = environment;
    this.camera = new THREE.PerspectiveCamera(42, 1, .06, 80);
    const main = new THREE.DirectionalLight(0xfffaf2, 2.45);
    main.position.set(2, 6, 3);
    this.rim = new THREE.DirectionalLight(0xb9cbff, 2);
    this.rim.position.set(-4, 1, -2);
    this.bounce = new THREE.PointLight(0x337aff, 4, 6, 2);
    this.scene.add(main, this.rim, this.bounce, new THREE.HemisphereLight(0xffffff, 0xb1c6ff, .82));
    this.blue = new THREE.Color(0x143cff);
    this.indigo = new THREE.Color(0x112682);
    this.ivory = new THREE.Color(0xf7f4ed);
    this.tint = new THREE.Color();
    this.gold = new THREE.Color(0xe8af38);
    this.seam = new THREE.Color(0x09122f);
    this.warm = new THREE.Color(0xffdf90);
    this.cool = new THREE.Color(0x8bbfff);
    const batch = (segments, radius, count) => {
      const mesh = new THREE.InstancedMesh(
        new RoundedBoxGeometry(1, 1, 1, segments, radius),
        new THREE.MeshStandardMaterial({ roughness: .285, metalness: .14 }), count
      );
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.scene.add(mesh);
      return mesh;
    };
    this.shell = batch(quality + 1, .127, 27);
    this.shell.material.metalness=.38;
    this.shell.material.roughness=.235;
    this.collars=batch(quality>1?2:1,.1,27);
    this.collars.material.color.setHex(0x93b5ee);
    this.collars.material.metalness=.83;
    this.collars.material.roughness=.235;
    this.tiles = batch(quality > 1 ? 2 : 1, .095, 16 * 26);
    this.markers = Array.from({ length: 27 }, () => new THREE.Object3D());
    this.temp = new THREE.Object3D();
    this.inverse = new THREE.Quaternion();
    this.local = new THREE.Quaternion();
    this.corner = new THREE.Vector3();
    this.start = new THREE.Vector3();
    this.end = new THREE.Vector3();
    this.makePlatforms(quality);
    this.makeGroups();
  }

  // A single lathed cross section describes the stepped aluminium housing,
  // two recessed tracks, chamfered skirt and black ceramic display surface.
  makePlatforms(quality) {
    const sides = [32, 48, 72, 96][quality];
    const profile = [
      [0,-.16], [.61,-.16], [.64,-.15], [.66,-.121], [.77,-.121], [.798,-.096],
      [.798,-.076], [.77,-.067], [.77,-.04], [.798,-.038], [.798,-.011], [.78,.01],
      [.692,.01], [.686,0], [.67,0], [.663,.01], [.58,.01], [.575,.002], [.566,.01],
      [.537,.01], [.52,.024], [.475,.024], [.464,.016], [0,.016]
    ];
    const metal = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides);
    const colors = [];
    for (let j = 0; j < metal.attributes.position.count; j++) {
      const i = j % profile.length;
      const shade = i === 11 || i === 15 || i === 19 ? 0x9faebf :
        i > 20 || i === 7 || i === 8 || i === 13 ? 0x121726 : 0x445065;
      new THREE.Color(shade).toArray(colors, colors.length);
    }
    metal.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const batch = (geometry, material, capacity = 17) => {
      const mesh = new THREE.InstancedMesh(geometry, material, capacity);
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.scene.add(mesh);
      return mesh;
    };
    this.bases = batch(metal, new THREE.MeshStandardMaterial({
      vertexColors: true, metalness: .77, roughness: .26, envMapIntensity: 1.38
    }));
    const lamp = new THREE.MeshBasicMaterial({ color: 0x70baff, toneMapped: false });
    this.strip = batch(new THREE.CylinderGeometry(.792,.792,.022,sides,1,true).translate(0,-.056,0), lamp);
    this.ring = batch(new THREE.TorusGeometry(.676,.009,6,sides).rotateX(Math.PI/2).translate(0,.01,0), lamp.clone());
    // Etched dial divisions on the upper bevel, one shared strip of triangles.
    const marks = [], divisions = quality ? 72 : 36;
    for (let i = 0; i < divisions; i++) {
      const a = 2 * Math.PI * i / divisions;
      const long = !(i % (divisions / 12)), r = long ? .707 : .735, h = long ? .011 : .005;
      for (const [radius, angle] of [[r,a-h],[r,a+h],[.765,a+h],[r,a-h],[.765,a+h],[.765,a-h]])
        marks.push(radius * Math.cos(angle), .012, radius * Math.sin(angle));
    }
    const dial = new THREE.BufferGeometry();
    dial.setAttribute('position', new THREE.Float32BufferAttribute(marks, 3));
    this.ticks = batch(dial, new THREE.MeshBasicMaterial({ color: 0xd1deec, toneMapped: false }));
    const halo = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { amber: {value: 0}, beat: {value: 0} },
      vertexShader: 'varying vec2 coord; void main(){coord=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader: `
        varying vec2 coord;
        uniform float amber,beat;
        void main(){
          float r = length(coord)*2.1;
          float line = exp(-abs(r-.676)*14.) * .46 + exp(-abs(r-.79)*27.)*.28;
          float spot = pow(max(0.,1.-r),2.)*.39;
          vec3 hue = mix(vec3(.025,.20,1.),vec3(1.,.38,.06),amber);
          gl_FragColor = vec4(hue,(line+spot)*(.94+.06*sin(beat)));
        }`
    });
    this.halos = batch(new THREE.PlaneGeometry(2.1,2.1).rotateX(-Math.PI/2).translate(0,.028,0), halo);
    this.baseParts = [this.bases, this.strip, this.ring, this.halos, this.ticks];
    this.ice = new THREE.Color(0x66bdff);
    this.ember = new THREE.Color(0xffbf57);
  }

  // Two chamfered backplates hold the group labels. Only the nameplates
  // change at crossover, so a cube's colour always identifies its origin.
  makeGroups() {
    this.labels = ['A', 'B', 'C', 'D'].map(letter => {
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 112;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#f7f4ed';
      ctx.textAlign = 'center';
      ctx.font = '900 112px Arial, sans-serif';
      ctx.fillText(letter, 240, 94);
      ctx.fillStyle = '#709cff';
      for (let j = 0; j < 16; j++) {
        const h = j % 5 ? 8 : 18;
        ctx.fillRect(12 + j * 10, 56 - h / 2, 3, h);
        ctx.fillRect(465 - j * 10, 56 - h / 2, 3, h);
      }
      const label = new THREE.CanvasTexture(canvas);
      label.colorSpace = THREE.SRGBColorSpace;
      label.anisotropy = 4;
      return label;
    });
    this.housings = [-1, 1].map(side => {
      const plate = new THREE.Mesh(
        new RoundedBoxGeometry(1, 1, 1, 3, .054),
        new THREE.MeshStandardMaterial({color: 0x17243a, metalness: .7, roughness: .47})
      );
      plate.position.set(side * 2.85, -.32, -1.32);
      plate.rotation.x = -.24;
      const trace = (path, half, r) => {
        const a = half - r;
        path.moveTo(-a, -half);
        path.lineTo(a, -half);
        path.quadraticCurveTo(half, -half, half, -a);
        path.lineTo(half, a);
        path.quadraticCurveTo(half, half, a, half);
        path.lineTo(-a, half);
        path.quadraticCurveTo(-half, half, -half, a);
        path.lineTo(-half, -a);
        path.quadraticCurveTo(-half, -half, -a, -half);
      };
      const border = new THREE.Shape(), hole = new THREE.Path();
      trace(border, .483, .04);
      trace(hole, .478, .035);
      border.holes.push(hole);
      const rim = new THREE.Mesh(new THREE.ShapeGeometry(border),
        new THREE.MeshBasicMaterial({toneMapped: false}));
      rim.position.z = .505;
      const badge = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
        transparent: true, depthWrite: false, toneMapped: false, map: this.labels[0]
      }));
      plate.add(rim, badge);
      this.scene.add(plate);
      return { plate, rim, badge };
    });
  }

  // The first two index bits encode original and crossover group membership,
  // respectively. These are visual identities and imply no seed order.
  slot(out, stage, i) {
    const original = i & 1 ? 1 : -1, destination = i & 2 ? 1 : -1;
    const row = (i & 4 ? 1 : -1) * (i & 8 ? 1.5 : .5);
    switch (stage) {
      case 0: return out.set(i % 3 - 1, Math.floor(i / 3) % 3 - 1, Math.floor(i / 9) - 1).multiplyScalar(1.08);
      case 1: return out.set(original * 2.27 + destination * 1.135, row * 2.02, -row * .64);
      case 2: return out.set(original * 2.85 + destination, row * 1.91 - .46, -row * .47);
      case 3: return out.set(destination * 2.85 + original * 1.1, row * 2.13 - .45, -row * .52);
      default:
        if (this.portrait) return out.set(destination * 1.47, original * 1.35, -original * .38);
        return out.set((i - 1.5) * 2.62, 0, Math.abs(i - 1.5) * .52 - .52);
    }
  }

  update(progress, time, mx, my, aspect, reduced) {
    const last = TOURNAMENT_DATA.length - 1, target = clamp(progress) * last;
    this.select(Math.round(target), reduced);
    if (!this.scene) return;
    if (reduced) time = mx = my = 0;
    const stage = Math.min(last - 1, Math.floor(reduced ? this.index : target));
    const t = smooth(.14, .86, (reduced ? this.index : target) - stage);
    const p = stage + t, gold = smooth(last - .75, last, p), separate = smooth(.3, .95, p);
    const from = TOURNAMENT_DATA[stage].count;
    const to = TOURNAMENT_DATA[stage + 1].count;
    const size = [1, 1, .91, 1.04, 1.29];
    const yaw = [.64, .15, -.022, .018, -.17], rise = [.36, .26, .24, .24, .36];
    const blend = values => lerp(values[stage], values[stage + 1], t);
    const cam = this.camera, phone = aspect <= 1.05;
    this.portrait = phone;
    const width = phone ? .696 : .41, height = phone ? .324 : .424;
    const fov = 40 + 10 * Math.sin(t * Math.PI), tan = Math.tan(fov * Math.PI / 360);
    cam.fov = fov;
    cam.setViewOffset(aspect, 1, (phone ? -.085 : -.23) * aspect, phone ? -.055 : .085, aspect, 1);
    const grouped = smooth(1.16, 1.89, p) * (1 - smooth(3.06, 3.55, p));
    const drift = 1 - .73 * grouped;
    cam.rotation.set(-blend(rise) + my * .055 * drift, blend(yaw) + drift * (mx * .085 + Math.sin(time * .46) * .045), 0, 'YXZ');
    this.inverse.copy(cam.quaternion).invert();
    this.tiles.material.metalness = .1 + .65 * gold;
    this.strip.material.color.copy(this.ice).lerp(this.ember, gold);
    this.ring.material.color.copy(this.strip.material.color);
    this.halos.material.uniforms.amber.value = gold;
    this.halos.material.uniforms.beat.value = time * 2;
    this.rim.color.copy(this.cool).lerp(this.warm, gold);
    this.rim.intensity = 2 + gold * 2.7;
    this.bounce.color.copy(this.ice).lerp(this.ember, gold);
    this.bounce.position.set(-.4, -1.29, 1.39);
    this.bounce.intensity = 4 * (1 - separate) + 6 * gold;
    let distance = 0, blocks = 0, caps = 0, plates = 0, cuffs = 0;
    const fit = v => {
      distance = Math.max(distance, v.z + Math.max(Math.abs(v.x) / (width * aspect), Math.abs(v.y) / height) / tan);
    };
    const platform = (x, y, z, scale) => {
      if (scale < .001) return;
      const mat = this.temp.matrix.makeScale(scale, scale, scale).setPosition(x, y, z);
      for (const part of this.baseParts) part.setMatrixAt(plates, mat);
      plates++;
      for (let n = 0; n < 16; n++) {
        const angle = n * Math.PI / 8;
        const cx = x + .84 * scale * Math.cos(angle), cz = z + .84 * scale * Math.sin(angle);
        fit(this.corner.set(cx, y - .17 * scale, cz).applyQuaternion(this.inverse));
        fit(this.corner.set(cx, y + .04 * scale, cz).applyQuaternion(this.inverse));
      }
    };
    const crossover = smooth(2, 3, p);
    for (let i = 0; i < this.housings.length; i++) {
      const { plate, rim, badge } = this.housings[i];
      plate.visible = grouped > .001;
      if (!plate.visible) continue;
      const w = lerp(4.77, 5.06, crossover), h = lerp(9.24, 5.94, crossover);
      plate.scale.set(w * grouped, h * grouped, .4 * grouped);
      plate.updateMatrix();
      badge.material.map = this.labels[i + (p < 2.5 ? 0 : 2)];
      badge.material.opacity = smooth(.03, .35, Math.abs(2.5 - p));
      badge.scale.set(3.55 / w, .83 / h, 1);
      badge.position.set(0, .5 - .68 / h, .516);
      rim.material.color.copy(i ? this.ivory : this.blue).lerp(this.ice, crossover);
      for (let j = 0; j < 8; j++)
        fit(this.corner.set(j & 1 ? .5 : -.5, j & 2 ? .5 : -.5, j & 4 ? .53 : -.5)
          .applyMatrix4(plate.matrix).applyQuaternion(this.inverse));
    }
    for (let i = 0; i < from; i++) {
      const m = this.markers[i], leaving = i >= to, spin = Math.sin(t * Math.PI);
      this.slot(this.start, stage, i);
      if (leaving) this.end.copy(this.start).multiplyScalar(1.27).addScaledVector(cam.up, .5);
      else this.slot(this.end, stage + 1, i);
      m.position.lerpVectors(this.start, this.end, t);
      m.position.z += spin * (leaving ? -2.1 : .42 * Math.sin(2 * i));
      const crossing = stage === 2 && !leaving && (i & 1) !== ((i >> 1) & 1);
      if (crossing) {
        const lane = (i & 1 ? 1 : -1) * spin;
        m.position.z += lane * 1.02 + spin * .6;
        m.position.y += lane * .44;
      }
      const scale = leaving ? size[stage] * (1 - smooth(0, .65, t)) : blend(size) * (crossing ? 1 - spin * .22 : 1);
      const wave = Math.sin(i * 1.27 + time * 1.49);
      if (i < TOURNAMENT_DATA[1].count) platform(m.position.x, m.position.y - .56 * scale, m.position.z, scale * separate);
      m.position.y += lerp(.39 + .06 * Math.sin(time), (.22 + .055 * wave) * scale, separate);
      if (stage === 0) {
        const level = Math.floor(i / 3) % 3 - 1;
        const turn = (level === 1 ? .31+.16*Math.sin(time*.68) : level === -1 ? -.14-.08*Math.sin(time*.68) : 0) * (1 - t);
        m.position.applyAxisAngle(cam.up, turn);
        m.rotation.y = turn;
      } else m.rotation.y = 0;
      m.scale.setScalar(scale);
      m.rotation.set(.05 * Math.sin(i) * separate,
        m.rotation.y + spin * .48 + (.1 * wave + lerp(.46, -.45, gold)) * separate,
        .04 * Math.cos(i) * separate);
      m.updateMatrix();
      if (scale < .001) continue;
      const temp = this.temp;
      temp.position.copy(m.position);
      temp.quaternion.copy(m.quaternion);
      temp.scale.setScalar(scale * (1 - separate * .092));
      temp.updateMatrix();
      const tier=Math.floor(i/3)%3;
      this.shell.setColorAt(blocks, this.tint.copy(tier===2?this.ivory:tier===1?this.blue:this.indigo).lerp(this.seam,separate));
      this.shell.setMatrixAt(blocks++, temp.matrix);
      if (!stage && tier<2 && t<.4) {
        const s=scale*(1-smooth(.04,.4,t));
        temp.position.y+=.526*scale;
        temp.scale.set(.858*s,.074*s,.858*s);
        temp.updateMatrix();
        this.collars.setMatrixAt(cuffs++,temp.matrix);
      }
      if (separate && i < TOURNAMENT_DATA[1].count) {
        temp.scale.setScalar(scale * .315 * separate);
        this.tint.copy(this.blue).lerp(this.ivory, i & 1 ? smooth(1.12, 1.93, p) : 0).lerp(this.gold, gold);
        for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
          if (!x && !y && !z) continue;
          temp.position.set(x, y, z).multiplyScalar(.335).applyMatrix4(m.matrix);
          temp.updateMatrix();
          this.tiles.setColorAt(caps, this.tint);
          this.tiles.setMatrixAt(caps++, temp.matrix);
        }
      }
      // Fit the live projected corners inside the editorial column. Departing
      // opponents may fly away without pulling the frame back out with them.
      this.local.copy(this.inverse).multiply(m.quaternion);
      this.start.copy(m.position).applyQuaternion(this.inverse);
      for (let j = 0; j < 8; j++) {
        const v = this.corner.set(j & 1 ? .5 : -.5, j & 2 ? .5 : -.5, j & 4 ? .5 : -.5)
          .multiplyScalar(scale).applyQuaternion(this.local).add(this.start);
        fit(v);
      }
    }
    platform(0, -1.54, 0, (1 - separate) * 3.35);
    for (const part of this.baseParts) {
      part.count = plates;
      part.instanceMatrix.needsUpdate = true;
    }
    cam.position.set(0, 0, distance).applyQuaternion(cam.quaternion);
    this.shell.count = blocks;
    this.collars.count=cuffs;
    this.collars.instanceMatrix.needsUpdate=true;
    this.tiles.count = caps;
    this.shell.instanceMatrix.needsUpdate = this.tiles.instanceMatrix.needsUpdate = true;
    this.shell.instanceColor.needsUpdate = true;
    if (caps) this.tiles.instanceColor.needsUpdate = true;
  }

  dispose() {
    if (!this.scene) return;
    for (const { plate, rim, badge } of this.housings) {
      for (const part of [plate, rim, badge]) {
        part.geometry.dispose();
        part.material.dispose();
      }
    }
    for (const label of this.labels) label.dispose();
    for (const mesh of [this.shell, this.collars, this.tiles, ...this.baseParts]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
      if (mesh.isInstancedMesh) mesh.dispose();
    }
    this.scene = this.camera = this.shell = this.collars = this.tiles = this.baseParts = null;
    this.bases = this.strip = this.ring = this.halos = this.ticks = this.bounce = null;
    this.labels = this.housings = null;
    this.diagram.hidden = false;
    this.drawDiagram();
  }
}


// Round titles and times come from TOURNAMENT_DATA. Leave unannounced times null.
const SCHEDULE_DATA = [
  ['Check-in', null, 'Confirm your registration details'],
  ['Opening briefing', null, 'Review the rules'],
  ...TOURNAMENT_DATA.map(round => [round.schedule, round.time, round.metric]),
  ['Awards ceremony', null, 'Top three finalists']
];

const RULES_DATA = [
  ['Eligibility and puzzle', info => 'Students in ' + info.grades + ' compete individually using a standard 3×3 cube.'],
  ['Registration', 'Register through the official Google Form before competing. Check your admission number, full name, grade and section. Organisers use these details to assign groups and record your results.'],
  ['Trials and the 1:30 cutoff', 'Each trial uses the average of two solves (Ao2). To qualify for Trial 2, your average must be below 1 minute 30 seconds. Up to 16 competitors advance to the group stage, ranked by their Trial 2 averages.'],
  ['Group rankings', 'Officials rank competitors within each group by average time. The fastest four in A and the fastest four in B advance. After the crossover, the fastest two in C and the fastest two in D reach the final.'],
  ['Penalties and DNFs', 'A +2 penalty adds two seconds to that solve before averaging and ranking. DNF means Did Not Finish. An official records or confirms each penalty and DNF.'],
  ['Average of two (Ao2)', 'Add both adjusted solve times and divide by two. A DNF on either attempt makes the entire Ao2 a DNF.'],
  ['Average of five (Ao5)', 'Exclude the best and worst results and average the other three. A single DNF drops out as the worst result. Two or more DNFs make the Ao5 a DNF.'],
  ['Grand Final and podium', 'Four finalists complete five solves each. Officials rank their final Ao5 results from fastest to slowest. The three lowest averages earn first, second and third place.'],
  ['On competition day', 'Listen for your name and group. Solve when instructed, respect other competitors and check your result. Raise any scoring concern with an official promptly. Stay available until officials confirm who advances.']
];

const FAQ_DATA = [
  ['Who can participate?', info => 'Students in ' + info.grades + ' can participate.'],
  ['When is the championship?', info => (info.dateConfirmed ? 'The championship will take place on ' : 'The championship is tentatively scheduled for ') + info.fullDate + '.'],
  ['Is registration compulsory?', 'Yes. Every participant must complete the official Google Form.'],
  ['How do I advance?', 'Qualify in Trial 1 and finish in the top 16 in Trial 2. The four fastest competitors in each of Groups A and B advance to Groups C and D. The top two in each new group reach the Grand Final.'],
  ['Which cube will be used?', 'The competition uses a standard 3×3 cube.'],
  ['Do I need to bring my own cube?', info => info.equipment || 'The organisers will announce whether you need to bring your own cube.'],
  ['Can beginners participate?', info => 'Yes. First-time competitors in ' + info.grades + ' are welcome.'],
  ['Does exactly 1:30 qualify?', 'No. Your average of two adjusted times must be below 90 seconds. For example, 1:20 and 1:38 average 1:29, which qualifies.'],
  ['What if fewer than 16 qualify?', 'Only students who qualify in Trial 1 can advance. Trial 2 ranks the available qualifiers by their new two-solve averages.'],
  ['How are the crossover groups formed?', 'Groups C and D each have four competitors. Organisers mix faster and slower qualifiers from Groups A and B. The fastest two averages in each new group qualify for the final.'],
  ['How many attempts do I get?', 'You get two solves in each trial and five in the Grand Final. Organisers will confirm how many solves you get in each group round.'],
  ['What if I get a DNF?', 'In either trial, one DNF makes your average a DNF. In the Grand Final, officials discard a single DNF as your worst result, along with your fastest solve. Two or more DNFs make your final average a DNF.'],
  ['Which rules still need confirmation?', 'The organisers will explain how to handle ties, inspect the cube and complete each solve. They will also explain how to report disputes or equipment problems. If you spot a scoring error, tell an official immediately.'],
  ['What are the prizes?', () => PRIZES.filter(p=>p.confirmed).map(p=>['The champion','The runner-up','The third-place finisher'][p.position-1]+' receives a '+p.items[0].name+' and '+['a pack of ','a set of ','a pack of assorted '][p.position-1]+p.items[1].name+'.').join(' ')],
  ['Where will the competition take place?', info => info.venue === 'To be announced' ? 'The organisers will announce the venue.' : info.venue],
  ['What time should I arrive?', info => info.reportingTime === 'To be announced' ? 'The organisers will announce the reporting time once it is confirmed.' : info.reportingTimeConfirmed ? 'Please report to the venue at ' + info.reportingTime + '.' : 'The tentative reporting time is ' + info.reportingTime + '. The organisers will confirm it before the event.'],
  ['How do I register?', 'Select Register to open the official Google Form. Complete and submit the form to enter.']
];

function setupInfo() {
  const config = EVENT_CONFIG;
  const start = new Date(config.eventDate);
  const end = new Date(config.eventEnd);
  const datePart = (date, fields) => date.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata', ...fields });
  const formatDate = date => datePart(date, { day: 'numeric', month: 'long', year: 'numeric' });
  const day = datePart(start, { day: 'numeric' });
  const month = datePart(start, { month: 'long' });
  const year = datePart(start, { year: 'numeric' });
  const weekday = datePart(start, { weekday: 'long' });
  const fullDate = weekday + ', ' + formatDate(start);
  const procedures = Object.entries(config.procedures || {}).filter(([, text]) => text);
  const info = {
    ...config, fullDate,
    grades: config.eligibility.replace('Classes VI–VIII', 'Classes VI, VII and VIII'),
    equipment: procedures.find(([key]) => /equipment/i.test(key))?.[1]
  };
  const pad = n => String(n).padStart(2, '0');
  const make = (tag, text, className) => {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  const fill = (selector, text) => $$(selector).forEach(el => el.textContent = text);
  fill('[data-school]', config.schoolName);
  const scheduledDate = config.dateConfirmed ? formatDate(start) : day + ' ' + month + ' ' + year + ' (tentative)';
  fill('[data-date]', config.dateConfirmed ? fullDate : scheduledDate);
  fill('[data-event-date]', scheduledDate);
  $('#count-label').textContent = config.dateConfirmed ? 'Countdown to competition day' : 'Countdown to the tentative date';
  fill('[data-category]', config.category);
  fill('[data-eligible]', config.eligibility);
  $('#bigdate').replaceChildren(day + ' ', make('span', month.slice(0, 3)), ' ' + year);
  $('#bigdate').setAttribute('aria-label', scheduledDate);
  $('#schedule .day').replaceChildren(make('span', config.dateConfirmed ? 'Competition date' : 'Tentative date'), make('span', formatDate(start)));
  $('#venue').textContent = config.venue;
  $('#report-label').textContent = config.reportingTimeConfirmed ? 'Reporting time' : 'Tentative reporting time';
  $('#reporting').textContent = config.reportingTime;
  $('#provisional').textContent = config.scheduleConfirmed ? 'Competition schedule' : 'Provisional schedule';
  if (config.showOrganisers && config.organisers.length) {
    $('#credits').textContent = 'Student organisers · ' + config.organisers.join(' · ');
    $('#credits').hidden = false;
  }

  // A date-only deadline includes that entire day in India. Use an ISO timestamp
  // with an explicit offset for a specific cut-off time.
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(config.registrationDeadline);
  const deadline = config.registrationDeadline
    ? new Date(config.registrationDeadline + (dateOnly ? 'T23:59:59.999+05:30' : '')) : null;
  const hasDeadline = deadline && Number.isFinite(+deadline);
  $('#deadline').textContent = hasDeadline
    ? formatDate(deadline) + (dateOnly ? '' : ' · ' + deadline.toLocaleTimeString('en-GB', {
      timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit'
    }) + ' IST')
    : 'To be announced';
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-register]');
    if (!button) return;
    event.preventDefault();
    let url;
    try {
      const link = new URL(config.registrationURL);
      if (link.protocol === 'https:' && !link.username && !link.password) url = link.href;
    } catch { /* No form has been published. */ }
    const now = Date.now();
    if (url && config.registrationOpen && (!hasDeadline || now <= deadline) && now < end) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    $('#reg-title').textContent = url ? 'Registration closed.' : 'Registration link coming soon.';
    $('#registration').showModal();
  });

  const schedule = $('#schedule ol');
  const hasTimes = SCHEDULE_DATA.some(([, time]) => time);
  SCHEDULE_DATA.forEach(([title, time, outcome], index) => {
    const row = make('li');
    row.append(make('b', pad(index + 1)), make('span', title), make('small', outcome, 'tech'));
    if (hasTimes) row.append(make('time', time || 'TBA', 'tech'));
    const direction = event => {
      const rect = row.getBoundingClientRect();
      row.style.setProperty('--dir', event.clientY < rect.top + rect.height / 2 ? '-102%' : '102%');
    };
    row.addEventListener('pointerenter', direction);
    row.addEventListener('pointerleave', direction);
    schedule.append(row);
  });
  if (!hasTimes) schedule.after(make('p', 'The organisers will announce the start time for each round before the championship.', 'schedule-note'));

  function disclosures(section, data) {
    const list = $('#' + section + ' .accordions');
    const buttons = [];
    data.forEach(([label, answer], index) => {
      const article = make('article');
      const heading = make('h3');
      const button = make('button');
      const panel = make('div');
      const number = make('b', pad(index + 1), 'tech');
      number.setAttribute('aria-hidden', 'true');
      panel.id = section + '-answer-' + index;
      panel.hidden = true;
      panel.style.overflow = 'hidden';
      panel.append(make('p', typeof answer === 'function' ? answer(info) : answer));
      button.type = 'button';
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', panel.id);
      button.append(number, make('span', label), make('i'));
      heading.append(button);
      article.append(heading, panel);
      list.append(article);
      buttons.push(button);
      let tween;
      button.addEventListener('click', () => {
        const opening = button.getAttribute('aria-expanded') === 'false';
        const from = panel.getBoundingClientRect().height;
        tween?.cancel();
        button.setAttribute('aria-expanded', String(opening));
        if (reducedMotion() || !panel.animate) {
          panel.hidden = !opening;
          return;
        }
        panel.hidden = false;
        tween = panel.animate([
          { height: from + 'px', opacity: from > 0 ? 1 : 0 },
          { height: (opening ? panel.scrollHeight : 0) + 'px', opacity: opening ? 1 : 0 }
        ], { duration: 300, easing: 'cubic-bezier(.25,.7,.3,1)' });
        tween.onfinish = () => { panel.hidden = !opening; };
      });
      button.addEventListener('keydown', event => {
        const n = buttons.length;
        const next = { ArrowDown: (index + 1) % n, ArrowUp: (index + n - 1) % n, Home: 0, End: n - 1 };
        if (!Object.hasOwn(next, event.key)) return;
        event.preventDefault();
        buttons[next[event.key]].focus();
      });
    });
  }
  disclosures('rules', [...RULES_DATA, ...procedures]);
  disclosures('faqs', FAQ_DATA);

  // Only animate changed columns while the countdown is in view.
  const digits = $('#digits');
  const fields = ['Days', 'Hours', 'Minutes', 'Seconds'].map(unit => {
    const field = make('div');
    const value = make('b');
    field.append(value, make('small', unit, 'tech'));
    digits.append(field);
    return value;
  });
  let inView = !('IntersectionObserver' in window);
  let ticker;
  function updateCountdown() {
    clearTimeout(ticker);
    const now = Date.now();
    const seconds = Math.max(0, Math.ceil((start - now) / 1000));
    if (!seconds) $('#count-label').textContent = !config.dateConfirmed ? 'Check with the organisers for the confirmed date' : now < end ? "IT'S COMPETITION DAY." : 'CHAMPIONSHIP CONCLUDED.';
    const values = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
    values.forEach((n, i) => {
      const text = pad(n);
      const field = fields[i];
      if (field.childElementCount !== text.length) {
        field.replaceChildren(...Array.from(text, digit => make('span', digit)));
        return;
      }
      for (let j = 0; j < text.length; j++) {
        const digit = field.children[j];
        const old = digit.firstChild.nodeValue;
        if (old === text[j]) continue;
        digit.textContent = text[j];
        if (!inView || reducedMotion() || !digit.animate) continue;
        const outgoing = make('i', old);
        outgoing.setAttribute('aria-hidden', 'true');
        outgoing.style.cssText = 'position:absolute;bottom:100%;left:0;font:inherit';
        digit.style.position = 'relative';
        digit.append(outgoing);
        const roll = digit.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }],
          { duration: 400, easing: 'cubic-bezier(.3,.75,.15,1)' });
        roll.onfinish = roll.oncancel = () => outgoing.remove();
      }
    });
    if (!document.hidden && now < end) {
      ticker = setTimeout(updateCountdown, seconds ? 1010 - now % 1000 : end - now + 10);
    }
  }
  updateCountdown();
  document.addEventListener('visibilitychange', updateCountdown);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; }).observe(digits);
  }

  // iCalendar all-day end dates are exclusive. These dates never acquire a local reporting time.
  $('#calendar').addEventListener('click', () => {
    const calendarDate = date => datePart(date, { year: 'numeric' })
      + datePart(date, { month: '2-digit' }) + datePart(date, { day: '2-digit' });
    const escapeText = value => value.replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/[;,]/g, '\\$&');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cube Masters//Championship//EN', 'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT', 'UID:cube-masters-' + calendarDate(start) + '@calendar.local',
      'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + calendarDate(start), 'DTEND;VALUE=DATE:' + calendarDate(end),
      'STATUS:' + (config.dateConfirmed ? 'CONFIRMED' : 'TENTATIVE'),
      'SUMMARY:' + escapeText(config.eventName + (config.dateConfirmed ? '' : ' (tentative)')),
      'DESCRIPTION:' + escapeText([config.schoolName, config.category, config.eligibility].join(' · '))
    ];
    if (config.venue && config.venue !== 'To be announced') lines.push('LOCATION:' + escapeText(config.venue));
    lines.push('END:VEVENT', 'END:VCALENDAR', '');
    const encoder = new TextEncoder();
    const calendar = lines.map(line => {
      let folded = '', length = 0;
      for (const char of line) {
        const bytes = encoder.encode(char).length;
        if (length + bytes > 75) { folded += '\r\n '; length = 1; }
        folded += char;
        length += bytes;
      }
      return folded;
    }).join('\r\n');
    const link = make('a');
    link.href = URL.createObjectURL(new Blob([calendar], { type: 'text/calendar;charset=utf-8' }));
    link.download = 'cube-masters-' + year + '.ics';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
  });
}


// Accuracy comes from a pair of monotonic timestamps. The shared frame loop only paints them.
class PracticeTimer {
  static storageKey = 'cube-masters:practice:v1';
  static holdMs = 500;
  static trialCutoff = 90000;

  static format(value, compact = false) {
    if (value === Infinity) return 'DNF';
    const ms = Math.round(value);
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor(ms / 1000) % 60;
    const prefix = compact
      ? (minutes ? minutes + ':' : '')
      : String(minutes).padStart(2, '0') + ':';
    return prefix + String(seconds).padStart(2, '0') + '.' + String(ms % 1000).padStart(3, '0');
  }

  // Store the raw time, never the adjusted result. This keeps penalties reversible
  // and allows older sessions of numeric millisecond values to load unchanged.
  static record(value) {
    const entry = typeof value === 'number' ? { ms: value, penalty: 'none' } : value;
    if (!Number.isSafeInteger(entry?.ms) || entry.ms < 0) return null;
    return ['none', '+2', 'DNF'].includes(entry.penalty) ? entry : null;
  }

  static score(entry) {
    if (typeof entry === 'number') return entry;
    if (entry.penalty === 'DNF') return Infinity;
    return entry.ms + (entry.penalty === '+2' ? 2000 : 0);
  }

  static summary(times) {
    const scores = times.map(PracticeTimer.score);
    const completed = scores.filter(Number.isFinite);
    const five = scores.slice(-5).sort((a, b) => a - b);
    const mean = values => values.reduce((sum, x) => sum + x, 0) / values.length;
    // A DNF sorts last. One is dropped in Ao5 and a second survives the trim.
    return {
      two: scores.length >= 2 ? mean(scores.slice(-2)) : null,
      five: five.length === 5 ? mean(five.slice(1, 4)) : null,
      best: completed.length ? completed.reduce((a, b) => Math.min(a, b)) : null,
      mean: completed.length ? mean(completed) : null
    };
  }

  constructor() {
    this.root = $('#practice');
    this.pad = $('#timer-pad');
    this.clock = $('#timer-clock');
    this.guide = $('#timer-guide');
    this.notice = $('#timer-notice');
    this.list = $('#timer-list');
    this.editor = $('#timer-editor');
    this.penalties = this.editor.querySelectorAll('[data-penalty]');
    this.state = 'IDLE';
    this.input = null;
    this.touch = matchMedia('(pointer:coarse)').matches;
    this.times = [];
    try {
      const saved = JSON.parse(localStorage.getItem(PracticeTimer.storageKey));
      if (Array.isArray(saved)) this.times = saved.map(PracticeTimer.record).filter(Boolean);
    } catch { $('#timer-volatile').hidden = false; }
    this.changeScramble();
    this.history();
    this.rest();
    this.bind();
  }

  get running() { return this.state === 'RUNNING'; }

  changeScramble() { $('#timer-alg').textContent = scramble(20).join(' '); }

  display(ms) {
    const text = PracticeTimer.format(ms);
    if (this.digits !== text.length) {
      this.digits = text.length;
      this.clock.style.setProperty('--clock-stretch', Math.min(1, 9 / this.digits));
    }
    this.clock.textContent = text;
  }

  tick() {
    if (this.running) this.display(performance.now() - this.startedAt);
    else if (this.state === 'HOLDING' && performance.now() - this.heldAt >= PracticeTimer.holdMs) {
      this.setState('READY', 'Ready. Release to start.');
    }
  }

  setState(state, guide) {
    this.root.dataset.state = this.state = state;
    audio?.music?.fade(this.running || state === 'READY');
    this.guide.textContent = guide;
    document.documentElement.classList.toggle('cm-timing', this.running);
    this.root.toggleAttribute('data-lenis-prevent', this.running);
    for (const panel of this.root.querySelectorAll('.timer-lead, .timer-board, .timer-foot')) {
      panel.inert = this.running;
    }
    if (state === 'READY' || this.running) this.notice.textContent = guide;
  }

  rest() {
    this.input = null;
    this.display(PracticeTimer.score(this.times.at(-1) ?? 0));
    this.setState(this.times.length ? 'STOPPED' : 'IDLE', this.touch
      ? 'Hold here for 0.5s. Release on green. Tap to stop.'
      : 'Hold Space for 0.5s. Release on green. Press again to stop.');
  }

  press(source, touch) {
    const now = performance.now();
    if (this.input !== null) return;
    this.touch = touch;
    if (this.running) {
      this.finish(Math.round(now - this.startedAt));
      return;
    }
    this.input = source;
    this.heldAt = now;
    this.pad.focus({ preventScroll: true });
    const bounds = this.pad.getBoundingClientRect();
    if (!touch && (bounds.top < 0 || bounds.bottom > innerHeight)) {
      this.pad.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
    this.display(0);
    this.setState('HOLDING', 'Keep holding until green.');
  }

  release(source) {
    if (source !== this.input) return;
    const now = performance.now();
    this.input = null;
    if (now - this.heldAt < PracticeTimer.holdMs || !this.active(this.pad)) {
      this.rest();
      return;
    }
    this.startedAt = now;
    this.setState('RUNNING', this.touch ? 'Tap to stop' : 'Press Space to stop');
  }

  cancel(source) {
    if (this.input !== null && this.input === source) this.rest();
  }

  finish(ms) {
    const best = PracticeTimer.summary(this.times).best;
    const improved = best !== null && ms < best;
    this.times.push(PracticeTimer.record(ms));
    this.save();
    this.rest();
    this.notice.textContent = 'Solve recorded. ' + PracticeTimer.format(ms) + '. ' + this.trialResult;
    this.changeScramble();
    if (improved) {
      this.notice.textContent += ' New personal best.';
      this.guide.textContent = this.touch
        ? 'Personal best! Hold here to go again.'
        : 'Personal best! Hold Space to go again.';
    }
    if (!reducedMotion() && this.clock.animate) {
      this.clock.animate([{ opacity: .45, translate: '0 5px' }, { opacity: 1, translate: '0 0' }],
        { duration: 320, easing: 'ease-out' });
      if (improved) this.celebrate();
    }
  }

  celebrate() {
    for (let i = 0; i < 26; i++) {
      const piece = document.createElement('i');
      piece.className = 'timer-spark';
      piece.setAttribute('aria-hidden', 'true');
      piece.style.background = ['#fff', '#3557ff', '#d4af37'][i % 3];
      this.pad.append(piece);
      const x = (i % 2 ? -1 : 1) * (12 + Math.random() * 32);
      const y = (Math.random() - .7) * 34;
      const burst = piece.animate([
        { transform: 'translate(0,0)', opacity: .2 },
        { transform: 'translate(' + x * .8 + 'vw,' + y + 'vh) rotate(130deg)', opacity: 1, offset: .44 },
        { transform: 'translate(' + x + 'vw,' + (y + 12) + 'vh) rotate(290deg)', opacity: 0 }
      ], { duration: 750 + i * 14, easing: 'ease-out' });
      burst.onfinish = burst.oncancel = () => piece.remove();
    }
  }

  save() {
    try { localStorage.setItem(PracticeTimer.storageKey, JSON.stringify(this.times)); }
    catch { $('#timer-volatile').hidden = false; }
    this.history();
  }

  history() {
    const count = this.times.length;
    const stats = PracticeTimer.summary(this.times);
    for (const [name, value] of Object.entries(stats)) {
      // Two integer times may average to half a millisecond. Preserve that last
      // digit so a 1:29.9995 pass can never appear to equal the 1:30.000 cutoff.
      const half = name === 'two' && value % 1 === .5;
      $('#timer-' + name).textContent = value == null ? '—' : half
        ? PracticeTimer.format(Math.floor(value), true) + '5'
        : PracticeTimer.format(value, true);
    }
    const target = $('#timer-target');
    const under = stats.two !== null && stats.two < PracticeTimer.trialCutoff;
    target.dataset.result = stats.two === null ? 'pending' : under ? 'pass' : 'miss';
    target.textContent = stats.two === null ? (count ? '1 more solve' : '2 solves needed')
      : under ? 'Below cutoff' : stats.two === Infinity ? 'DNF' : 'Cutoff missed';
    this.trialResult = 'Trial 1 practice. ' + target.textContent + '.';
    $('#timer-count').textContent = count ? ' / ' + count + (count === 1 ? ' solve' : ' solves') : '';
    $('#timer-reset').disabled = !count;
    $('#timer-empty').hidden = !!count;
    $('#timer-edit-hint').hidden = !count;
    this.list.replaceChildren();
    this.times.slice(-5).reverse().forEach((entry, i) => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.penalty = entry.penalty;
      const dnf = entry.penalty === 'DNF';
      const time = PracticeTimer.format(dnf ? entry.ms : PracticeTimer.score(entry), true);
      const status = entry.penalty === 'none' ? 'No penalty' : dnf ? 'DNF' : 'Includes 2 second penalty';
      button.setAttribute('aria-label', 'Edit solve ' + (count - i) + ', ' + time + '. ' + status);
      button.setAttribute('aria-haspopup', 'dialog');
      button.title = 'Edit penalty or delete solve';
      const value = document.createElement('span');
      value.textContent = time;
      const badge = document.createElement('small');
      badge.textContent = entry.penalty === 'none' ? 'Edit' : entry.penalty;
      button.append(value, badge);
      button.addEventListener('click', () => this.edit(count - i - 1));
      li.append(button);
      this.list.append(li);
    });
  }

  edit(index) {
    if (this.running || this.input !== null || !this.times[index]) return;
    this.editIndex = index;
    const entry = this.times[index];
    $('#timer-index').textContent = (index + 1) + ' / ' + this.times.length;
    $('#timer-raw').textContent = PracticeTimer.format(entry.ms);
    for (const button of this.penalties) {
      button.setAttribute('aria-pressed', String(button.dataset.penalty === entry.penalty));
    }
    $('#timer-older').disabled = index === 0;
    $('#timer-newer').disabled = index === this.times.length - 1;
    if (!this.editor.open) this.editor.showModal();
  }

  correct(penalty) {
    if (!this.editor.open || !this.times[this.editIndex]) return;
    const entry = this.times[this.editIndex];
    if (penalty === null) this.times.splice(this.editIndex, 1);
    else entry.penalty = penalty;
    this.editor.close();
    this.save();
    this.rest();
    this.notice.textContent = (penalty === null ? 'Solve deleted.' :
      'Updated solve ' + (this.editIndex + 1) + '. ' + PracticeTimer.format(PracticeTimer.score(entry)) + '.') +
      ' ' + this.trialResult;
    this.pad.focus({ preventScroll: true });
  }

  // Accept the keyboard only in a visible timing area, and never steal a control's own Space key.
  active(target) {
    if (document.querySelector('dialog[open]')) return false;
    if (![this.pad, this.root, document.body, document.documentElement].includes(target)) return false;
    const { top, bottom, height } = this.pad.getBoundingClientRect();
    return top >= -height * .1 && bottom <= innerHeight + height * .1;
  }

  bind() {
    const pad = this.pad;
    $('#timer-dismiss').addEventListener('click', () => this.editor.close());
    $('#timer-older').addEventListener('click', () => this.edit(this.editIndex - 1));
    $('#timer-newer').addEventListener('click', () => this.edit(this.editIndex + 1));
    $('#timer-delete').addEventListener('click', () => this.correct(null));
    for (const button of this.penalties) {
      button.addEventListener('click', () => this.correct(button.dataset.penalty));
    }
    document.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if ((e.code === 'Escape' || e.code === 'Tab') && (this.running || this.input !== null)) {
        this.rest();
        this.notice.textContent = 'Attempt cancelled.';
        return;
      }
      if (this.running && ['PageUp','PageDown','Home','End','ArrowUp','ArrowDown'].includes(e.code)) {
        e.preventDefault();
        return;
      }
      if (e.code !== 'Space' && !(e.code === 'Enter' && e.target === pad)) return;
      if (!this.running && !this.active(e.target)) return;
      if (this.running && document.querySelector('dialog[open]')) return;
      e.preventDefault();
      if (!e.repeat) this.press(e.code, false);
    });
    document.addEventListener('keyup', e => {
      if (this.input === e.code) {
        e.preventDefault();
        this.release(e.code);
      }
    });
    window.addEventListener('blur', () => this.cancel(this.input));
    const leaveTimer=()=>{
      if(this.running || this.input!==null){
        this.rest();
        this.notice.textContent='Attempt cancelled.';
      }
    };
    window.addEventListener('popstate',leaveTimer);
    window.addEventListener('hashchange',leaveTimer);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.cancel(this.input);
    });
    pad.addEventListener('contextmenu', e => e.preventDefault());
    pad.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0 || this.input !== null) return;
      e.preventDefault();
      pad.setPointerCapture(e.pointerId);
      this.press(e.pointerId, e.pointerType !== 'mouse');
    });
    pad.addEventListener('pointerup', e => this.release(e.pointerId));
    for (const event of ['pointercancel', 'lostpointercapture']) {
      pad.addEventListener(event, e => this.cancel(e.pointerId));
    }
    window.addEventListener('wheel', e => {
      if (this.running && !e.ctrlKey) e.preventDefault();
    }, { capture: true, passive: false });
    $('#timer-shuffle').addEventListener('click', e => {
      this.changeScramble();
      if (e.detail) pad.focus({ preventScroll: true });
    });
    $('#timer-reset').addEventListener('click', () => {
      if (!confirm('Delete every practice solve in this session?')) return;
      this.times = [];
      this.save();
      this.rest();
      this.notice.textContent = 'Practice session cleared.';
      pad.focus({ preventScroll: true });
    });
    const toggle = $('#timer-expand');
    if (document.fullscreenEnabled && this.root.requestFullscreen) {
      toggle.hidden = false;
      toggle.addEventListener('click', async () => {
        try {
          if (document.fullscreenElement === this.root) await document.exitFullscreen();
          else await this.root.requestFullscreen();
          pad.focus({ preventScroll: true });
        } catch {
          this.notice.textContent = 'Fullscreen is unavailable.';
          toggle.hidden = true;
        }
      });
      document.addEventListener('fullscreenchange', () => {
        const on = document.fullscreenElement === this.root;
        toggle.title = on ? 'Exit fullscreen' : 'Fullscreen';
        toggle.setAttribute('aria-label', on ? 'Exit timer fullscreen' : 'Enter timer fullscreen');
        toggle.querySelector('path').setAttribute('d', on
          ? 'M9 3v6H3m12-6v6h6M3 15h6v6m12-6h-6v6'
          : 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6');
      });
    }
  }
}


// Normal directions in the solved local frame. Clockwise is viewed from outside.
const CUBE_FACES = {
  R: ['x',  1, 0xe82920], L: ['x', -1, 0xff6900],
  U: ['y',  1, 0xffffff], D: ['y', -1, 0xffd500],
  F: ['z',  1, 0x00a651], B: ['z', -1, 0x0045ad]
};

// One shared set of moulds and finishes per quality tier. A separate presentation
// instance can be scrubbed at any time without disturbing the visitor's puzzle.
class CubeHardware {
  static sets = new Map();

  static acquire(quality) {
    if (!this.sets.has(quality)) this.sets.set(quality, new this(quality));
    const set = this.sets.get(quality);
    set.uses++;
    return set;
  }

  constructor(quality) {
    this.quality = quality;
    this.uses = 0;
    this.body = new RoundedBoxGeometry(.977, .977, .977, [2, 2, 3, 5][quality], .112);
    this.textures = [];
    const { normalMap, roughnessMap } = quality ? this.resin([0, 96, 192, 256][quality]) : {};
    this.frame = new THREE.MeshStandardMaterial({
      color: 0x171a20, roughness: .455, envMapIntensity: .82,
      ...(quality ? { roughnessMap, bumpMap: roughnessMap, bumpScale: .019,
        aoMap: roughnessMap, aoMapIntensity: .7 } : {})
    });
    const Coating = quality >= 2 ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    this.coat = new Coating({
      vertexColors: true, roughness: quality ? .389 : .315, envMapIntensity: .91,
      ...(quality ? { normalMap, normalScale: new THREE.Vector2(.157, .157), roughnessMap } : {}),
      ...(quality >= 2 ? { clearcoat: .245, clearcoatRoughness: .205, ior: 1.47 } : {})
    });
    this.print = this.coat.clone();
    this.print.map = this.emblem();
    this.tiles = [];
    this.home = [];
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      const cell = new THREE.Vector3(x, y, z);
      this.tiles.push(this.panels(cell, this.home.length));
      this.home.push(cell);
    }
  }

  release() {
    if (--this.uses) return;
    [this.body, ...this.tiles, ...this.textures, this.frame, this.coat, this.print]
      .forEach(item => item?.dispose());
    CubeHardware.sets.delete(this.quality);
  }

  // Red carries a shallow alignment socket for the exposed ABS during disassembly.
  // Green modulates satin roughness independently of the fine grain normal.
  resin(size) {
    let seed = 1927;
    const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296 - .5);
    const grain = new Uint8Array(size * size * 4);
    const finish = new Uint8Array(grain.length);
    for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i += 4) {
      const u = (x + .5) / size - .5, v = (y + .5) / size - .5;
      const r = Math.hypot(u, v), oval = Math.hypot(u + .2, v * .68 - .09);
      const ridge = Math.sin(oval * 220 + 1.7 * Math.sin(v * 8)) * Math.exp(-18 * oval * oval);
      finish[i] = 174 + 81 * smooth(.138, .159, r) - 38 * Math.exp(-(((r - .194) / .008) ** 2));
      finish[i + 1] = 201 + 39 * rand() + 6 * ridge + 4 * Math.cos(13 * u - 9 * v);
      grain[i] = 128 + 23 * rand();
      grain[i + 1] = 128 + 23 * rand();
      finish[i + 2] = finish[i + 3] = grain[i + 2] = grain[i + 3] = 255;
    }
    const texture = pixels => {
      const tex = new THREE.DataTexture(pixels, size, size);
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.needsUpdate = true;
      this.textures.push(tex);
      return tex;
    };
    return { roughnessMap: texture(finish), normalMap: texture(grain) };
  }

  emblem() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 512, 512);
    const face = (x, y, a, b, c, d) => {
      ctx.setTransform(a, b, c, d, x, y);
      ctx.fillStyle = '#121418';
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++)
        ctx.fillRect(col + .063, row + .063, .874, .874);
    };
    face(256, 148, 31, 18, -31, 18);
    face(256, 256, 31, -18, 0, 36);
    face(256, 256, -31, -18, 0, 36);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    this.textures.push(map);
    return map;
  }

  // Build individual raised caps with a broad corner radius, a much tighter lip
  // radius and a gently crowned centre. Batch the 1–3 caps of a piece in one draw.
  panels(cell, index) {
    if (!cell.lengthSq()) return null;
    const steps = [3, 4, 6, 9][this.quality], ring = 4 * (steps + 1);
    const xyz = [], normals = [], colors = [], uv = [], indices = [], faces = [];
    const up = new THREE.Vector3(0, 0, 1), v = new THREE.Vector3();
    for (const [name, [axis, sign, hex]] of Object.entries(CUBE_FACES)) {
      if (cell[axis] !== sign) continue;
      faces.push(name);
      const direction = new THREE.Vector3();
      direction[axis] = sign;
      const q = new THREE.Quaternion().setFromUnitVectors(up, direction);
      const color = new THREE.Color(hex).multiplyScalar(.994 + .006 * Math.sin(index * 31 + sign));
      const vertex = (x, y, z, nx, ny, nz, ao) => {
        v.set(x, y, z).applyQuaternion(q).toArray(xyz, xyz.length);
        v.set(nx, ny, nz).normalize().applyQuaternion(q).toArray(normals, normals.length);
        uv.push(.5 + x, .5 + y);
        colors.push(color.r * ao, color.g * ao, color.b * ao);
      };
      const center = xyz.length / 3;
      vertex(0, 0, .513, 0, 0, 1, 1);
      // Each profile entry contains radius, height, outward tilt and cavity shading.
      const profile = [[.092, .506, .025, .99], [.109, .500, .79, .96],
        [.116, .484, Math.PI / 2, .77], [.116, .45, Math.PI / 2, .39]];
      if (this.quality >= 1) profile.splice(1, 0, [.1012, .5048, .37, .987]);
      if (this.quality >= 2) {
        profile.splice(3, 0, [.114, .493, 1.17, .91]);
        profile.splice(0, 0, [.057, .5078, .019, .996]);
      }
      for (const [r, z, tilt, ao] of profile) {
        const start = xyz.length / 3;
        for (let corner = 0; corner < 4; corner++) for (let k = 0; k <= steps; k++) {
          const angle = (corner + k / steps) * Math.PI * .5;
          const dx = Math.cos(angle), dy = Math.sin(angle);
          const x = (corner === 0 || corner === 3 ? .344 : -.344) + r * dx;
          const y = (corner < 2 ? .344 : -.344) + r * dy;
          if (tilt < .03) vertex(x, y, z, x * .072, y * .072, 1, ao);
          else vertex(x, y, z, dx * Math.sin(tilt), dy * Math.sin(tilt), Math.cos(tilt), ao);
          const a = start + corner * (steps + 1) + k, b = start + (a + 1 - start) % ring;
          if (start === center + 1) indices.push(center, a, b);
          else indices.push(a - ring, a, b, a - ring, b, b - ring);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    for (const [key, data, size] of [['position', xyz, 3], ['normal', normals, 3], ['uv', uv, 2], ['color', colors, 3]])
      geometry.setAttribute(key, new THREE.Float32BufferAttribute(data, size));
    geometry.setIndex(indices);
    geometry.userData.faces = faces;
    return geometry;
  }
}

class CubeEngine {
  constructor(quality = 2, onSnap = () => {}) {
    this.hardware = CubeHardware.acquire(quality);
    this.onSnap = onSnap;
    this.group = new THREE.Group();
    this.pivot = new THREE.Group();
    this.rotation = new THREE.Matrix4();
    this.history = [];
    this.queue = [];
    this.cells = this.hardware.home.map(p => p.clone());
    this.pieces = this.cells.map((cell, i) => {
      const piece = new THREE.Group();
      const body = new THREE.Mesh(this.hardware.body, this.hardware.frame);
      const caps = this.hardware.tiles[i];
      if (caps) body.add(new THREE.Mesh(caps, i === 16 ? this.hardware.print : this.hardware.coat));
      piece.add(body);
      piece.traverse(obj => {
        obj.userData.pieceIndex = i;
        if (obj.isMesh) obj.castShadow = obj.receiveShadow = true;
      });
      piece.position.copy(cell);
      this.group.add(piece);
      return piece;
    });
    this.replay = null;
    this.turn = null;
  }

  get busy() { return !!this.turn || !!this.queue.length; }

  enqueue(tokens) {
    if (this.replay !== null) this.releaseTurn(false);
    this.replay = null;
    for (const token of tokens)
      if (/^[RLUDFB]['2]?$/.test(token)) this.queue.push({ token, undo: false });
  }

  static inverse(token) {
    return token.endsWith('2') ? token : token.endsWith("'") ? token[0] : token + "'";
  }

  solve() {
    if (this.replay !== null) this.releaseTurn(false);
    this.replay = null;
    // Finish the current turn, discard unstarted commands and undo that exact future state.
    const path = this.history.slice();
    if (this.turn) this.turn.undo ? path.pop() : path.push(this.turn.token);
    this.queue = path.reverse().map(token => ({ token: CubeEngine.inverse(token), undo: true }));
  }

  reset() {
    this.releaseTurn(false);
    this.replay = null;
    this.history.length = this.queue.length = 0;
    this.pieces.forEach((piece, i) => {
      piece.position.copy(this.cells[i].copy(this.hardware.home[i]));
      piece.scale.setScalar(1);
      piece.quaternion.identity();
      piece.children[0].quaternion.identity();
    });
  }

  startTurn({ token, undo }) {
    const [axis, side] = CUBE_FACES[token[0]];
    const count = token[1] === '2' ? 2 : token[1] === "'" ? -1 : 1;
    const angle = -side * count * Math.PI / 2;
    const duration = (Math.abs(count) === 2 ? .32 : .235) * (this.queue.length > 3 ? .81 : 1);
    this.turn = { token, undo, axis, angle, duration, elapsed: 0 };
    this.group.add(this.pivot);
    // The pivot begins as the identity in local puzzle space. This bypasses all
    // ancestor transforms including hero tilt, user rotation and camera scale.
    for (let i = 0; i < 27; i++)
      if (this.cells[i][axis] === side) this.pivot.add(this.pieces[i]);
  }

  releaseTurn(commit) {
    if (!this.turn) return;
    const { token, undo, angle, axis } = this.turn;
    this.pivot.rotation[axis] = angle;
    while (this.pivot.children.length) {
      const piece = this.pivot.children[0];
      const cell = this.cells[piece.userData.pieceIndex];
      if (commit) {
        cell.applyQuaternion(this.pivot.quaternion).round().addScalar(0);
        piece.quaternion.premultiply(this.pivot.quaternion);
        // Signed permutation matrices are exact in floating point. Quantize
        // components of the basis, never the Euler angles or the quaternion.
        const basis = this.rotation.makeRotationFromQuaternion(piece.quaternion).elements;
        for (let j = 0; j < 11; j++) basis[j] = Math.round(basis[j]) || 0;
        piece.quaternion.setFromRotationMatrix(this.rotation).normalize();
      }
      piece.position.copy(cell);
      this.group.add(piece);
    }
    this.pivot.removeFromParent();
    this.pivot.rotation.set(0, 0, 0);
    this.turn = null;
    if (commit) undo ? this.history.pop() : this.history.push(token);
  }

  update(dt, reduced = false) {
    if (this.replay !== null) return;
    while (this.busy && (dt > 0 || reduced)) {
      if (!this.turn) this.startTurn(this.queue.shift());
      const move = this.turn;
      move.elapsed += dt;
      if (!reduced && move.elapsed < move.duration) {
        this.pivot.rotation[move.axis] = move.angle * smooth(0, move.duration, move.elapsed);
        return;
      }
      dt = reduced ? 0 : move.elapsed - move.duration;
      this.releaseTurn(true);
      if (!reduced || !this.busy) this.onSnap(move.token);
    }
  }

  // Progress is measured in moves. Scrub only the difference from the last
  // frame, even when the visitor jumps several chapters in either direction.
  seek(tokens, progress) {
    const signature = tokens.join(' ');
    if (signature !== this.replay) {
      this.reset();
      this.replay = signature;
    }
    const position = clamp(progress, 0, tokens.length);
    const n = Math.floor(position), phase = position - n;
    if (this.turn && (n !== this.history.length || !phase)) this.releaseTurn(false);
    while (this.history.length !== n) {
      const i = this.history.length, undo = i > n;
      this.startTurn({ token: undo ? CubeEngine.inverse(tokens[i - 1]) : tokens[i], undo });
      this.releaseTurn(true);
    }
    if (phase) {
      if (!this.turn) this.startTurn({ token: tokens[n], undo: false });
      this.pivot.rotation[this.turn.axis] = this.turn.angle * smooth(0, 1, phase);
    }
  }

  // Always read the exact cell, never the previous displayed position.
  explode(amount, time = 0, hoverIndex = -1) {
    if (!amount && hoverIndex < 0 && !this.separated) return;
    this.separated = amount > 0 || hoverIndex >= 0;
    this.pieces.forEach((piece, i) => {
      const phase = i * 2.39996 + time * .48;
      piece.scale.setScalar(1);
      const wave = Math.sin(phase), rock = Math.cos(phase * 1.26);
      const lift = i === hoverIndex ? .014 + .1 * amount : 0;
      piece.position.copy(this.cells[i]).multiplyScalar(1 + lift + amount * (1.65 + .064 * wave));
      piece.position.y += amount * .085 * rock;
      piece.children[0].rotation.set(amount * .13 * wave, amount * .2 * rock, amount * .12 * Math.sin(i));
    });
  }

  // Nine matched pairs move to the wings. The centre column fans vertically,
  // including one central cap per direction. The buried hub recedes on axis.
  openPassage(p,cameraZ) {
    this.separated=p>0;
    const angle=1.42*smooth(0,.76,p);
    this.pieces.forEach((piece,i)=>{
      const {x,y,z}=this.cells[i];
      const depth=z*(1+1.28*p);
      const outer=1+(3.35+z*.90)*p;
      const height=1+(x?1.71+z*.27:3.7+z*.62)*p;
      piece.position.set(x*outer,y*height,depth);
      piece.scale.setScalar(1);
      piece.children[0].rotation.set(y*angle*.73,-x*angle,x*y*p*.32,'ZXY');
      if(!x&&!y){
        if(z){
          // Match the projected heights while the two caps cross to the same depth.
          const capZ=z*(1-smooth(.02,.5,p));
          piece.position.set(0,z*3*p*(1-capZ/cameraZ),capZ);
          piece.children[0].rotation.x=z>0?angle*.5:Math.PI*smooth(.02,.52,p)-angle*.44;
        }else{
          piece.position.z=-6*smooth(.19,.76,p);
          piece.scale.setScalar(Math.max(.0001,1-smooth(0,.19,p)));
        }
      }
    });
  }

  dispose() {
    this.group.removeFromParent();
    this.hardware.release();
  }
}


// Six identical tension assemblies share one instance buffer per machined part.
class MechanicalCore {
  constructor(quality) {
    this.group = new THREE.Group();
    this.group.name = 'Six-axis tension core';
    const segments = [16, 24, 36, 48][quality] || 24;
    const finish = (color, metalness, roughness) =>
      new THREE.MeshStandardMaterial({ color, metalness, roughness, envMapIntensity: 1.18 });
    const polymer = finish(0x1c2027, .13, .42);
    const gasket = finish(0x080a0d, .07, .53);
    const alloy = finish(0x26303d, .66, .3);
    const steel = finish(0xbac5d1, .83, .23);
    const chrome = finish(0xe4e9f0, .94, .18);
    const blue = finish(0x1658f8, .62, .26);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(.435, segments, segments / 2), polymer);
    this.group.add(hub);
    const up = new THREE.Vector3(0, 1, 0);
    const rotations = [[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]]
      .map(axis => new THREE.Matrix4().makeRotationFromQuaternion(
        new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(...axis))));
    const batch = (geometry, material, height, copies = 1, offset = 0) => {
      const mesh = new THREE.InstancedMesh(geometry, material, 6 * copies);
      const part = new THREE.Object3D();
      rotations.forEach((direction, i) => {
        for (let k = 0; k < copies; k++) {
          const a = 2 * Math.PI * k / copies;
          part.rotation.y = a;
          part.position.set(Math.sin(a) * offset, height, Math.cos(a) * offset);
          part.updateMatrix();
          mesh.setMatrixAt(i * copies + k, part.matrix.premultiply(direction));
        }
      });
      this.group.add(mesh);
    };
    const sleeve = (bottom, top, start, end, mat, sides = segments) =>
      batch(new THREE.CylinderGeometry(top, bottom, end - start, sides), mat, (start + end) / 2);
    const bead = (r, wire, y, mat) =>
      batch(new THREE.TorusGeometry(r, wire, quality > 1 ? 8 : 5, segments).rotateX(Math.PI / 2), mat, y);
    // Moulded ball seat, anodised preload collar and floating steel guide.
    sleeve(.265, .233, .342, .464, polymer);
    bead(.234, .013, .446, gasket);
    sleeve(.232, .213, .464, .482, alloy);
    sleeve(.213, .213, .482, .536, blue);
    bead(.205, .009, .534, steel);
    sleeve(.196, .188, .536, .562, alloy);
    sleeve(.084, .084, .561, .948, steel);
    batch(new THREE.BoxGeometry(.011, .025, .006), chrome, .504, quality > 1 ? 18 : 10, .213);
    // The two end windings are ground flat against their retaining washers.
    const turns = quality ? 6.5 : 5.5;
    class Coil extends THREE.Curve {
      getPoint(t, out = new THREE.Vector3()) {
        const angle = 2 * Math.PI * turns * t;
        const u = THREE.MathUtils.clamp((t - .065) / .87, 0, 1);
        return out.set(.144 * Math.cos(angle), .579 + .327 * u, .144 * Math.sin(angle));
      }
    }
    batch(new THREE.TubeGeometry(new Coil(), [68, 98, 144, 188][quality] || 98,
      .0185, quality > 1 ? 9 : 6, false), chrome, 0);
    sleeve(.188, .194, .923, .951, steel);
    sleeve(.195, .195, .951, .994, blue);
    bead(.188, .009, .991, alloy);
    sleeve(.18, .155, .995, 1.027, alloy);
    sleeve(.141, .141, 1.027, 1.075, steel, 6);
    sleeve(.141, .121, 1.075, 1.093, chrome, 6);
    sleeve(.074, .068, 1.093, 1.094, gasket, 6);
    this.group.traverse(part => {
      if (part.isMesh) part.castShadow = part.receiveShadow = quality > 1;
    });
  }
  dispose() {
    const finishes = new Set();
    this.group.removeFromParent();
    this.group.traverse(part => {
      if (!part.isMesh) return;
      finishes.add(part.material);
      part.geometry.dispose();
      if (part.isInstancedMesh) part.dispose();
    });
    finishes.forEach(mat => mat.dispose());
    this.group.clear();
  }
}


// Presentation transforms stay separate from the signed permutations used for moves.
class Cutaway {
  constructor(cube,q){
    this.cube=cube;
    this.core=new MechanicalCore(q);
    this.rig=new THREE.Group();
    cube.group.add(this.rig);
    this.rig.add(this.core.group);
    this.twist=new THREE.Quaternion();
    this.axis=new THREE.Vector3(0,1,0);
    this.anchor=new THREE.Vector3();
    this.wires=new THREE.BufferGeometry();
    this.vertices=new THREE.BufferAttribute(new Float32Array(8*6),3).setUsage(THREE.DynamicDrawUsage);
    this.wires.setAttribute('position',this.vertices);
    this.lineMat=new THREE.LineDashedMaterial({color:0x82bcff,transparent:true,dashSize:.061,gapSize:.058,depthWrite:false});
    this.lines=new THREE.LineSegments(this.wires,this.lineMat);
    this.dist=new THREE.BufferAttribute(new Float32Array(16),1).setUsage(THREE.DynamicDrawUsage);
    this.wires.setAttribute('lineDistance',this.dist);
    this.lines.frustumCulled=false;
    this.rig.add(this.lines);
    // Circular moulding detail on the underside of each exposed piece.
    const ring=new THREE.TorusGeometry(.184,.016,q>1?7:4,q>1?40:22);
    this.seats=new THREE.InstancedMesh(ring,new THREE.MeshStandardMaterial({
      color:0x394454,metalness:.42,roughness:.29
    }),54);
    this.seats.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.seats.frustumCulled=false;
    this.rig.add(this.seats);
    this.transform=new THREE.Matrix4();
    this.normal=new THREE.Vector3(0,0,1);
    this.mounts=cube.hardware.home.map(cell=>{
      const faces=[];
      for(const attr of ['x','y','z'])if(cell[attr]){
        const dir=new THREE.Vector3();dir[attr]=-cell[attr];
        faces.push(new THREE.Matrix4().makeRotationFromQuaternion(
          new THREE.Quaternion().setFromUnitVectors(this.normal,dir)
        ).setPosition(dir.multiplyScalar(.49)));
      }
      return faces;
    });
    this.rig.visible=false;
  }
  update(amount,t,hover){
    const {cube,axis,twist}=this;
    this.rig.visible=amount>0;
    cube.pieces[13].children[0].visible=!this.rig.visible;
    if(!this.rig.visible)return;
    const motion=still?0:Math.sin(t*.64);
    const width=1+.365*amount,gap=1+1.44*amount;
    const torque=(.19+.029*motion)*amount;
    this.core.group.scale.setScalar(.445+.645*amount);
    this.lineMat.opacity=.7*smooth(.3,1,amount);
    let count=0,j=0;
    cube.pieces.forEach((piece,i)=>{
      if(i===13)return;
      const cell=cube.cells[i];
      const {x,y,z}=cell;
      const step=y?width:1+amount*(x*z?1.035:1.128);
      const lift=i===hover?1+.077*amount:1;
      twist.setFromAxisAngle(axis,y*torque);
      piece.position.set(x*step,y*gap,z*step).applyQuaternion(twist).multiplyScalar(lift);
      const body=piece.children[0];
      body.quaternion.copy(piece.quaternion).invert().multiply(twist).multiply(piece.quaternion);
      if(x&&y&&z){
        const a=this.anchor.set(x*width,0,z*width);
        this.vertices.setXYZ(j,a.x,a.y,a.z);
        this.vertices.setXYZ(j+1,piece.position.x,piece.position.y,piece.position.z);
        this.dist.setX(j,0);this.dist.setX(j+1,a.distanceTo(piece.position));j+=2;
      }
      piece.updateMatrix();body.updateMatrix();
      for(const mount of this.mounts[i]){
        this.transform.multiplyMatrices(piece.matrix,body.matrix).multiply(mount);
        this.seats.setMatrixAt(count++,this.transform);
      }
    });
    this.seats.instanceMatrix.needsUpdate=this.vertices.needsUpdate=this.dist.needsUpdate=true;
  }
  dispose(){
    this.core.dispose();this.wires.dispose();this.lineMat.dispose();
    this.seats.geometry.dispose();this.seats.material.dispose();this.seats.dispose();
    this.rig.removeFromParent();
  }
}


// Stickerless products. Dimensions are normalised to the puzzle body, so
// framing can be changed independently of the keyring and inspection camera.
function makePrizeCube(arena, rank) {
  const model = new THREE.Group();
  if(rank===2) {
    // Checkerboard keychain with raised vinyl squares on black plastic.
    const body=new THREE.InstancedMesh(new RoundedBoxGeometry(.328,.328,.328,arena.q>=2?2:1,.024),
      arena.standard(0x0d0f16,.06,.42),26);
    const faces=new THREE.InstancedMesh(new RoundedBoxGeometry(.264,.264,.006,1,.003),
      arena.standard(0xffffff,.02,.39),54);
    const m=new THREE.Object3D(),normal=new THREE.Vector3(0,0,1);
    const pairs=[[0xfafafa,0xffdf13],[0xffdf13,0xfafafa],[0xff691a,0xe92821],[0xe92821,0xff691a],
      [0x08c65d,0x1156cc],[0x1156cc,0x08c65d]];
    let j=0,k=0;
    for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
      if(!x&&!y&&!z)continue;
      m.position.set(x/3,y/3,z/3);m.rotation.set(0,0,0);m.updateMatrix();
      body.setMatrixAt(j++,m.matrix);
      [x,y,z].forEach((sign,axis)=>{
        if(!sign)return;
        const dir=new THREE.Vector3().setComponent(axis,sign);
        m.position.set(x/3,y/3,z/3).addScaledVector(dir,.167);
        m.quaternion.setFromUnitVectors(normal,dir);m.updateMatrix();
        faces.setMatrixAt(k,m.matrix);
        faces.setColorAt(k++,new THREE.Color(pairs[axis*2+(sign<0?1:0)][(x+y+z+3)%2]));
      });
    }
    model.add(body,faces,prizeKeyring(arena));
    return model;
  }
  const n = rank === 1 ? 2 : 3, pitch = 1 / n;
  const q = arena.q, segments = [3, 4, 6, 8][q];
  const paint = [0xed211b, 0xff7212, 0xfffefa, 0xffdc00, 0x00bc59, 0x005ee4];
  const localZ = new THREE.Vector3(0, 0, 1);
  const xyz = [], normals = [], colors = [], uv = [], triangles = [];
  const v = new THREE.Vector3();
  const outline = [];
  for (let k = 0; k < 4; k++) for (let s = 0; s <= segments; s++) {
    const a = (k + s / segments) * Math.PI / 2;
    outline.push([k === 0 || k === 3 ? 1 : -1, k < 2 ? 1 : -1, Math.cos(a), Math.sin(a)]);
  }
  // A rounded lip sweeps down into the rotation channels. Outer edges have
  // mitred returns, and the inner corners have larger radii for corner cutting.
  const profile = [[.036, .0009, .025, 1], [.015, .008, .64, .998],
    [.006, .015, .82, .98], [0, .034, 1.53, .79], [0, .15, 1.57, .18]];
  for (let f = 0; f < 6; f++) {
    const dir = new THREE.Vector3().setComponent(f >> 1, f % 2 ? -1 : 1);
    const orientation = new THREE.Quaternion().setFromUnitVectors(localZ, dir);
    const color = new THREE.Color(paint[f]);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const center = xyz.length / 3;
      const u = (i + .5) * pitch - .5, w = (j + .5) * pitch - .5;
      const vertex = (x,y,d,nx,ny,nz,shade) => {
        const depth = .5 - d * pitch;
        v.set(x,y,depth).clampScalar(-depth,depth).applyQuaternion(orientation).toArray(xyz, xyz.length);
        v.set(nx,ny,nz).normalize().applyQuaternion(orientation).toArray(normals,normals.length);
        colors.push(color.r * shade, color.g * shade, color.b * shade);
        uv.push(.5 + (x-u)/pitch, .5 + (y-w)/pitch);
      };
      vertex(u,w,0,0,0,1,1);
      for (const [inset, depth, angle, shade] of profile) {
        const start = xyz.length/3;
        for (let k = 0; k < outline.length; k++) {
          const [sx,sy,dx,dy] = outline[k];
          const sideX = i === (sx > 0 ? n-1 : 0), sideY = j === (sy > 0 ? n-1 : 0);
          const radius = sideX && sideY ? .062 : sideX || sideY ? .083 :
            rank === 0 ? (i===1 && j===1 ? .38 : i===1 || j===1 ? .235 : .104) :
            rank === 1 ? .286 : .13;
          const x = sx * ((sideX ? .5 : .491)-radius) + dx * (radius-inset);
          const y = sy * ((sideY ? .5 : .491)-radius) + dy * (radius-inset);
          if (angle < .03) vertex(u+x*pitch,w+y*pitch,depth,x*.032,y*.032,1,shade);
          else vertex(u+x*pitch,w+y*pitch,depth,dx*Math.sin(angle),dy*Math.sin(angle),Math.cos(angle),shade);
          const a = start+k, b = start+(k+1)%outline.length, ring = outline.length;
          if (start === center + 1) triangles.push(center,a,b);
          else triangles.push(a-ring,a,b,a-ring,b,b-ring);
        }
      }
    }
  }
  const shell = new THREE.BufferGeometry();
  for (const [key, data, size] of [['position',xyz,3], ['normal',normals,3], ['color',colors,3], ['uv',uv,2]])
    shell.setAttribute(key,new THREE.Float32BufferAttribute(data,size));
  shell.setIndex(triangles);
  const finish = {
    vertexColors:true, roughness: [ .46,.55,.49 ][rank], roughnessMap:arena.grain,
    envMapIntensity:.84, metalness:0
  };
  const resin = q > 1 ? new THREE.MeshPhysicalMaterial({...finish,clearcoat:.085,clearcoatRoughness:.32,
    bumpMap:arena.grain,bumpScale:.00032}) : new THREE.MeshStandardMaterial(finish);
  const face = arena.mesh(model,shell,resin,0,0,0);
  face.name = 'Moulded facelets';
  face.castShadow = face.receiveShadow = true;
  // One deeply recessed core inside the cap skirts darkens the turning gaps.
  const coreSize = 1 - pitch*.262;
  arena.round(model,coreSize,coreSize,coreSize,.026,arena.standard(rank===0?0x14494f:0x141821,.02,.64),0,0,0);
  if (rank === 1) {
    const steel = arena.standard(0xced2d5,.48,.32);
    const socket = new THREE.InstancedMesh(new THREE.CylinderGeometry(.054,.062,.032,24),steel,6);
    const phillips = new THREE.InstancedMesh(new THREE.BoxGeometry(.038,.001,.009),arena.standard(0x525259,.46,.54),12);
    const part = new THREE.Object3D();
    for(let i=0;i<6;i++){
      const dir = new THREE.Vector3().setComponent(i>>1,i%2?-1:1);
      part.quaternion.setFromUnitVectors(part.up,dir);
      part.position.copy(dir).multiplyScalar(.450);
      part.updateMatrix();
      socket.setMatrixAt(i,part.matrix);
      part.position.addScaledVector(dir,.0162);
      for(let j=0;j<2;j++){
        part.rotateY(Math.PI/2);
        part.updateMatrix();
        phillips.setMatrixAt(i*2+j,part.matrix);
      }
    }
    model.add(socket,phillips);
  }
  const emblem = prizeImprint(arena, rank);
  if (emblem) {
    const mark = arena.standard(0xffffff,0,.49,{map:emblem,transparent:true,
      depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-2});
    arena.panel(model,mark,pitch*.68,pitch*.68,rank===1 ? -.25 : 0,.50008,rank===1 ? -.25 : 0,0,-Math.PI/2);
  }
  return model;
}

function prizeKeyring(arena) {
  const xyz = [], normals = [], index = [];
  const sides = arena.q >= 2 ? 10 : 7;
  const v = new THREE.Vector3(), normal = new THREE.Vector3();
  // Merge metal into one draw, including the eyelet, alternating oblong links
  // and two-turn helical split ring. Dimensions are fractions of a 30 mm body.
  function add(g, x,y,z, tilt=0, roll=0) {
    const start = xyz.length/3;
    const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt,0,roll,'ZXY'));
    const pos = new THREE.Vector3(x,y,z);
    const p = g.attributes.position, n = g.attributes.normal;
    for(let k=0;k<p.count;k++){
      v.fromBufferAttribute(p,k).applyQuaternion(rotation).add(pos).toArray(xyz,xyz.length);
      normal.fromBufferAttribute(n,k).applyQuaternion(rotation).normalize().toArray(normals,normals.length);
    }
    for (let k=0;k<g.index.count;k++) index.push(start+g.index.getX(k));
    g.dispose();
  }
  add(new THREE.CylinderGeometry(.026,.035,.036,16),-.402,.511,-.36);
  add(new THREE.TorusGeometry(.056,.014,sides,32),-.402,.567,-.36);
  const links = [
    [-.385,.652,1.20],[-.32,.73,.56],[-.215,.752,.11],[-.11,.778,.37]
  ];
  links.forEach(([x,y,a],i)=>{
    const path = new THREE.Curve();
    path.getPoint = (t,p=new THREE.Vector3()) => p.set(.078*Math.cos(t*2*Math.PI),.041*Math.sin(t*2*Math.PI),0);
    add(new THREE.TubeGeometry(path,arena.q>1?32:20,.012,sides,true),x,y,-.36,i%2?.1:1.67,a);
  });
  const loop = new THREE.Curve();
  loop.getPoint = (t,p=new THREE.Vector3()) => {
    const a = 1.9 + t * 3.88 * Math.PI;
    return p.set(.337*Math.cos(a),.337*Math.sin(a),.084*(t-.5));
  };
  const turns = new THREE.TubeGeometry(loop, arena.q > 1 ? 144 : 88, .020, sides, false);
  turns.rotateY(.24);
  add(turns,.216,.982,-.43);
  for (const end of [0,1]) {
    const pt = loop.getPoint(end).applyAxisAngle(new THREE.Vector3(0,1,0),.24);
    add(new THREE.SphereGeometry(.020,10,6),.216+pt.x,.982+pt.y,-.43+pt.z);
  }
  const metal = new THREE.BufferGeometry();
  metal.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  metal.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  metal.setIndex(index);
  const ring = new THREE.Mesh(metal,arena.standard(0xe3ebf6,.91,.18,{envMapIntensity:1.65}));
  ring.name = 'Split ring and chain';
  ring.castShadow = true;
  return ring;
}

// Pad-printed marks are drawn at run time, independently of the reference photos.
function prizeImprint(arena, rank) {
  return arena.paint(512,512,c=>{
    c.scale(4,4);
    if (rank===0) {
      c.fillStyle=c.strokeStyle='#0b0b0d';
      c.lineWidth=3;
      c.strokeRect(14,8,100,113);
      c.font='900 45px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
      c.textAlign='center';
      c.lineWidth=1.7;
      ['魔方','教室'].forEach((line,i)=>{
        c.fillText(line,64,50+i*46,92);
        c.strokeText(line,64,50+i*46,92);
      });
      c.font='900 10px Arial, sans-serif';
      c.fillText('MOFANGJIAOSHI',64,116,92);
    } else {
      c.strokeStyle=c.fillStyle=rank===1?'#ee0027':'#16499b';
      c.lineWidth=7.2;
      c.lineCap='round'; c.lineJoin='round';
      c.stroke(new Path2D('M7 46V74C33 73 31 49 7 46 M30 73Q43 54 34 43C24 30 15 45 30 51L48 55C36 79 47 83 58 60 M58 60L54 71Q54 85 69 62 M84 44Q74 53 65 94C77 89 89 78 71 68L108 55 M98 43C88 65 88 88 108 72'));
      c.beginPath(); c.arc(64,47,5.1,0,Math.PI*2); c.fill();
      c.beginPath(); c.arc(120,77,5,0,Math.PI*2); c.fill();
    }
  });
}



// Illustrated reproductions of the three accompanying products. All printing
// is local canvas artwork. Each object has a reverse face and a physical edge.
function makePrizeExtra(arena,rank){
  const root=new THREE.Group();
  root.name=['Cubicle Labs • 5 ml','Drift • Algorithm Cards','Speedcubing Stickers'][rank];
  const detail=arena.q>1;
  const black='#101726', paper='#fffdf7';
  const paint=(w,h,draw)=>arena.paint(w,h,ctx=>{
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineJoin='round';ctx.lineCap='round';draw(ctx);
  });
  const text=(c,str,x,y,size,ink,width,font='Arial, sans-serif')=>{
    c.font='900 '+size+'px '+font;c.fillStyle=ink;c.fillText(str,x,y,width);
  };
  const ink=map=>arena.standard(0xffffff,.015,.47,{map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.085});
  const rect=(c,x,y,w,h,r,color)=>{
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  };
  const rounded=(w,h,r)=>{
    const x=w/2,y=h/2,s=new THREE.Shape();
    s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);
    s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);
    s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);
    s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);return s;
  };
  const edge=arena.standard(0xece7de,.01,.61);
  const cut=(parent,outline,w,h,depth,front,back,side=edge)=>{
    const relief=new THREE.ExtrudeGeometry(outline,{
      depth,steps:1,curveSegments:detail?6:3,bevelEnabled:false
    });
    relief.translate(0,0,-depth/2);
    const {position,normal,uv}=relief.attributes;
    // ExtrudeGeometry puts both ends into a single group. Split the caps
    // so reverse views show card backs instead of mirrored front printing.
    const cap=relief.groups[0].count;
    for(let i=0;i<cap;i++){
      uv.setXY(i,.5+position.getX(i)/w*(normal.getZ(i)<0?-1:1),.5+position.getY(i)/h);
    }
    relief.clearGroups();
    relief.addGroup(0,cap/2,1);
    relief.addGroup(cap/2,cap/2,0);
    relief.addGroup(cap,position.count-cap,2);
    return arena.mesh(parent,relief,[front,back,side],0,0,0);
  };

  // A vinyl hexagon, a roundel, a burst and a notation strip. Silhouettes
  // follow the cutting paths rather than relying on rectangular alpha planes.
  function stickers(){
    const vinyl=arena.standard(0xfaf7ec,.025,.34);
    const polygon=(n,radius,ratio=1)=>{
      const points=[];
      for(let i=0;i<n;i++){
        const a=i*Math.PI*2/n, r=i%2?radius*ratio:radius;
        points.push(new THREE.Vector2(Math.sin(a)*r,Math.cos(a)*r));
      }
      return new THREE.Shape(points);
    };
    function decal(name,outline,w,h,x,y,z,angle,draw){
      const map=paint(512,512,c=>{
        c.fillStyle='#ffffff';c.fillRect(0,0,512,512);
        c.save();draw(c);c.restore();
      });
      const m=cut(root,outline,w,h,.015,ink(map),vinyl);
      m.name=name;m.rotation.z=angle;m.position.set(x,y,z);
    }
    decal('Cube',polygon(6,.355),.71,.71,-.232,.215,0,-.19,c=>{
      const side=(x,y,a,b,d,e,cells)=>{
        c.save();c.transform(a,b,d,e,x,y);
        c.fillStyle=black;c.fillRect(-.045,-.045,3.09,3.09);
        cells.forEach((colour,i)=>rect(c,i%3+.042,Math.floor(i/3)+.042,.916,.916,.081,colour));
        c.restore();
      };
      const r='#ff362f',o='#ff8a18',b='#2576ff',y='#ffdb14',g='#00c773',w=paper;
      side(256,33,64,37,-64,37,[y,g,b,r,y,y,y,y,y]);
      side(64,144,64,37,0,74,[b,o,o,b,o,o,b,o,o]);
      side(256,255,64,-37,0,74,[b,b,r,b,b,r,r,b,b]);
    });
    decal('Cubing cycle',polygon(detail?80:48,.299),.598,.598,.243,.115,.022,-.16,c=>{
      c.fillStyle=black;c.beginPath();c.arc(256,256,232,0,Math.PI*2);c.fill();
      ['EAT','SLEEP','CUBE','REPEAT'].forEach((word,i)=>{
        text(c,word,256,119+91*i,108,[paper,'#ff5850','#00e690','#ffdf29'][i],i===3?285:349,'Anton, Impact, sans-serif');
      });
    });
    decal('Speed burst',polygon(26,.268,.817),.536,.536,-.216,-.21,.045,.17,c=>{
      c.beginPath();
      for(let i=0;i<26;i++){
        const a=i*Math.PI/13,r=i%2?178:224;
        c.lineTo(256+Math.sin(a)*r,256-Math.cos(a)*r);
      }
      c.closePath();c.fillStyle='#ffe420';c.fill();
      c.strokeStyle=black;c.lineWidth=12;c.stroke();
      c.transform(1,0,-.14,1,36,0);
      text(c,'DNF',259,267,151,black,315,'Anton, Impact, sans-serif');
      text(c,'DNF',249,255,151,'#ff4030',315,'Anton, Impact, sans-serif');
    });
    decal('Four turns',rounded(.663,.193,.046),.663,.193,.27,-.247,.067,.097,c=>{
      rect(c,9,30,494,452,58,black);
      c.scale(1,3.4);
      ['R','U','R′','U′'].forEach((move,i)=>{
        const x=73+122*i;
        rect(c,x-52,19,104,113,10,['#f63736','#2380ff','#ff9416','#08ba73'][i]);
        text(c,move,x,80,82,'#fff',91);
      });
    });
  }
  function bottles(){
    // 20 mm across by 50 mm high. The middle bottle is half a step forward.
    const n=detail?56:32;
    const lathe=points=>new THREE.LatheGeometry(points.map(p=>new THREE.Vector2(...p)),n);
    const body=lathe([[0,.011],[.131,.011],[.153,0],[.174,0],[.19,.008],[.198,.023],
      [.2,.045],[.2,.368],[.196,.393],[.181,.429],[.147,.466],[.132,.485],[.132,.55],[0,.55]]);
    const collar=lathe([[0,.45],[.173,.45],[.18,.456],[.18,.534],[.174,.544],[.139,.544],
      [.139,.56],[.168,.56],[.172,.565],[.172,.584],[.159,.593],[.15,.808],[.144,.822],[0,.822]]);
    const nozzle=lathe([[0,.819],[.141,.819],[.116,.833],[.104,.854],[.074,.98],
      [.071,.992],[.064,1],[0,1]]);
    const label=new THREE.CylinderGeometry(.201,.201,.299,n,1,true,-Math.PI);
    const cap=arena.standard(0xfffefb,.01,.435);
    const ribs=detail?48:32;
    const knurl=new THREE.InstancedMesh(new THREE.BoxGeometry(.009,.117,.007),cap,ribs*3);
    const transform=new THREE.Object3D();
    root.add(knurl);
    const tints=['#f3f6f6','#ffffff','#edf9ef'];
    ['Mystic','Silk','DNM-37'].forEach((name,slot)=>{
      const i=[1,2,0][slot];
      const packageMap=paint(1024,360,c=>{
        const type=['#111827','#147343','#488528'][i];
        c.fillStyle=tints[i];c.fillRect(0,0,1024,360);
        c.fillStyle='#ffffff50';
        c.fillRect(0,0,1024,49);c.fillRect(0,307,1024,53);
        if(i===0){
          c.lineWidth=4;c.strokeStyle='#5993a1';c.fillStyle='#286878';
          for(const [x,y] of [[469,116],[517,152],[571,110],[541,78]]){
            c.beginPath();c.moveTo(505,112);c.lineTo(x,y);c.stroke();
            c.beginPath();c.arc(x,y,9,0,Math.PI*2);c.fill();
          }
          c.beginPath();c.arc(505,112,19,0,Math.PI*2);c.fill();
        }
        if(i===1){
          c.fillStyle='#48b946';c.beginPath();c.moveTo(464,157);
          c.quadraticCurveTo(461,80,572,64);c.quadraticCurveTo(565,148,480,154);
          c.lineTo(542,90);c.fill();
          c.fillStyle='#197a40';c.beginPath();c.moveTo(469,146);
          c.quadraticCurveTo(428,126,434,80);c.quadraticCurveTo(482,102,469,146);c.fill();
        }
        if(i===2){
          c.lineWidth=4;c.strokeStyle='#307452';
          for(let j=0;j<6;j++){
            c.beginPath();c.moveTo(435+j*4,108+j*9);
            c.bezierCurveTo(502,5+j*8,521,196+j*5,593-j*4,64+j*11);c.stroke();
          }
        }
        for(const x of [0,512,1024]){
          text(c,'Cubicle Labs',x,29,35,black,210);
          c.save();c.translate(x,214);c.transform(1,0,-.18,1,0,0);
          text(c,name,0,0,i===0?88:113,type,292,i===0?'Arial, sans-serif':'Georgia, serif');
          c.restore();
          text(c,'cubelelo',x,307,36,black,168);
          text(c,'5 ml',x+155,37,28,black,70);
        }
        for(const x of [254,766]){
          c.fillStyle=type;c.globalAlpha=.48;
          for(let j=0;j<9;j++)c.fillRect(x-48,100+j*18,j%3?96:64,5);
          c.globalAlpha=1;
        }
      });
      const bottle=new THREE.Group();
      bottle.name=name+' • 5 ml';
      bottle.position.set((slot-1)*.438,0,slot===1?.106:0);
      root.add(bottle);
      const resin=arena.standard([0x526172,0x263544,0x4ea26f][i],.045,.26);
      arena.mesh(bottle,body,resin,0,0,0);
      arena.mesh(bottle,collar,cap,0,0,0);
      arena.mesh(bottle,nozzle,cap,0,0,0);
      arena.mesh(bottle,label,ink(packageMap),0,.213,0).rotation.y=(slot-1)*.105;
      for(let j=0;j<ribs;j++){
        const a=j/ribs*2*Math.PI;
        transform.position.set(.155*Math.sin(a),.7,.155*Math.cos(a)).add(bottle.position);
        transform.scale.y=1.76;
        transform.rotation.y=a;transform.updateMatrix();
        knurl.setMatrixAt(slot*ribs+j,transform.matrix);
      }
    });
  }
  function cards(){
    const blue='#1456d9',navy='#122973',yellow='#ffda10';
    function face(draw){return ink(paint(500,700,draw));}
    const deck=face(c=>{
      c.fillStyle=blue;c.fillRect(0,0,500,700);
      for(let i=0;i<16;i++)for(let j=0;j<8;j++){
        c.fillStyle=(i+j)%2?'#234ad4':'#2461ea';
        c.beginPath();c.moveTo(i*80-300,j*94+32);c.lineTo(i*80-217,j*94-6);
        c.lineTo(i*80-260,j*94+94);c.fill();
      }
      c.fillStyle=yellow;c.beginPath();c.moveTo(-5,439);c.lineTo(505,345);
      c.lineTo(505,706);c.lineTo(-5,706);c.fill();
      text(c,'DRIFT',250,75,56,paper,240);
      c.save();c.translate(248,218);c.rotate(-.115);
      text(c,'OLL',5,2,169,navy,403,'Anton, Impact, sans-serif');
      text(c,'OLL',0,-6,169,yellow,403,'Anton, Impact, sans-serif');
      text(c,'PLL',6,158,169,navy,403,'Anton, Impact, sans-serif');
      text(c,'PLL',0,150,169,paper,403,'Anton, Impact, sans-serif');
      c.restore();
      text(c,'ALGORITHM',250,490,72,navy,432);
      text(c,'CARDS',250,565,84,navy,380);
      rect(c,74,617,352,54,27,navy);
      text(c,'78 DOUBLE-SIDED CARDS',250,645,23,paper,295);
    });
    const reverse=face(c=>{
      c.fillStyle=navy;c.fillRect(0,0,500,700);
      for(let x=0;x<6;x++)for(let y=0;y<9;y++){
        const column=y%2===0?x:5-x;
        rect(c,21+x*78,12+y*77,65,65,7,(column+y)%4===0?blue:'#203c97');
      }
      rect(c,46,260,408,180,40,yellow);
      text(c,'DRIFT',250,350,112,navy,351);
    });
    const caseGroup=new THREE.Group();root.add(caseGroup);
    caseGroup.position.set(-.345,.5,-.015);
    caseGroup.rotation.y=.117;
    cut(caseGroup,rounded(.714,1,.019),.714,1,.443,deck,reverse,arena.standard(0x1437af,.03,.48));
    const spine=face(c=>{
      c.fillStyle=blue;c.fillRect(0,0,500,700);c.translate(250,350);c.rotate(-Math.PI/2);
      text(c,'OLL + PLL',0,-45,117,yellow,620);
      text(c,'ALGORITHM CARDS',0,60,63,paper,614);
    });
    for(const s of [-1,1])arena.panel(caseGroup,spine,.441,.974,.358*s,0,0,s*Math.PI/2);
    const leaves=ink(paint(128,256,c=>{
      for(let i=0;i<78;i++){
        c.fillStyle=['#e2e1da','#f8f8ee','#babebc'][i%3];
        c.fillRect(0,i*256/78,128,4);
      }
    }));
    arena.panel(caseGroup,leaves,.66,.405,0,.501,0,0,-Math.PI/2);
    function sample(pll){
      const front=face(c=>{
        c.fillStyle=paper;c.fillRect(0,0,500,700);
        c.fillStyle=pll?navy:yellow;c.fillRect(0,0,500,90);
        text(c,pll?'PLL':'OLL',75,49,51,pll?yellow:navy,121);
        text(c,pll?'H Perm':'Sune',372,49,42,pll?paper:black,208);
        rect(c,98,141,304,304,9,black);
        // The Sune diagram is the inverse image of R U R′ U R U2 R′.
        for(let i=0;i<9;i++){
          const fill=pll||![0,2,8].includes(i)?yellow:'#919ca4';
          rect(c,104+i%3*99,147+Math.floor(i/3)*99,94,94,6,fill);
        }
        if(pll){
          const band=['#004eea','#f34223','#009e69','#ff9c29'];
          for(let i=0;i<4;i++){
            c.save();c.translate(250,293);c.rotate(i*Math.PI/2);
            for(let j=0;j<3;j++)rect(c,-147+j*99,-178,95,18,4,band[(i+(j===1?2:0))%4]);
            c.strokeStyle=black;c.lineWidth=12;c.beginPath();
            c.moveTo(0,0);c.lineTo(0,-111);c.moveTo(-19,-90);c.lineTo(0,-111);c.lineTo(19,-90);c.stroke();
            c.restore();
          }
        }else{
          for(const [x,y,w,h] of [[103,116,95,18],[457,147,18,95],[302,452,95,18]])rect(c,x,y,w,h,3,yellow);
        }
        text(c,pll?'M2 U M2 U2':'R U R′ U',250,530,54,black,441);
        text(c,pll?'M2 U M2':'R U2 R′',250,593,54,black,441);
        text(c,'D R I F T',250,663,23,blue,300);
      });
      const angle=pll?-.31:.128;
      const card=cut(root,rounded(.586,.82,.031),.586,.82,.007,front,reverse);
      card.name=pll?'H Perm':'Sune';card.rotation.z=angle;
      card.position.set(pll?.511:.208,.41*Math.cos(angle)+.293*Math.abs(Math.sin(angle)),pll?.271:.243);
    }
    sample(false);sample(true);
  }
  if(rank===0)bottles();
  else if(rank===1)cards();
  else stickers();
  root.traverse(part=>{
    if(part.isMesh)part.castShadow=part.receiveShadow=detail;
  });
  return root;
}


// The spline is sampled by distance. A monotone cubic clock keeps each timed
// keyframe on its original knot, even where the flight changes speed abruptly.
class FlightRail {
  constructor(keys, column) {
    this.keys = keys;
    const points = keys.map(k => new THREE.Vector3(...k.slice(column, column+3)));
    this.path = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    this.path.arcLengthDivisions = (points.length-1)*48;
    const lengths = this.path.getLengths();
    this.d = points.map((_, i) => lengths[i*48] / lengths[lengths.length-1]);
    const speeds = this.d.map((s,i) => i ? (s-this.d[i-1]) / (keys[i][0]-keys[i-1][0]) : 0);
    this.v = this.d.map((_,i) => {
      const a = speeds[i], b = speeds[i+1];
      return a && b ? 2*a*b/(a+b) : 0;
    });
  }
  sample(i, t, output) {
    const {d,v,keys} = this;
    const span = keys[i+1][0]-keys[i][0];
    const distance = lerp(d[i], d[i+1], t*t*(3-2*t))
      + span*t*(1-t)*((1-t)*v[i]-t*v[i+1]);
    return this.path.getPointAt(clamp(distance),output);
  }
}

class Arena {
  constructor(environment, quality) {
    this.q = quality;
    this.scene = new THREE.Scene();
    this.scene.environment = environment;
    this.scene.background = new THREE.Color(0x070b18);
    this.scene.fog = new THREE.FogExp2(0x0a101e,.035);
    this.camera = new THREE.PerspectiveCamera(46,1,.032,85);
    this.target = new THREE.Vector3();
    this.prop = new THREE.Object3D();
    this.parts = new Map();
    this.geometries = new Map();
    this.boxGeo = new THREE.BoxGeometry();
    this.plane = new THREE.PlaneGeometry();
    // Seed only the procedural texture and particle placement.
    let seed = 2026;
    this.random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
    this.buildMaterials();
    this.buildArchitecture();
    this.buildLighting();
    this.podiums = PRIZES.map((prize,i) => this.podium(prize,i));
    this.bake();
    this.particles();
    this.flight();
  }
  paint(w,h,draw,colour=true) {
    const c = document.createElement('canvas');
    c.width=w; c.height=h;
    draw(c.getContext('2d'),w,h);
    const map = new THREE.CanvasTexture(c);
    if(colour) map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = this.q > 1 ? 4 : 1;
    return map;
  }
  standard(color,metalness,roughness,opts={}) {
    return new THREE.MeshStandardMaterial({color,metalness,roughness,...opts});
  }
  led(color,power=1) {
    return new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(power)});
  }
  mesh(parent,geometry,material,x,y,z) {
    const mesh = new THREE.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  }
  round(parent,w,h,d,r,mat,x,y,z) {
    const key = [w,h,d,r].join();
    if(!this.geometries.has(key))
      this.geometries.set(key,new RoundedBoxGeometry(w,h,d,this.q>1?3:1,r));
    return this.mesh(parent,this.geometries.get(key),mat,x,y,z);
  }
  panel(parent,mat,w,h,x,y,z,ry=0,rx=0) {
    const m = this.mesh(parent,this.plane,mat,x,y,z);
    m.rotation.set(rx,ry,0,'YXZ');
    m.scale.set(w,h,1);
    return m;
  }
  // All structural members sharing a finish draw in a single instanced pass.
  bar(mat,x,y,z,w,h,d,ry=0,rz=0) {
    if(!this.parts.has(mat)) this.parts.set(mat,[]);
    this.prop.rotation.set(0,ry,rz,'YXZ');
    this.prop.position.set(x,y,z);
    this.prop.scale.set(w,h,d);
    this.prop.updateMatrix();
    this.parts.get(mat).push(this.prop.matrix.clone());
  }
  bake() {
    for(const [mat,transforms] of this.parts) {
      const array = new THREE.InstancedMesh(this.boxGeo,mat,transforms.length);
      transforms.forEach((m,i)=>array.setMatrixAt(i,m));
      this.scene.add(array);
    }
    this.parts.clear();
  }
  noise(brushed=false) {
    const tex = this.paint(256,256,(ctx,w,h)=>{
      const im = ctx.createImageData(w,h);
      for(let y=0;y<h;y++) {
        const line = brushed ? this.random()*72-36 : 0;
        for(let x=0;x<w;x++) {
          const j=(x+y*w)*4;
          const g=177+line+(this.random()-.5)*(brushed?24:124);
          im.data[j]=im.data[j+1]=im.data[j+2]=g;
          im.data[j+3]=255;
        }
      }
      ctx.putImageData(im,0,0);
    },false);
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    return tex;
  }
  buildMaterials() {
    this.brush = this.noise(true);
    this.grain = this.noise();
    this.steel = this.standard(0x495268,.81,.43,{roughnessMap:this.brush});
    this.carbon = this.standard(0x171c25,.56,.66,{roughnessMap:this.grain});
    this.wall = this.standard(0x131923,.32,.64,{roughnessMap:this.grain});
    this.ivory = this.standard(0xfffaf0,.07,.64,{
      roughnessMap:this.grain, bumpMap:this.grain, bumpScale:.0012
    });
    this.ice = this.led(0xe7f4ff,2.8);
    this.blue = this.led(0x154cff,2.4);
    this.lines = this.led(0x445778,.65);
    this.shadow = this.paint(128,128,c=>{
      const r=c.createRadialGradient(64,64,0,64,64,64);
      r.addColorStop(0,'rgba(0,0,0,1)'); r.addColorStop(.55,'rgba(0,0,0,.8)');
      r.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=r; c.fillRect(0,0,128,128);
    });
    this.contact = new THREE.MeshBasicMaterial({map:this.shadow,transparent:true,depthWrite:false});
    this.lit = new THREE.Vector3(1,1,1);
  }
  lettering(text,w,h,colour='#e8efff',back=null) {
    const map=this.paint(w,h,(c,W,H)=>{
      if(back) { c.fillStyle=back; c.fillRect(0,0,W,H); }
      c.fillStyle=colour;
      c.textAlign='center';
      c.textBaseline='middle';
      c.font='900 '+H*.86+'px Anton, Impact, Arial, sans-serif';
      c.fillText(text,W/2,H*.54,W*.985);
    });
    return new THREE.MeshBasicMaterial({map,transparent:!back,depthWrite:!!back});
  }
  buildArchitecture() {
    const {scene,steel,carbon,wall,ice,blue,lines} = this;
    const pi = Math.PI;
    const concrete = this.noise();
    concrete.repeat.set(19,28);
    const surface = this.standard(0x333946,.31,.64,{
      roughnessMap:concrete,bumpMap:concrete,bumpScale:.006
    });
    const floor = this.panel(scene,surface,44,64,0,-.01,11,0,-pi/2);
    floor.receiveShadow = true;
    if(this.q) this.reflections();
    for(let z=-18;z<43;z+=3) this.bar(carbon,0,-.01,z,42,.006,.019);
    for(let x=-21;x<=21;x+=3) this.bar(carbon,x,-.01,11,.019,.006,61);
    // Circular lacquered runway and millimetre-like inlays.
    for(const [r,width,mat] of [[5.2,.014,lines],[5.34,.036,steel],[6.6,.02,blue],[6.69,.012,lines],[10.6,.05,steel]]) {
      const ring = this.mesh(scene,new THREE.RingGeometry(r,r+width,144),mat,0,-.004,0);
      ring.rotation.x=-pi/2;
    }
    for(let i=0;i<120;i++) {
      const a=i*pi/60;
      this.bar(i%10 ? lines:ice,Math.sin(a)*5.6,0,Math.cos(a)*5.6,.018,.004,i%10?.082:.34,a);
    }
    // Recessed arena walls and pilasters around the clear camera volume.
    this.bar(wall,0,7,-17,40,14,.3);
    this.bar(carbon,0,14.5,0,40,.3,36);
    for(const sign of [-1,1]) {
      this.bar(wall,sign*18,7,0,.4,14,35);
      this.bar(wall,sign*10.5,7,16.7,15,14,.4);
      for(let i=0;i<11;i++) {
        const z=-15+i*3;
        this.bar(steel,sign*16.9,6.8,z,.48,13.6,.54);
        this.bar(carbon,sign*16.45,6.7,z,.48,13.4,.52);
        this.bar(i%3?blue:ice,sign*16.18,5.4,z,.04,8.8,.064);
        this.bar(steel,sign*13.28,12.46,z,7.85,.4,.51,0,sign*-.51);
        this.bar(ice,sign*13.23,12.19,z,2.4,.07,.29,0,sign*-.51);
      }
      for(let i=0;i<9;i++) {
        const x=sign*(i+.5)*2;
        this.bar(steel,x,7,-16.63,.06,14,.21);
        if(this.q) for(let j=1;j<7;j++) this.bar(carbon,x+sign*j*.27,6,-16.7,.085,12,.16);
        this.bar(i%2?blue:ice,x,1.2,-16.27,.075,1.9,.12);
      }
      this.bar(blue,sign*15.8,.32,0,.075,.071,32);
      this.bar(steel,sign*15.8,.15,0,.15,.3,32);
      // Braced light pylons flank the platform.
      for(const z of [-9,0,9]) {
        const x=sign*(z===0?11:9.2);
        this.bar(carbon,x,6.8,z,1.14,13.6,1.08);
        this.bar(blue,x,5.9,z+.55,.85,11.8,.042);
        this.bar(ice,x-sign*.58,6.42,z,.042,12.72,.09);
        this.bar(steel,x-sign*.64,6.42,z-.32,.19,12.72,.29);
        this.bar(steel,x,6.42,z-.56,.89,12.72,.13);
      }
      this.bar(carbon,sign*12,10,-4,1.3,.31,6);
      this.bar(ice,sign*12,9.82,-4,1.12,.05,5.7);
    }
    // Solid blue rear fascia with a recessed wordmark, plus woven side banners.
    const sign = this.lettering('CUBE MASTERS',2048,256,'#edf3ff','#0c32df');
    this.panel(scene,sign,25,4,0,6.45,-16.04);
    this.bar(steel,0,6.45,-16.3,25.4,4.28,.44);
    const year=this.lettering('2026',512,512,'#bbc7f0','#11182a');
    for(const side of [-1,1]) {
      for(const z of [-9,0,9]) this.panel(scene,year,5.65,7,side*15.83,6.9,z,-side*pi/2);
    }
    this.bar(blue,0,.17,-16.06,32,.08,.075);
    for(const [r,y,m,thick] of [[5,12.95,carbon,.29],[5,12.7,ice,.08],[5.45,12.91,steel,.11],[7.92,13.2,blue,.065],[8.29,13.2,steel,.22]]) {
      const hoop=this.mesh(scene,new THREE.TorusGeometry(r,thick,8,112),m,0,y,0);
      hoop.rotation.x=pi/2;
    }
    if(this.q>0) {
      const cage = new THREE.EdgesGeometry(this.boxGeo);
      const wire = new THREE.LineBasicMaterial({color:0x7b91cc});
      for(const side of [-1,1]) {
        const sculpture=new THREE.LineSegments(cage,wire);
        sculpture.rotation.set(.59,side*.56,.18);
        sculpture.scale.setScalar(2.5);
        sculpture.position.set(6.4*side,8.1,-5.5);
        scene.add(sculpture);
        this.bar(steel,6.4*side,10.8,-5.5,.027,5.4,.027);
        const inner=sculpture.clone(); inner.scale.multiplyScalar(.88); scene.add(inner);
      }
    }
    // Dark approach tunnel. Lights chase the drone as it crosses each gate.
    this.strips=[];
    this.bar(carbon,0,5.35,29,6.6,.24,24);
    for(const side of [-1,1]) this.bar(wall,3.28*side,2.63,29,.22,5.25,24);
    for(let i=0;i<9;i++) {
      const z=38-i*2.65;
      const lamp=this.led(0x193eff);
      this.strips.push(lamp);
      this.bar(steel,0,4.91,z,4.6,.46,.48);
      this.bar(ice,0,4.69,z,.97,.046,.36);
      for(const side of [-1,1]) {
        this.bar(steel,side*2.92,1.95,z,.42,3.9,.49);
        this.bar(steel,side*2.45,4.28,z,.45,1.6,.49,0,side*.75);
        this.bar(blue,side*2.69,1.72,z,.035,2.49,.094);
        this.bar(lamp,side*2.33,.029,z-1.3,.111,.04,2.52);
        this.bar(steel,side*2.62,.11,z-1.3,.125,.24,2.65);
        this.bar(lines,side*1.8,0,z,.04,.014,1.07);
      }
    }
  }
  reflections() {
    // A rough-floor approximation. Trace the reflected view ray against the
    // three front fascias and circular ceiling lights without a second render.
    const mat=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      uniforms:{illum:{value:this.lit}},
      vertexShader:`
        varying vec3 pos;
        void main() {
          vec4 p=modelMatrix*vec4(position,1.);
          pos=p.xyz;
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:`
        varying vec3 pos;
        uniform vec3 illum;
        float plate(vec3 d,vec3 center,float strength) {
          float t=(center.z-pos.z)/d.z;
          vec3 h=pos+t*d;
          vec2 edge=abs(h.xy-center.xy)-vec2(1.37,center.y);
          float rough=.06+abs(t)*.20;
          return (1.-smoothstep(-rough,rough,max(edge.x,edge.y)))*strength*
                 step(.001,t)*exp(-abs(t)*.41);
        }
        void main() {
          vec3 d=reflect(normalize(pos-cameraPosition),vec3(0,1,0));
          d.z=min(-.0001,d.z);
          float hit=plate(d,vec3(0.,.90,1.33),illum.x)
                   +plate(d,vec3(-3.07,.65,1.48),illum.y)
                   +plate(d,vec3(3.07,.50,1.48),illum.z);
          vec2 h=pos.xz + d.xz*12.7/max(.001,d.y);
          float ring=1.-smoothstep(.02,2.2,abs(length(h)-5.));
          vec3 light=vec3(.67,.75,1.)*(.15*hit+.044*ring);
          gl_FragColor=vec4(light,.52);
          #include <colorspace_fragment>
        }`
    });
    this.panel(this.scene,mat,22,20,0,-.007,1,0,-Math.PI/2);
  }
  buildLighting() {
    this.fill = new THREE.HemisphereLight(0xfff8ee,0x466dff,.28);
    this.key = new THREE.DirectionalLight(0xfff8ef,1.3);
    this.key.position.set(3.2,7,5);
    this.rim = new THREE.DirectionalLight(0x90afff,1.3);
    this.rim.position.set(-4,3,-5);
    if(this.q>1) {
      const shadow=this.key.shadow;
      this.key.castShadow=true;
      shadow.mapSize.setScalar(this.q===3?1536:1024);
      Object.assign(shadow.camera,{left:-6,right:6,top:5,bottom:-4,near:.3,far:20});
      shadow.camera.updateProjectionMatrix();
      shadow.bias=-.00035;
      shadow.normalBias=.018;
    }
    this.scene.add(this.key,this.fill,this.rim);
    this.sweep = new THREE.PointLight(0xfff3da,0,6);
    if(this.q) this.scene.add(this.sweep);
  }
  // A soft translucent shaft fades out on grazing rays and near the camera.
  shaft(x,z,tint) {
    if(!this.q) return null;
    const material = new THREE.ShaderMaterial({
      blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,
      uniforms:{tint:{value:tint.clone()},power:{value:0}},
      vertexShader:`
        varying float altitude;
        varying vec3 n,eye;
        void main() {
          n = normalMatrix*normal;
          vec4 p=modelViewMatrix*vec4(position,1.);
          eye=-p.xyz;
          altitude=uv.y;
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        uniform vec3 tint;
        uniform float power;
        varying float altitude;
        varying vec3 n,eye;
        void main() {
          float fade=pow(max(dot(normalize(eye),normalize(n)),0.),3.);
          float beam=smoothstep(0.,.22,altitude)*(.025+.15*pow(altitude,3.));
          gl_FragColor=vec4(tint,power*beam*fade*smoothstep(.18,1.7,length(eye)));
          #include <colorspace_fragment>
        }`
    });
    return this.mesh(this.scene,new THREE.CylinderGeometry(.24,2.51,11.6,36,1,true),material,x,6.14,z);
  }
  numeral(rank) {
    const outlines=[
      [[.03,.84],[.26,1],[.45,1],[.45,0],[.18,0],[.18,.68],[.03,.60]],
      [[0,.85],[.14,1],[.46,1],[.6,.86],[.6,.59],[.23,.23],[.23,.2],[.6,.2],[.6,0],[0,0],[0,.27],[.365,.64],[.365,.775],[.235,.775],[.235,.65],[0,.65]],
      [[0,.85],[.14,1],[.46,1],[.6,.86],[.6,.59],[.50,.5],[.6,.41],[.6,.14],[.46,0],[.14,0],[0,.14],[0,.33],[.235,.33],[.235,.22],[.365,.22],[.365,.4],[.205,.4],[.205,.6],[.365,.6],[.365,.78],[.235,.78],[.235,.67],[0,.67]]
    ];
    const outline=new THREE.Shape(outlines[rank-1].map(p=>new THREE.Vector2(...p)));
    const geometry=new THREE.ExtrudeGeometry(outline,{depth:.048,bevelSize:.009,bevelThickness:.007,bevelSegments:2});
    return geometry.center();
  }
  podium(prize,i) {
    const x=[0,-3.07,3.07][i], z=i?.15:0, h=[1.8,1.3,1][i];
    const tint=[0xffe8b2,0xdeefff,0xffd2b2][i];
    const metal = this.standard(prize.accentColor,.81,.46,{roughnessMap:this.brush});
    const body = new THREE.Group();
    body.position.set(x,0,z);
    this.scene.add(body);
    this.panel(body,this.contact,5.45,4.66,0,.002,0,0,-Math.PI/2);
    const slab=(width,height,depth,r,m,y)=>this.round(body,width,height,depth,r,m,0,y,0);
    const seam=this.led(tint);
    slab(2.78,.115,2.52,.035,this.carbon,.058);
    slab(2.81,.027,2.53,.011,seam,.112);
    slab(2.89,.06,2.64,.024,metal,.15);
    const plaster=slab(2.88,h-.25,2.64,.071,this.ivory,h*.5+.046);
    plaster.castShadow=plaster.receiveShadow=true;
    slab(2.87,.074,2.63,.023,metal,h-.078);
    slab(2.81,.056,2.57,.022,this.carbon,h-.028).receiveShadow=true;
    const number=this.mesh(body,this.numeral(i+1),metal,0,h*.5+.078,1.336);
    number.scale.setScalar(Math.min(1.07,h-.52));
    number.castShadow=true;
    this.wordmark ||= this.lettering('C U B E   M A S T E R S',512,48,'#141827');
    this.panel(body,this.wordmark,.93,.112,0,.253,1.322);
    this.panel(body,this.contact,2.51,2.51,0,h+.002,0,0,-Math.PI/2);
    const segments = this.q>1?80:40;
    const lift=this.mesh(body,new THREE.CylinderGeometry(.916,.916,1,segments),metal,0,h,0);
    const turntable=new THREE.Group();
    body.add(turntable);
    this.mesh(turntable,new THREE.CylinderGeometry(.924,.924,.055,segments),this.carbon,0,.0275,0).receiveShadow=true;
    this.mesh(turntable,new THREE.CylinderGeometry(.926,.926,.01,segments),seam,0,.018,0);
    this.panel(turntable,this.contact,1.79,1.79,0,.056,0,0,-Math.PI/2);
    const mount=new THREE.Group();
    turntable.add(mount);
    const fallback=prize.confirmed && prize.items ? this.bundle(i) : this.package(prize,metal);
    mount.add(fallback);
    // One light per plinth on medium and above. Low quality uses the shared key.
    const spot=new THREE.SpotLight(tint,0,18,.305,.77,2);
    spot.position.set(x,11.94,z+.83);
    spot.target.position.set(x,h,z);
    this.scene.add(spot.target);
    if(this.q) this.scene.add(spot);
    this.bar(this.carbon,x,12.3,z,.79,.62,.79);
    this.bar(seam,x,11.97,z,.58,.071,.58);
    const cone=this.shaft(x,z,spot.color);
    const entry={x,z,h,lift,turntable,mount,spot,cone,seam,tint,prize,product:fallback,height:fallback.userData.height||1,flat:false};
    if(prize.confirmed && (prize.modelURL||prize.imageURL||!prize.items)) this.loadProduct(entry).catch(()=>{ /* The procedural display stays available. */ });
    return entry;
  }
  // Keep each set on a shared turntable, with both objects resting on the surface.
  bundle(rank) {
    const set=new THREE.Group(), items=[makePrizeCube(this,rank),makePrizeExtra(this,rank)];
    const sizes=items.map((part,index)=>{
      const holder=new THREE.Group();
      holder.add(part);
      set.add(holder);
      if(index===0 && rank!==2) part.rotation.set(Math.PI/2,-.46,0,'YXZ');
      else part.rotation.y+=index ? -.095 : -.62;
      const box=new THREE.Box3().setFromObject(part,true);
      const size=box.getSize(new THREE.Vector3());
      part.position.sub(box.getCenter(new THREE.Vector3()));
      const scale=index ? Math.min([.72,.71,.88][rank]/size.x, [.92,.87,.92][rank]/size.y) :
        Math.min([.93,.94,.80][rank]/size.x, [1,1,1.20][rank]/size.y);
      holder.scale.setScalar(scale);
      return size.multiplyScalar(scale);
    });
    const gap=.065;
    const height=Math.max(...sizes.map(size=>size.y));
    set.children.forEach((holder,index)=>{
      holder.position.set((index?1:-1)*(sizes[1-index].x+gap)/2,(sizes[index].y-height)/2,index?-.035:.016);
    });
    set.userData.height=height;
    set.traverse(o=>{if(o.isMesh && !o.material.transparent)o.castShadow=true;});
    return set;
  }
  package(prize,metal) {
    const group=new THREE.Group();
    const wrap=this.standard(0x19191c,.13,.8,{roughnessMap:this.grain,bumpMap:this.grain,bumpScale:.0015});
    const part = (width,height,y,material,r=.018)=>{
      const piece=this.round(group,width,height,width,r,material,0,y,0);
      piece.castShadow=piece.receiveShadow=true;
    };
    part(.986,.746,-.117,wrap,.021);
    part(.988,.014,-.49,metal,.005);
    part(.992,.019,.246,metal,.007);
    part(1,.232,.381,wrap,.02);
    part(1,.009,.286,metal,.004);
    const foil=this.paint(512,384,(c,w,h)=>{
      c.textAlign='center';
      c.fillStyle='#fff';
      c.font='900 267px Arial, sans-serif';
      if(!prize.confirmed) c.fillText('?',w/2,256);
      else {
        c.font='900 116px Anton, Impact, sans-serif';
        c.fillText(prize.prizeName.toUpperCase(),w/2,199,454);
      }
      c.font='bold 21px Arial, sans-serif';
      c.fillText('C U B E   M A S T E R S',w/2,h-42);
    });
    // Foil stamping sits above the matte stock and has a separate roughness.
    const stamp=this.standard(prize.accentColor,.67,.32,{
      map:foil,alphaTest:.32,bumpMap:foil,bumpScale:.0012,
      emissive:prize.accentColor,emissiveIntensity:.16
    });
    const insignia=this.paint(128,128,c=>{
      c.fillStyle='#fff';
      for(let i=0;i<9;i++) c.fillRect(i%3*43,Math.floor(i/3)*43,37,37);
    });
    const logo=stamp.clone();
    logo.map=insignia; logo.bumpMap=insignia;
    this.panel(group,logo,.265,.265,0,.498,0,0,-Math.PI/2);
    for(const sign of [-1,1]){
      this.panel(group,stamp,.886,.664,0,-.113,.494*sign,sign>0?0:Math.PI);
      this.panel(group,logo,.142,.142,.494*sign,-.113,0,sign*Math.PI/2);
    }
    return group;
  }
  async loadProduct(entry) {
    const {modelURL,imageURL,prizeName}=entry.prize;
    let item;
    if(modelURL) {
      try {
        const asset=await new GLTFLoader().loadAsync(modelURL);
        item=asset.scene;
      } catch { /* An image can stand in for an unavailable model. */ }
    }
    if(!item && imageURL) {
      try {
        const texture=await new THREE.TextureLoader().loadAsync(imageURL);
        texture.colorSpace=THREE.SRGBColorSpace;
        const {width,height}=texture.image;
        item=new THREE.Mesh(new THREE.PlaneGeometry(width/height,1),
          new THREE.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.07,side:THREE.DoubleSide,toneMapped:false}));
        entry.flat=true;
      } catch { /* Keep the procedural exhibit on a missing or blocked asset. */ }
    }
    if(!item && /\b(?:3[×x]3|speedcube|cube)\b/i.test(prizeName)) {
      entry.cube=new CubeEngine(Math.min(1,this.q));
      item=entry.cube.group;
    }
    if(!item) return;
    const bounds=new THREE.Box3().setFromObject(item);
    const size=bounds.getSize(new THREE.Vector3());
    const span=Math.max(size.x,size.y,size.z);
    if(!span || !Number.isFinite(span) || this.disposed) {
      if(entry.cube) entry.cube.dispose();
      else this.release(item);
      return;
    }
    const centered=new THREE.Group();
    item.position.sub(bounds.getCenter(new THREE.Vector3()));
    centered.add(item);
    centered.scale.setScalar(1/span);
    centered.traverse(m=>{if(m.isMesh) m.castShadow=true;});
    entry.height=size.y/span;
    // Keep shared box materials alive for the remaining displays.
    entry.product.visible=false;
    entry.product=centered;
    entry.mount.add(centered);
  }
  getPrize(index,part=-1) {
    const display=new THREE.Group();
    const product=this.podiums[index].product;
    const source=part>=0&&product.userData.height ? product.children[part] : product;
    const copy=source.clone(true);
    copy.position.set(0,0,0);
    display.add(copy);
    return display;
  }
  particles() {
    const count=[0,120,340,690][this.q];
    if(count) {
      const dots=new Float32Array(count*3);
      for(let j=0;j<dots.length;j+=3) {
        dots[j]=18*this.random()-9;
        dots[j+1]=11*this.random();
        dots[j+2]=18*this.random()-9;
      }
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.BufferAttribute(dots,3));
      this.dust=new THREE.Points(geometry,new THREE.PointsMaterial({
        color:0xe6eefc,size:.018,opacity:.39,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
      }));
      this.scene.add(this.dust);
    }
    const n=[36,95,180,310][this.q];
    const foil=this.standard(0xffffff,.33,.37,{side:THREE.DoubleSide});
    this.paper=new THREE.InstancedMesh(this.plane,foil,n);
    this.paper.frustumCulled=false;
    this.paper.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.pieces=Array.from({length:n},(_,i)=>{
      this.paper.setColorAt(i,new THREE.Color(i%3===0?0x154bff:0xffd45b));
      return [this.random()*6.283,1.45+5.5*this.random(),this.random()*.4,this.random()*3+7];
    });
    this.scene.add(this.paper);
  }
  confetti(p,t,reduced) {
    this.paper.visible=p>.629 && p<.925;
    if(!this.paper.visible) return;
    const elapsed=(p-.629)/.182;
    const m=this.prop;
    this.pieces.forEach(([angle,r,delay,y],i)=>{
      const a=elapsed-delay;
      const phase=i*5.35+a*9+t*1.3;
      const radius=r*(.7+.45*clamp(a));
      const x=radius*Math.cos(angle)+.26*Math.sin(phase);
      const z=radius*Math.sin(angle)+.26*Math.cos(phase);
      const aboveStage=Math.abs(z)<1.56 && Math.abs(x)<4.6;
      const fall=y*(1-a*a)+.14*Math.sin(phase*.65);
      const size=smooth(0,.115,a)*(1-smooth(.88,.925,p))*smooth(aboveStage?3.65:0,aboveStage?4:.34,fall);
      m.position.set(x,fall,z);
      m.rotation.set(phase*1.29,phase+i*.64,angle+phase*.25);
      m.scale.set(.061*size,.144*size,.01);
      m.updateMatrix();
      this.paper.setMatrixAt(i,m.matrix);
    });
    this.paper.instanceMatrix.needsUpdate=true;
  }
  flight() {
    // Progress, eye XYZ, focal point XYZ, vertical FOV, roll, caption offset.
    this.keys=[
      [0,    -.35,1.08,38.8,   0,1.8, 14,       56,  0, 0],
      [.04,   .49,1.54,28,     0,1.75, 6,       55,-1.3,0],
      [.08,  -.51,1.09,17.5,   0,1.5,  0,       54,  1, 0],
      [.102,-2.1, 3.9, 12.6,   0,1.3,  0,       52, -3, 0],
      [.139,-4.6,10.6, 5.2,    0,1.2,  0,       48,  2, 0],
      [.175, 2.1, 8.3, 7.1,    0,1.35, 0,       46,  1, 0],
      [.202, 6.5, 6.45,5.76,  1.5,1.48,0,       47, -3,.1],
      [.228, 7.8, 3.2, 1.85,  3.07,1.60,.15,    42, -2,.72],
      [.245, 6.61,2.43,1.36,  3.07,1.81,.15,    39,  0, 1],
      [.276, 5.11,2.53,2.75,  3.07,1.86,.15,    37,  0, 1],
      [.312, 3.05,2.31,3.03,  3.07,1.86,.15,    35,  0, 1],
      [.34,  1.75,2.58,2.8,   3.07,1.82,.15,    37,1.4, 1],
      [.355, 1.27,3.29,3.24,  2.62,1.85,.16,    44,3.6,.65],
      [.377, -.55,4.29,2.8,  -1.45,1.92,.15,    49,4.5,.12],
      [.397,-4.92,3.32,3.51, -3.07,2.08,.15,    43,1.7,.85],
      [.421,-5.74,2.46,2.24, -3.07,2.16,.15,    36,  0, 1],
      [.452,-4.14,2.76,2.99, -3.07,2.16,.15,    35,  0, 1],
      [.482,-2.13,2.56,2.71, -3.07,2.16,.15,    36,  0, 1],
      [.503,-1.55,3.78,4.63, -2.44,1.89,.15,    43, -2,.64],
      [.533, 1.45,5.62,10.6,   0,1.85, 0,       46, -2, 0],
      [.57,  4.83,3.14,7.44,   0,2.29, 0,       40,  0, 0],
      [.60,  5.17,1.61,3.61,   0,2.42, 0,       41,1.6,.38],
      [.637, 3.44,1.88,2.63,   0,2.59, 0,       38,1.2,.9],
      [.673, 1.53,2.39,3.16,   0,2.78, 0,       35,  0, 1],
      [.703,-.38, 3.04,2.94,   0,2.78, 0,       34,  0, 1],
      [.73, -1.82,3.47,1.89,   0,2.78, 0,       34,  0, 1],
      [.758,-2.26,3.83,-.12,   0,2.78, 0,       34,  0, 1],
      [.783,-1.75,3.74,-1.19,  0,2.78, 0,       34,  0, 1],
      [.797,-1.44,4.26,-1.61,  0,2.67, 0,       38,  1,.93],
      [.817,-.39, 9.63,-2.15,  0,1.7,  0,       48,  3,.21],
      [.843,-5.65,9.32,3.41,   0,1.35, 0,       48,  4, 0],
      [.866,-2.31,5.07,9.76,   0,1.52, 0,       43,  1, 0],
      [.9,    .12,3.42,10.35,  0,1.74, 0,       42,  0, 0]
    ];
    this.eyePath=new FlightRail(this.keys,1);
    this.aimPath=new FlightRail(this.keys,4);
  }
  fly(p,t,speed,mx,my,aspect,reduced) {
    const {camera:cam,keys,target}=this;
    let i=0;
    while(i<keys.length-2 && keys[i+1][0]<p) i++;
    const a=keys[i], b=keys[i+1], f=clamp((p-a[0])/(b[0]-a[0]));
    const time=f*f*(3-2*f);
    this.eyePath.sample(i,f,cam.position);
    this.aimPath.sample(i,f,target);
    const narrow=aspect<=1.05?1:0;
    const caption=lerp(a[9],b[9],time);
    const portrait=1-smooth(.38,.93,aspect);
    const wide=(1-caption)*smooth(.077,.12,p)*(1-smooth(.865,.9,p));
    const snug=1-smooth(1.05,1.63,aspect);
    const open=smooth(.097,.168,p);
    // On narrow screens trade some dolly for horizontal field of view.
    // The flight must remain below the lighting rig and inside the room.
    const push=smooth(.676,.785,p)*(1-smooth(.788,.817,p));
    const pullBack=(1+open*(.056*narrow+(.23+.16*caption)*portrait+.12*snug*caption))
      *(1+.33*push+.075*caption+.078*caption*(1-smooth(.38,.49,aspect)))
      *(1+.13*smooth(.449,.468,p)*(1-smooth(.484,.504,p)));
    cam.position.sub(target).multiplyScalar(pullBack).add(target);
    if(p>=.095) {
      cam.position.y=Math.min(cam.position.y,11.18);
      cam.position.x=clamp(cam.position.x,-8.11,8.11);
      cam.position.z=Math.min(cam.position.z,14.86);
    }
    if(!reduced) {
      cam.position.x += mx*.095+.022*Math.sin(t*.96);
      cam.position.y += my*.07+.04*Math.cos(t*.75);
      target.x += mx*.031;
    }
    cam.aspect=aspect;
    cam.fov=clamp(lerp(a[7],b[7],time)+3*Math.abs(speed)+5.2*snug+portrait*12.9+wide*4,32,58);
    cam.lookAt(target);
    const bank=reduced?0:clamp(lerp(a[8],b[8],time)+1.3*speed,-6,6);
    cam.rotateZ(THREE.MathUtils.degToRad(bank));
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8]=-((.30+.072*smooth(1.38,1.77,aspect))*caption+.26*wide)*(1-narrow);
    cam.projectionMatrix.elements[9]=-caption*(.287*narrow+.061*(1-narrow))-.21*wide*narrow;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();
  }
  update(progress,time,velocity,mx,my,aspect,reduced) {
    let p=Math.min(progress,.9);
    if(reduced) p=p<.1?.05:p<.2?.175:p<.35?.292:p<.50?.443:p<.6?.56:p<.80?.69:.9;
    const t=reduced?0:time;
    this.fly(p,t,reduced?0:velocity,mx,my,aspect,reduced);
    const windowOf=(a,b,c,d)=>smooth(a,b,p)*(1-smooth(c,d,p));
    const bronze=windowOf(.201,.242,.346,.389);
    const silver=windowOf(.359,.41,.49,.53);
    const gold=smooth(.598,.638,p);
    const finale=smooth(.788,.845,p);
    const aerial=windowOf(.086,.13,.192,.24);
    const exposure=clamp(.71*aerial+.77*bronze+.79*silver+gold+finale);
    this.scene.environmentIntensity=.061+.37*exposure;
    this.key.intensity=.19+1.19*exposure;
    this.fill.intensity=.094+.57*exposure;
    this.rim.intensity=.33+1.53*exposure;
    this.rim.position.x=-4+7*Math.sin(p*15);
    this.scene.fog.density=.028+.022*(1-exposure);
    this.ice.color.setHex(0xe7f4ff).multiplyScalar(.16+2.4*exposure+1.3*(1-smooth(.07,.12,p)));
    this.blue.color.setHex(0x154cff).multiplyScalar(.12+1.97*exposure);
    this.strips.forEach((material,i)=>{
      material.color.setHex(0x174dff).multiplyScalar(.065+4.8*smooth(i*.011-.023,i*.011,p));
    });
    const sweep=bronze+silver+gold-finale;
    this.sweep.intensity=sweep*6.4;
    this.sweep.position.set(3.07*(bronze-silver)+1.85*Math.sin(46*p),3.91,1.4*Math.cos(p*47));
    this.podiums.forEach(({x,z,h,lift,turntable,mount,height,spot,cone,seam,tint,flat},i)=>{
      const show=[gold,silver,bronze][i];
      const rise=[smooth(.602,.666,p),smooth(.363,.413,p),smooth(.207,.258,p)][i];
      const active=clamp(aerial*smooth(.083+i*.009,.113+i*.009,p)+show+finale);
      const light=.048+.15*exposure+active*.90;
      this.lit.setComponent(i,light);
      spot.intensity=light*167;
      if(cone) cone.material.uniforms.power.value=light;
      seam.color.setHex(tint).multiplyScalar(.13+active*2.4);
      const extension=.026+rise*(i?.225:.347);
      lift.scale.y=extension;
      lift.position.y=h+extension*.5;
      turntable.position.y=h+extension;
      const bundle=this.podiums[i].product.userData.height;
      const scale=bundle?1:1.11;
      mount.scale.setScalar(scale);
      mount.position.y=.056+height*scale*.5;
      const dir=Math.atan2(this.camera.position.x-x,this.camera.position.z-z);
      const phase=[.609,.38,.217][i];
      // Keep relief off-axis so both the foil and the carton depth are readable.
      const turn=(i===1?1:-1)*(.36+.28*Math.cos((p-phase)*43)+.072*Math.sin(t*.8))+(1-rise)*Math.PI*.5;
      if(bundle) mount.rotation.y=dir+.12*Math.sin((p-phase)*32)+.046*Math.sin(t*.85);
      else if(flat) mount.rotation.y=dir+.038*Math.sin(t*.8);
      else if(this.podiums[i].prize.confirmed) mount.rotation.y=turn;
      else mount.rotation.y=dir+turn;
    });
    if(this.dust) {
      this.dust.rotation.y=t*.033;
      this.dust.position.y=.41*Math.sin(t*.27)+.9*smooth(.515,.635,p);
    }
    this.confetti(p,t,reduced);
  }
  release(node) {
    const resources=new Set();
    node.traverse(m=>{
      if(m.isInstancedMesh) resources.add(m);
      if(m.geometry) resources.add(m.geometry);
      if(m.shadow) resources.add(m.shadow);
      if(m.material) for(const mat of [].concat(m.material)) {
        resources.add(mat);
        for(const v of Object.values(mat)) if(v?.isTexture && v!==this.scene.environment) resources.add(v);
      }
    });
    resources.forEach(item=>item.dispose());
  }
  dispose() {
    this.disposed=true;
    for(const {cube} of this.podiums) cube?.dispose();
    this.release(this.scene);
    this.scene.clear();
    this.geometries.clear();
  }
}


// Original 16-bar underscore. The Web Audio clock keeps the pulse steady during a scroll.
class Underscore {
  constructor(c,output){
    this.c=c;this.beat=60/104;
    this.sum=c.createGain();
    this.bus=c.createGain();
    this.bus.gain.value=0;
    const tone=c.createBiquadFilter();tone.frequency.value=1750;tone.Q.value=.25;
    const echo=c.createDelay(1);echo.delayTime.value=this.beat*.75;
    const send=c.createGain();send.gain.value=.215;
    const feedback=c.createGain();feedback.gain.value=.235;
    const diffuse=c.createBiquadFilter();diffuse.frequency.value=1080;
    this.sum.connect(tone).connect(this.bus).connect(output);
    this.sum.connect(send).connect(echo).connect(diffuse).connect(this.bus);
    diffuse.connect(feedback).connect(echo);
    this.piano=c.createPeriodicWave(new Float32Array(7),new Float32Array([0,1,.29,.063,.05,0,.012]));
    this.voicings=[
      [38,50,57,61,64,66], [33,52,57,59,61,64], [35,54,57,61,62,66], [31,50,55,59,62,69],
      [38,54,57,61,64,69], [33,52,57,59,62,64], [40,52,55,59,62,66], [31,50,57,59,62,66]
    ];
    this.position=0;this.next=c.currentTime+.09;
  }
  note(key,t,peak,attack,hold,decay,kind='pad',pan=0){
    const c=this.c,end=t+attack+hold+decay;
    const o=c.createOscillator(),env=c.createGain();
    if(kind==='keys')o.setPeriodicWave(this.piano);
    const hz=440*Math.pow(2,(key-69)/12);
    o.frequency.setValueAtTime(kind==='pulse'?hz*1.69:hz,t);
    if(kind==='pulse')o.frequency.exponentialRampToValueAtTime(hz,t+.081);
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(peak,t+attack);
    env.gain.linearRampToValueAtTime(peak*.89,t+attack+hold);
    env.gain.exponentialRampToValueAtTime(.00008,end);
    env.gain.linearRampToValueAtTime(0,end+.025);
    o.connect(env);
    if(pan&&c.createStereoPanner){
      const stereo=c.createStereoPanner();stereo.pan.value=pan;env.connect(stereo).connect(this.sum);
    }else env.connect(this.sum);
    o.start(t);o.stop(end+.04);
  }
  playStep(i,t){
    const bar=Math.floor(i/16),j=i%16,b=this.beat;
    const chord=this.voicings[bar],root=chord[0];
    if(!j){
      for(let k=1;k<=4;k++)this.note(chord[k],t+k*.017,.042-(k-1)*.003,.58,5*b,2.34,'pad',k%2?.36:-.36);
      this.note(root+12,t,.046,.48,4.9*b,2.37);
    }
    // A rounded low beat and a syncopated bass leave the mechanical sounds clear.
    if(!(j%4))this.note(30,t,.088,.014,.013,.31,'pulse');
    if([0,3,6,8,11,14].includes(j))this.note(root,t+.025,j%4?.07:.108,.041,.065,.675);
    const motif=bar%2?[[1,3],[4,2],[6,4],[10,3],[13,5]]:
      [[0,2],[3,4],[6,3],[9,2],[12,5],[14,4]];
    for(const [step,tone] of motif)if(j===step){
      this.note(chord[tone]+(bar>=4&&j===9?12:0),t+.022,.067,.025,.019,1.09,'keys',.24*Math.sin(i));
    }
  }
  schedule(){
    const now=this.c.currentTime;
    if(this.next<now)this.next=now+.055;
    while(this.next<now+1.45){
      this.playStep(this.position,this.next);
      this.position=(this.position+1)%128;
      this.next+=this.beat/2;
    }
  }
  fade(quiet){
    const g=this.bus.gain,t=this.c.currentTime;
    g.cancelScheduledValues(t);g.setTargetAtTime(quiet?.21:1,t,quiet?.09:.42);
  }
  run(on){
    clearInterval(this.scheduler);
    if(on){
      this.schedule();
      this.scheduler=setInterval(()=>this.schedule(),280);
    }
  }
}


// Native dialogues give Escape, focus containment and focus return without global key traps.
class SoundDesign {
  constructor(){
    this.button=$('#sound');
    this.button.onclick=()=>this.toggle().catch(()=>announce('Audio unavailable'));
    document.addEventListener('visibilitychange',()=>this.refresh());
    document.addEventListener('click',e=>{
      if(e.target.closest('button,a') && !this.button.contains(e.target))this.cue('tap');
    });
  }
  async toggle(){
    if(!this.ctx){
      const c=this.ctx=new (window.AudioContext||window.webkitAudioContext)();
      this.master=c.createGain();this.master.gain.value=.22;this.master.connect(c.destination);
      this.music=new Underscore(c,this.master);
      this.buffer=c.createBuffer(1,c.sampleRate*2,c.sampleRate);
      const data=this.buffer.getChannelData(0);
      for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
      const noise=c.createBufferSource();
      noise.buffer=this.buffer;noise.loop=true;
      this.air=c.createBiquadFilter();this.air.type='lowpass';
      this.wind=c.createGain();this.wind.gain.value=0;
      noise.connect(this.air).connect(this.wind).connect(this.master);
      noise.start();
    }
    this.enabled=!this.enabled;
    this.button.setAttribute('aria-pressed',this.enabled);
    this.button.setAttribute('aria-label',this.enabled?'Mute music and sound effects':'Enable music and sound effects');
    $('span',this.button).textContent=this.enabled?'Sound on':'Sound off';
    await this.refresh();
  }
  refresh(){
    if(!this.ctx)return;
    const on=this.enabled&&!document.hidden;
    this.music.run(on);
    if(on)this.music.fade(timer?.running);
    return (on?this.ctx.resume():this.ctx.suspend()).catch(()=>{});
  }
  cue(type){
    if(!this.enabled||document.hidden)return;
    const c=this.ctx,t=c.currentTime;
    if(this.last && t-this.last < .055)return;
    this.last=t;
    const [hz,end,dur,amp]=({turn:[380,80,.105,.34],snap:[980,150,.125,.37],menu:[125,310,.31,.18],tap:[660,450,.055,.12],light:[95,390,.52,.25],win:[330,660,.8,.23]})[type];
    const env=c.createGain(),o=c.createOscillator();
    o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);
    env.gain.setValueAtTime(.001,t);env.gain.linearRampToValueAtTime(amp*.63,t+.006);env.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(env).connect(this.master);o.start();o.stop(t+dur);
    if(type==='turn'||type==='snap'||type==='light'){
      const noise=c.createBufferSource(),filter=c.createBiquadFilter();
      noise.buffer=this.buffer;filter.type='bandpass';filter.frequency.value=type==='light'?570:2900;
      noise.connect(filter).connect(env);noise.start();noise.stop(t+dur);
    }
  }
  flight(active,speed){
    if(!this.enabled || (!active&&!this.flying))return;
    if(active===this.flying&&Math.abs(this.speed-speed)<.02)return;
    this.speed=speed;
    this.flying=active;
    this.air.frequency.setTargetAtTime(190+Math.abs(speed)*1200,this.ctx.currentTime,.16);
    this.wind.gain.setTargetAtTime(active?.09+.22*Math.abs(speed):0,this.ctx.currentTime,.18);
  }
}

class LoadingExperience {
  constructor(){
    this.el=$('#intro');this.started=performance.now();
    this.done=false;this.progress=0;
    let repeat=false;
    try{repeat=!!sessionStorage.getItem('cm:seen');sessionStorage.setItem('cm:seen','1');}catch{}
    if(repeat||still||location.hash||scrollY>10){this.stop();return;}
    this.el.hidden=false;
    for(let i=0;i<9;i++){
      const cell=document.createElement('i');
      cell.style.cssText='--x:'+((i%3-1)*110)+'%;--y:'+((Math.floor(i/3)-1)*110)+'%;animation-delay:'+i*.032+'s';
      $('#tiles').append(cell);
    }
    $('button',this.el).onclick=()=>this.stop();
    this.fail=setTimeout(()=>this.stop(),5200);
    this.mark(14);
  }
  mark(n){
    if(this.done)return;
    this.progress=Math.max(this.progress,n);
    $('output',this.el).textContent=this.progress+'%';
    $('.loading circle').style.strokeDashoffset=100-this.progress;
    if(this.progress===100)this.ready=performance.now();
  }
  stop(){
    this.done=true;this.el.hidden=true;clearTimeout(this.fail);
  }
  frame(now){
    if(this.done)return 1;
    if(scrollY>4||still){this.stop();return 1;}
    if(!this.ready)return -1;
    const t=clamp((now-this.ready)/1550);
    this.el.style.opacity=1-smooth(0,.18,t);
    if(t>.2)this.el.hidden=true;
    if(t===1)this.stop();
    return t;
  }
}

function syncScrollMode(){
  scroller?.destroy();scroller=null;
  // Smooth wheel steps on desktop only. Touch and keyboard stay browser-native.
  if(Lenis&&!still&&matchMedia('(pointer:fine)').matches){
    scroller=new Lenis({autoRaf:false,lerp:.16,smoothWheel:true,syncTouch:false,
      prevent:node=>!!node.closest?.('dialog,[data-lenis-prevent]')});
  }
}
function jumpTo(y,immediate=false){
  if(scroller){
    scroller.resize();
    scroller.scrollTo(Math.round(y),{immediate,duration:clamp(Math.abs(scrollY-y)/2600,.5,1.55)});
    return;
  }
  window.scrollTo({top:Math.round(y),behavior:still||immediate?'instant':'smooth'});
}
function jumpStage(p){jumpTo(controller.tops.format+p*controller.duration('format'));}
function travel(id,instant=false){
  const destination=document.getElementById(id);
  if(!destination)return;
  if($('#menu').open)$('#menu').close();
  if(location.hash!=='#'+id)history.pushState(null,'','#'+id);
  if(!destination.hasAttribute('tabindex'))destination.tabIndex=-1;
  destination.focus({preventScroll:true});
  jumpTo(destination.offsetTop,instant);
}
function setupNavigation(){
  const menu=$('#menu');
  // Keep the wheel target in sync with native URL fragments and restored positions.
  window.addEventListener('hashchange',()=>{
    if(!scroller)return;
    scroller.scrollTo(scrollY,{immediate:true,force:true});
  });
  $('.panels').innerHTML=Array.from({length:9},(_,i)=>'<i style="animation-delay:'+((i%3+Math.floor(i/3))*.055)+'s"></i>').join('');
  chapters.forEach((item,i)=>{
    const link=document.createElement('a');link.href='#'+item.toLowerCase();
    link.innerHTML='<b>'+number(i+1)+'</b>'+item+'<svg class="icon" aria-hidden="true"><use href="#ne"/></svg>';
    const spin=()=>{$('.mini').style.transform='rotateX('+(-27+i*54)+'deg) rotateY('+(32+i*91)+'deg)';};
    link.onpointerenter=link.onfocus=spin;
    $('#menu nav').append(link);
    const quick=document.createElement('a');
    quick.href=link.getAttribute('href');quick.textContent=item;
    $('footer nav').append(quick);
  });
  $('#menu-toggle').onclick=()=>{menu.showModal();audio.cue('menu');};
  $$('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
  $('#skip-flight').onclick=()=>travel('schedule',true);
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');
    if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();travel(a.hash.slice(1));
  });
  const applyMotion=()=>{
    document.body.classList.remove('custom');
    syncScrollMode();
    root.classList.toggle('still',still);
    $('#motion span').textContent=still?'Reduced':'Full';
    controller?.measure();
  };
  $('#motion').onclick=()=>{
    const prev=document.getElementById(controller.current);
    const offset=prev?(scrollY-prev.offsetTop)/prev.offsetHeight:0;
    still=!still;prefs.set('motion',still?'off':'on');applyMotion();
    if(prev)jumpTo(prev.offsetTop+prev.offsetHeight*offset,true);
  };
  media.onchange=()=>{if(prefs.get('motion','auto')==='auto'){still=media.matches;applyMotion();}};
  applyMotion();
  $('#quality').value=prefs.get('quality','Auto');
  $('#quality').onchange=e=>{
    prefs.set('quality',e.target.value);
    if(graphics)graphics.setQuality(e.target.value);
    else if(e.target.value!=='Fallback')loadGraphics();
    $('#handle').inert=!graphics?.active;
    controller.dirty=true;
  };
  $$('dialog').forEach(dialog=>{
    dialog.addEventListener('close',()=>{controller.dirty=true;});
    dialog.addEventListener('beforetoggle',()=>scroller?.scrollTo(scrollY,{immediate:true,force:true}));
  });
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(items=>{
      for(const {target,isIntersecting} of items) if(isIntersecting){
        if(!still)target.animate([{clipPath:'inset(0 0 100% 0)',translate:'0 20px'},{clipPath:'inset(0)',translate:'0'}],{duration:780,easing:'cubic-bezier(.17,.65,.23,1)'});
        observer.unobserve(target);
      }
    });
    $$('.sheet h2, #practice-heading, #register h2').forEach(el=>observer.observe(el));
  }
}

class PointerDirector {
  constructor(){
    this.x=this.y=this.mx=this.my=this.cx=this.cy=0;this.hover=false;
    this.cursor=$('#cursor');this.dot=$('#dot');
    this.custom=prefs.get('cursor','on')==='on';
    const toggle=$('#cursor-toggle');
    const refresh=()=>{ $('span',toggle).textContent=this.custom?'On':'Off';document.body.classList.remove('custom'); };
    toggle.onclick=()=>{this.custom=!this.custom;prefs.set('cursor',this.custom?'on':'off');refresh();};
    refresh();
    const handle=$('#handle');
    handle.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey||!graphics?.live)return;
      const k=e.key.toUpperCase();
      if(/^([RULDFB])$/.test(k)){
        e.preventDefault();graphics.live.enqueue([k+(e.altKey?'2':e.shiftKey?"'":"")]);
      }else if(k.startsWith('ARROW')){
        e.preventDefault();
        this.ry+=(k==='ARROWRIGHT'?1:k==='ARROWLEFT'?-1:0)*.35;
        this.rx+=(k==='ARROWUP'?1:k==='ARROWDOWN'?-1:0)*.35;
      }
    });
    this.ry=this.rx=this.ax=this.ay=0;
    this.when=0;
    handle.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      handle.focus({preventScroll:true});
      handle.setPointerCapture(e.pointerId);this.drag={x:e.clientX,y:e.clientY,id:e.pointerId};
    };
    handle.onpointerup=handle.onlostpointercapture=handle.onpointercancel=()=>{this.drag=null;};
    window.addEventListener('pointermove',e=>{
      if(!e.isPrimary)return;
      if(this.drag&&this.drag.id===e.pointerId){
        this.ry+=(e.clientX-this.drag.x)*.011;
        this.rx+=(e.clientY-this.drag.y)*.011;
        this.drag.x=e.clientX;this.drag.y=e.clientY;
      }
      if(e.pointerType!=='mouse')return;
      this.x=e.clientX;this.y=e.clientY;
      this.tx=2*this.x/innerWidth-1;this.ty=2*this.y/innerHeight-1;
      this.hover=e.target===handle;
      this.when=performance.now();
      const target=e.target.closest('button,a,#handle');
      const text=this.hover?'DRAG':target?.id==='inspect'?'VIEW':target?.hasAttribute('data-register')?'↗':'';
      this.show=!!target;
      if(this.custom&&!still){
        document.body.classList.toggle('custom',this.show);
        if(this.cursor.textContent!==text)this.cursor.textContent=text;
        this.cursor.classList.toggle('over',!!target);
      }
    },{passive:true});
    document.documentElement.onpointerleave=()=>{this.tx=this.ty=0;document.body.classList.remove('custom');};
    window.addEventListener('scroll',()=>{
      this.show=this.hover=false;
      document.body.classList.remove('custom');
    },{passive:true});
    $$('.pill').forEach(b=>{
      b.onpointerenter=e=>{const r=b.getBoundingClientRect();b.style.setProperty('--dir',e.clientY<r.top+r.height/2?'-101%':'101%');};
      b.onpointermove=e=>{
        if(still||e.pointerType!=='mouse')return;
        const r=b.getBoundingClientRect();b.style.translate=((e.clientX-r.left-r.width/2)*.055)+'px '+((e.clientY-r.top-r.height/2)*.12)+'px';
      };
      b.onpointerleave=()=>b.style.translate='';
    });
    $$('.cubetools button').forEach(button=>button.onclick=()=>{
      const live=graphics?.live;
      if(!live)return;
      const action=button.dataset.move;
      if(action==='reset'){this.rx=this.ry=0;live.reset();controller.dirty=true;announce('Cube reset');}
      if(action==='scramble'){if(!live.busy)live.enqueue(scramble());else announce('Turn sequence in progress');}
      if(action==='solve'){
        if(!live.busy&&!live.history.length)announce('Cube solved');
        else live.solve();
      }
    });
  }
  frame(dt){
    const damp=1-Math.exp(-dt*7);
    this.mx=still?0:lerp(this.mx,this.tx||0,damp);
    this.my=still?0:lerp(this.my,this.ty||0,damp);
    this.ax=lerp(this.ax,this.rx,still?1:1-Math.exp(-dt*14));
    this.ay=lerp(this.ay,this.ry,still?1:1-Math.exp(-dt*14));
    this.cx=lerp(this.cx,this.x,1-Math.exp(-dt*26));this.cy=lerp(this.cy,this.y,1-Math.exp(-dt*26));
    if(this.show&&this.custom){
      this.dot.style.translate=this.x+'px '+this.y+'px';
      this.cursor.style.translate=this.cx+'px '+this.cy+'px';
    }
  }
}
const pointer=new PointerDirector();



// Studio light cards are baked once to a linear, filtered radiance texture.
function makeStudio(renderer) {
  const set=new THREE.Scene();
  set.background=new THREE.Color(.085,.089,.103);
  const plane=new THREE.PlaneGeometry(1,1);
  const panel=(x,y,z,w,h,value,tint=0xffffff)=>{
    const surface=new THREE.MeshBasicMaterial({color:new THREE.Color(tint).multiplyScalar(value),side:THREE.DoubleSide});
    const rect=new THREE.Mesh(plane,surface);
    rect.scale.set(w,h,1);rect.position.set(x,y,z);rect.lookAt(0,0,0);set.add(rect);
  };
  panel(-4,5,3,4.5,6,3.2,0xfff8ef);
  panel(1,7,-1,6,3,3.4);
  panel(6,1,3,2,6,1.7,0xd6e2ff);
  panel(2,4,-6,6,1.2,3.8,0xdde6ff);
  panel(-5,0,-3,1.2,6,4);
  panel(-1,-5,2,5,3,.48,0xfff7e7);
  // Grazing strip lights reflected at the lower front and right face angles.
  panel(-7,-2.3,-1.5,1,4.4,2.8,0xeeffff);
  panel(5,-2.1,-4,2,3,2.4,0xfff7f4);
  panel(-1,-1.8,-6,6,.35,4.6,0x7baaff);
  panel(6,2,-2,.66,5,3.3,0xf2f7ff);
  const pmrem=new THREE.PMREMGenerator(renderer);
  const texture=pmrem.fromScene(set,.025,.1,30);
  set.children.forEach(m=>m.material.dispose());plane.dispose();pmrem.dispose();
  return texture;
}

class LightingDirector {
  constructor(scene,q){
    this.scene=scene;
    const light=(color,x,y,z)=>{
      const l=new THREE.DirectionalLight(color,1);
      l.position.set(x,y,z);scene.add(l);return l;
    };
    this.key=light(0xfffbf7,-3,6,4);
    this.fill=light(0xe9ecff,4,1,3);
    this.rim=light(0xa3caff,1,3,-5);
    this.bounce=new THREE.HemisphereLight(0xfffdf7,0xcfd6ff,.42);
    scene.add(this.bounce);
    this.left=new THREE.PointLight(0xe6faff,10);
    this.right=new THREE.PointLight(0xfff2e6,9);
    scene.add(this.left,this.right);
    if(q>0){
      const {shadow}=this.key;
      this.key.castShadow=true;
      shadow.mapSize.setScalar(GRAPHICS_CONFIG.shadows[q]);
      Object.assign(shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:22});
      shadow.camera.updateProjectionMatrix();
      shadow.bias=-.00035;shadow.normalBias=.019;shadow.radius=3;
    }
    this.state={key:2.2,fill:.87,rim:1,bounce:.4,env:.85};
    // The scrubbed timeline holds no elapsed state. Sampling it works backwards too.
    const presets=[
      {key:1.41,fill:.86,rim:1.76,bounce:.34,env:.81},
      {key:2.8,fill:.27,rim:3.3,bounce:.15,env:.32},
      {key:2.15,fill:1.12,rim:3.12,bounce:.33,env:.87},
      {key:1.85,fill:1.15,rim:2,bounce:.48,env:.94}
    ];
    this.presets=presets;
    if(gsap){
      this.timeline=gsap.timeline({paused:true});
      for(const preset of presets.slice(1))this.timeline.to(this.state,{...preset,duration:1,ease:'sine.inOut'});
    }
  }
  sample(at,time,mx,my,light=1){
    if(this.timeline)this.timeline.time(at);
    else Object.assign(this.state,this.presets[Math.round(at)]);
    this.key.position.set(-3+mx+.6*Math.sin(time*.46)+at*.65,6+my,4);
    this.key.intensity=this.state.key*light;
    this.fill.intensity=this.state.fill*light;
    this.rim.intensity=this.state.rim;
    this.bounce.intensity=this.state.bounce;
    this.scene.environmentIntensity=this.state.env*light;
    this.left.position.set(-3.2+mx*.5,1.05+my*.5,3.15);
    this.right.position.set(3.65+mx*.35,.42+my*.7,2.2);
    this.left.intensity=this.state.env*20*light;
    this.right.intensity=this.state.env*22*light;
    this.scene.environmentRotation.y=mx*.09+at*.4;
  }
  dispose(){
    this.timeline?.kill();this.key.shadow.dispose();
    for(const source of [this.left,this.right,this.key,this.fill,this.rim,this.bounce])source.removeFromParent();
  }
}

// A small bright-pass gather and restrained focus falloff for arena photography.
// This runs only at higher quality and never affects HTML or cube stickers.
class FilmPass {
  constructor(renderer,arena){
    this.composer=new EffectComposer(renderer);
    this.frame=new RenderPass(arena.scene,arena.camera);
    this.fx=new ShaderPass({
      uniforms:{ tDiffuse:{value:null}, texel:{value:new THREE.Vector2()}, focus:{value:0}, target:{value:new THREE.Vector2()} },
      vertexShader:`varying vec2 vUv;
      void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform sampler2D tDiffuse; uniform vec2 texel,target;
      uniform float focus; varying vec2 vUv;
      void main(){
        vec3 scene=texture2D(tDiffuse,vUv).rgb;
        vec3 halo=vec3(0.), soft=vec3(0.);
        float r=distance(target,vUv);
        for(int i=0;i<8;++i){
          float a=float(i)*.785398;
          vec2 delta=vec2(cos(a),sin(a))*texel;
          vec3 c=texture2D(tDiffuse,vUv+delta*3.5).rgb;
          halo+=max(vec3(0.),c-1.12);
          soft+=texture2D(tDiffuse,vUv+delta*1.45).rgb;
        }
        scene=mix(scene,soft*.125,focus*smoothstep(.24,.43,r))+.008*halo;
        scene*=1.-.12*smoothstep(.3,.72,distance(vUv,vec2(.5)));
        float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.54);
        gl_FragColor=vec4(scene*(.99+.02*g),1.);
      }`
    });
    this.out=new OutputPass();
    for(const p of [this.frame,this.fx,this.out])this.composer.addPass(p);
  }
  resize(w,h,dpr){
    this.composer.setPixelRatio(dpr);this.composer.setSize(w,h);
    this.fx.uniforms.texel.value.set(1/(w*dpr),1/(h*dpr));
    this.fx.uniforms.target.value.set(portrait()?.5:.65,portrait()?.63:.52);
  }
  draw(focus){this.fx.uniforms.focus.value=focus;this.composer.render();}
  dispose(){for(const p of [this.frame,this.fx,this.out,this.composer])p.dispose();}
}

class RendererManager {
  constructor(context){
    this.renderer=new THREE.WebGLRenderer({canvas:$('#stage'),context,alpha:true,antialias:true,powerPreference:'high-performance'});
    const r=this.renderer;
    r.setClearColor(0x000000,0);r.outputColorSpace=THREE.SRGBColorSpace;
    r.shadowMap.type=THREE.PCFSoftShadowMap;
    this.world=new THREE.Scene();
    this.camera=new THREE.PerspectiveCamera(30,1,.025,96);
    this.cameraRig=new THREE.Group();this.cameraRig.add(this.camera);this.world.add(this.cameraRig);
    this.ray=new THREE.Raycaster();this.xy=new THREE.Vector2();
    this.map=makeStudio(r);this.world.environment=this.map.texture;
    this.display=new THREE.Group();this.world.add(this.display);
    this.scale=1;this.frames=0;this.elapsed=0;
    this.setQuality($('#quality').value);
  }
  setQuality(mode){
    this.mode=mode;
    if(mode==='Fallback'){this.release();this.show(false);return;}
    const small=compactGraphics(),cores=navigator.hardwareConcurrency||6;
    const economical=cores<=2||navigator.deviceMemory<=2;
    const q=mode==='Auto'?(economical?0:small||cores<6?1:2):['Low','Medium','High','Ultra'].indexOf(mode);
    this.build(q);
  }
  build(q){
    const previous=this.live;
    // Keep the interactive puzzle intact, including partly completed turns.
    const state=previous?{history:previous.history.slice(),turn:previous.turn,queue:previous.queue.slice()}:this.saved;
    this.release();
    this.q=q;this.scale=1;this.frames=this.elapsed=this.slow=0;
    this.renderer.shadowMap.enabled=q>0;
    this.lighting=new LightingDirector(this.world,q);
    this.live=new CubeEngine(q,()=>audio.cue(this.live.busy?'turn':'snap'));
    if(state){
      this.live.enqueue(state.history);this.live.update(1,true);
      this.live.queue=state.queue;
      if(state.turn){this.live.startTurn(state.turn);this.live.update(state.turn.elapsed);}
    }
    this.movie=new CubeEngine(q);
    this.cutaway=new Cutaway(this.movie,q);
    this.display.add(this.live.group,this.movie.group);
    tournament.attach(this.map.texture,q);
    this.resize();this.active=true;
  }
  release(){
    if(this.live)this.saved={history:[...this.live.history],queue:[...this.live.queue],turn:this.live.turn};
    for(const name of ['cutaway','live','movie','arena','lighting','film']){
      this[name]?.dispose();this[name]=null;
    }
    this.active=false;tournament.dispose();
  }
  show(on){
    if(this.shown===on)return;
    this.shown=on;
    document.body.classList.toggle('fallback',!on);
    document.body.classList.toggle('simple-flight',!on);
  }
  ensureArena(){
    if(this.arena)return;
    this.arena=new Arena(this.map.texture,this.q);
    if(EffectComposer&&this.q>=2){
      this.film=new FilmPass(this.renderer,this.arena);
      this.film.resize(this.w,this.h,this.ratio);
    }
  }
  prepareArena(){
    if(this.arena||this.preparing||!window.requestIdleCallback)return;
    this.preparing=true;
    requestIdleCallback(()=>{
      this.preparing=false;
      if(!this.active||this.lost||this.arena||timer.running||controller.current!=='practice')return;
      try{
        this.ensureArena();
        this.arena.update(0,0,0,0,0,this.aspect,still);
        this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
        this.renderer.compileAsync?.(this.arena.scene,this.arena.camera).catch(()=>{});
      }catch{ /* The regular draw path can still initialize on arrival. */ }
    });
  }
  resize(){
    this.w=root.clientWidth;this.h=innerHeight;
    this.aspect=this.w/this.h;
    const budget=this.mode==='Auto'&&compactGraphics()?1450000:GRAPHICS_CONFIG.maxPixels;
    this.ratio=Math.min(devicePixelRatio||1,GRAPHICS_CONFIG.pixelRatio[this.q],Math.sqrt(budget/(this.w*this.h)))*this.scale;
    if(this.renderer.getPixelRatio()!==this.ratio)this.renderer.setPixelRatio(this.ratio);
    if(this.renderer.domElement.width!==Math.floor(this.w*this.ratio)||this.renderer.domElement.height!==Math.floor(this.h*this.ratio))this.renderer.setSize(this.w,this.h,false);
    this.film?.resize(this.w,this.h,this.ratio);
    if(viewer?.dialog.open)viewer.dirty=true;
  }
  monitor(dt){
    if(this.mode!=='Auto'||still||document.hidden||dt>.25)return;
    this.elapsed+=Math.min(.5,dt);this.frames++;
    if(this.elapsed<2.5||this.frames<9)return;
    const fps=this.frames/this.elapsed;
    this.frames=this.elapsed=0;
    this.slow=fps<32?this.slow+1:0;
    if(this.slow){
      if(this.scale>.8){this.scale=Math.max(.8,this.scale-.1);this.resize();}
      else if(this.slow>=3&&this.q>0&&!this.live.busy)this.build(this.q-1);
    }else if(fps>55&&this.scale<1){this.scale=Math.min(1,this.scale+.05);this.resize();}
  }
  // Off-axis projection moves the optical centre without skewing the product's faces.
  frameCamera(x,y,distance,fov,panX,panY){
    const c=this.camera;
    c.aspect=this.aspect;c.fov=fov;
    c.position.set(panX,panY,distance);c.lookAt(0,0,0);
    c.updateProjectionMatrix();
    c.projectionMatrix.elements[8]=1-2*x;
    c.projectionMatrix.elements[9]=2*y-1;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    c.updateMatrixWorld();
  }
  renderCube(params,t,v,overlay=false){
    const {x,y,size,rx,ry,rz,light,spread,turns,stage,moveList,opening}=params;
    const object=stage==='hero'?this.live:this.movie;
    this.live.group.visible=object===this.live;
    this.movie.group.visible=!this.live.group.visible;
    if(moveList)object.seek(moveList,turns);
    const drift=1-(params.align||0);
    const idle=still?0:Math.sin(t*.85)*drift;
    const mx=pointer.mx*drift,my=pointer.my*drift;
    const fov=29+5*Math.abs(v)*drift;
    const z=4.85/(2*Math.tan(fov*Math.PI/360)*size);
    this.frameCamera(x+mx*.006,y+.007*idle+my*.006,z,fov,mx*.34,my*.36);
    this.display.rotation.set(rx+my*.066+idle*.027,ry+mx*.13+Math.cos(t*.65)*(still?0:.028)*drift,rz+v*.038*drift,'ZXY');
    this.lighting.sample(light,t,mx,my,opening??1);
    let hover=-1;
    if((stage==='hero'&&pointer.hover||stage==='championship'&&spread>.25)&&!still&&pointer.tx!=null){
      object.group.updateWorldMatrix(true,true);
      this.ray.setFromCamera(this.xy.set(pointer.tx,-pointer.ty),this.camera);
      hover=this.ray.intersectObjects(object.pieces,true)[0]?.object.userData.pieceIndex??-1;
    }
    if(stage==='entry')object.openPassage(spread,z);
    else object.explode(spread,t,hover);
    this.cutaway.update(stage==='championship'?spread:0,t,hover);
    if(stage==='championship')controller.drawLeaders(object,this.camera);
    const r=this.renderer;
    r.toneMapping=THREE.NeutralToneMapping;r.toneMappingExposure=1;
    if(overlay){r.autoClear=false;r.clearDepth();}
    r.render(this.world,this.camera);r.autoClear=true;
  }
  draw(frame,t,dt){
    if(!this.active||this.lost)return;
    const {cube,flight,format,v}=frame;
    const r=this.renderer;
    this.live.update(Math.min(dt,.3),still);
    const renderFlight=flight!==null;
    if(renderFlight){
      this.ensureArena();
      this.arena.update(flight,t,v,pointer.mx,pointer.my,this.aspect,still);
      if(frame.entry<1&&this.arena.ice)this.arena.ice.color.multiplyScalar(lerp(.035,1,smooth(.38,.9,frame.entry)));
      r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=lerp(.19,1.1,smooth(.36,.97,frame.entry));
      if(this.film){
        const a=flight;
        const focus=((a>.24&&a<.35)||(a>.405&&a<.49)||(a>.66&&a<.8))?1:0;
        this.film.draw(focus*(this.q===3?.72:.26));
      }else r.render(this.arena.scene,this.arena.camera);
    }
    if(cube)this.renderCube(cube,t,v,renderFlight);
    else if(format!==null){
      r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1;
      r.render(tournament.scene,tournament.camera);
    }else if(!renderFlight&&!this.blank){r.clear();}
    this.blank=!(renderFlight||cube||format!==null);
    this.show(true);
  }
}

class PrizeViewer {
  constructor(){
    this.dialog=$('#viewer');
    const area=this.area=$('.orbit-control');
    this.photos=$('#prize-photos');
    this.tools=$('.viewer-tools');
    this.choices=PRIZES.map((p,i)=>p.confirmed?i:-1).filter(i=>i>=0);
    $('#open-pool').hidden=!this.choices.length;
    $('#open-pool').onclick=()=>this.open(this.choices[0]);
    $('#inspect').onclick=()=>this.open(controller.rank);
    $('#full-set').onclick=()=>this.showItem(-1);
    $$('[data-mode]').forEach(b=>b.onclick=()=>this.switchMode(b.dataset.mode));
    new ResizeObserver(()=>{this.dirty=true;}).observe(area);
    window.addEventListener('resize',()=>{this.dirty=true;});
    this.dialog.addEventListener('close',()=>{
      this.dropModel();
      this.scene=null;this.drag=null;
      if(this.hold!=null)jumpTo(controller.tops.prizes+this.hold*controller.duration('prizes'),true);
      controller.dirty=true;
    });
    this.dialog.addEventListener('keydown',e=>{
      if(this.mode!=='model')return;
      if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','+','=','-','0'].includes(e.key)){
        e.preventDefault();this.dirty=true;
        if(e.key==='ArrowRight')this.y+=.35;
        if(e.key==='ArrowLeft')this.y-=.35;
        if(e.key==='ArrowUp')this.x-=.28;
        if(e.key==='ArrowDown')this.x+=.28;
        if(e.key==='-'||e.key==='+'||e.key==='=')this.zoom(e.key==='-'?-.1:.1);
        if(e.key==='0')this.reset();
      }
    });
    area.onpointerdown=e=>{
      area.setPointerCapture(e.pointerId);this.drag={x:e.clientX,y:e.clientY};
    };
    area.onpointermove=e=>{
      if(!this.drag)return;
      this.dirty=true;
      this.y+=(e.clientX-this.drag.x)*.013;this.x=clamp(this.x+(e.clientY-this.drag.y)*.013,-1.56,1.56);
      this.drag={x:e.clientX,y:e.clientY};
    };
    area.onlostpointercapture=area.onpointercancel=()=>this.drag=null;
    area.addEventListener('wheel',e=>{e.preventDefault();this.zoom(-e.deltaY*.001);},{passive:false});
    $$('[data-view]').forEach(button=>button.onclick=()=>{
      const mode=button.dataset.view;
      if(mode==='reset')this.reset();
      else if(mode==='in'||mode==='out')this.zoom(mode==='in'?.12:-.12);
      else this.select((this.index+(mode==='next'?1:-1)+this.choices.length)%this.choices.length);
    });
  }
  dropModel(){
    if(!this.object)return;
    this.object.removeFromParent();
    // Geometries and print textures belong to the arena. Only instances are cloned.
    this.object.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
    this.object=null;
  }
  zoom(d){this.scale=clamp(this.scale+d,.58,1.88);this.dirty=true;}
  reset(){this.x=this.part===1?.06:.245;this.y=.035;this.scale=1;this.dirty=true;}
  open(rank){
    if(rank==null||!PRIZES[rank]?.confirmed)return;
    this.hold=clamp((scrollY-controller.tops.prizes)/controller.duration('prizes'));
    this.scene=null;
    if(graphics?.active&&!graphics.lost){
      try{
        graphics.ensureArena();
        this.scene=new THREE.Scene();
        this.scene.environment=graphics.map.texture;
        this.scene.environmentIntensity=.51;
        this.scene.add(new THREE.HemisphereLight(0xfffaff,0x8688ad,.92));
        const key=new THREE.DirectionalLight(0xfffaf0,2.27);key.position.set(3,5,4);
        const edge=new THREE.DirectionalLight(0xbdd8ff,2.55);edge.position.set(-3,3,-4);
        this.scene.add(key,edge);
        this.camera=new THREE.PerspectiveCamera(26,graphics.aspect,.01,90);
      }catch(error){this.scene=null;console.warn('Using prize photography',error);}
    }
    this.mode=this.scene?'model':'photo';
    $('.view-switch').hidden=!this.scene;
    this.select(this.choices.indexOf(rank));
    this.dialog.showModal();audio.flight(false,0);
    this.dirty=true;
    if(!still)this.dialog.animate([{opacity:0},{opacity:1}],{duration:260}).onfinish=()=>{this.dirty=true;};
  }
  select(index){
    this.index=index;
    const prize=PRIZES[this.choices[index]];
    this.dialog.style.setProperty('--medal',prize.accentColor);
    $('#viewer-rank').textContent=number(prize.position)+' / '+prize.medal;
    $('#prize-title').textContent=prize.title;
    $('#prize-count').textContent='Prize '+number(index+1)+' / '+number(this.choices.length);
    const list=$('#prize-items');
    list.replaceChildren();this.photos.replaceChildren();
    prize.items.forEach((item,i)=>{
      const button=document.createElement('button');
      const title=document.createElement('span');
      const image=new Image();
      image.src=PRIZE_IMAGES[item.photo];image.alt='';image.width=96;image.height=96;
      title.textContent=item.name;
      const note=document.createElement('small');note.textContent=item.note;
      const chevron=document.createElement('i');chevron.setAttribute('aria-hidden','true');
      title.append(note);button.append(image,title,chevron);
      button.onclick=()=>this.showItem(this.part===i?-1:i);
      list.append(button);
      const link=document.createElement('a');
      link.href='https://www.cubelelo.com/products/'+item.page;
      link.target='_blank';link.rel='noopener noreferrer';
      link.setAttribute('aria-label',item.name+' on Cubelelo, new tab');
      const photo=image.cloneNode();photo.alt=item.name;
      link.append(photo);this.photos.append(link);
    });
    $$('[data-view="next"],[data-view="prev"]').forEach(b=>b.hidden=this.choices.length<2);
    this.showItem(-1);
  }
  showItem(part){
    this.dropModel();
    this.part=part;
    $$('#prize-items button').forEach((b,i)=>b.setAttribute('aria-pressed',i===part));
    Array.from(this.photos.children).forEach((link,i)=>link.hidden=part!==-1&&i!==part);
    this.photos.classList.toggle('solo',part!==-1);
    const all=$('#full-set');
    all.disabled=part===-1;
    all.textContent=part===-1?'Select a prize to inspect it.':'View both prizes';
    if(this.scene){
      this.object=graphics.arena.getPrize(this.choices[this.index],part);
      this.scene.add(this.object);
      this.size=new THREE.Box3().setFromObject(this.object,true).getSize(new THREE.Vector3());
    }
    this.reset();this.switchMode(this.mode);
  }
  switchMode(mode){
    this.mode=mode;
    this.dialog.dataset.mode=mode;
    const photo=mode==='photo';
    this.photos.hidden=$('.photo-credit').hidden=!photo;
    this.area.hidden=this.tools.hidden=photo;
    $$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
    this.dirty=true;
  }
  draw(){
    if(!this.dirty||!this.scene||this.mode!=='model'||!graphics?.active||graphics.lost)return;
    this.dirty=false;
    const c=this.camera,r=this.area.getBoundingClientRect(),w=graphics.w,h=graphics.h;
    if(!r.width||!r.height){this.dirty=true;return;}
    const size=this.size;
    const height=Math.max(size.y+size.z*.25,(size.x+size.z*.08)*r.height/r.width);
    c.aspect=graphics.aspect;
    const distance=(height*h/r.height)/(1.69*Math.tan(c.fov*Math.PI/360));
    c.position.z=distance/this.scale+size.z*.4;c.updateProjectionMatrix();
    c.projectionMatrix.elements[8]=1-2*(r.left+r.width*.5)/w;
    c.projectionMatrix.elements[9]=2*(r.top+r.height*.5)/h-1;
    this.object.rotation.set(clamp(this.x,-1.56,1.56),this.y,0);
    graphics.renderer.toneMapping=THREE.NeutralToneMapping;
    graphics.renderer.toneMappingExposure=1;
    graphics.renderer.render(this.scene,c);
  }
}


// Puzzle scripts use the very same signed quarter turns as the interactive model.
const sequence="R U R' U' F2 D L2 R2 U F'".split(' ');
const ending=["B","D2","F'","U","L2","R","U'","R2","B","D'","L","U2","F","R'","U","R"];
const finale=[...ending,...ending.slice().reverse().map(CubeEngine.inverse)];
const shotTimes=[.055,.298,.448,.703,.867];

function fallbackArt(){
  const svg=$('#substitute');
  const panels=[['#fff','#dededc','matrix(1 -.48 1 .48 10 103)'],['#0abe6d','#008542','matrix(1 .48 0 1.12 10 103)'],['#ff4131','#c8110c','matrix(1 -.48 0 1.12 210 199)']];
  svg.innerHTML=panels.map(([a,b,mat],j)=>{
    const tiles=Array.from({length:9},(_,i)=>'<rect x="'+(4+i%3*66)+'" y="'+(4+Math.floor(i/3)*66)+'" width="60" height="60" rx="6" fill="url(#panel'+j+')" stroke="#ffffff55" stroke-width="1.5"/>').join('');
    return '<linearGradient id="panel'+j+'" x2="30%" y2="100%"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient><g transform="'+mat+'"><rect width="200" height="200" rx="6" fill="#121416"/>'+tiles+'</g>';
  }).join('');
}

class ScrollDirector {
  constructor(){
    this.elements=$$('main>section,footer');
    this.elements.at(-1).id='footer';
    this.nodes={};
    for(const selector of ['#visual','#studio','.shadow','#distant','#progress','#header','#chapter','#chapter span','#chapter b','#skip-flight','.cover','.cover-copy','#title>span:first-child','#title>span:last-child','#disc','.scramble-copy','.scramble-copy h2 span','#product','#substitute','.champ-copy','.technical','#leaders','#countdown','#format','#register>div','.final-move','.final-move span','#flight-title','.shot','.shot h2','.shot .eyebrow','.prize-info','#inspect','.tracks','.wordmark']){
      this.nodes[selector]=$(selector);
    }
    this.labels=$$('.technical>span');this.words=$$('.running-words span');
    this.nodes['.assembly']=$('.assembly');
    this.nodes['.static-stage']=$('.static-stage');
    $$('.static-stage i').forEach((step,i)=>{
      const prize=PRIZES[[1,0,2][i]];
      if(!prize?.confirmed)return;
      const image=new Image();
      image.alt='';image.src=PRIZE_IMAGES[prize.items[0].photo];
      step.append(image);
    });
    this.nodes['#prizes']=$('#prizes');
    const range=$('#explode');
    range.oninput=()=>{
      this.amount=Number(range.value)/100;
      range.style.setProperty('--position',range.value+'%');
      range.setAttribute('aria-valuetext',this.amount===1?'Exploded':this.amount===0?'Assembled':range.value+'% apart');
      this.dirty=true;
    };
    range.oninput();
    this.nodes['#leaders'].innerHTML='<path/><path/><path/><path/><circle r="3"/><circle r="3"/><circle r="3"/><circle r="3"/>';
    this.lines=$$('#leaders path');this.ends=$$('#leaders circle');
    this.buttons=$$('.tracks button');
    this.buttons.forEach((b,i)=>b.onclick=()=>jumpTo(this.tops.prizes+this.duration('prizes')*lerp(this.entryShare(),1,shotTimes[i]),true));
    this.v=0;this.y=scrollY;this.measure();
    let resizeFrame;
    const queue=()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>this.measure());};
    window.addEventListener('resize',queue);
    new ResizeObserver(queue).observe(document.body);
    document.fonts.ready.then(()=>this.measure(true));
    this.labels.forEach((el,i)=>el.setAttribute('aria-label',el.innerText));
  }
  measure(force=false){
    const n=this.nodes;
    const reshape=force||this.w!==root.clientWidth||this.h!==innerHeight||this.dpr!==devicePixelRatio;
    this.dpr=devicePixelRatio;
    const previous=this.current;
    const rotated=previous&&Math.abs(this.w-root.clientWidth)>30;
    const progress=rotated?clamp((this.y-this.tops[previous])/this.duration(previous)):0;
    this.h=innerHeight;this.w=root.clientWidth;this.mobile=portrait();
    this.tops={};this.lengths={};
    for(const el of this.elements){this.tops[el.id]=el.offsetTop;this.lengths[el.id]=el.offsetHeight;}
    this.total=root.scrollHeight-this.h;
    this.dirty=true;
    if(!reshape)return;
    this.diameter=n['#disc'].offsetWidth;
    this.heroX=n['#disc'].offsetLeft/this.w;this.heroY=n['#disc'].offsetTop/this.h;
    this.points=this.labels.map((el,i)=>[el.offsetLeft+(i%2?-8:el.offsetWidth+8),el.offsetTop+el.offsetHeight*.4]);
    this.fitType();
    if(graphics?.active)graphics.resize();
    if(rotated&&['championship','format','prizes','solve'].includes(previous)){
      jumpTo(this.tops[previous]+progress*this.duration(previous),true);
    }
  }
  fitType(){
    // Maintain exact editorial widths even with a substituted display font.
    const title=$('#title');
    title.style.scale='';
    const target=Math.min(this.w*(this.mobile?.91:.49),this.h*(this.mobile?.49:1.03));
    const wide=$('#title>span:last-child').offsetWidth;
    title.style.scale=clamp(target/wide,.45,1.26)+' 1';
    title.style.transformOrigin=this.mobile?'center':'left';
    const word=this.nodes['.wordmark'];
    word.style.scale=(word.clientWidth/word.scrollWidth)+' 1';
  }
  duration(id){return Math.max(1,this.lengths[id]-this.h);}
  entryShare(){return still?.12:this.mobile?.22:.17;}
  drawLeaders(object,camera){
    if(!this.vec)this.vec=new THREE.Vector3();
    object.group.updateWorldMatrix(true,true);
    if(!this.projected)this.projected=object.pieces.map(()=>[0,0,0]);
    const points=this.projected;
    object.pieces.forEach((piece,i)=>{
      const v=this.vec.setFromMatrixPosition(piece.matrixWorld).project(camera);
      const p=points[i];p[0]=(1+v.x)*this.w*.5;p[1]=(1-v.y)*this.h*.5;p[2]=v.z;
    });
    if(!this.targets)this.targets=[0,2,6,8];
    this.points.forEach(([x,y],i)=>{
      const score=([a,b,z])=>Math.hypot(a-x,b-y)+z*600;
      let best=this.targets[i];
      for(let j=0;j<27;j++)if(score(points[j])+18<score(points[best]))best=j;
      this.targets[i]=best;
      const [a,b]=points[best];
      this.lines[i].setAttribute('d','M'+x+' '+y+' H'+lerp(x,a,.45)+' L'+a+' '+b);
      this.ends[i].setAttribute('cx',a);this.ends[i].setAttribute('cy',b);
    });
  }
  navigation(y){
    const n=this.nodes;
    let section=this.elements[0];
    for(const el of this.elements)if(y+this.h*.09>=this.tops[el.id])section=el;
    const id=section.id;
    const map={scramble:'championship',countdown:'championship',solve:'register',footer:'register'};
    const i=chapters.findIndex(s=>s.toLowerCase()===(map[id]||id));
    const flight=id==='prizes';
    if(id!==this.current){
      this.current=id;
      const anchor=n['#chapter'];
      if(i!==this.chapter&&i>=0){
        n['#chapter span'].textContent=number(i+1);
        n['#chapter b'].textContent=chapters[i];
        anchor.href='#'+chapters[i].toLowerCase();
        if(!still)anchor.animate([{clipPath:'inset(100% 0 0)',translate:'0 5px'},{clipPath:'inset(0)',translate:'0'}],{duration:350});
        this.chapter=i;
      }
      n['#skip-flight'].hidden=!flight;n['#header'].classList.toggle('flying',flight);
      n['#header'].dataset.scene=id;
      const opaque={schedule:'#090b10',rules:'#101936',faqs:'#090b10',practice:'#090909',footer:'#060709',register:'#0c2188'};
      n['#header'].style.setProperty('--back',opaque[id]||'');
    }
    n['#header'].classList.toggle('inverse',section.classList.contains('dark')||
      (id==='overview'&&y>this.h*.54)||(id==='faqs'&&y>this.tops.solve-.09*this.h));
    n['#progress'].style.setProperty('--pos',clamp(y/this.total));
    if(id==='footer')n['.wordmark'].style.transform='skewX('+pointer.mx*3+'deg)';
    return id;
  }
  updateShot(p,entry){
    const n=this.nodes;
    const times=[0,.1,.2,.35,.5,.6,.8,.9,1.01];
    const slot=times.findIndex(v=>v>p)-1;
    const rank=[null,null,2,1,null,0,null,null][slot];
    const tracked=[0,0,1,2,2,3,4,4][slot];
    if(slot!==this.slot){
      this.slot=slot;this.rank=rank;
      const prize=PRIZES[rank],shot=n['.shot'];
      shot.classList.toggle('rank',!!prize);
      n['.shot .eyebrow'].textContent=prize?number(prize.position)+' / '+prize.medal:'Championship arena';
      n['.shot h2'].textContent=prize?.title||['The podium','Three places.\nOne champion.','','','And then…','','The podium',''][slot];
      const details=n['.prize-info'];
      details.replaceChildren();
      if(prize?.confirmed){
        for(const item of prize.items){
          const line=document.createElement('div');
          const name=document.createElement('span');
          name.textContent=item.name;
          line.append(name);
          details.append(line);
        }
        if(rank===0){
          const small=document.createElement('small');
          small.textContent=prize.items[1].note;
          details.append(small);
        }
      }else if(prize) details.textContent='Prize reveal coming soon.';
      if(prize)shot.style.setProperty('--accent',prize.accentColor);
      if(performance.now()-(this.lastCue||0)>900){
        audio.cue(slot===5?'win':'light');this.lastCue=performance.now();
      }
      this.buttons.forEach((b,i)=>i===tracked?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));
    }
    n['#inspect'].hidden=!PRIZES[rank]?.confirmed;
    n['.tracks'].style.setProperty('--flight',p);
    const title=n['#flight-title'];
    title.style.opacity=still?+(entry<.85):1-smooth(.035,.24,entry);
    title.style.visibility=entry<(still?.85:.22)?'visible':'hidden';
    title.style.scale=still?'none':1+.14*smooth(.06,.24,entry);
    title.style.translate=still?'none':-smooth(.06,.24,entry)*9+'vw 0';
    n['.static-stage'].style.opacity=smooth(.76,.99,entry);
    n['#prizes'].style.setProperty('--shade',smooth(.76,1,entry));
    const enter=smooth(times[slot],times[slot]+.028,p);
    const fade=slot===7?0:still?+(entry>=.85):enter*(1-smooth(times[slot+1]-.014,times[slot+1],p));
    n['.shot'].style.opacity=fade;
    n['.shot'].style.visibility=fade<.03?'hidden':'visible';
    n['.shot'].style.clipPath=still?'none':'inset(-10px -12px '+(100-100*enter)+'% -12px)';
  }
  frame(y,t,dt,open){
    const n=this.nodes,top=this.tops,h=this.h,a=this.w/h,m=this.mobile;
    const raw=clamp((y-this.y)/(h*Math.max(.01,dt)*3),-1,1);
    this.v=still?0:lerp(this.v,raw,1-Math.exp(-dt*6));
    const v=this.v;this.y=y;
    const id=this.navigation(y);
    const local=id=>(y-top[id])/h;
    const progress=id=>clamp((y-top[id])/this.duration(id));
    const hero=local('overview'),scr=local('scramble'),champ=local('championship'),count=local('countdown');
    const fmt=local('format'),practice=local('practice'),arena=local('prizes');
    const schedule=local('schedule'),solve=local('solve'),register=local('register');
    const scrub=progress('prizes');
    const travel=this.trigger&&Math.abs(this.flightPosition-scrub)<.0005?this.flightPosition:scrub;
    const entry=clamp(travel/this.entryShare());
    const flight=arena>=-.92&&schedule<-.001?clamp((travel-this.entryShare())/(1-this.entryShare())):null;
    const format=fmt>-.8&&practice<0?progress('format'):null;
    const solving=solve>-.99,opening=hero<1;
    const hSize=this.diameter/h;
    let cube=null,bg='#090909',alpha=1;
    const blue='#0c2188',night='#090b10',black='#06080d';
    const tint=(c1,c2,p)=>p<=0?c1:p>=1?c2:'color-mix(in srgb,'+c2+' '+p*100+'%,'+c1+')';
    const orbit=opening?smooth(.06,.67,hero):1;
    const white=smooth(.46,.68,open);
    const reenter=smooth(.59,.99,open);
    const uncover=open>=1?1:reenter;
    n['.cover'].style.opacity=uncover*(1-smooth(.05,.54,hero));
    n['.cover'].style.visibility=hero>.55?'hidden':'visible';
    n['#studio'].style.opacity=(1-orbit)*uncover;
    n['.shadow'].style.opacity=(1-orbit)*uncover;
    if(opening){
      const shift=still?0:orbit*22;
      n['#title>span:first-child'].style.translate=(-shift-26*(1-uncover))+'vw 0';
      n['#title>span:last-child'].style.translate=(shift+23*(1-uncover))+'vw 0';
      n['.cover-copy'].style.translate=pointer.mx*2+'px '+(pointer.my*2-shift*.7)+'px';
      n['#studio'].style.translate=(-pointer.mx*6)+'px '+(-pointer.my*6-hero*38)+'px';
      n['#header'].style.opacity=uncover;
    }else n['#header'].style.opacity=1;
    const darken=still?+(scr>=-.3):smooth(.24,.82,hero);
    const zoom=still?0:smooth(.24,.89,scr)*(1-smooth(-.96,-.32,champ));
    const split=still?+(champ>=-.38):smooth(-.93,-.04,champ);
    const gather=still?+(count>-.35):smooth(-.93,-.1,count);
    const cutaway=split*(1-gather);
    n['#visual'].style.setProperty('--cutaway',cutaway);
    n['#visual'].style.setProperty('--rounds',format===null?0:smooth(-.8,-.09,fmt)*(1-smooth(-.85,0,practice)));
    const annotation=still?cutaway:cutaway*(1-smooth(-1.035,-.89,count));
    n['.assembly'].style.opacity=annotation;
    n['.assembly'].style.visibility=annotation>.45?'visible':'hidden';
    if(count<.1){
      bg=tint(tint(night,black,darken),blue,gather);
      n['#distant'].textContent!=='SPEED'&&(n['#distant'].textContent='SPEED');
      n['#distant'].style.opacity=(darken*(1-split)*.7);
      n['#distant'].style.translate=(-scr*11)+'vw '+(-scr*6+pointer.my*.5)+'vh';
      const fast=still?1:smooth(-.51,.01,scr);
      n['.scramble-copy'].style.opacity=fast*(1-smooth(.43,.92,scr));
      n['.scramble-copy'].style.translate=still?'none':(fast-1)*12+'vw '+(-zoom*9)+'vh';
      n['.scramble-copy h2 span'].style.clipPath='inset(0 '+(still?0:100*(1-smooth(-.32,-.01,scr)))+'% 0 0)';
      n['.technical'].style.opacity=annotation;
      n['.champ-copy'].style.opacity=split*(1-gather);
      n['.champ-copy'].style.translate=still?'none':((split-1)*6)+'vw '+(pointer.my*3)+'px';
      const spin=still?+(scr>-.38):smooth(.06,1.1,hero);
      const dissolve=still?+(count>-.4):smooth(-.91,-.24,count);
      if(!dissolve||dissolve<1){
        const toDark=still?spin:smooth(.05,1.48,hero);
        const toChamp=still?split:progress('championship');
        const step=still?10:10*smooth(.33,2.36,hero);
        const user=1-smooth(0,.51,hero);
        const cutSize=m?lerp(Math.min(a*.72,.35),Math.min(a*.47,.228),this.amount):
          lerp(Math.min(a*.49,.63),Math.min(a*.29,.417),this.amount);
        cube={
          stage:hero<=.33?'hero':split>0?'championship':'scramble',
          x:lerp(lerp(this.heroX,m?.5:.715,toDark),.5,gather),
          y:lerp(lerp(lerp(this.heroY,m?.655:.51,toDark),m?.693:.49,split),.5,gather),
          size:lerp(lerp(hSize,m?.62*a:.79,toDark)+zoom*(m?.69:.89),cutSize,split),
          rx:lerp(lerp(.55,.31,toDark)+pointer.ax*user+.45*zoom,.315+.084*toChamp,split),
          ry:lerp(-.65+pointer.ay*user+spin*1.84+zoom*1.22,-.89+.52*toChamp,split),
          rz:lerp(-.196+.28*toDark+zoom*.18,-.10+.12*toChamp,split),light:darken+split+gather,
          spread:cutaway*this.amount,turns:step,moveList:hero<=.33?null:sequence
        };
        if(graphics?.live&&hero>.33&&this.heroHistory?.length){
          cube.moveList=[...this.heroHistory,...sequence];cube.turns+=this.heroHistory.length;
        }
        if(hero<=.33)this.heroHistory=graphics?.live?.history;
        cube.ry*=1-gather;cube.rx*=1-gather;cube.rz*=1-gather;
        alpha=1-dissolve;
        if(open<1){
          const assemble=smooth(.06,.39,open),rush=smooth(.36,.64,open),home=smooth(.65,1,open);
          bg=tint(tint(black,'#eff4ff',white),night,reenter);
          cube.stage='intro';cube.moveList=['U'];cube.turns=smooth(.18,.41,open);
          cube.x=lerp(.5,this.heroX,home);cube.y=lerp(.5,this.heroY,home);
          cube.spread=1-assemble;cube.rx=lerp(.4,Math.PI/2,rush)*(1-home)+cube.rx*home;
          cube.ry=lerp(-.48,0,rush)*(1-home)+cube.ry*home;cube.rz*=home;
          cube.size=lerp(.12+.32*assemble+2.75*rush,cube.size,home);
          cube.opening=assemble;alpha=1-smooth(.49,.64,open)+home;
        }
      }
    }else n['#distant'].style.opacity=0;
    if(count>=.1&&practice<0)bg=tint(blue,night,smooth(-.92,-.2,fmt));
    if(Math.abs(count)<1.2){
      this.words[0].style.translate=(still?-17:count*34-17)+'vw 0';
      this.words[1].style.translate=(still?-30:-count*43-30)+'vw 0';
    }
    if(format!==null){
      tournament.update(format,t,pointer.mx,pointer.my,a,still);
      alpha=smooth(-.8,-.09,fmt)*(1-smooth(-.85,0,practice));
    }
    if(flight!==null){
      this.updateShot(flight,entry);
      // Give the solved product its own scroll distance before opening the corridor.
      if(entry<(still?.85:1)){
        const approach=still?1:smooth(-.88,-.06,arena);
        const align=still?0:smooth(.035,.288,entry);
        const into=still?0:smooth(.288,.98,entry),rush=still?0:smooth(.52,1,entry);
        const joined=m?Math.min(a*.80,.406):Math.min(a*.49,.685);
        cube={stage:'entry',x:lerp(m?.5:.719,.5,align),y:lerp(m?.596:.47,.5,align)+.15*(1-approach),
          size:joined*(.75+.25*approach+.15*align)+.23*into+2.48*rush*rush,
          rx:.55*(1-align),ry:(-.65-.28*(1-approach))*(1-align),rz:-.196*(1-align),
          align,light:1.35*into,spread:into,turns:0,moveList:[]};
      }
      if(flight>.9&&!still){
        const fly=smooth(.9,.992,flight);
        cube={stage:'exit',x:.5,y:.5,size:.02+.74*fly+2.6*fly**7,rx:.57*(1-fly),ry:Math.PI-.6*(1-fly),rz:.33*(1-fly),light:3,spread:0,moveList:[],turns:0};
      }
      bg=black;
      alpha=smooth(-.91,-.18,arena)*(1-smooth(.98,1,flight));
    }
    audio.flight(flight!==null,v);
    if(solving){
      const p=progress('solve');
      const end=still?+(register>=-.52):smooth(-1.25,-.11,register);
      const rush=still?0:smooth(.82,.967,p)*(1-smooth(-1,-.14,register));
      const done=still?(p>.5?16:0):15*Math.pow(clamp(p/.72),1.32)+smooth(.79,.86,p);
      const fixed=still?0:p;
      bg=tint(black,blue,still?end:smooth(.85,1,p));
      n['.final-move'].style.opacity=1-smooth(.7,.85,p);
      if(Math.floor(done)!==this.done)n['.final-move span'].textContent=finale[16+Math.floor(done)]||'';
      n['#register>div'].style.opacity=still?1:smooth(-.8,-.18,register);
      if(Math.floor(done)!==this.done&&p>0&&p<.94)audio.cue(done===16?'snap':'turn');
      this.done=Math.floor(done);
      cube={stage:'finale',x:lerp(.5,m?.5:.706,end),y:lerp(.5,m?(h<690?.219:.24):.51,end),
        size:lerp(m?.76*a:.58+fixed*.19,m?Math.min(h<690?.205:.29,a*.6):.68,end)+rush*2.6,
        rx:lerp(.49,.56,end)*(1-rush),ry:lerp(-.84-2.3*fixed,-.66,end)*(1-rush)-Math.PI*rush,
        rz:-.19*(1-rush),light:1+2*end,spread:0,moveList:finale,turns:16+done};
      cube.y-=Math.max(0,register)*(m?1:.62);
      alpha=smooth(-.98,-.1,solve)*(1-smooth(0,m?.31:.69,register));
      if(alpha===0)cube=null;
    }
    n['#visual'].style.backgroundColor=bg;
    if((!graphics?.active||graphics.lost)&&flight!==null)n['#visual'].style.backgroundColor='#090e20';
    n['#product'].style.opacity=alpha;
    if(!graphics?.active||graphics.lost){
      const svg=n['#substitute'];svg.style.display=cube?'':'none';
      if(cube){
        svg.style.width=Math.min(cube.size*h*.87,this.w*.89)+'px';
        svg.style.left=cube.x*100+'%';svg.style.top=cube.y*100+'%';
        svg.style.transform='translate(-50%,-50%) rotate('+cube.rz+'rad)';
      }
    }
    return {cube,flight,format,v,entry};
  }
}


// Cubelelo product photography, embedded so the three deployment files stay together.
const PRIZE_IMAGES = [
  "data:image/jpeg;base64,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",
  "data:image/jpeg;base64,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",
  "data:image/jpeg;base64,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",
  "data:image/jpeg;base64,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",
  "data:image/jpeg;base64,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",
  "data:image/jpeg;base64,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"
];

async function loadMotion(){
  try{
    const [core,scroll,ease,flip,drag]=await Promise.all([
      import('gsap/index.js'),import('gsap/ScrollTrigger.js'),import('gsap/CustomEase.js'),
      import('gsap/Flip.js'),import('gsap/Draggable.js')
    ]);
    gsap=core.gsap;ScrollTrigger=scroll.ScrollTrigger;CustomEase=ease.CustomEase;Flip=flip.Flip;Draggable=drag.Draggable;
    gsap.registerPlugin(ScrollTrigger,CustomEase,Flip,Draggable);
    CustomEase.create('mechanical','M0,0 C0.22,0 0.17,1 1,1');
    const trigger=ScrollTrigger.create({trigger:'#prizes',start:'top top',end:'bottom bottom',invalidateOnRefresh:true,
      onUpdate:self=>{controller.flightPosition=self.progress;controller.dirty=true;}});
    controller.trigger=trigger;
    const mini=$('.mini');
    Draggable.create(mini,{type:'rotation',inertia:false,onDragEnd(){
      gsap.to(mini,{rotation:Math.round(this.rotation/90)*90,duration:still?0:.45,ease:'mechanical'});
    }});
    $('#menu').addEventListener('close',()=>{gsap.set(mini,{clearProps:'transform'});});
    // Animate only the changing positions when a solve is removed.
    $('#timer-delete').addEventListener('click',()=>{
      if(still)return;
      const before=Flip.getState('#timer-list li');
      requestAnimationFrame(()=>Flip.from(before,{duration:.28,ease:'mechanical',targets:'#timer-list li'}));
    },true);
    intro.mark(47);
  }catch{ /* Native scrolling, CSS timing and elapsed-time interpolation stay active. */ }
}
function fallback(){
  try{graphics?.release();}catch{}
  graphics=null;
  document.body.classList.add('fallback','simple-flight');
  $('#handle').inert=true;
  if(viewer.dialog.open)viewer.dialog.close();
  intro.stop();controller.dirty=true;
}
let loadingGPU=false;
async function loadGraphics(){
  if(loadingGPU)return;
  loadingGPU=true;
  try{
    const canvas=$('#stage');
    const context=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'high-performance'});
    if(!context||$('#quality').value==='Fallback'){fallback();return;}
    const [three,box]=await Promise.all([import('three'),import('three/addons/geometries/RoundedBoxGeometry.js')]);
    THREE=three;RoundedBoxGeometry=box.RoundedBoxGeometry;intro.mark(68);
    Promise.all([import('three/addons/postprocessing/EffectComposer.js'),import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/OutputPass.js'),import('three/addons/postprocessing/ShaderPass.js')]).then(([a,b,c,d])=>{
      EffectComposer=a.EffectComposer;RenderPass=b.RenderPass;OutputPass=c.OutputPass;ShaderPass=d.ShaderPass;
    }).catch(()=>{});
    if(PRIZES.some(p=>p.confirmed&&p.modelURL)){
      try{({GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js'));}catch{}
    }
    graphics=new RendererManager(context);intro.mark(89);
    if(!graphics.active){fallback();return;}
    $('#handle').inert=false;
    graphics.renderCube({stage:'hero',x:.5,y:.5,size:.16,rx:.4,ry:-.65,rz:-.14,spread:0,light:0},0,0);
    graphics.show(true);
    controller.measure();intro.mark(100);
  }catch(error){
    console.warn('Using the SVG studio.',error.message);fallback();
  }finally{loadingGPU=false;}
}

function start(){
  fallbackArt();intro=new LoadingExperience();
  audio=new SoundDesign();setupNavigation();setupInfo();
  timer=new PracticeTimer();tournament=new Tournament();viewer=new PrizeViewer();
  controller=new ScrollDirector();
  const canvas=$('#stage');
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();if(graphics){graphics.lost=true;graphics.shown=false;}
    document.body.classList.add('fallback');controller.dirty=true;
    if(viewer.dialog.open)viewer.dialog.close();
  });
  canvas.addEventListener('webglcontextrestored',()=>requestAnimationFrame(()=>{
    if(!graphics){loadGraphics();return;}
    try{
      graphics.map.dispose();graphics.map=makeStudio(graphics.renderer);
      graphics.world.environment=graphics.map.texture;
      graphics.lost=false;
      if(graphics.mode!=='Fallback')graphics.build(graphics.q);
      controller.dirty=true;
    }catch{fallback();}
  }));
  $('#handle').inert=true;
  let prev=performance.now(),time=0,request,lastPaint=0,lastInput=prev;
  const activity=()=>{lastInput=performance.now();};
  window.addEventListener('pointermove',activity,{passive:true});
  window.addEventListener('pointerdown',activity,{passive:true});
  const loop=now=>{
    request=requestAnimationFrame(loop);
    const elapsed=(now-prev)/1000;prev=now;
    const dt=clamp(elapsed,.001,.2);
    if(!still)time+=dt*GRAPHICS_CONFIG.motion;
    timer.tick();
    if(timer.running){
      if(scroller?.isScrolling)scroller.scrollTo(scrollY,{immediate:true,force:true});
      return;
    }
    const open=intro.frame(now);
    if(open<0)return;
    pointer.frame(dt);
    if(viewer.dialog.open){viewer.draw();return;}
    if($('#menu').open||$('#registration').open||$('#timer-editor').open)return;
    scroller?.raf(now);
    const y=scrollY, changed=controller.dirty||y!==controller.y;
    const busy=graphics?.live?.busy;
    if(changed||busy||open!==1)lastInput=now;
    const idle=now-lastInput>450&&compactGraphics();
    if(idle&&now-lastPaint<31)return;
    lastPaint=now;
    if(still&&!changed&&!busy&&pointer.ry===lastY&&pointer.rx===lastX)return;
    if(!changed&&!busy&&open===1&&!['overview','scramble','championship','format','prizes','solve','register'].includes(controller.current)&&Math.abs(controller.v)<.001)return;
    lastY=pointer.ry;lastX=pointer.rx;
    controller.dirty=false;
    const frame=controller.frame(y,still?0:time,dt,open);
    if(graphics?.active){
      try{
        graphics.draw(frame,time,dt);
        if(controller.current==='practice')graphics.prepareArena();
        if(!idle&&(frame.cube||frame.flight!==null||frame.format!==null))graphics.monitor(elapsed);
      }catch(error){console.warn('Scene fallback',error);fallback();}
    }
  };
  let lastX=0,lastY=0;
  request=requestAnimationFrame(loop);
  document.addEventListener('visibilitychange',()=>{
    cancelAnimationFrame(request);
    if(!document.hidden){prev=performance.now();controller.dirty=true;request=requestAnimationFrame(loop);}
  });
  window.addEventListener('pageshow',()=>controller.measure());
  touchScreen.addEventListener?.('change',()=>{syncScrollMode();controller.measure(true);});
  window.addEventListener('pagehide',e=>{
    if(!e.persisted){scroller?.destroy();graphics?.release();graphics?.map.dispose();graphics?.renderer.dispose();audio.music?.run(false);audio.ctx?.close().catch(()=>{});}
  });
  loadMotion();loadGraphics();
  if(!touchScreen.matches)import('https://cdn.jsdelivr.net/npm/lenis@1.3.11/dist/lenis.mjs').then(module=>{
    Lenis=module.default;syncScrollMode();
  }).catch(()=>{ /* The native scroll path is already installed. */ });
}
start();
})();
