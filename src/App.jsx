import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import * as THREE from "three";
import _ from "lodash";

/* ═══════════════════════════════════════════
   DATA — Add anything here
   ═══════════════════════════════════════════ */
const POSTS = [
  {
    id: "saline-wetland-mapping",
    type: "project", status: "active", pinned: true,
    title: "Global Saline Wetland Mapping",
    titleFa: "نقشه‌برداری جهانی تالاب‌های شور",
    excerpt: "A 7-layer evidence fusion model using Sentinel-1/2, GLWD v2, and JRC data to produce the first comprehensive global saline wetland map.",
    excerptFa: "مدل تلفیق شواهد ۷ لایه‌ای با سنتینل ۱/۲، GLWD v2 و JRC برای اولین نقشه جامع تالاب‌های شور جهان.",
    body: "This thesis project builds a multi-source evidence fusion pipeline in Google Earth Engine, combining GLWD class selection (28, 29, 31, 32), Sentinel-derived indices (MNDWI, VV, VH), JRC Global Surface Water, DEM, and soil data. The model uses the S1_equal weight scenario across 7 evidence layers aligned to 2021.\n\nThe sensitivity analysis evaluates ~1000 stratified points across 14 regions using 90 weight/threshold combinations. Mangrove performs best; salt pan weakest. Central Asia and Australia are the most challenging.\n\nProduction: tile-based batch export → Cloud-Optimized GeoTIFFs via Python API.",
    bodyFa: "این پروژه پایان‌نامه خط پردازش تلفیق شواهد چندمنبعی در GEE می‌سازد.\n\nچارچوب تحلیل حساسیت ~۱۰۰۰ نقطه اعتبارسنجی در ۱۴ منطقه ارزیابی می‌کند.\n\nتولید: صادرات تایل‌محور → COG از طریق Python API.",
    tags: ["GEE", "Sentinel-1/2", "GLWD v2", "Evidence Fusion", "Thesis"],
    date: "2025-01", palette: "wetland",
  },
  {
    id: "glwd-refinement",
    type: "project", status: "completed", pinned: false,
    title: "GLWD v2 Polygon Refinement",
    titleFa: "اصلاح پلیگون‌های GLWD v2",
    excerpt: "Refining coarse GLWD polygons with JRC (30m) and Sentinel-2 MNDWI (10m), exported as 1°×1° SHP tiles.",
    excerptFa: "اصلاح پلیگون‌های GLWD با JRC و MNDWI سنتینل-۲ در بافرهای ۵ کیلومتری.",
    body: "Pipeline v2.3 refines GLWD boundaries using JRC Global Surface Water (30m) and Sentinel-2 MNDWI (10m).",
    bodyFa: "خط پردازش نسخه ۲.۳ مرزهای GLWD را با داده‌های دقیق‌تر اصلاح می‌کند.",
    tags: ["GLWD", "JRC", "Sentinel-2", "Pipeline"],
    date: "2024-09", palette: "terrain",
  },
  {
    id: "sensitivity-framework",
    type: "research", status: "completed", pinned: false,
    title: "Sensitivity Analysis Framework",
    titleFa: "چارچوب تحلیل حساسیت",
    excerpt: "90 weight/threshold combinations across 14 regions. Mangrove strongest, salt pan weakest.",
    excerptFa: "۹۰ ترکیب وزن/آستانه در ۱۴ منطقه. حرا قوی‌ترین، نمکزار ضعیف‌ترین.",
    body: "Testing classification robustness with ~1000 stratified points. Central Asia and Australia most challenging.",
    bodyFa: "آزمایش استحکام طبقه‌بندی با ~۱۰۰۰ نقطه اعتبارسنجی.",
    tags: ["Validation", "F1 Score", "Sensitivity Analysis"],
    date: "2025-03", palette: "arid",
  },
  {
    id: "gee-demo",
    type: "blog", status: "completed", pinned: false,
    title: "Building an Interactive GEE Demo",
    titleFa: "ساخت دمو تعاملی در GEE",
    excerpt: "An interactive Earth Engine app with live layer toggling for thesis review.",
    excerptFa: "اپلیکیشن تعاملی GEE با تغییر لایه برای ارائه پیشرفت پایان‌نامه.",
    body: "Documenting a GEE JavaScript app with ui.Map and on-the-fly weighted scoring.",
    bodyFa: "مستندسازی ساخت اپلیکیشن GEE JavaScript.",
    tags: ["GEE", "JavaScript", "Tutorial"],
    date: "2024-11", palette: "water",
  },
];

const TYPES = {
  project: { en: "Project", fa: "پروژه", sym: "◆" },
  research: { en: "Research", fa: "پژوهش", sym: "◈" },
  blog: { en: "Blog", fa: "بلاگ", sym: "◇" },
  note: { en: "Note", fa: "یادداشت", sym: "○" },
  publication: { en: "Publication", fa: "انتشار", sym: "◉" },
  "field-note": { en: "Field Note", fa: "یادداشت صحرایی", sym: "▽" },
};

/* ═══════════════════════════════════════════
   THEMES
   ═══════════════════════════════════════════ */
const THEMES = {
  dark: {
    bg: "#080E0B", bg2: "rgba(14,22,16,0.7)", bg3: "rgba(20,32,24,0.8)",
    cardBg: "rgba(14,22,16,0.65)", cardHover: "rgba(20,32,24,0.85)", cardOpen: "rgba(12,20,14,0.95)",
    ink: "#D8E4DA", mid: "#7A9A8A", faint: "#4A6458", line: "rgba(78,237,181,0.06)",
    accent: "#4EEDB5", accentFaint: "rgba(78,237,181,0.06)", accentBorder: "rgba(78,237,181,0.12)",
    sand: "#D4A86B", terra: "#E09464", water: "#64B5D9",
    navBg: "rgba(8,14,11,0.88)", shadow: "rgba(0,0,0,0.25)",
    statusActive: "#4EEDB5", statusDone: "#D4A86B",
    globeBg: 0x0a120e, globeLand: 0x1a3828, globeOcean: 0x0d1a14,
    globeAccent: 0x4eedb5, globeAtmo: 0x4eedb5,
  },
  light: {
    bg: "#F4F1EB", bg2: "rgba(255,255,255,0.5)", bg3: "rgba(255,255,255,0.8)",
    cardBg: "rgba(255,255,255,0.55)", cardHover: "rgba(255,255,255,0.85)", cardOpen: "#ffffff",
    ink: "#2C2A25", mid: "#6B665A", faint: "#A8A295", line: "rgba(45,122,95,0.1)",
    accent: "#2D7A5F", accentFaint: "rgba(45,122,95,0.06)", accentBorder: "rgba(45,122,95,0.15)",
    sand: "#A68B5B", terra: "#B86F50", water: "#4A8FA8",
    navBg: "rgba(244,241,235,0.9)", shadow: "rgba(44,42,37,0.06)",
    statusActive: "#2D7A5F", statusDone: "#A68B5B",
    globeBg: 0xe8e4dc, globeLand: 0xc8d4c0, globeOcean: 0xd8e0d4,
    globeAccent: 0x2d7a5f, globeAtmo: 0x2d7a5f,
  },
};

const PALETTES = {
  dark: {
    wetland: { accent: "#4EEDB5", bg: "rgba(78,237,181,0.04)", border: "rgba(78,237,181,0.12)" },
    terrain: { accent: "#D4A86B", bg: "rgba(212,168,107,0.04)", border: "rgba(212,168,107,0.12)" },
    arid: { accent: "#E09464", bg: "rgba(224,148,100,0.04)", border: "rgba(224,148,100,0.12)" },
    water: { accent: "#64B5D9", bg: "rgba(100,181,217,0.04)", border: "rgba(100,181,217,0.12)" },
  },
  light: {
    wetland: { accent: "#2D7A5F", bg: "rgba(45,122,95,0.05)", border: "rgba(45,122,95,0.15)" },
    terrain: { accent: "#8B7040", bg: "rgba(139,112,64,0.05)", border: "rgba(139,112,64,0.15)" },
    arid: { accent: "#A05A30", bg: "rgba(160,90,48,0.05)", border: "rgba(160,90,48,0.15)" },
    water: { accent: "#3A7A95", bg: "rgba(58,122,149,0.05)", border: "rgba(58,122,149,0.15)" },
  },
};

/* ═══════════════════════════════════════════
   INTERACTIVE 3D GLOBE — Three.js
   ═══════════════════════════════════════════ */
function InteractiveGlobe({ theme, size = 520 }) {
  const mountRef = useRef(null);
  const sceneRef = useRef({});

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const T = THEMES[theme];
    const w = size, h = size;

    /* Scene */
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.z = 3.2;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    renderer.domElement.style.cursor = "grab";

    /* Globe group */
    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    /* Atmosphere glow */
    const atmoGeo = new THREE.SphereGeometry(1.18, 48, 48);
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        void main(){
          vNormal=normalize(normalMatrix*normal);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        }`,
      fragmentShader: `
        uniform vec3 uColor;
        varying vec3 vNormal;
        void main(){
          float intensity=pow(0.62-dot(vNormal,vec3(0,0,1.0)),3.0);
          gl_FragColor=vec4(uColor,intensity*0.35);
        }`,
      uniforms: { uColor: { value: new THREE.Color(T.globeAtmo) } },
      side: THREE.BackSide, transparent: true, depthWrite: false,
    });
    globeGroup.add(new THREE.Mesh(atmoGeo, atmoMat));

    /* Ocean sphere */
    const oceanGeo = new THREE.SphereGeometry(0.995, 64, 64);
    const oceanMat = new THREE.MeshPhongMaterial({
      color: T.globeOcean, transparent: true, opacity: 0.9,
      shininess: 15, specular: new THREE.Color(T.globeAccent).multiplyScalar(0.15),
    });
    globeGroup.add(new THREE.Mesh(oceanGeo, oceanMat));

    /* Latitude / longitude grid */
    const gridMat = new THREE.LineBasicMaterial({ color: T.globeAccent, transparent: true, opacity: 0.06 });
    for (let lat = -60; lat <= 60; lat += 30) {
      const r = Math.cos((lat * Math.PI) / 180);
      const y = Math.sin((lat * Math.PI) / 180);
      const pts = [];
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        pts.push(new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      globeGroup.add(new THREE.Line(geo, gridMat));
    }
    for (let lon = 0; lon < 360; lon += 30) {
      const pts = [];
      for (let i = 0; i <= 64; i++) {
        const lat2 = ((i / 64) * 180 - 90) * Math.PI / 180;
        const lon2 = (lon * Math.PI) / 180;
        pts.push(new THREE.Vector3(
          Math.cos(lat2) * Math.cos(lon2),
          Math.sin(lat2),
          Math.cos(lat2) * Math.sin(lon2)
        ));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      globeGroup.add(new THREE.Line(geo, gridMat));
    }

    /* Simplified continent shapes as filled meshes */
    const continents = [
      { name: "Africa", pts: [[0,35],[10,35],[20,30],[35,30],[42,10],[50,2],[40,-10],[35,-25],[28,-34],[15,-35],[10,-28],[5,0],[-5,5],[-17,15],[-12,30],[0,35]], color: 0x2a5e3e },
      { name: "Europe", pts: [[-10,36],[0,40],[5,44],[0,48],[5,52],[10,55],[20,57],[28,58],[30,55],[28,48],[24,42],[20,36],[12,40],[5,44],[0,40]], color: 0x3a6848 },
      { name: "Asia", pts: [[30,50],[40,45],[50,40],[60,38],[70,35],[80,28],[90,22],[100,18],[105,22],[115,28],[125,35],[135,45],[140,52],[148,58],[155,62],[170,65],[180,60],[180,40],[140,30],[120,22],[100,10],[90,15],[70,30],[55,35],[40,42],[30,50]], color: 0x346040 },
      { name: "NAmerica", pts: [[-130,50],[-120,55],[-100,60],[-80,65],[-65,60],[-55,50],[-65,45],[-75,30],[-90,25],[-100,20],[-105,25],[-115,30],[-125,40],[-130,50]], color: 0x2e5838 },
      { name: "SAmerica", pts: [[-80,10],[-75,5],[-68,-5],[-65,-15],[-60,-25],[-55,-35],[-60,-45],[-68,-55],[-72,-48],[-76,-35],[-80,-15],[-80,10]], color: 0x387045 },
      { name: "Australia", pts: [[115,-15],[125,-12],[135,-14],[145,-18],[152,-26],[150,-34],[142,-38],[130,-32],[118,-24],[115,-15]], color: 0x5a7848 },
    ];

    continents.forEach(({ pts, color }) => {
      const shape = new THREE.Shape();
      const toRad = (d) => (d * Math.PI) / 180;
      const project = (lon, lat) => {
        const lr = toRad(lat), lo = toRad(lon);
        return new THREE.Vector3(
          Math.cos(lr) * Math.cos(lo),
          Math.sin(lr),
          Math.cos(lr) * Math.sin(lo)
        ).multiplyScalar(1.001);
      };

      // Create points on sphere surface
      const points3d = pts.map(([lon, lat]) => project(lon, lat));
      // Add as individual small triangle fans from centroid
      const centroid = new THREE.Vector3();
      points3d.forEach((p) => centroid.add(p));
      centroid.divideScalar(points3d.length).normalize().multiplyScalar(1.001);

      const positions = [];
      for (let i = 0; i < points3d.length; i++) {
        const next = points3d[(i + 1) % points3d.length];
        positions.push(
          centroid.x, centroid.y, centroid.z,
          points3d[i].x, points3d[i].y, points3d[i].z,
          next.x, next.y, next.z
        );
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geo.computeVertexNormals();
      const mat = new THREE.MeshPhongMaterial({
        color: theme === "dark" ? color : new THREE.Color(color).multiplyScalar(1.6),
        transparent: true, opacity: 0.7, side: THREE.DoubleSide,
      });
      globeGroup.add(new THREE.Mesh(geo, mat));
    });

    /* Wetland markers — glowing points */
    const wetlandSites = [
      [-51,-2,"Amazon Delta"],[47,42,"Caspian"],[55,25,"Persian Gulf"],
      [69,44,"Aral Sea"],[136,-17,"Australia"],[29,46,"Black Sea"],
      [90,23,"Sundarbans"],[-97,28,"Gulf of Mexico"],[-61,-35,"Pampas"],
      [34,-1,"East Africa"],[120,32,"Yellow Sea"],[-80,25,"Everglades"],
      [48,30,"Mesopotamia"],[72,23,"Rann of Kutch"],[10,54,"North Sea"],
    ];

    const markerGroup = new THREE.Group();
    wetlandSites.forEach(([lon, lat]) => {
      const lr = (lat * Math.PI) / 180;
      const lo = (lon * Math.PI) / 180;
      const pos = new THREE.Vector3(
        Math.cos(lr) * Math.cos(lo),
        Math.sin(lr),
        Math.cos(lr) * Math.sin(lo)
      ).multiplyScalar(1.01);

      /* Outer glow */
      const glowGeo = new THREE.SphereGeometry(0.022, 12, 12);
      const glowMat = new THREE.MeshBasicMaterial({
        color: T.globeAccent, transparent: true, opacity: 0.3,
      });
      const glow = new THREE.Mesh(glowGeo, glowMat);
      glow.position.copy(pos);
      markerGroup.add(glow);

      /* Inner dot */
      const dotGeo = new THREE.SphereGeometry(0.008, 8, 8);
      const dotMat = new THREE.MeshBasicMaterial({
        color: T.globeAccent, transparent: true, opacity: 0.85,
      });
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.position.copy(pos);
      markerGroup.add(dot);
    });
    globeGroup.add(markerGroup);

    /* Ocean current arcs */
    const currents = [
      { from: [-80, 25], to: [-30, 45], color: T.water },
      { from: [120, 0], to: [160, -30], color: T.water },
      { from: [-10, 50], to: [30, 60], color: T.water },
    ];
    currents.forEach(({ from, to, color: cc }) => {
      const pts = [];
      for (let i = 0; i <= 32; i++) {
        const t2 = i / 32;
        const lon = from[0] + (to[0] - from[0]) * t2;
        const lat = from[1] + (to[1] - from[1]) * t2;
        const lr = (lat * Math.PI) / 180;
        const lo = (lon * Math.PI) / 180;
        const elev = 1.015 + Math.sin(t2 * Math.PI) * 0.04;
        pts.push(new THREE.Vector3(
          Math.cos(lr) * Math.cos(lo) * elev,
          Math.sin(lr) * elev,
          Math.cos(lr) * Math.sin(lo) * elev
        ));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color: cc, transparent: true, opacity: 0.15 });
      globeGroup.add(new THREE.Line(geo, mat));
    });

    /* Lights */
    const ambient = new THREE.AmbientLight(0xffffff, theme === "dark" ? 0.3 : 0.6);
    scene.add(ambient);
    const dir = new THREE.DirectionalLight(0xffffff, theme === "dark" ? 0.8 : 1.0);
    dir.position.set(3, 2, 4);
    scene.add(dir);

    /* Interaction — drag to rotate */
    let isDragging = false;
    let prevMouse = { x: 0, y: 0 };
    let rotVel = { x: 0, y: 0.002 };

    const onDown = (e) => {
      isDragging = true;
      const p = e.touches ? e.touches[0] : e;
      prevMouse = { x: p.clientX, y: p.clientY };
      renderer.domElement.style.cursor = "grabbing";
    };
    const onUp = () => {
      isDragging = false;
      renderer.domElement.style.cursor = "grab";
    };
    const onMove = (e) => {
      if (!isDragging) return;
      const p = e.touches ? e.touches[0] : e;
      const dx = p.clientX - prevMouse.x;
      const dy = p.clientY - prevMouse.y;
      rotVel.y = dx * 0.003;
      rotVel.x = dy * 0.003;
      prevMouse = { x: p.clientX, y: p.clientY };
    };

    renderer.domElement.addEventListener("mousedown", onDown);
    renderer.domElement.addEventListener("touchstart", onDown, { passive: true });
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchend", onUp);
    renderer.domElement.addEventListener("mousemove", onMove);
    renderer.domElement.addEventListener("touchmove", onMove, { passive: true });

    /* Animate */
    let time = 0;
    const animate = () => {
      sceneRef.current.raf = requestAnimationFrame(animate);
      time += 0.01;

      if (!isDragging) {
        rotVel.y += (0.002 - rotVel.y) * 0.02;
        rotVel.x *= 0.95;
      }
      globeGroup.rotation.y += rotVel.y;
      globeGroup.rotation.x += rotVel.x;
      globeGroup.rotation.x = Math.max(-1, Math.min(1, globeGroup.rotation.x));

      // Pulse wetland markers
      markerGroup.children.forEach((child, i) => {
        if (i % 2 === 0) {
          child.scale.setScalar(1 + Math.sin(time * 2 + i) * 0.3);
          child.material.opacity = 0.2 + Math.sin(time * 2 + i) * 0.1;
        }
      });

      renderer.render(scene, camera);
    };
    animate();

    sceneRef.current = { renderer, scene, camera, globeGroup, raf: 0 };

    return () => {
      cancelAnimationFrame(sceneRef.current.raf);
      renderer.domElement.removeEventListener("mousedown", onDown);
      renderer.domElement.removeEventListener("touchstart", onDown);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchend", onUp);
      renderer.domElement.removeEventListener("mousemove", onMove);
      renderer.domElement.removeEventListener("touchmove", onMove);
      renderer.dispose();
    };
  }, [theme, size]);

  return <div ref={mountRef} style={{ width: size, height: size }} />;
}

/* ═══════════════════════════════════════════
   SCROLL REVEAL
   ═══════════════════════════════════════════ */
function Reveal({ children, delay = 0, style = {} }) {
  const ref = useRef(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVis(true); obs.disconnect(); } }, { threshold: 0.05 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <div ref={ref} style={{
      ...style,
      opacity: vis ? 1 : 0, transform: vis ? "translateY(0)" : "translateY(30px)",
      transition: `opacity .85s cubic-bezier(.23,1,.32,1) ${delay}s, transform .85s cubic-bezier(.23,1,.32,1) ${delay}s`,
    }}>{children}</div>
  );
}

/* ═══════════════════════════════════════════
   PARTICLE FIELD (subtle, dark mode only)
   ═══════════════════════════════════════════ */
function Particles({ theme }) {
  const ref = useRef(null);
  const raf = useRef(null);

  useEffect(() => {
    if (theme !== "dark") return;
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    let w, h2;
    const resize = () => { w = c.width = window.innerWidth; h2 = c.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);
    const ps = Array.from({ length: 50 }, () => ({
      x: Math.random() * w, y: Math.random() * h2,
      r: Math.random() * 1 + 0.2, dx: (Math.random() - 0.5) * 0.2, dy: (Math.random() - 0.5) * 0.2,
      o: Math.random() * 0.25 + 0.03,
    }));
    const draw = () => {
      ctx.clearRect(0, 0, w, h2);
      ps.forEach((p) => {
        p.x += p.dx; p.y += p.dy;
        if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
        if (p.y < 0) p.y = h2; if (p.y > h2) p.y = 0;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(78,237,181,${p.o})`; ctx.fill();
      });
      for (let i = 0; i < ps.length; i++) {
        for (let j = i + 1; j < ps.length; j++) {
          const dx = ps[i].x - ps[j].x, dy = ps[i].y - ps[j].y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 100) {
            ctx.beginPath(); ctx.moveTo(ps[i].x, ps[i].y); ctx.lineTo(ps[j].x, ps[j].y);
            ctx.strokeStyle = `rgba(78,237,181,${0.04 * (1 - d / 100)})`; ctx.lineWidth = 0.3; ctx.stroke();
          }
        }
      }
      raf.current = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf.current); window.removeEventListener("resize", resize); };
  }, [theme]);

  if (theme !== "dark") return null;
  return <canvas ref={ref} style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none" }} />;
}

/* ═══════════════════════════════════════════
   MAIN APP
   ═══════════════════════════════════════════ */
export default function App() {
  const [lang, setLang] = useState("en");
  const [theme, setTheme] = useState("dark");
  const [posts] = useState(POSTS);
  const [filter, setFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState(null);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [navSolid, setNavSolid] = useState(false);

  const fa = lang === "fa";
  const t = useCallback((en, faT) => (fa ? faT : en), [fa]);
  const T = THEMES[theme];
  const P = PALETTES[theme];

  const sans = fa ? "'Vazirmatn',sans-serif" : "'Libre Franklin','Helvetica Neue',sans-serif";
  const serif = fa ? "'Vazirmatn',sans-serif" : "'Fraunces','Georgia',serif";
  const mono = "'JetBrains Mono','Fira Code',monospace";

  useEffect(() => {
    const onScroll = () => setNavSolid(window.scrollY > 60);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const allTags = useMemo(() => [...new Set(posts.flatMap((p) => p.tags))].sort(), [posts]);
  const filtered = useMemo(() => {
    let r = posts;
    if (filter !== "all") r = r.filter((p) => p.type === filter);
    if (tagFilter) r = r.filter((p) => p.tags.includes(tagFilter));
    if (search.trim()) {
      const q = search.toLowerCase();
      r = r.filter((p) => p.title.toLowerCase().includes(q) || p.titleFa.includes(q) || p.tags.some((t2) => t2.toLowerCase().includes(q)));
    }
    return _.orderBy(r, [(p) => (p.pinned ? 0 : 1), "date"], ["asc", "desc"]);
  }, [posts, filter, tagFilter, search]);

  return (
    <div dir={fa ? "rtl" : "ltr"} style={{
      fontFamily: sans, background: T.bg, color: T.ink,
      minHeight: "100vh", position: "relative", overflow: "hidden",
      transition: "background .5s, color .5s",
    }}>

      {/* Grain */}
      <div style={{
        position: "fixed", inset: 0, zIndex: 9998, pointerEvents: "none",
        opacity: theme === "dark" ? 0.03 : 0.02,
        mixBlendMode: theme === "dark" ? "screen" : "multiply",
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        backgroundSize: "200px",
      }} />

      <Particles theme={theme} />

      {/* NAV */}
      <nav style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
        padding: "1rem 2.8rem",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: navSolid ? T.navBg : "transparent",
        backdropFilter: navSolid ? "blur(16px) saturate(1.3)" : "none",
        borderBottom: navSolid ? `1px solid ${T.line}` : "none",
        transition: "all .5s",
      }}>
        <a href="#top" style={{
          fontFamily: serif, fontSize: "1.35rem", fontWeight: 300, fontStyle: "italic",
          textDecoration: "none", color: T.accent, letterSpacing: "-0.02em",
        }}>Risa</a>

        <div style={{ display: "flex", alignItems: "center", gap: "1.8rem" }}>
          {[["#work", t("Work", "کارها")], ["#about", t("About", "درباره")], ["#contact", t("Contact", "تماس")]].map(([href, label]) => (
            <a key={href} href={href} style={{
              color: T.mid, textDecoration: "none", fontSize: ".72rem", fontWeight: 500,
              letterSpacing: ".1em", textTransform: "uppercase", transition: "color .3s",
            }}
            onMouseEnter={(e) => (e.target.style.color = T.accent)}
            onMouseLeave={(e) => (e.target.style.color = T.mid)}
            >{label}</a>
          ))}

          {/* Theme toggle */}
          <button onClick={() => setTheme((t2) => (t2 === "dark" ? "light" : "dark"))} style={{
            background: "transparent", border: `1px solid ${T.line}`, borderRadius: 16,
            padding: ".3rem .7rem", cursor: "pointer", fontSize: ".75rem",
            color: T.mid, transition: "all .3s", display: "flex", alignItems: "center", gap: ".3rem",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = T.accent; e.currentTarget.style.color = T.accent; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = T.line; e.currentTarget.style.color = T.mid; }}
          >
            {theme === "dark" ? "☀" : "☾"}
          </button>

          {/* Lang toggle */}
          <button onClick={() => setLang((l) => (l === "en" ? "fa" : "en"))} style={{
            background: "transparent", border: `1px solid ${T.line}`,
            color: T.accent, padding: ".3rem .85rem", borderRadius: 16,
            cursor: "pointer", fontSize: ".72rem", fontWeight: 600,
            fontFamily: "'Vazirmatn',sans-serif", transition: "all .3s",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = T.accent; e.currentTarget.style.color = theme === "dark" ? "#080E0B" : "#fff"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = T.accent; }}
          >{fa ? "English" : "فارسی"}</button>
        </div>
      </nav>

      {/* HERO */}
      <section id="top" style={{
        minHeight: "100vh", display: "flex", alignItems: "center",
        padding: "0 3.5rem", position: "relative", zIndex: 1,
      }}>
        <div style={{ maxWidth: 650, position: "relative", zIndex: 2 }}>
          <div style={{
            fontFamily: mono, fontSize: ".6rem", color: T.faint, letterSpacing: ".14em",
            marginBottom: "2rem", opacity: 0, animation: "su .9s .4s ease forwards",
          }}>
            50.7374°N&ensp;7.0982°E&emsp;—&emsp;{t("Bonn, Germany", "بُن، آلمان")}
          </div>

          <h1 style={{
            fontFamily: serif, fontWeight: 300, fontStyle: "italic",
            fontSize: "clamp(3.2rem, 7vw, 6rem)", lineHeight: 0.95,
            letterSpacing: "-0.04em", marginBottom: "1.5rem",
          }}>
            <span style={{ display: "block", opacity: 0, animation: "su 1s .55s ease forwards" }}>Risa</span>
            <span style={{
              display: "block", opacity: 0, animation: "su .9s .8s ease forwards",
              fontSize: "clamp(1.3rem, 3vw, 2.4rem)", color: T.accent, marginTop: ".3rem",
            }}>
              {t("Research Journal", "ژورنال پژوهشی")}
            </span>
          </h1>

          <p style={{
            fontFamily: serif, fontSize: "1.05rem", fontWeight: 300, fontStyle: "italic",
            color: T.mid, lineHeight: 2, maxWidth: 480,
            opacity: 0, animation: "su .9s 1s ease forwards",
          }}>
            {t(
              "A living archive of fieldwork, satellite analysis, and everything learned mapping the planet — one layer at a time.",
              "آرشیوی زنده از کار صحرایی، تحلیل ماهواره‌ای، و هر چیزی که در نقشه‌برداری سیاره آموختم — لایه به لایه."
            )}
          </p>

          <div style={{
            display: "flex", gap: ".8rem", marginTop: "2.5rem",
            opacity: 0, animation: "su .9s 1.2s ease forwards",
          }}>
            <a href="#work" style={{
              fontFamily: sans, padding: ".7rem 1.5rem", borderRadius: 8,
              background: T.accent, color: theme === "dark" ? "#080E0B" : "#fff",
              fontWeight: 600, fontSize: ".78rem", textDecoration: "none",
              transition: "all .3s", letterSpacing: ".04em",
            }}
            onMouseEnter={(e) => { e.target.style.transform = "translateY(-2px)"; e.target.style.boxShadow = `0 8px 24px ${T.accentFaint}`; }}
            onMouseLeave={(e) => { e.target.style.transform = "none"; e.target.style.boxShadow = "none"; }}
            >{t("Explore →", "← کاوش")}</a>
          </div>
        </div>

        {/* Interactive Globe */}
        <div style={{
          position: "absolute", [fa ? "left" : "right"]: "-30px",
          top: "50%", transform: "translateY(-50%)",
          opacity: 0, animation: "fi 2s 1s ease forwards",
        }}>
          <InteractiveGlobe theme={theme} size={520} />
          <div style={{
            textAlign: "center", marginTop: ".5rem",
            fontFamily: mono, fontSize: ".52rem", color: T.faint, letterSpacing: ".12em",
          }}>
            {t("drag to rotate", "بکشید برای چرخش")}
          </div>
        </div>

        {/* Vertical margin text */}
        <div style={{
          position: "absolute", [fa ? "left" : "right"]: "2.5rem",
          top: "50%", transform: `translateY(-50%) rotate(${fa ? "-90deg" : "90deg"})`,
          fontFamily: mono, fontSize: ".5rem", color: T.faint,
          letterSpacing: ".3em", textTransform: "uppercase", whiteSpace: "nowrap",
          opacity: 0, animation: "fi 2s 1.5s ease forwards",
        }}>
          Remote Sensing · Environmental Mapping · UNU-EHS
        </div>
      </section>

      {/* WORK */}
      <section id="work" style={{ position: "relative", zIndex: 1, maxWidth: 1100, margin: "0 auto", padding: "0 3.5rem" }}>
        <Reveal>
          <div style={{ paddingTop: "6rem", marginBottom: "3rem" }}>
            <div style={{ fontFamily: mono, fontSize: ".52rem", color: T.faint, letterSpacing: ".2em", textTransform: "uppercase", marginBottom: ".5rem" }}>
              {t("Section I", "بخش اول")}
            </div>
            <h2 style={{ fontFamily: serif, fontSize: "clamp(2rem,4vw,3rem)", fontWeight: 300, fontStyle: "italic", letterSpacing: "-0.03em", marginBottom: ".5rem" }}>
              {t("Fieldwork", "کارهای صحرایی")}
            </h2>
            <div style={{ width: 56, height: 2, background: T.accent, borderRadius: 1 }} />
          </div>
        </Reveal>

        {/* Filters */}
        <Reveal delay={0.05}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: ".4rem", marginBottom: "1rem" }}>
            {["all", ...Object.keys(TYPES)].map((type) => (
              <button key={type} onClick={() => { setFilter(type); setTagFilter(null); }} style={{
                fontFamily: sans, padding: ".35rem .85rem", borderRadius: 6, cursor: "pointer",
                fontSize: ".7rem", fontWeight: filter === type ? 700 : 400,
                background: filter === type ? T.accent : "transparent",
                color: filter === type ? (theme === "dark" ? "#080E0B" : "#fff") : T.mid,
                border: `1px solid ${filter === type ? T.accent : T.line}`,
                transition: "all .3s",
              }}>
                {type === "all" ? t("All", "همه") : fa ? TYPES[type].fa : `${TYPES[type].sym} ${TYPES[type].en}`}
              </button>
            ))}
          </div>
        </Reveal>

        {/* Tags */}
        <Reveal delay={0.08}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: ".3rem", marginBottom: "1rem" }}>
            {allTags.map((tag) => (
              <button key={tag} onClick={() => setTagFilter(tagFilter === tag ? null : tag)} style={{
                fontFamily: mono, padding: ".15rem .5rem", borderRadius: 3, cursor: "pointer",
                fontSize: ".56rem", fontWeight: 400, letterSpacing: ".04em",
                background: tagFilter === tag ? T.accentFaint : "transparent",
                color: tagFilter === tag ? T.accent : T.faint,
                border: `1px solid ${tagFilter === tag ? T.accentBorder : "transparent"}`,
                transition: "all .3s",
              }}>{tag}</button>
            ))}
          </div>
        </Reveal>

        {/* Search */}
        <Reveal delay={0.1}>
          <input type="text" placeholder={t("Search...", "جستجو...")}
            value={search} onChange={(e) => setSearch(e.target.value)}
            style={{
              fontFamily: mono, width: "100%", maxWidth: 320,
              padding: ".6rem 1rem", borderRadius: 8,
              border: `1px solid ${T.line}`, background: T.bg2,
              color: T.ink, fontSize: ".78rem", outline: "none",
              transition: "border .3s, background .3s", marginBottom: "2rem",
              backdropFilter: "blur(6px)",
            }}
            onFocus={(e) => (e.target.style.borderColor = T.accentBorder)}
            onBlur={(e) => (e.target.style.borderColor = T.line)}
          />
        </Reveal>

        {/* Posts — alternating indent */}
        <div style={{ paddingBottom: "4rem" }}>
          {filtered.map((post, i) => {
            const pal = P[post.palette] || P.wetland;
            const isOpen = expanded === post.id;
            const odd = i % 2 === 1;
            return (
              <Reveal key={post.id} delay={0.04 * i}>
                <div onClick={() => setExpanded(isOpen ? null : post.id)} style={{
                  background: isOpen ? T.cardOpen : T.cardBg,
                  border: `1px solid ${isOpen ? pal.border : T.line}`,
                  borderRadius: 12, padding: isOpen ? "2.4rem 2.8rem" : "1.8rem 2.2rem",
                  marginBottom: "1rem", cursor: "pointer",
                  transition: "all .5s cubic-bezier(.23,1,.32,1)",
                  position: "relative", backdropFilter: "blur(6px)",
                  marginLeft: isOpen ? 0 : (fa ? 0 : (odd ? "3.5rem" : 0)),
                  marginRight: isOpen ? 0 : (fa ? (odd ? "3.5rem" : 0) : 0),
                  maxWidth: isOpen ? "100%" : "calc(100% - 3.5rem)",
                }}
                onMouseEnter={(e) => {
                  if (!isOpen) {
                    e.currentTarget.style.background = T.cardHover;
                    e.currentTarget.style.transform = "translateY(-3px)";
                    e.currentTarget.style.boxShadow = `0 12px 40px ${T.shadow}`;
                    e.currentTarget.style.borderColor = pal.border;
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isOpen) {
                    e.currentTarget.style.background = T.cardBg;
                    e.currentTarget.style.transform = "none";
                    e.currentTarget.style.boxShadow = "none";
                    e.currentTarget.style.borderColor = T.line;
                  }
                }}>
                  {/* Stratigraphy strip */}
                  <div style={{
                    position: "absolute", [fa ? "right" : "left"]: 0, top: 10, bottom: 10,
                    width: 3, borderRadius: 3, background: pal.accent,
                    opacity: isOpen ? 0.9 : 0.3, transition: "opacity .4s",
                  }} />

                  {/* Meta */}
                  <div style={{ display: "flex", alignItems: "center", gap: ".5rem", marginBottom: ".6rem", flexWrap: "wrap" }}>
                    <span style={{
                      fontFamily: mono, fontSize: ".55rem", fontWeight: 600,
                      letterSpacing: ".08em", textTransform: "uppercase",
                      color: pal.accent, background: pal.bg,
                      border: `1px solid ${pal.border}`, padding: ".15rem .5rem", borderRadius: 3,
                    }}>
                      {TYPES[post.type]?.sym} {fa ? TYPES[post.type]?.fa : TYPES[post.type]?.en}
                    </span>
                    <span style={{
                      width: 5, height: 5, borderRadius: "50%",
                      background: post.status === "active" ? T.statusActive : T.statusDone,
                      boxShadow: post.status === "active" ? `0 0 6px ${T.statusActive}` : "none",
                      animation: post.status === "active" ? "pulse 2.5s ease infinite" : "none",
                    }} />
                    <span style={{ fontFamily: mono, fontSize: ".56rem", color: T.faint }}>{post.date}</span>
                    {post.pinned && <span style={{ fontFamily: mono, fontSize: ".55rem", color: T.sand, fontWeight: 700 }}>★ {t("PINNED", "سنجاق")}</span>}
                    <span style={{
                      [fa ? "marginRight" : "marginLeft"]: "auto", fontSize: ".58rem", color: T.faint,
                      transform: isOpen ? "rotate(180deg)" : "rotate(0)", transition: "transform .4s",
                    }}>▾</span>
                  </div>

                  <h3 style={{
                    fontFamily: serif, fontWeight: 300, fontStyle: "italic",
                    fontSize: isOpen ? "1.55rem" : "1.2rem",
                    letterSpacing: "-0.02em", lineHeight: 1.3, marginBottom: ".45rem",
                    transition: "font-size .4s",
                  }}>{fa ? post.titleFa : post.title}</h3>

                  <p style={{ fontFamily: sans, color: T.mid, fontSize: ".84rem", lineHeight: 1.85 }}>
                    {fa ? post.excerptFa : post.excerpt}
                  </p>

                  {isOpen && (
                    <div style={{ marginTop: "1.4rem", paddingTop: "1.4rem", borderTop: `1px solid ${T.line}`, animation: "su .5s ease" }}>
                      {(fa ? post.bodyFa : post.body).split("\n\n").map((para, pi) => (
                        <p key={pi} style={{ fontFamily: serif, color: T.mid, fontSize: ".9rem", lineHeight: 2.1, fontWeight: 300, marginBottom: ".8rem" }}>{para}</p>
                      ))}
                    </div>
                  )}

                  <div style={{ display: "flex", flexWrap: "wrap", gap: ".25rem", marginTop: ".6rem" }}>
                    {post.tags.map((tag) => (
                      <span key={tag} style={{
                        fontFamily: mono, padding: ".12rem .4rem", borderRadius: 3,
                        fontSize: ".54rem", letterSpacing: ".04em",
                        background: T.accentFaint, color: T.faint,
                        border: `1px solid ${T.line}`,
                      }}>{tag}</span>
                    ))}
                  </div>
                </div>
              </Reveal>
            );
          })}
          {filtered.length === 0 && (
            <div style={{ textAlign: "center", padding: "4rem 0" }}>
              <p style={{ fontFamily: serif, fontStyle: "italic", fontSize: "1.1rem", color: T.faint }}>{t("No entries found", "موردی یافت نشد")}</p>
            </div>
          )}
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" style={{ position: "relative", zIndex: 1, maxWidth: 1100, margin: "0 auto", padding: "0 3.5rem" }}>
        <Reveal>
          <div style={{ paddingTop: "5rem", marginBottom: "3rem" }}>
            <div style={{ fontFamily: mono, fontSize: ".52rem", color: T.faint, letterSpacing: ".2em", textTransform: "uppercase", marginBottom: ".5rem" }}>{t("Section II", "بخش دوم")}</div>
            <h2 style={{ fontFamily: serif, fontSize: "clamp(2rem,4vw,3rem)", fontWeight: 300, fontStyle: "italic", letterSpacing: "-0.03em", marginBottom: ".5rem" }}>{t("About", "درباره")}</h2>
            <div style={{ width: 56, height: 2, background: T.accent, borderRadius: 1 }} />
          </div>
        </Reveal>
        <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: "3.5rem", paddingBottom: "5rem" }}>
          <Reveal>
            <p style={{ fontFamily: serif, color: T.mid, fontSize: "1.02rem", lineHeight: 2.2, fontWeight: 300, fontStyle: "italic", marginBottom: "1.2rem" }}>
              {t(
                "I study how landscapes change — using satellites, code, and fieldwork. Based at UNU-EHS in Bonn, I build tools that turn raw Earth observation data into maps that matter.",
                "من تغییرات چشم‌اندازها رو مطالعه می‌کنم — با ماهواره، کد و کار صحرایی. مستقر در UNU-EHS بُن، ابزارهایی می‌سازم که داده‌های خام مشاهده زمین رو به نقشه‌های معنادار تبدیل می‌کنن."
              )}
            </p>
            <p style={{ fontFamily: sans, color: T.faint, fontSize: ".86rem", lineHeight: 1.9 }}>
              {t(
                "This is my public notebook — finished research next to half-formed ideas and things I'm still figuring out.",
                "این دفترچه عمومی منه — پژوهش‌های تمام‌شده کنار ایده‌های نیمه‌کاره و چیزهایی که هنوز دارم روشون کار می‌کنم."
              )}
            </p>
          </Reveal>
          <Reveal delay={0.12}>
            <div style={{ display: "flex", flexDirection: "column", gap: ".6rem" }}>
              {[[t("Based in", "مستقر در"), "Bonn, Germany"], [t("Affiliation", "وابستگی"), "UNU-EHS"], [t("Tools", "ابزار"), "GEE · Python · QGIS"], [t("Languages", "زبان"), t("English · Persian", "انگلیسی · فارسی")]].map(([label, value]) => (
                <div key={label} style={{
                  background: T.bg2, backdropFilter: "blur(6px)",
                  border: `1px solid ${T.line}`, borderRadius: 8,
                  padding: ".9rem 1.2rem", transition: "all .3s",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = T.accentBorder; e.currentTarget.style.background = T.bg3; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = T.line; e.currentTarget.style.background = T.bg2; }}
                >
                  <div style={{ fontFamily: mono, fontSize: ".5rem", fontWeight: 600, color: T.accent, letterSpacing: ".14em", textTransform: "uppercase", marginBottom: ".15rem" }}>{label}</div>
                  <div style={{ fontFamily: sans, fontSize: ".85rem", fontWeight: 500 }}>{value}</div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" style={{ position: "relative", zIndex: 1, maxWidth: 1100, margin: "0 auto", padding: "0 3.5rem 5rem" }}>
        <Reveal>
          <div style={{ paddingTop: "2rem", marginBottom: "2.5rem" }}>
            <div style={{ fontFamily: mono, fontSize: ".52rem", color: T.faint, letterSpacing: ".2em", textTransform: "uppercase", marginBottom: ".5rem" }}>{t("Section III", "بخش سوم")}</div>
            <h2 style={{ fontFamily: serif, fontSize: "clamp(2rem,4vw,3rem)", fontWeight: 300, fontStyle: "italic", marginBottom: ".5rem" }}>{t("Contact", "تماس")}</h2>
            <div style={{ width: 56, height: 2, background: T.accent, borderRadius: 1 }} />
          </div>
        </Reveal>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "1rem" }}>
          {[["✉️", "Email", "your.email@unu.edu", "mailto:your.email@unu.edu"], ["📄", "Scholar", t("Publications", "انتشارات"), "#"], ["🔗", "LinkedIn", t("Connect", "ارتباط"), "#"]].map(([icon, title, desc, href], i) => (
            <Reveal key={title} delay={i * 0.06}>
              <a href={href} style={{
                display: "block", textDecoration: "none", color: "inherit",
                background: T.bg2, backdropFilter: "blur(6px)",
                border: `1px solid ${T.line}`, borderRadius: 10,
                padding: "2rem 1.5rem", textAlign: "center",
                transition: "all .4s cubic-bezier(.23,1,.32,1)",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = T.accentBorder; e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = `0 10px 30px ${T.shadow}`; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = T.line; e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "none"; }}
              >
                <span style={{ fontSize: "1.5rem", display: "block", marginBottom: ".6rem" }}>{icon}</span>
                <h4 style={{ fontFamily: sans, fontSize: ".85rem", fontWeight: 600, marginBottom: ".2rem" }}>{title}</h4>
                <p style={{ fontFamily: mono, color: T.faint, fontSize: ".68rem" }}>{desc}</p>
              </a>
            </Reveal>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{
        position: "relative", zIndex: 1, borderTop: `1px solid ${T.line}`,
        padding: "2.5rem 3.5rem", display: "flex", justifyContent: "space-between", alignItems: "center",
        transition: "border-color .5s",
      }}>
        <p style={{ fontFamily: mono, color: T.faint, fontSize: ".58rem", letterSpacing: ".08em" }}>© 2026 Risa</p>
        <p style={{ fontFamily: serif, color: T.faint, fontSize: ".7rem", fontStyle: "italic" }}>{t("Mapping, one layer at a time", "نقشه‌برداری، لایه به لایه")}</p>
      </footer>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,400;1,9..144,300;1,9..144,400&family=Libre+Franklin:wght@300;400;500;600;700&family=JetBrains+Mono:wght@300;400;500;600&family=Vazirmatn:wght@300;400;500;600;700;800&display=swap');
        @keyframes su{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:translateY(0)}}
        @keyframes fi{from{opacity:0}to{opacity:1}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:.25}}
        html{scroll-behavior:smooth}
        ::-webkit-scrollbar{width:4px}
        ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:${T.line};border-radius:2px}
        ::selection{background:${T.accentFaint};color:${T.ink}}
        @media(max-width:768px){
          section{padding:0 1.5rem !important}
          nav{padding:.8rem 1.2rem !important}
          div[style*="repeat(3"]{grid-template-columns:1fr !important}
          div[style*="1.3fr"]{grid-template-columns:1fr !important}
          div[style*="marginLeft"][style*="3.5rem"]{margin-left:0 !important;margin-right:0 !important;max-width:100% !important}
          div[style*="position: absolute"][style*="right"]:has(>div){display:none !important}
          div[style*="position: absolute"][style*="left"]:has(>div){display:none !important}
          div[style*="rotate(90deg)"]{display:none !important}
          div[style*="rotate(-90deg)"]{display:none !important}
        }
      `}</style>
    </div>
  );
}
