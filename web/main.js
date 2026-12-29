import { obstacles, move } from "./movement.mjs";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
const $ = (id) => document.getElementById(id),
  copy = (o) => JSON.parse(JSON.stringify(o)),
  uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36),
  clamp = (v, a, b) => Math.max(a, Math.min(v, b)),
  mm = (v) => Math.round(v * 1000),
  fmt = (v) => v.toFixed(2),
  esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
import oak from "./oak_veneer_01.jpg";
import marble from "./white_marble.jpg";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const photos = {};
for (let [name, url] of Object.entries({ wood: oak, marble })) {
  let img = new Image();
  img.onload = () => {
    photos[name] = img;
    if (ready) {
      for (let [key, t] of textureCache)
        if (key.startsWith(name)) {
          paintPhoto(t.image, name, key.slice(name.length));
          t.needsUpdate = true;
        }
      rebuildScene();
      if (tab === "materials") renderCatalog();
    }
  };
  img.src = url;
}
function paintPhoto(canvas, type, color) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true }),
    n = (canvas.width = canvas.height = 768);
  ctx.drawImage(photos[type], 0, 0, n, n);
  let data = ctx.getImageData(0, 0, n, n),
    a = data.data,
    avg = 0;
  for (let i = 0; i < a.length; i += 4) avg += a[i + 1] / (n * n);
  let rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  for (let i = 0; i < a.length; i += 4) {
    let diff = (a[i + 1] - avg) * (type === "wood" ? 1.45 : 1.25);
    for (let j = 0; j < 3; j++)
      a[i + j] = rgb[j] + (type === "marble" && rgb[0] < 125 ? -diff : diff);
  }
  ctx.putImageData(data, 0, 0);
  if (type === "wood") {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = "#32281740";
      ctx.fillRect(i * 96, 0, 1, n);
      ctx.fillRect(i * 96, (i * 317) % 768, 96, 1);
    }
  }
}
const extra = [
  ["Nieve", "#fafaf9"],
  ["Lino", "#d6c6ab"],
  ["Miel", "#c89458"],
  ["Humo", "#898885"],
  ["Arcilla", "#be826c"],
  ["Musgo", "#526451"],
  ["Petróleo", "#275251"],
  ["Índigo", "#29354c"],
  ["Burdeos", "#773949"],
  ["Grafito", "#333438"],
  ["Latón", "#b69458"],
  ["Carbón", "#202023"],
];
const textures = {
  plain: "Liso",
  wood: "Madera",
  marble: "Mármol",
  tile: "Azulejo 30 × 30",
  metro: "Metro 30 × 10",
  stone: "Piedra",
};
function finishSheet(key, person = false) {
  let r = current.room,
    o = person ? current.items.find((i) => i.id === selected) : null;
  let title = o
    ? nameOf(o)
    : {
        floor: "Suelo",
        wall: "Paredes",
        counter: "Encimera",
        cabinet: "Frentes",
      }[key];
  let color = o?.color || r[key],
    type = o?.finish || r[key + "Type"] || "plain";
  if (!textures[type]) type = "stone";
  showSheet(
    title,
    '<div id="preview"></div><div class="chip-row" id="types"></div><div id="palette"></div><div class="fields">' +
      field("Color personalizado", "custom", color, "color") +
      field("Código HEX", "hex", color, "text") +
      '</div><div class="form-actions"><button class="outline" id="cancel">Cancelar</button><button class="primary" id="done">Aplicar</button></div>',
  );
  function refresh() {
    $("custom").value = $("hex").value = color;
    $("preview").style.background =
      type === "plain"
        ? color
        : "url(" +
          makeTexture(type, color).image.toDataURL("image/jpeg", 0.85) +
          ") center / 230px";
    for (let b of $("types").children)
      b.classList.toggle("active", b.dataset.t === type);
    $("palette").replaceChildren(
      swatches(key, color, (_, c) => {
        color = c;
        refresh();
      }),
    );
  }
  for (let [t, label] of Object.entries(textures)) {
    let b = document.createElement("button");
    b.textContent = label;
    b.dataset.t = t;
    b.onclick = () => {
      type = t;
      refresh();
    };
    $("types").append(b);
  }
  $("custom").onchange = (e) => {
    color = e.target.value;
    refresh();
  };
  $("hex").onchange = (e) => {
    if (/^#[a-f0-9]{6}$/i.test(e.target.value)) {
      color = e.target.value;
      refresh();
    }
  };
  $("cancel").onclick = closeSheet;
  $("done").onclick = () => {
    if (!/^#[a-f0-9]{6}$/i.test($("hex").value))
      return toast("Introduce un color como #aabbcc");
    history();
    if (o) {
      o.color = color;
      o.finish = type;
    } else {
      r[key] = color;
      r[key + "Type"] = type;
    }
    closeSheet();
    changed();
    renderCatalog();
  };
  refresh();
}
const frontTypes = [
  "base",
  "drawers",
  "corner",
  "sink",
  "upper",
  "tall",
  "island",
  "combo",
  "ovenTall",
  "cooktop",
  "fridgeColumn",
  "fridgeTop",
];
const frontNames = ["Liso", "Enmarcado", "Alistonado"];
function frontStyle(o) {
  return (
    o.style ??
    (frontTypes.includes(o.type) ? current.room.frontStyle : undefined) ??
    (["door", "fridge", "drawers", "cooktop"].includes(o.type) ? 0 : 1)
  );
}
function frontSheet() {
  showSheet(
    "Diseño de todos los frentes",
    `<p>Aplica el mismo diseño a las puertas de los muebles y los cajones de esta cocina, incluidos los que añadas después. Se conservan los colores, las vitrinas y las puertas de la estancia.</p>
    <div class="front-options">${frontNames.map((name, i) => `<button data-front="${i}"><i></i>${name}</button>`).join("")}</div>
    <div class="form-actions"><button class="outline" id="cancelFront">Cancelar</button><button class="primary" id="allFronts">Aplicar a todos</button></div>`,
  );
  let choice = current.room.frontStyle ?? 1;
  const options = [...document.querySelectorAll("[data-front]")];
  const mark = () =>
    options.forEach((b, i) =>
      b.setAttribute("aria-pressed", String(i === choice)),
    );
  options.forEach(
    (b, i) =>
      (b.onclick = () => {
        choice = i;
        mark();
      }),
  );
  mark();
  $("cancelFront").onclick = closeSheet;
  $("allFronts").onclick = () => {
    history();
    current.room.frontStyle = choice;
    for (const o of current.items)
      if (frontTypes.includes(o.type)) o.style = choice;
    closeSheet();
    changed();
    toast("Frentes actualizados · " + frontNames[choice]);
  };
}
function surfaces(c) {
  const fronts = document.createElement("button");
  fronts.className = "catalog-card";
  fronts.innerHTML =
    '<div class="thumb front-icon"><i></i></div><strong>Diseño de frentes</strong><small>Todos los muebles</small>';
  fronts.onclick = frontSheet;
  c.append(fronts);
  for (let [key, label] of [
    ...(selected ? [["object", "Selección"]] : []),
    ["cabinet", "Muebles"],
    ["counter", "Encimera"],
    ["floor", "Suelo"],
    ["wall", "Paredes"],
  ]) {
    let b = document.createElement("button"),
      o =
        key === "object" ? current.items.find((i) => i.id === selected) : null,
      k = o ? "cabinet" : key,
      r = current.room,
      t = o?.finish || r[k + "Type"],
      color = o?.color || r[k];
    b.className = "catalog-card";
    b.innerHTML =
      '<div class="thumb"></div><strong>' +
      label +
      "</strong><small>" +
      (textures[t] || "Elegir acabado") +
      "</small>";
    b.firstChild.style.background =
      !t || t === "plain"
        ? color
        : "url(" +
          makeTexture(t, color).image.toDataURL("image/jpeg", 0.78) +
          ") center/cover";
    b.onclick = () => finishSheet(k, !!o);
    c.append(b);
  }
}
function uvSurface(mesh, side, scale, offset = 0) {
  let p = mesh.geometry.attributes.position,
    uv = mesh.geometry.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) + mesh.position.x,
      y = p.getY(i) + mesh.position.y,
      z = p.getZ(i) + mesh.position.z;
    uv.setXY(
      i,
      (side === "side" ? z : x) / scale,
      (side === "floor" ? z : y) / scale,
    );
  }
}
function relief(g, w, h, d, x, y, z, m, r = 0.006) {
  let a = new THREE.Mesh(
    new RoundedBoxGeometry(w, h, d, 1, Math.min(w / 3, h / 3, d / 3, r)),
    m,
  );
  a.position.set(x, y, z);
  a.castShadow = a.receiveShadow = true;
  g.add(a);
  return a;
}
const swingTypes = [
  "base",
  "corner",
  "sink",
  "island",
  "upper",
  "fridgeColumn",
  "fridgeTop",
  "glass",
  "tall",
  "ovenTall",
  "combo",
  "fridge",
  "door",
  "window",
];
function settings(o) {
  let el = document.createElement("div"),
    isWall = defs[o.type].wall;
  if (!swingTypes.includes(o.type)) return;
  let variants =
    o.type === "glass"
      ? [
          "Cuadrícula 2 × 2",
          "Cuadrícula 2 × 3",
          "Cuadrícula 3 × 3",
          "Cuadrícula 3 × 4",
          "Cristal liso",
        ]
      : o.type === "fridge"
        ? ["Acero", "Color personalizado"]
        : o.type === "window"
          ? ["Una hoja", "Dos hojas", "Cuarterones", "Fija"]
          : o.type === "door"
            ? ["Lisa", "Dos paneles", "Acristalada", "Francesa"]
            : ["Liso", "Enmarcado", "Alistonado"];
  el.innerHTML =
    '<div class="fields"><div class="field"><label>Diseño</label><select id="styleSel">' +
    variants
      .map((v, i) => '<option value="' + i + '">' + v + "</option>")
      .join("") +
    '</select></div><div class="field"><label>Bisagras</label><select id="hinge"><option value="0">Izquierda</option><option value="1">Derecha</option></select></div></div><div class="chip-row"><button id="flip">Invertir apertura</button>' +
    (isWall ? '<button id="trim">Moldura exterior</button>' : "") +
    (o.type === "door" ? '<button id="out">Hacia fuera</button>' : "") +
    '</div><div class="field"><label id="degrees"></label><input type="range" min="0" max="105" step="5" id="opening"></div>';
  $("sheetBody").prepend(el);
  $("styleSel").value = frontStyle(o);
  if (o.type === "fridge") $("styleSel").parentElement.hidden = true;
  $("hinge").value = +!!o.right;
  $("opening").value = o.angle || 0;
  for (let [id, val] of [
    ["trim", o.trim !== false],
    ["out", o.out],
  ])
    if ($(id)) {
      $(id).classList.toggle("active", !!val);
      $(id).onclick = () => $(id).classList.toggle("active");
    }
  $("flip").onclick = () => {
    $("hinge").value = 1 - Number($("hinge").value);
  };
  function update() {
    let fixed = o.type === "window" && $("styleSel").value === "3";
    for (let id of ["hinge", "flip", "opening"]) $(id).disabled = fixed;
    $("degrees").textContent = fixed
      ? "Ventana fija"
      : "Apertura · " + $("opening").value + "°";
  }
  $("opening").oninput = $("styleSel").onchange = update;
  update();
}
function readSettings(o) {
  if (!$("styleSel")) return {};
  return {
    style: +$("styleSel").value,
    right: $("hinge").value === "1",
    angle: $("opening").disabled ? 0 : +$("opening").value,
    trim: !!$("trim")?.classList.contains("active"),
    out: !!$("out")?.classList.contains("active"),
  };
}

const CATALOG = [
  {
    id: "base",
    name: "Mueble bajo",
    cat: "cabinets",
    w: 0.6,
    d: 0.6,
    h: 0.9,
    y: 0,
    kind: "base",
  },
  {
    id: "drawers",
    name: "Cajonera",
    cat: "cabinets",
    w: 0.6,
    d: 0.6,
    h: 0.9,
    y: 0,
    kind: "drawers",
  },
  {
    id: "corner",
    name: "Mueble rincón",
    cat: "cabinets",
    w: 0.9,
    d: 0.9,
    h: 0.9,
    y: 0,
    kind: "base",
  },
  {
    id: "sink",
    name: "Módulo fregadero",
    cat: "cabinets",
    w: 0.8,
    d: 0.6,
    h: 0.9,
    y: 0,
    kind: "sink",
  },
  {
    id: "upper",
    name: "Armario alto",
    cat: "cabinets",
    w: 0.8,
    d: 0.34,
    h: 0.7,
    y: 1.45,
    kind: "upper",
  },
  {
    id: "glass",
    name: "Vitrina alta",
    cat: "cabinets",
    w: 0.65,
    d: 0.34,
    h: 0.7,
    y: 1.45,
    kind: "glass",
  },
  {
    id: "tall",
    name: "Columna despensa",
    cat: "cabinets",
    w: 0.6,
    d: 0.6,
    h: 2.2,
    y: 0,
    kind: "tall",
  },
  {
    id: "fridgeColumn",
    name: "Columna de nevera",
    cat: "cabinets",
    w: 0.74,
    d: 0.7,
    h: 2.45,
    y: 0,
    kind: "fridgeColumn",
  },
  {
    id: "fridgeSide",
    name: "Costado de nevera",
    cat: "cabinets",
    w: 0.018,
    d: 0.68,
    h: 2.45,
    y: 0,
    kind: "fridgeSide",
  },
  {
    id: "fridgeTop",
    name: "Alto de nevera",
    cat: "cabinets",
    w: 0.7,
    d: 0.68,
    h: 0.38,
    y: 2.07,
    kind: "upper",
  },
  {
    id: "shelf",
    name: "Estantería",
    cat: "cabinets",
    w: 0.8,
    d: 0.3,
    h: 0.06,
    y: 1.55,
    kind: "shelf",
  },
  {
    id: "island",
    name: "Isla central",
    cat: "cabinets",
    w: 1.6,
    d: 0.8,
    h: 0.9,
    y: 0,
    kind: "island",
  },
  {
    id: "cooktop",
    name: "Módulo placa y horno",
    cat: "appliances",
    w: 0.6,
    d: 0.6,
    h: 0.9,
    y: 0,
    kind: "cooktop",
  },
  {
    id: "fridge",
    name: "Frigorífico",
    cat: "appliances",
    w: 0.7,
    d: 0.68,
    h: 2.05,
    y: 0,
    kind: "fridge",
  },
  {
    id: "dishwasher",
    name: "Lavavajillas",
    cat: "appliances",
    w: 0.6,
    d: 0.6,
    h: 0.9,
    y: 0,
    kind: "dishwasher",
  },
  {
    id: "combo",
    name: "Columna horno y microondas",
    cat: "appliances",
    w: 0.6,
    d: 0.6,
    h: 2.2,
    y: 0,
    kind: "combo",
  },
  {
    id: "washer",
    name: "Lavadora",
    cat: "appliances",
    w: 0.6,
    d: 0.6,
    h: 0.9,
    y: 0,
    kind: "washer",
  },
  {
    id: "ovenTall",
    name: "Columna horno",
    cat: "appliances",
    w: 0.6,
    d: 0.6,
    h: 2.2,
    y: 0,
    kind: "ovenTall",
  },
  {
    id: "hood",
    name: "Campana",
    cat: "appliances",
    w: 0.75,
    d: 0.48,
    h: 0.45,
    y: 1.55,
    kind: "hood",
  },
  {
    id: "microwave",
    name: "Microondas",
    cat: "appliances",
    w: 0.5,
    d: 0.42,
    h: 0.32,
    y: 0.9,
    kind: "microwave",
  },
  {
    id: "table",
    name: "Mesa de comedor",
    cat: "decor",
    w: 1.2,
    d: 0.75,
    h: 0.75,
    y: 0,
    kind: "table",
  },
  {
    id: "chair",
    name: "Silla",
    cat: "decor",
    w: 0.45,
    d: 0.48,
    h: 0.86,
    y: 0,
    kind: "chair",
  },
  {
    id: "stool",
    name: "Taburete",
    cat: "decor",
    w: 0.39,
    d: 0.39,
    h: 0.66,
    y: 0,
    kind: "stool",
  },
  {
    id: "plant",
    name: "Planta",
    cat: "decor",
    w: 0.32,
    d: 0.32,
    h: 0.65,
    y: 0,
    kind: "plant",
  },
  {
    id: "window",
    name: "Ventana",
    cat: "decor",
    w: 1.2,
    d: 0.12,
    h: 0.95,
    y: 1.15,
    kind: "window",
    wall: true,
  },
  {
    id: "door",
    name: "Puerta",
    cat: "decor",
    w: 0.85,
    d: 0.12,
    h: 2.1,
    y: 0,
    kind: "door",
    wall: true,
  },
  {
    id: "pendant",
    name: "Lámpara colgante",
    cat: "decor",
    w: 0.32,
    d: 0.32,
    h: 0.48,
    y: 2.0,
    kind: "pendant",
  },
];
const defs = Object.fromEntries(CATALOG.map((d) => [d.id, d]));
const FINISHES = {
  cabinet: [
    ["Salvia", "#849784"],
    ["Marfil", "#e5e2d7"],
    ["Roble", "#b89464"],
    ["Antracita", "#414a45"],
    ["Azul noche", "#405768"],
    ["Terracota", "#b27861"],
    ["Blanco", "#f3f1ea"],
    ["Nogal", "#715238"],
  ],
  counter: [
    ["Cuarzo", "#e5ded2"],
    ["Mármol", "#f0efea"],
    ["Granito", "#343b3c"],
    ["Roble", "#af8d62"],
    ["Hormigón", "#90958f"],
    ["Negro", "#262e2f"],
  ],
  floor: [
    ["Roble claro", "#c8ae8a"],
    ["Gres claro", "#d7d4cb"],
    ["Nogal", "#8f7456"],
    ["Pizarra", "#6a736e"],
    ["Terrazo", "#e3dfd6"],
    ["Arena", "#bdaa92"],
  ],
  wall: [
    ["Blanco roto", "#edece5"],
    ["Verde gris", "#bdc8bc"],
    ["Beige", "#e0d4c3"],
    ["Gris", "#c4c7c5"],
    ["Azul suave", "#cedce0"],
    ["Blanco", "#f9f9f5"],
  ],
};
for (let list of Object.values(FINISHES)) list.push(...extra);
const defaultRoom = () => ({
  w: 4.8,
  d: 3.8,
  h: 2.65,
  cabinet: "#849784",
  counter: "#e5ded2",
  floor: "#c8ae8a",
  wall: "#e4e6df",
  wallType: "metro",
  counterType: "quartz",
  floorType: "wood",
  handle: "bar",
  grid: 0.05,
});
function item(type, x, z, rot = 0, over = {}) {
  const d = defs[type];
  return {
    id: uid(),
    type,
    x,
    z,
    rot,
    w: d.w,
    d: d.d,
    h: d.h,
    y: d.y,
    color: null,
    ...over,
  };
}
function projectTemplate(
  name = "Cocina nórdica",
  layout = "l",
  w = 4.8,
  d = 3.8,
  h = 2.65,
) {
  let r = { ...defaultRoom(), w, d, h },
    p = { id: uid(), name, room: r, items: [], updated: Date.now() };
  if (layout === "empty") return p;
  const add = (...a) => p.items.push(item(...a));
  let back = -d / 2 + 0.3;
  let left = -w / 2 + 0.3;
  if (w < 3.65 || d < 2.6) {
    layout = "line";
  }
  let x = -w / 2 + 0.3;
  add("drawers", x, back);
  x += 0.7;
  add("sink", x, back, 0, { w: 0.8 });
  x += 0.7;
  add("dishwasher", x, back);
  x += 0.6;
  add("cooktop", x, back);
  x += 0.6;
  add("drawers", x, back);
  if (x + 0.97 < w / 2) {
    x += 0.65;
    add("fridge", x, -d / 2 + 0.34);
  }
  let start = -w / 2 + 0.3;
  if (w > 3.2) {
    add("upper", start, -d / 2 + 0.17, 0, { w: 0.6 });
    add("window", start + 0.75, -d / 2 + 0.055, 0, {
      w: 0.9,
      h: 0.92,
      y: 1.2,
      wall: "back",
    });
    add("hood", start + 2.0, -d / 2 + 0.24, 0, { w: 0.6, y: 1.58 });
    add("upper", start + 2.58, -d / 2 + 0.17, 0, { w: 0.56 });
  }
  if ((layout === "l" || layout === "u" || layout === "island") && d >= 2.6) {
    add("base", left, -d / 2 + 0.94, 90, { w: 0.66 });
    add("drawers", left, -d / 2 + 1.58, 90, { w: 0.6 });
    if (d >= 3.1) {
      add("tall", left, -d / 2 + 2.18, 90);
      add("upper", -w / 2 + 0.17, -d / 2 + 1.27, 90, { w: 1.2 });
    }
  }
  if (layout === "u" && d >= 3.4 && w >= 4) {
    add("drawers", w / 2 - 0.3, -d / 2 + 1.2, 270);
    add("base", w / 2 - 0.3, -d / 2 + 1.8, 270);
  }
  if (layout === "island" && w >= 4.3 && d >= 3.8) {
    add("island", 0.55, 0.65, 0, { w: 1.5, d: 0.75 });
    add("stool", 0.15, 1.3);
    add("stool", 0.94, 1.3);
    add("pendant", 0.55, 0.65, 0, { y: h - 0.55 });
  } else if (w >= 4.6 && d >= 3.6) {
    add("table", 0.75, 0.95, 0, { w: 1.05, d: 0.65 });
    add("stool", 0.25, 1.54);
    add("stool", 1.25, 1.54);
  }
  return p;
}
const LOCAL_STORE = "cocina-studio-v1";
const drive = window.DriveProjects;
const account = drive?.account() || "";
const STORE = account ? LOCAL_STORE + "@" + account : LOCAL_STORE;
const SAVE_INTERVAL = 30000;
let cloudState = "",
  inFlight = null,
  pickerBusy = false,
  retryBlocked = false,
  automaticAttempt = false,
  failedAttempt = false;
function pickDrive(create) {
  if (inFlight || pickerBusy) return toast("Espera a que termine el guardado");
  pickerBusy = true;
  drive.pick(create);
}
function statusDrive(msg) {
  cloudState = msg;
  if ($("driveStatus")) $("driveStatus").textContent = msg;
  $("saveStatus").textContent = msg;
}
function archive() {
  return JSON.stringify({
    format: "CocinaStudioDrive",
    version: 1,
    account,
    projects: db.projects,
  });
}
function sendDrive(connect = false, automatic = false) {
  if (inFlight || pickerBusy) return;
  if (!account || (!connect && !drive.linked())) return;
  if (
    db.projects.length > 500 ||
    db.projects.some((p) => p.items.length > 300)
  ) {
    statusDrive(
      "Solo local · límite de 500 proyectos y 300 módulos por diseño",
    );
    return;
  }
  retryBlocked = false;
  automaticAttempt = automatic;
  inFlight = archive();
  statusDrive("Guardando en Drive…");
  drive.save(account, inFlight, connect);
}
function profileSheet() {
  showSheet(
    "Cuenta de Google",
    account
      ? `<p><strong>${esc(account)}</strong></p><p id="driveStatus"></p>
    <p>El primer proyecto inicia la vinculación. Elige la misma cuenta en Drive y una carpeta privada. La app guarda todos tus proyectos en un archivo y envía los cambios cada 30 segundos.</p>
    <button class="menu-row" id="linkNew"><span>Crear archivo en Drive<small>Activa el guardado automático en el archivo nuevo</small></span></button>
    <button class="menu-row" id="linkOpen"><span>Abrir de Drive<small>Combina los proyectos y enlaza el archivo elegido</small></span></button>
    <button class="menu-row" id="syncNow"><span>Guardar ahora en Drive</span></button>
    <button class="menu-row" id="copyLocal"><span>Copiar diseños del dispositivo<small>Incluye los proyectos del modo sin cuenta</small></span></button>
    <button class="menu-row" id="logoutGoogle">Cerrar sesión en Cocina Studio</button>`
      : `<p>Elige tu cuenta de Google en Android para tener un espacio propio. Al crear tu primer proyecto se abrirá el selector de Drive. Si ya tienes un archivo en otro móvil, usa Abrir de Drive. Los diseños locales se conservan por separado.</p><button class="primary" id="loginGoogle">Continuar con Google</button>`,
  );
  if (!account) {
    $("loginGoogle").onclick = () => {
      save();
      sessionStorage.setItem("openDrive", "1");
      drive.choose();
    };
    return;
  }
  $("driveStatus").textContent =
    cloudState ||
    (drive.linked()
      ? "Archivo de Drive vinculado"
      : "Solo en este dispositivo · Drive sin vincular");
  $("linkNew").onclick = () => pickDrive(true);
  $("linkOpen").onclick = () => pickDrive(false);
  $("syncNow").hidden = !drive.linked();
  $("syncNow").onclick = () => {
    save();
    sendDrive();
  };
  $("copyLocal").onclick = () => {
    try {
      const data = JSON.parse(localStorage.getItem(LOCAL_STORE));
      if (!data?.projects?.length)
        return toast("No hay proyectos locales para copiar");
      const added = mergeProjects(data.projects);
      save();
      projectsSheet();
      toast(added + " proyectos copiados");
    } catch {
      toast("No se pudieron copiar los proyectos");
    }
  };
  $("logoutGoogle").onclick = () => {
    if (inFlight || pickerBusy)
      return toast("Espera a que termine el guardado");
    if (db.drivePending && drive.linked() && !retryBlocked && !failedAttempt) {
      sendDrive();
      return toast("Guardando cambios. Vuelve a pulsar al terminar.");
    }
    save(false);
    drive.logout();
  };
}
function mergeProjects(list) {
  if (!Array.isArray(list) || list.length > 500) throw Error();
  const incoming = list.map((p) => {
    const clean = decodeProject({
      format: "CocinaStudio",
      version: 1,
      project: p,
    });
    if (typeof p.id !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(p.id))
      throw Error();
    clean.id = p.id;
    clean.updated = Number.isFinite(p.updated) ? p.updated : Date.now();
    return clean;
  });
  const result = [...db.projects];
  let added = 0;
  for (const p of incoming) {
    const same = result.find((o) => o.id === p.id);
    if (same) {
      if (same.updated === p.updated) continue;
      if (
        result.some(
          (o) => o.id.startsWith(p.id + "-") && o.updated === p.updated,
        )
      )
        continue;
      p.id = p.id + "-" + uid();
      p.name = (p.name + " (copia)").slice(0, 70);
    }
    result.push(p);
    added++;
  }
  const next = { ...db, projects: result };
  if (
    result.length > 500 ||
    new TextEncoder().encode(JSON.stringify(next)).length > 3900000
  )
    throw Error();
  localStorage.setItem(STORE, JSON.stringify(next));
  db.projects = result;
  return added;
}
window.driveEvent = (event, value) => {
  pickerBusy = false;
  if (event === "cancelled") {
    statusDrive(
      drive.linked()
        ? "Archivo anterior vinculado"
        : "Solo en este dispositivo",
    );
    return;
  }
  if (event === "error" || event === "conflict") {
    const failed = !!inFlight;
    inFlight = null;
    if (failed) {
      failedAttempt = true;
      retryBlocked = event === "conflict";
      db.drivePending = true;
      save(false);
      statusDrive(
        retryBlocked
          ? "Drive ha cambiado · Abre el archivo para combinar"
          : "Copia local · Reintento en 30 s",
      );
    }
    if (!failed || retryBlocked || !automaticAttempt) toast(value);
    return;
  }
  if (event === "saved") {
    failedAttempt = false;
    db.drivePending = inFlight !== archive();
    inFlight = null;
    save(false);
    statusDrive(
      db.drivePending
        ? "Guardado localmente · Drive pendiente"
        : "Guardado en Drive",
    );
    if ($("syncNow")) $("syncNow").hidden = false;
    return;
  }
  if (event === "opened") {
    try {
      const data = JSON.parse(value);
      if (data.format !== "CocinaStudioDrive" || data.version !== 1)
        throw Error();
      if (data.account !== account)
        return toast("Ese archivo pertenece a otra cuenta de Google");
      const n = mergeProjects(data.projects);
      lastProjects = JSON.stringify(db.projects);
      projectsSheet();
      toast(n + " proyectos recuperados");
    } catch {
      return toast("No se pudo combinar la biblioteca de Drive");
    }
  }
  if (event === "opened" || event === "created") {
    db.drivePending = true;
    save(false);
    sendDrive(true);
  }
};

let db;
try {
  db = JSON.parse(localStorage.getItem(STORE));
} catch (e) {}
if (!db || !db.projects?.length) {
  let p = account ? projectTemplate("Mi cocina", "empty") : projectTemplate();
  db = { projects: [p], active: p.id, mode: "basic", quality: "high" };
}
let current = db.projects.find((p) => p.id === db.active) || db.projects[0],
  mode = db.mode || "basic",
  quality = db.quality || "high";
let selected = null,
  tab = "cabinets",
  view = "3d",
  undoStack = [],
  redoStack = [],
  saveTimer = 0,
  toastTimer = 0;
let lastProjects = JSON.stringify(db.projects);
let lastActive = JSON.stringify(current);
function save(sync = true) {
  try {
    const edited = JSON.stringify(db.projects) !== lastProjects;
    if (edited && JSON.stringify(current) !== lastActive)
      current.updated = Date.now();
    lastActive = JSON.stringify(current);
    db.active = current.id;
    db.mode = mode;
    db.quality = quality;
    if (sync && edited && account) db.drivePending = true;
    localStorage.setItem(STORE, JSON.stringify(db));
    lastProjects = JSON.stringify(db.projects);
    if (
      db.drivePending &&
      account &&
      !inFlight &&
      !retryBlocked &&
      !failedAttempt
    ) {
      statusDrive(
        drive.linked()
          ? "Guardado localmente · Drive pendiente"
          : "Guardado localmente",
      );
    } else $("saveStatus").textContent = cloudState || "Guardado localmente";
  } catch (e) {
    $("saveStatus").textContent = "No se pudo guardar";
    toast("No queda espacio de almacenamiento");
  }
}
function flushProjects() {
  clearTimeout(saveTimer);
  save();
  if (account && db.drivePending && !retryBlocked && drive.linked())
    sendDrive(false, true);
}
function queueSave() {
  $("saveStatus").textContent = "Guardando…";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 180);
}
function toast(msg) {
  $("toast").textContent = msg;
  $("toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), 2500);
}
function history() {
  undoStack.push(copy({ room: current.room, items: current.items }));
  if (undoStack.length > 40) undoStack.shift();
  redoStack = [];
  updateUndo();
}
function updateUndo() {
  $("undo").disabled = !undoStack.length;
  $("redo").disabled = !redoStack.length;
}
function revert(which) {
  const src = which === "undo" ? undoStack : redoStack,
    dst = which === "undo" ? redoStack : undoStack;
  if (!src.length) return;
  dst.push(copy({ room: current.room, items: current.items }));
  Object.assign(current, src.pop());
  selected = null;
  changed();
  updateUndo();
}
function changed(rebuild = true) {
  if (rebuild) {
    if (textureCache.size > 26) {
      for (let t of textureCache.values()) t.dispose();
      for (let m of matCache.values()) m.dispose();
      textureCache.clear();
      matCache.clear();
    }
    rebuildScene();
    if (tab === "materials") renderCatalog();
  }
  updateUI();
  queueSave();
}
function rotation(o) {
  return ((o.rot % 360) + 360) % 360;
}
function footprint(o) {
  const t = (rotation(o) * Math.PI) / 180;
  return {
    w: Math.abs(o.w * Math.cos(t)) + Math.abs(o.d * Math.sin(t)),
    d: Math.abs(o.w * Math.sin(t)) + Math.abs(o.d * Math.cos(t)),
  };
}
let cutaway = false;
const shapes = {
  Rectángulo: [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ],
  L: [
    [0, 0],
    [1, 0],
    [1, 0.55],
    [0.55, 0.55],
    [0.55, 1],
    [0, 1],
  ],
  U: [
    [0, 0],
    [1, 0],
    [1, 1],
    [0.7, 1],
    [0.7, 0.45],
    [0.3, 0.45],
    [0.3, 1],
    [0, 1],
  ],
  Chaflán: [
    [0, 0],
    [1, 0],
    [1, 0.65],
    [0.7, 1],
    [0, 1],
  ],
};
function perimeter(r) {
  return (r.poly || shapes.Rectángulo).map(([x, z]) => [
    (x - 0.5) * r.w,
    (z - 0.5) * r.d,
  ]);
}
const pairs = (p) => p.map((a, i) => [a, p[(i + 1) % p.length]]);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const signed = (p) =>
  pairs(p).reduce((s, [[x, y], [u, v]]) => s + x * v - y * u, 0) / 2;
const area = (r) => Math.abs(signed(perimeter(r))),
  lengthOf = (r) =>
    pairs(perimeter(r)).reduce((s, [a, b]) => s + dist(a, b), 0);
function onLine(p, a, b) {
  return Math.abs(dist(p, a) + dist(p, b) - dist(a, b)) < 1e-8;
}
function inside(p, poly) {
  let v = false;
  for (let [a, b] of pairs(poly)) {
    if (onLine(p, a, b)) return true;
    if (
      a[1] > p[1] !== b[1] > p[1] &&
      p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]
    )
      v = !v;
  }
  return v;
}
function cross(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}
function intersects(a, b, c, d) {
  return (
    cross(a, b, c) * cross(a, b, d) < -1e-12 &&
    cross(c, d, a) * cross(c, d, b) < -1e-12
  );
}
function validShape(r) {
  let p = r.poly || shapes.Rectángulo,
    good = (a) =>
      Array.isArray(a) &&
      a.length === 2 &&
      a.every((v) => Number.isFinite(v) && v >= 0 && v <= 1);
  if (
    !Array.isArray(p) ||
    p.length < 3 ||
    p.length > 60 ||
    !p.every(good) ||
    area(r) < 0.25
  )
    return false;
  let list = pairs(p);
  if (
    list.some(
      ([a, b], i) =>
        dist(a, b) < 0.006 ||
        list.some(
          ([c, d], j) =>
            i !== j &&
            (intersects(a, b, c, d) || (a !== c && a !== d && onLine(a, c, d))),
        ),
    )
  )
    return false;
  let walls = r.parts || [];
  return (
    Array.isArray(walls) &&
    walls.length <= 60 &&
    walls.every(
      ({ a, b, t, h }) =>
        good(a) &&
        good(b) &&
        dist(a, b) > 0.005 &&
        t >= 0.04 &&
        t <= 0.5 &&
        h >= 0.1 &&
        h <= r.h &&
        inside(a, p) &&
        inside(b, p) &&
        inside([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], p) &&
        !list.some(([c, d]) => intersects(a, b, c, d)),
    )
  );
}
function segments(r) {
  let to = ([x, z]) => [(x - 0.5) * r.w, (z - 0.5) * r.d];
  return [
    ...pairs(perimeter(r)).map(([a, b], i) => ({
      a,
      b,
      t: 0.105,
      h: r.h,
      id: "e" + i,
    })),
    ...(r.parts || []).map(({ a, b, t, h }, i) => ({
      a: to(a),
      b: to(b),
      t,
      h,
      id: "p" + i,
      inner: true,
    })),
  ].map((e) => {
    let { a, b } = e,
      L = dist(a, b),
      dx = (b[0] - a[0]) / L,
      dz = (b[1] - a[1]) / L;
    return {
      ...e,
      L,
      dx,
      dz,
      rot: -Math.atan2(dz, dx),
      x: (a[0] + b[0]) / 2,
      z: (a[1] + b[1]) / 2,
    };
  });
}
function attach(o, reset = false) {
  let list = segments(current.room),
    e = !reset && list.find((e) => e.id === o.wall);
  if (!e) {
    let score = (e) =>
      Math.hypot(e.x - o.x, e.z - o.z) +
      (e.L < o.w || e.h < o.y + o.h ? 100 : 0);
    e = list.sort((a, b) => score(a) - score(b))[0];
    o.offset = (o.x - e.x) * e.dx + (o.z - e.z) * e.dz;
  }
  o.wall = e.id;
  let max = Math.max(0, (e.L - o.w) / 2),
    s = (o.offset = clamp(o.offset || 0, -max, max)),
    k = e.inner ? 0 : -e.t / 2;
  o.d = e.t;
  o.x = e.x + s * e.dx - k * e.dz;
  o.z = e.z + s * e.dz + k * e.dx;
  o.rot = (e.rot * 180) / Math.PI;
}
function customFits(o, r) {
  let es = segments(r);
  if (defs[o.type].wall) {
    let e = es.find((e) => e.id === o.wall);
    return !!e && o.w <= e.L + 0.001 && o.y + o.h <= e.h + 0.001;
  }
  let f = footprint(o),
    x = o.x,
    z = o.z,
    w = f.w / 2 - 0.001,
    d = f.d / 2 - 0.001,
    p = perimeter(r);
  if (
    ![
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].every(([i, j]) => inside([x + i * w, z + j * d], p))
  )
    return false;
  for (let e of es) {
    if (e.h <= o.y) continue;
    let dx = x - e.x,
      dz = z - e.z,
      a = Math.abs(e.dx),
      b = Math.abs(e.dz),
      t = e.inner ? e.t / 2 : 0;
    if (
      Math.abs(dx) < w + (a * e.L) / 2 + b * t &&
      Math.abs(dz) < d + (b * e.L) / 2 + a * t &&
      Math.abs(dx * e.dx + dz * e.dz) < e.L / 2 + w * a + d * b &&
      Math.abs(dx * e.dz - dz * e.dx) < t + w * b + d * a
    )
      return false;
  }
  return true;
}
function planGeometry(r, floor) {
  let sh = new THREE.Shape(
    perimeter(r).map(([x, z]) => new THREE.Vector2(x, -z)),
  );
  let geo = new THREE.ExtrudeGeometry(sh, {
    depth: 0.115,
    bevelEnabled: false,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -0.112, 0);
  let slab = new THREE.Mesh(geo, floor);
  slab.receiveShadow = true;
  uvSurface(
    slab,
    "floor",
    ["tile", "metro"].includes(r.floorType) ? 1.2 : 1.75,
  );
  roomGroup.add(slab);
  for (let e of segments(r)) {
    let g = new THREE.Group();
    g.position.set(e.x, 0, e.z);
    g.rotation.y = e.rot;
    g.userData = { wall: e.id, edge: e };
    roomWalls.push(g);
    roomGroup.add(g);
    let openings = current.items.filter(
      (o) => defs[o.type].wall && o.wall === e.id,
    );
    let xs = [-e.L / 2, e.L / 2],
      ys = [0, e.h];
    for (let o of openings) {
      xs.push(
        Math.max(-e.L / 2, o.offset - o.w / 2),
        Math.min(e.L / 2, o.offset + o.w / 2),
      );
      ys.push(Math.min(o.y, e.h), Math.min(o.y + o.h, e.h));
    }
    xs.sort((a, b) => a - b);
    ys.sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++)
      for (let j = 1; j < ys.length; j++) {
        let x = (xs[i] + xs[i - 1]) / 2,
          y = (ys[j] + ys[j - 1]) / 2,
          w = xs[i] - xs[i - 1],
          h = ys[j] - ys[j - 1];
        if (
          w < 0.001 ||
          h < 0.001 ||
          openings.some(
            (o) => Math.abs(x - o.offset) < o.w / 2 && y > o.y && y < o.y + o.h,
          )
        )
          continue;
        let m = box(
          g,
          w,
          h,
          e.t,
          x,
          y,
          e.inner ? 0 : -e.t / 2,
          material(r.wall, 0.52, 0, r.wallType),
          false,
        );
        uvSurface(m, "wall", ["tile", "metro"].includes(r.wallType) ? 1.2 : 2);
      }
  }
}
function wallEditor() {
  let r = copy(current.room),
    p = (r.poly = copy(r.poly || shapes.Rectángulo)),
    walls = (r.parts = r.parts || []),
    mode = "Editar",
    sel = 0,
    wi = -1,
    start = null,
    drag = null,
    undo = [];
  showSheet(
    "Muros y perímetro",
    '<div class="chip-row" id="presets"></div><div class="chip-row" id="drawTools"></div><div id="tip"></div><canvas id="draft"></canvas><div id="coords"></div><div class="form-actions"><button class="outline" id="backstep">Deshacer</button><button class="primary" id="accept">Aplicar plano</button></div>',
  );
  let c = $("draft"),
    ctx = c.getContext("2d"),
    W = (c.width = 900),
    H = (c.height = 650),
    S = Math.min(770 / r.w, 530 / r.d),
    X = r.w * S,
    Y = r.d * S;
  const loc = ([x, y]) => [450 + (x - 0.5) * X, 325 + (y - 0.5) * Y],
    xy = (e) => {
      let b = c.getBoundingClientRect();
      return [
        ((e.clientX - b.left) * W) / b.width,
        ((e.clientY - b.top) * H) / b.height,
      ];
    };
  function snapPoint(e) {
    return xy(e).map((v, i) => {
      let l = i ? r.d : r.w,
        n = ((v - (i ? 325 : 450)) / (i ? Y : X) + 0.5) * l;
      return clamp(Math.round(n * 20) / 20 / l, 0, 1);
    });
  }
  function remember() {
    undo.push(copy([p, walls]));
    if (undo.length > 60) undo.shift();
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#f4f7f4";
    ctx.fillRect(0, 0, W, H);
    function line(a, b, color, width) {
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.lineTo(...b);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    for (let i = 0; i <= r.w; i += 0.25)
      line(loc([i / r.w, 0]), loc([i / r.w, 1]), "#d5e0d9", 2);
    for (let i = 0; i <= r.d; i += 0.25)
      line(loc([0, i / r.d]), loc([1, i / r.d]), "#d5e0d9", 2);
    ctx.beginPath();
    p.forEach((a) => ctx.lineTo(...loc(a)));
    ctx.closePath();
    ctx.fillStyle = "#b9daca80";
    ctx.fill();
    ctx.strokeStyle = "#255a49";
    ctx.lineWidth = 8;
    ctx.stroke();
    function dot(a, active) {
      ctx.beginPath();
      ctx.arc(...loc(a), active ? 17 : 12, 0, 7);
      ctx.fillStyle = active ? "#ce692e" : "white";
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    ctx.font = "bold 25px sans-serif";
    ctx.textAlign = "center";
    function label(a, b, txt) {
      let [x, y] = loc([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
      ctx.fillStyle = "#fff";
      ctx.fillRect(x - 42, y - 20, 84, 38);
      ctx.fillStyle = "#234d40";
      ctx.fillText(txt, x, y + 9);
    }
    pairs(p).forEach(([a, b], i) => {
      if (dist(loc(a), loc(b)) > 110) label(a, b, mm(dist(loc(a), loc(b)) / S));
      dot(a, i === sel && wi < 0);
    });
    walls.forEach(({ a, b, t }, i) => {
      line(
        loc(a),
        loc(b),
        i === wi ? "#c16b37" : "#526c67",
        Math.max(9, t * S),
      );
      dot(a, i === wi);
      dot(b, i === wi);
      label(a, b, "T" + (i + 1));
    });
    if (start) dot(start, true);
    $("tip").textContent =
      mode === "Dibujar"
        ? "Toca las esquinas en orden. El último punto se une al primero."
        : mode === "Tabique"
          ? start
            ? "Marca el final del tabique."
            : "Marca los dos extremos del tabique."
          : "Arrastra las esquinas o los extremos. Toca un lado para dividirlo.";
    $("backstep").disabled = !undo.length;
  }
  function controls() {
    r.poly = p;
    r.parts = walls;
    for (let b of $("drawTools").children)
      b.classList.toggle("active", b.textContent === mode);
    let wall = walls[wi],
      a = wall?.a || p[sel],
      b = wall?.b;
    const pair = (a, k) =>
      '<div class="fields">' +
      field("X" + k + " · mm", "x" + k, mm(a[0] * r.w)) +
      field("Y" + k + " · mm", "y" + k, mm(a[1] * r.d)) +
      "</div>";
    $("coords").innerHTML =
      '<div class="metrics">' +
      (wall ? "Tabique " + (wi + 1) : "Esquina " + (sel + 1)) +
      " · " +
      fmt(area(r)) +
      " m² · medidas en mm</div>" +
      (a ? pair(a, 1) : "") +
      (wall
        ? pair(b, 2) +
          '<div class="fields">' +
          field("Grosor · mm", "thick", mm(wall.t)) +
          field("Altura · mm", "high", mm(wall.h)) +
          "</div>"
        : "") +
      '<div class="chip-row" id="removals"></div>';
    function bind(id, obj, k, limit, min = 0) {
      $(id).onchange = () => {
        remember();
        obj[k] = clamp(Number($(id).value) / 1000, min, limit);
        if (Array.isArray(obj)) obj[k] /= limit;
        $(id).value = mm(obj[k] * (Array.isArray(obj) ? limit : 1));
        draw();
        document.querySelector(".metrics").textContent =
          fmt(area(r)) + " m² · medidas en mm";
      };
    }
    if (a) {
      bind("x1", a, 0, r.w);
      bind("y1", a, 1, r.d);
    }
    if (wall) {
      bind("x2", b, 0, r.w);
      bind("y2", b, 1, r.d);
      bind("thick", wall, "t", 0.5, 0.04);
      bind("high", wall, "h", r.h, 0.1);
    }
    if (wall || p.length > 3)
      button("removals", wall ? "Quitar tabique" : "Quitar esquina", () => {
        remember();
        wall ? walls.splice(wi, 1) : p.splice(sel, 1);
        wi = -1;
        sel = 0;
        controls();
      });
    walls.forEach((v, i) =>
      button("removals", "T" + (i + 1), () => {
        wi = i;
        mode = "Editar";
        start = null;
        controls();
      }),
    );
    draw();
  }
  function button(id, label, fn) {
    let b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    $(id).append(b);
  }
  for (let name in shapes)
    button("presets", name, () => {
      remember();
      p = copy(shapes[name]);
      mode = "Editar";
      start = null;
      wi = -1;
      sel = 0;
      controls();
    });
  for (let name of ["Editar", "Dibujar", "Tabique"])
    button("drawTools", name, () => {
      if (name === "Dibujar") {
        remember();
        p = [];
        sel = 0;
      }
      wi = -1;
      mode = name;
      start = null;
      controls();
    });
  c.onpointerdown = (e) => {
    let a = snapPoint(e),
      u = xy(e);
    c.setPointerCapture(e.pointerId);
    if (mode === "Dibujar") {
      if (p.length > 2 && dist(u, loc(p[0])) < 35) mode = "Editar";
      else {
        remember();
        p.push(a);
        sel = p.length - 1;
      }
      controls();
      return;
    }
    if (mode === "Tabique") {
      if (!start) {
        start = a;
        draw();
        return;
      }
      remember();
      walls.push({ a: start, b: a, t: 0.1, h: r.h });
      start = null;
      wi = walls.length - 1;
      mode = "Editar";
      controls();
      return;
    }
    let candidates = p.map((q, i) => ({ q, i, w: -1 }));
    walls.forEach((v, w) => candidates.push({ q: v.a, w }, { q: v.b, w }));
    let best = candidates.sort(
      (a, b) => dist(u, loc(a.q)) - dist(u, loc(b.q)),
    )[0];
    if (best && dist(u, loc(best.q)) < 42) {
      remember();
      drag = best.q;
      wi = best.w;
      sel = best.i || 0;
    } else {
      let i = pairs(p).findIndex(
        ([a, b]) =>
          dist(loc(a), u) + dist(loc(b), u) - dist(loc(a), loc(b)) < 9,
      );
      if (i >= 0) {
        remember();
        p.splice(i + 1, 0, a);
        sel = i + 1;
        wi = -1;
        drag = a;
      }
    }
    draw();
  };
  c.onpointermove = (e) => {
    if (drag) {
      let q = snapPoint(e);
      drag[0] = q[0];
      drag[1] = q[1];
      draw();
    }
  };
  c.onpointercancel = c.onpointerup = () => {
    drag = null;
    controls();
  };
  $("backstep").onclick = () => {
    if (!undo.length) return;
    [p, walls] = undo.pop();
    wi = -1;
    sel = 0;
    mode = "Editar";
    start = null;
    controls();
  };
  $("accept").onclick = () => {
    if (start) return toast("Completa el tabique");
    if (!validShape(r))
      return toast(
        "Revisa los cruces, las esquinas y los tabiques fuera del perímetro",
      );
    if (signed(p) < 0) p.reverse();
    history();
    current.room = r;
    for (let o of current.items)
      if (defs[o.type].wall)
        attach(o, !segments(r).some((e) => e.id === o.wall));
    selected = null;
    closeSheet();
    changed();
    setView("2d");
    toast("Plano guardado · revisa los avisos");
  };
  controls();
}
const models = {
  drawers: [
    ["Dos gavetas", 600, 600, 900, [50, 50]],
    ["Tres iguales", 450, 600, 900, [1, 1, 1]],
    ["Cubiertos y dos gavetas", 800, 600, 900, [42, 40, 18]],
    ["Cuatro cajones", 600, 600, 900, [34, 26, 20, 20]],
    ["Cinco cajones", 400, 550, 900, [28, 18, 18, 18, 18]],
    ["Seis cajones", 900, 600, 900, [1, 1, 1, 1, 1, 1]],
  ],
  base: [
    ["Botellero", 200, 550, 900, 1],
    ["Compacto", 400, 500, 900, 1],
    ["Una puerta", 600, 600, 900, 1],
    ["Doble", 800, 600, 900, 2],
    ["Doble ancho", 1000, 600, 900, 2],
    ["Triple", 1200, 600, 900, 3],
  ],
  corner: [
    ["Compacto", 700, 700, 900, 1],
    ["Doble", 800, 800, 900, 2],
    ["Estándar", 900, 900, 900, 2],
    ["Ancho", 1000, 900, 900, 2],
    ["Triple", 1200, 900, 900, 3],
    ["Fondo reducido", 900, 650, 900, 2],
  ],
  sink: [
    ["Individual", 500, 550, 900, 1],
    ["Una puerta", 600, 600, 900, 1],
    ["Doble", 700, 600, 900, 2],
    ["Doble ancho", 800, 600, 900, 2],
    ["Gran cubeta", 950, 650, 900, 2],
    ["Triple", 1200, 650, 900, 3],
  ],
  upper: [
    ["Sobre nevera", 600, 400, 350, 1],
    ["Estrecho", 300, 330, 700, 1],
    ["Individual", 600, 350, 700, 1],
    ["Doble", 800, 350, 700, 2],
    ["Alto doble", 900, 350, 950, 2],
    ["Triple", 1200, 350, 800, 3],
  ],
  glass: [
    ["Vertical", 350, 320, 900, 1],
    ["Compacta", 450, 300, 550, 1],
    ["Individual", 600, 340, 750, 1],
    ["Doble", 800, 340, 750, 2],
    ["Panorámica", 1000, 340, 450, 2],
    ["Triple", 1200, 360, 950, 3],
  ],
  tall: [
    ["Especiero", 250, 550, 2000, 1],
    ["Despensa estrecha", 400, 580, 2100, 1],
    ["Columna", 600, 600, 2200, 1],
    ["Doble", 800, 600, 2100, 2],
    ["Hasta techo", 1000, 600, 2400, 2],
    ["Triple", 1200, 600, 2300, 3],
  ],
  shelf: [
    ["Balda corta", 450, 220, 40, 1],
    ["Balda larga", 1200, 300, 50, 1],
    ["Dos niveles", 600, 300, 360, 2],
    ["Tres niveles", 800, 300, 680, 3],
    ["Biblioteca", 900, 320, 980, 4],
    ["Cinco niveles", 500, 280, 1100, 5],
  ],
  island: [
    ["Compacta", 900, 700, 900, 2],
    ["Dos puertas", 1200, 800, 900, 2],
    ["Tres puertas", 1500, 850, 900, 3],
    ["Cuatro puertas", 1800, 900, 900, 4],
    ["Barra alta", 2000, 700, 1050, 4],
    ["Familiar", 2400, 1050, 900, 5],
  ],
  fridgeColumn: [
    ["Compacta", 640, 620, 2100],
    ["Estándar", 640, 650, 2300],
    ["Alta", 640, 650, 2450],
    ["Ancha", 740, 700, 2450],
    ["XL", 840, 720, 2450],
    ["Doble puerta", 960, 740, 2450],
  ],
  ovenTall: [
    ["Baja", 600, 580, 1500, 1],
    ["Media", 600, 600, 1800, 1],
    ["Estándar", 600, 600, 2100, 1],
    ["Alta", 600, 600, 2300, 1],
    ["Horno ancho", 750, 650, 2200, 1],
    ["Horno XL", 900, 650, 2400, 1],
  ],
  table: [
    ["Desayuno", 700, 700, 750],
    ["Cuadrada", 900, 900, 750],
    ["Cuatro plazas", 1200, 750, 750],
    ["Seis plazas", 1600, 850, 750],
    ["Ocho plazas", 2100, 950, 750],
    ["Barra", 1600, 500, 1050],
  ],
  chair: [
    ["Compacta", 380, 400, 750],
    ["Clásica", 440, 450, 850],
    ["Respaldo alto", 460, 480, 1050],
    ["Amplia", 530, 520, 890],
    ["Baja", 500, 520, 740],
    ["Comedor", 480, 480, 920],
  ],
  stool: [
    ["Bajo", 330, 330, 450],
    ["Auxiliar", 380, 380, 500],
    ["Encimera", 390, 390, 650],
    ["Barra", 400, 400, 760],
    ["Ancho", 480, 400, 720],
    ["Banco", 1000, 400, 650],
  ],
};
function preset(type, i) {
  let v = models[type]?.[i];
  if (!v) return {};
  let [label, w, d, h] = v;
  return {
    ...(type === "fridgeColumn"
      ? { openingH: Math.min(2070, h - 260) / 1000 }
      : {}),
    variant: i,
    w: w / 1000,
    d: d / 1000,
    h: h / 1000,
    y:
      type === "shelf"
        ? Math.max(0.5, Math.min(1.55, current.room.h - h / 1000 - 0.05))
        : defs[type].y,
  };
}
function nameOf(o) {
  return (
    (o.type === "cooktop" && o.noHob ? "Módulo horno" : defs[o.type].name) +
    (o.ovenDrawer ? " · con cajón" : "") +
    (models[o.type]?.[o.variant] ? " · " + models[o.type][o.variant][0] : "")
  );
}
function choose(type, editing = false) {
  showSheet(defs[type].name, '<div id="variants"></div>');
  models[type].forEach(([name, w, d, h, n], i) => {
    let b = document.createElement("button");
    b.className = "option";
    let icon = document.createElement("div");
    icon.className = "frontModel";
    icon.style.width = Math.max(24, Math.min(78, (68 * w) / h)) + "px";
    icon.style.height = Math.max(21, Math.min(68, (78 * h) / w)) + "px";
    icon.style.flexDirection =
      Array.isArray(n) || type === "shelf" ? "column-reverse" : "row";
    for (let v of Array.isArray(n) ? n : Array(n || 1).fill(1)) {
      let a = document.createElement("i");
      a.style.flex = v;
      if (type === "glass") a.classList.add("glassGrid");
      icon.append(a);
    }
    b.innerHTML =
      '<div class="modelTile"></div><strong>' +
      name +
      "</strong><small>" +
      w +
      " × " +
      d +
      " × " +
      h +
      " mm</small>";
    if (["chair", "stool", "table", "fridgeColumn"].includes(type)) {
      let canvas = document.createElement("canvas");
      canvas.style.width = "100%";
      canvas.style.height = "90px";
      thumbnail(canvas, { ...defs[type], ...preset(type, i) });
      b.firstChild.append(canvas);
    } else b.firstChild.append(icon);
    b.onclick = () => {
      closeSheet();
      let data = preset(type, i);
      if (editing && type === "ovenTall") {
        const existing = current.items.find((o) => o.id === selected);
        if (existing)
          Object.assign(data, applianceSizes({ ...existing, ...data }));
      }
      if (editing)
        editSelected((o) => Object.assign(o, data), "Modelo actualizado");
      else addModule(type, data);
    };
    $("variants").append(b);
  });
}
function within(o, r = current.room) {
  if (r.poly && !customFits(o, r)) return false;
  if (r.poly && defs[o.type].wall) return true;
  if (defs[o.type].wall)
    return (
      o.y >= 0 &&
      o.y + o.h <= r.h + 0.005 &&
      (o.wall === "left" || o.wall === "right"
        ? Math.abs(o.z) + o.w / 2 <= r.d / 2 + 0.01
        : Math.abs(o.x) + o.w / 2 <= r.w / 2 + 0.01)
    );
  let f = footprint(o);
  return (
    Math.abs(o.x) + f.w / 2 <= r.w / 2 + 0.006 &&
    Math.abs(o.z) + f.d / 2 <= r.d / 2 + 0.006 &&
    o.y >= -0.005 &&
    o.y + o.h <= r.h + 0.01
  );
}
function overlap(a, b, pad = 0.004) {
  if (a.id === b.id || defs[a.type]?.wall || defs[b.type]?.wall) return false;
  if (a.y + a.h <= b.y + pad || b.y + b.h <= a.y + pad) return false;
  let f = footprint(a),
    g = footprint(b);
  return (
    Math.abs(a.x - b.x) < (f.w + g.w) / 2 - pad &&
    Math.abs(a.z - b.z) < (f.d + g.d) / 2 - pad
  );
}
function snap(v) {
  let g = mode === "advanced" ? current.room.grid || 0.01 : 0.05;
  return Math.round(v / g) * g;
}
function place(type, base = null) {
  const d = defs[type],
    r = current.room;
  if (d.wall) {
    let wall = type === "window" ? "back" : "right",
      rot = wall === "right" ? 270 : 0;
    let o = item(
      type,
      wall === "right" ? r.w / 2 - 0.055 : 0,
      wall === "right" ? 0 : -r.d / 2 + 0.055,
      rot,
      { wall },
    );
    if (base)
      Object.assign(o, {
        leafDepth: base.leafDepth,
        style: base.style,
        trim: base.trim,
        right: base.right,
        out: base.out,
        angle: base.angle,
        finish: base.finish,
        w: base.w,
        h: base.h,
        d: base.d,
        y: base.y,
        color: base.color,
      });
    if (r.poly) {
      attach(o, true);
      for (let e of segments(r).sort(
        (a, b) => Number(b.id === o.wall) - Number(a.id === o.wall),
      )) {
        if (e.L < o.w || e.h < o.y + o.h) continue;
        for (let i = 0; i < e.L * 20 + 2; i++) {
          let s = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.05;
          if (Math.abs(s) > (e.L - o.w) / 2) continue;
          if (
            !current.items.some(
              (b) =>
                b.wall === e.id && Math.abs(b.offset - s) < (o.w + b.w) / 2,
            )
          ) {
            o.wall = e.id;
            o.offset = s;
            attach(o);
            return o;
          }
        }
      }
      return o;
    }
    for (let i = 0; i < 30; i++) {
      let s = (i % 2 === 0 ? 1 : -1) * Math.ceil(i / 2) * 0.2;
      if (wall === "right") o.z = s;
      else o.x = s;
      if (
        within(o) &&
        !current.items.some(
          (b) =>
            defs[b.type]?.wall &&
            b.wall === wall &&
            Math.abs(wall === "right" ? b.z - o.z : b.x - o.x) <
              (b.w + o.w) / 2,
        )
      )
        return o;
    }
    return o;
  }
  let o = item(
    type,
    0,
    0,
    0,
    base
      ? {
          ...moduleOptions(base),
          variant: base.variant,
          ovenDrawer: !!base.ovenDrawer,
          worktopIncluded: base.worktopIncluded,
          style: base.style,
          trim: base.trim,
          right: base.right,
          out: base.out,
          angle: base.angle,
          finish: base.finish,
          w: base.w,
          d: base.d,
          h: base.h,
          y: base.y,
          color: base.color,
        }
      : {},
  );
  if (!base && type === "fridgeTop")
    o.y = Math.max(0, Math.min(o.y, r.h - o.h));
  if (!base && type === "fridgeSide") o.h = Math.min(o.h, r.h);
  if (type === "pendant") o.y = r.h - 0.5;
  function tryAt(x, z, rot) {
    Object.assign(o, {
      x: Math.round(x * 1000) / 1000,
      z: Math.round(z * 1000) / 1000,
      rot,
    });
    return within(o) && !current.items.some((b) => overlap(o, b));
  }
  if (d.cat !== "decor" && type !== "island" && type !== "microwave") {
    for (let angle of [0, 90, 270, 180]) {
      let along = angle % 180 === 0 ? r.w : r.d;
      for (
        let s = -along / 2 + o.w / 2;
        s <= along / 2 - o.w / 2 + 0.002;
        s += 0.05
      ) {
        if (
          tryAt(
            angle === 0 || angle === 180
              ? s
              : angle === 90
                ? -r.w / 2 + o.d / 2
                : r.w / 2 - o.d / 2,
            angle === 0
              ? -r.d / 2 + o.d / 2
              : angle === 180
                ? r.d / 2 - o.d / 2
                : s,
            angle,
          )
        )
          return o;
      }
    }
  }
  let candidates = [];
  for (let z = -r.d / 2 + o.d / 2; z <= r.d / 2 - o.d / 2 + 0.001; z += 0.15)
    for (let x = -r.w / 2 + o.w / 2; x <= r.w / 2 - o.w / 2 + 0.001; x += 0.15)
      candidates.push([x, z]);
  candidates.sort(
    (a, b) => a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1],
  );
  for (let [x, z] of candidates) if (tryAt(x, z, 0)) return o;
  Object.assign(o, { x: 0, z: 0, rot: 0 });
  return o;
}
let scene,
  camera3,
  camera2,
  renderer,
  controls,
  camera,
  roomGroup,
  modulesGroup,
  selectionBox,
  roomWalls = [],
  gridHelper,
  meshes = new Map(),
  dirty = true,
  pending = false,
  ready = false,
  qualityShadow = true,
  dragState = null,
  raycaster = new THREE.Raycaster(),
  plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
  pointer = new THREE.Vector2(),
  matCache = new Map(),
  textureCache = new Map();
function invalidate() {
  if (!ready || pending) return;
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    renderFrame();
  });
}
function makeTexture(type, color) {
  let key = type + color;
  if (textureCache.has(key)) return textureCache.get(key);
  let c = document.createElement("canvas");
  c.width = c.height = 256;
  let ctx = c.getContext("2d");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 256);
  let seed = 420;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  if (photos[type]) paintPhoto(c, type, color);
  else if (type === "metro" || type === "tile") {
    let n = (c.width = c.height = 768),
      rows = type === "metro" ? 12 : 4;
    ctx.fillStyle = "#ada99f";
    ctx.fillRect(0, 0, n, n);
    for (let y = 0; y < rows; y++)
      for (let x = -1; x < 4; x++) {
        let xx = (x + (rows === 12 && y % 2 ? 0.5 : 0)) * 192,
          yy = (y * n) / rows;
        ctx.fillStyle = color;
        ctx.fillRect(xx + 1, yy + 1, 190, n / rows - 2);
        ctx.fillStyle = "rgba(0,0,0," + rand() * 0.07 + ")";
        ctx.fillRect(xx + 1, yy + 1, 190, n / rows - 2);
        ctx.fillStyle = "#ffffff60";
        ctx.fillRect(xx + 2, yy + 2, 188, 2);
        ctx.fillStyle = "#231e191f";
        ctx.fillRect(xx + 2, yy + n / rows - 4, 188, 3);
      }
  } else if (type === "wood") {
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = `rgba(32,23,14,${0.025 + rand() * 0.07})`;
      ctx.fillRect(x, 0, 32, 256);
      ctx.fillStyle = "#62533a30";
      ctx.fillRect(x, 0, 1, 256);
      let offset = Math.floor(rand() * 100);
      ctx.fillRect(x, offset, 32, 1);
      ctx.fillRect(x, offset + 120, 32, 1);
    }
    for (let i = 0; i < 220; i++) {
      let x = rand() * 256,
        y = rand() * 256;
      ctx.strokeStyle = `rgba(81,53,28,${rand() * 0.1})`;
      ctx.lineWidth = 0.6 + rand();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + (rand() - 0.5) * 8,
        y + 30,
        x + (rand() - 0.5) * 6,
        y + 80 + rand() * 65,
      );
      ctx.stroke();
    }
  } else if (type === "marble") {
    for (let i = 0; i < 12; i++) {
      let y = rand() * 256,
        x = rand() * 256;
      ctx.strokeStyle = `rgba(88,93,88,${0.06 + rand() * 0.13})`;
      ctx.lineWidth = rand() * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let n = 1; n < 5; n++)
        ctx.lineTo(x + n * 35, y + n * 28 + (rand() - 0.5) * 30);
      ctx.stroke();
    }
  } else if (type === "tile") {
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = "#8c8a7b45";
      ctx.lineWidth = 1.8;
      ctx.strokeRect((i % 2) * 128, Math.floor(i / 2) * 128, 128, 128);
    }
  } else {
    for (let i = 0; i < 3000; i++) {
      ctx.fillStyle = `rgba(${rand() > 0.5 ? "90,80,74" : "255,255,255"},${rand() * 0.1})`;
      ctx.fillRect(rand() * 256, rand() * 256, 1 + rand() * 2, 1 + rand() * 2);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  textureCache.set(key, t);
  return t;
}
function material(color, rough = 0.72, metal = 0, texture = null) {
  if (texture === "plain") texture = null;
  const key = [color, rough, metal, texture].join("|");
  if (matCache.has(key)) return matCache.get(key);
  let m = new THREE.MeshStandardMaterial({
    color: texture ? "#ffffff" : color,
    roughness: rough,
    metalness: metal,
    map: texture ? makeTexture(texture, color) : null,
  });
  if (["metro", "tile"].includes(texture)) {
    m.bumpMap = m.map;
    m.bumpScale = 0.003;
    m.roughness = 0.29;
  }
  matCache.set(key, m);
  return m;
}
function box(group, w, h, d, x, y, z, mat, shadow = true) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(
      Math.max(w, 0.002),
      Math.max(h, 0.002),
      Math.max(d, 0.002),
    ),
    mat,
  );
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  group.add(m);
  return m;
}
function cyl(group, rt, rb, h, x, y, z, mat, segments = 16) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(rt, rb, h, segments),
    mat,
  );
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  group.add(m);
  return m;
}
function sphere(group, rx, ry, rz, x, y, z, mat) {
  let m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 7), mat);
  m.scale.set(rx, ry, rz);
  m.position.set(x, y, z);
  m.castShadow = true;
  group.add(m);
  return m;
}
function torus(group, r, t, x, y, z, mat, arc = 2 * Math.PI) {
  let m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 24, arc), mat);
  m.position.set(x, y, z);
  group.add(m);
  return m;
}
const extraSizes = [
  "openingH",
  "leafDepth",
  "ovenW",
  "ovenH",
  "ovenD",
  "hobW",
  "hobD",
  "hobH",
];
function moduleOptions(o) {
  const result = { emptyColumn: !!o.emptyColumn, noHob: !!o.noHob };
  for (const key of extraSizes)
    if (Number.isFinite(o[key]) && o[key] > 0 && o[key] <= 5)
      result[key] = o[key];
  return result;
}
function applianceSizes(o) {
  const base = o.type === "cooktop";
  const maxH = base
    ? o.h - 0.12 - (o.ovenDrawer ? 0.09 : 0)
    : o.h * (o.type === "combo" ? 0.39 : 0.49);
  return {
    ovenW: Math.min(o.w, o.ovenW ?? 0.595),
    ovenH: Math.min(maxH, o.ovenH ?? 0.595),
    ovenD: Math.min(o.d, o.ovenD ?? 0.55),
    hobW: Math.min(o.w, o.hobW ?? 0.59),
    hobD: Math.min(o.d, o.hobD ?? 0.52),
    hobH: o.hobH ?? 0.012,
  };
}
function buildModel(o) {
  const spec = models[o.type]?.[o.variant]?.[4];
  let g = new THREE.Group(),
    r = current.room,
    w = o.w,
    d = o.d,
    h = o.h,
    k = defs[o.type].kind,
    c = o.color || r.cabinet;
  const wood = c === "#b89464" || c === "#715238",
    cab = material(
      c,
      0.68,
      0,
      o.finish || r.cabinetType || (wood ? "wood" : null),
    ),
    dark = material("#414841", 0.75),
    steel = material("#a4aaa8", 0.34, 0.57),
    shell = o.color ? material(o.color, 0.38, 0.12, o.finish || null) : steel,
    black = material("#1e2524", 0.43, 0.18),
    glass = material("#3e5556", 0.18, 0.25),
    counter = material(
      r.counter,
      0.37,
      0,
      r.counterType === "quartz" ? "stone" : r.counterType,
    ),
    pale = material("#eee9dd"),
    handle = material("#292f2c", 0.4, 0.32),
    white = material("#f5f2e9");
  const front = d / 2 + 0.003;
  function bar(x, y, z, len = 0.14, horiz = true) {
    if (r.handle === "none") return;
    if (r.handle === "knob") {
      sphere(g, 0.014, 0.014, 0.017, x, y, z + 0.016, handle);
      return;
    }
    box(
      g,
      horiz ? len : 0.017,
      horiz ? 0.017 : len,
      0.026,
      x,
      y,
      z + 0.014,
      handle,
    );
  }
  function leaf(x, y, W, H, z, right) {
    let pivot = new THREE.Group(),
      face = new THREE.Group();
    g.add(pivot);
    pivot.add(face);
    let s = right ? 1 : -1;
    pivot.position.set(x + (s * W) / 2, y, z);
    face.position.x = (-s * W) / 2;
    pivot.rotation.y = (s * (o.out ? -1 : 1) * (o.angle || 0) * Math.PI) / 180;
    return face;
  }
  function framed(f, W, H, m, glassPane = false, grid = false, style = 1) {
    let t = Math.min(0.056, W * 0.14, H * 0.15);
    if (!glassPane) relief(f, W, H, 0.022, 0, 0, 0, m);
    else {
      let pane = material("#a2c2cf", 0.12, 0.32);
      if (k === "window") {
        pane = material("#bacfd6", 0.18, 0.25);
        pane.emissive.set("#8cabb7");
        pane.emissiveIntensity = 0.75;
      }
      box(f, W - 2 * t, H - 2 * t, 0.009, 0, 0, 0, pane);
    }
    if (style === 1 || glassPane) {
      for (let s of [-1, 1]) {
        relief(f, t, H, 0.034, (s * (W - t)) / 2, 0, 0.005, m);
        relief(f, W - 2 * t, t, 0.034, 0, (s * (H - t)) / 2, 0.005, m);
      }
    }
    if (k === "glass" && glassPane) {
      const [cols, rows] = [
        [2, 2],
        [2, 3],
        [3, 3],
        [3, 4],
        [1, 1],
      ][style] || [2, 3];
      const width = W - 2 * t,
        height = H - 2 * t,
        bar = Math.min(0.022, (width / cols) * 0.18, (height / rows) * 0.18);
      for (let i = 1; i < cols; i++)
        box(f, bar, height, 0.028, width * (i / cols - 0.5), 0, 0.005, m);
      for (let i = 1; i < rows; i++)
        box(f, width, bar, 0.029, 0, height * (i / rows - 0.5), 0.005, m);
    } else if (grid) {
      for (let s of [-1, 1])
        box(f, W - 2 * t, 0.024, 0.036, 0, (s * H) / 6, 0.004, m);
      box(f, 0.025, H, 0.035, 0, 0, 0.004, m);
    }
    if (style === 2 && !glassPane) {
      let n = Math.max(2, Math.round(W / 0.033));
      for (let i = 0; i < n; i++)
        box(
          f,
          W / n - 0.005,
          H,
          0.009,
          ((i + 0.5) * W) / n - W / 2,
          0,
          0.015,
          m,
        );
    }
  }
  function drawer(x, y, width, height) {
    const face = new THREE.Group();
    face.name = "drawerFront";
    g.add(face);
    face.position.set(x, y, front);
    framed(
      face,
      width - 0.008,
      height - 0.008,
      cab,
      false,
      false,
      frontStyle(o),
    );
    bar(
      x,
      y + height / 2 - Math.min(0.055, height / 2),
      front + 0.026,
      Math.min(width * 0.55, 0.2),
    );
  }
  function belowOven(height) {
    const size = o.ovenDrawer ? Math.min(0.21, height * 0.4) : 0;
    doorPanel(0, (height - size) / 2, w, height - size, front, cab, true);
    if (size) drawer(0, height - size / 2, w, size);
  }
  function doorPanel(x, y, ww, hh, zz = front, m = cab, vertical = false) {
    if (k === "drawers") return drawer(x, y, ww, hh);
    let right = x === 0 ? !!o.right : x > 0 !== !!o.right,
      f = leaf(x, y, ww, hh, zz, right),
      s = right ? -1 : 1;
    framed(f, ww - 0.006, hh - 0.006, m, k === "glass", false, frontStyle(o));
    let hx = s * (ww / 2 - 0.04),
      hy =
        k === "upper" || k === "glass"
          ? -hh / 2 + 0.116
          : k === "tall"
            ? 0
            : hh / 2 - 0.115;
    if (r.handle === "knob")
      sphere(f, 0.018, 0.018, 0.019, hx, hy, 0.04, handle);
    else if (r.handle !== "none") {
      for (let j of [-1, 1])
        box(f, 0.011, 0.012, 0.034, hx, hy + j * 0.065, 0.032, handle);
      relief(f, 0.014, 0.165, 0.016, hx, hy, 0.054, handle);
    }
    for (let j of [-1, 1])
      cyl(
        f,
        0.007,
        0.007,
        0.05,
        -s * (ww / 2 - 0.006),
        j * hh * 0.34,
        0.006,
        steel,
      );
  }
  function carcass(bottom, height) {
    let inside = material("#d9c8ac", 0.7, 0, "wood");
    box(
      g,
      w - 0.01,
      height,
      0.014,
      0,
      bottom + height / 2,
      -d / 2 + 0.007,
      inside,
    );
    for (let s of [-1, 1]) {
      box(
        g,
        0.018,
        height,
        d - 0.02,
        s * (w / 2 - 0.01),
        bottom + height / 2,
        -0.01,
        cab,
      );
      box(
        g,
        w - 0.036,
        0.018,
        d - 0.02,
        0,
        bottom + height / 2 + s * (height / 2 - 0.009),
        -0.01,
        inside,
      );
    }
    let n = Math.max(2, Math.round(height / 0.37));
    for (let i = 1; i < n; i++)
      box(
        g,
        w - 0.04,
        0.017,
        d - 0.05,
        0,
        bottom + (height * i) / n,
        -0.006,
        inside,
      );
  }
  const appliance = applianceSizes(o);
  function oven(y) {
    const { ovenW: width, ovenH: height, ovenD: depth } = appliance;
    const body = box(
      g,
      width - 0.004,
      height - 0.004,
      depth,
      0,
      y,
      front - depth / 2,
      steel,
    );
    body.name = "ovenBody";
    relief(
      g,
      width - 0.004,
      height - 0.006,
      0.03,
      0,
      y,
      front + 0.008,
      o.color ? shell : black,
    );
    relief(
      g,
      width * 0.88,
      height * 0.58,
      0.011,
      0,
      y - height * 0.075,
      front + 0.027,
      glass,
    );
    for (const i of [-1, 0, 1])
      box(
        g,
        width * 0.72,
        0.004,
        0.004,
        0,
        y - height * 0.075 + i * height * 0.14,
        front + 0.034,
        dark,
      );
    relief(
      g,
      width * 0.76,
      0.024,
      0.035,
      0,
      y + height * 0.265,
      front + 0.047,
      steel,
    );
    box(
      g,
      width * 0.25,
      0.042,
      0.01,
      0,
      y + height * 0.39,
      front + 0.031,
      black,
    );
    for (let i = -2; i <= 2; i++)
      box(
        g,
        0.009,
        0.012,
        0.003,
        i * 0.014,
        y + height * 0.39,
        front + 0.038,
        material("#9cdce1"),
      );
    for (const i of [-1, 1])
      cyl(
        g,
        0.021,
        0.021,
        0.029,
        i * width * 0.34,
        y + height * 0.39,
        front + 0.037,
        steel,
      ).rotation.x = Math.PI / 2;
    if (w - width > 0.003)
      for (const i of [-1, 1])
        box(
          g,
          (w - width) / 2,
          height,
          0.02,
          (i * (w + width)) / 4,
          y,
          front,
          cab,
        );
  }
  if (k === "fridgeColumn") {
    const opening = Math.min(o.openingH ?? 2.07, h - 0.12),
      inner = w - 0.036;
    for (const side of [-1, 1])
      box(g, 0.018, h, d, (side * (w - 0.018)) / 2, h / 2, 0, cab);
    for (const y of [opening + 0.009, h - 0.009])
      box(g, inner, 0.018, d, 0, y, 0, cab);
    box(
      g,
      inner,
      h - opening,
      0.014,
      0,
      (opening + h) / 2,
      -d / 2 + 0.007,
      cab,
    );
    for (const i of [-1, 1])
      doorPanel((i * inner) / 4, (opening + h) / 2, inner / 2, h - opening);
    if (!o.emptyColumn) {
      const fridge = buildModel({
        ...o,
        type: "fridge",
        rot: 0,
        x: 0,
        y: 0,
        z: 0,
        w: inner - 0.012,
        h: opening - 0.02,
        d: d - 0.02,
        color: null,
        finish: null,
        style: 0,
      });
      fridge.name = "fridgeInsert";
      g.add(fridge);
    }
  } else if (k === "fridgeSide") {
    relief(g, w, h, d, 0, h / 2, 0, cab, 0.0015);
  } else if (k === "washer") {
    box(g, w + 0.012, 0.035, d + 0.028, 0, h - 0.0175, 0.009, counter);
    h -= 0.035;
    relief(g, w - 0.008, h - 0.02, d - 0.018, 0, h / 2, -0.009, shell, 0.017);
    relief(g, w - 0.018, h * 0.96, 0.024, 0, h / 2, front, shell, 0.009);
    let radius = Math.min(0.35 * w, 0.25 * h);
    const disk = (rad, z, mat, x = 0, y = h * 0.44) => {
      let a = cyl(g, rad, rad, 0.017, x, y, z, mat, 48);
      a.rotation.x = Math.PI / 2;
    };
    disk(radius, front + 0.02, black);
    torus(g, radius * 0.92, radius * 0.09, 0, h * 0.44, front + 0.035, steel);
    disk(radius * 0.79, front + 0.036, glass);
    torus(g, radius * 0.73, radius * 0.025, 0, h * 0.44, front + 0.046, dark);
    relief(g, w * 0.88, 0.005, 0.006, 0, h * 0.778, front + 0.014, dark);
    relief(
      g,
      w * 0.29,
      h * 0.098,
      0.015,
      -0.293 * w,
      h * 0.87,
      front + 0.018,
      shell,
    );
    box(g, 0.18 * w, 0.009, 0.009, -0.293 * w, h * 0.861, front + 0.029, dark);
    disk(0.066 * w, front + 0.03, steel, 0, h * 0.87);
    box(
      g,
      w * 0.28,
      h * 0.082,
      0.014,
      w * 0.285,
      h * 0.87,
      front + 0.02,
      black,
    );
    for (let i = 0; i < 4; i++)
      box(
        g,
        0.012,
        0.017,
        0.007,
        w * (0.22 + i * 0.043),
        h * 0.87,
        front + 0.029,
        material("#95e1e4"),
      );
    box(g, w * 0.93, 0.04, 0.019, 0, 0.026, front, dark);
  } else if (k === "combo") {
    carcass(0, h);
    let oh = appliance.ovenH,
      mh = Math.min(0.39, h * 0.18),
      bottom = h * 0.34,
      upper = bottom + oh + mh;
    belowOven(bottom);
    doorPanel(0, (h + upper) / 2, w, h - upper);
    oven(bottom + oh / 2);
    const hh = mh,
      y = bottom + oh + mh / 2;
    relief(
      g,
      w - 0.01,
      hh - 0.006,
      0.036,
      0,
      y,
      front,
      o.color ? shell : black,
    );
    relief(
      g,
      w * 0.69,
      hh * 0.66,
      0.011,
      -w * 0.09,
      y - hh * 0.055,
      front + 0.022,
      glass,
    );
    relief(
      g,
      w * 0.56,
      0.022,
      0.035,
      -w * 0.09,
      y + hh * 0.29,
      front + 0.043,
      steel,
    );
    const x = w * 0.35,
      yy = y + hh * 0.14;
    box(g, w * 0.18, 0.048, 0.009, x, yy, front + 0.023, black);
    for (let i = -1; i <= 1; i++)
      box(
        g,
        0.01,
        0.015,
        0.006,
        x + i * 0.021,
        yy,
        front + 0.03,
        material("#98e8ea"),
      );
    cyl(
      g,
      0.022,
      0.022,
      0.028,
      x,
      y - hh * 0.17,
      front + 0.033,
      steel,
    ).rotation.x = Math.PI / 2;
  } else if (k === "door" || k === "window") {
    let win = k === "window",
      style = o.style ?? (win ? 1 : 0),
      frame = material(
        o.color || (win ? "#303a3b" : "#b18a62"),
        0.42,
        0.09,
        o.finish || (win ? null : "wood"),
      );
    let count = win && style === 1 ? 2 : 1,
      fw = (w - 0.075) / count,
      fh = h - (win ? 0.076 : 0.042);
    for (let s of [-1, 1]) {
      box(g, 0.035, h, d, s * (w / 2 - 0.0175), h / 2, 0, frame);
      if (o.trim !== false) {
        relief(
          g,
          0.066,
          h + 0.06,
          0.026,
          s * (w / 2 + 0.015),
          h / 2 + 0.03,
          d / 2 + 0.012,
          frame,
        );
        relief(
          g,
          0.014,
          h + 0.045,
          0.014,
          s * (w / 2 + 0.032),
          h / 2 + 0.022,
          d / 2 + 0.029,
          frame,
        );
      }
      if (win || s === 1) {
        let yy = s === 1 ? h : 0;
        box(g, w, 0.035, d, 0, yy - s * 0.0175, 0, frame);
        if (o.trim !== false)
          relief(
            g,
            w + 0.09,
            0.063,
            0.029,
            0,
            yy + s * 0.017,
            d / 2 + 0.012,
            frame,
          );
      }
    }
    for (let i = 0; i < count; i++) {
      let right = i === 0 ? !!o.right : !o.right,
        sg = right ? -1 : 1,
        f = leaf(
          (i + 0.5 - count / 2) * fw,
          win ? h / 2 : fh / 2,
          fw,
          fh,
          0,
          right,
        );
      framed(
        f,
        fw - 0.005,
        fh,
        frame,
        win || style >= 2,
        win ? style === 2 : style === 3,
        style === 0 ? 0 : 1,
      );
      if (!win && style === 1) {
        box(f, fw, 0.075, 0.035, 0, 0, 0.006, frame);
        for (let s of [-1, 1])
          relief(
            f,
            fw * 0.75,
            fh * 0.38,
            0.015,
            0,
            s * fh * 0.25,
            0.014,
            frame,
          );
      }
      const thickness = clamp(o.leafDepth ?? 0.03, 0.01, 0.2);
      const bounds = new THREE.Box3();
      for (const child of f.children) {
        child.geometry.computeBoundingBox();
        bounds.union(
          child.geometry.boundingBox.clone().translate(child.position),
        );
      }
      const ratio = thickness / (bounds.max.z - bounds.min.z);
      for (const child of f.children) {
        child.scale.z *= ratio;
        child.position.z =
          (child.position.z - (bounds.max.z + bounds.min.z) / 2) * ratio;
      }
      f.name = "openingLeaf";
      if (!(win && style === 3)) {
        let xx = sg * (fw / 2 - 0.041);
        box(f, 0.033, 0.11, 0.029, xx, 0, thickness / 2 + 0.014, steel);
        relief(
          f,
          win ? 0.018 : 0.126,
          win ? 0.13 : 0.018,
          0.022,
          xx - (win ? 0 : sg * 0.049),
          win ? -0.045 : 0,
          thickness / 2 + 0.038,
          handle,
        );
      }
    }
  } else if (k === "fridge") {
    carcass(0, h);
    for (let i of [0, 1]) {
      let hh = h * (i ? 0.66 : 0.34),
        f = leaf(0, i ? h - 0.5 * hh : hh / 2, w, hh, front, !!o.right);
      relief(
        f,
        w - 0.008,
        hh - 0.009,
        0.057,
        0,
        0,
        0,
        o.color ? shell : o.style === 1 ? cab : steel,
        0.018,
      );
      let x = (o.right ? -1 : 1) * (w / 2 - 0.063);
      for (let j of [-1, 1])
        box(f, 0.021, 0.022, 0.047, x, j * hh * 0.23, 0.045, dark);
      relief(f, 0.023, hh * 0.51, 0.024, x, 0, 0.071, steel);
      if (i) {
        relief(f, 0.158, 0.27, 0.014, 0, 0.04, 0.031, black);
        box(f, 0.105, 0.004, 0.006, 0, 0.103, 0.04, material("#69d6eb"));
        for (let j of [-1, 0, 1])
          sphere(f, 0.007, 0.007, 0.004, j * 0.035, -0.026, 0.041, steel);
      }
    }
  }
  function baseFrame(top = true) {
    const baseH = h - 0.035,
      pl = 0.085;
    box(g, w - 0.016, pl, d - 0.064, 0, pl / 2, -0.024, dark);
    if (["base", "sink", "island"].includes(k)) carcass(pl, baseH - pl);
    else
      box(
        g,
        w - 0.014,
        baseH - pl,
        d - 0.027,
        0,
        pl + (baseH - pl) / 2,
        -0.012,
        cab,
      );
    if (top) box(g, w + 0.012, 0.035, d + 0.028, 0, h - 0.0175, 0.009, counter);
    return { bh: baseH - pl, cy: pl + (baseH - pl) / 2 };
  }
  if (
    ["base", "drawers", "sink", "island", "cooktop", "dishwasher"].includes(k)
  ) {
    let f = baseFrame(k !== "sink");
    let bh = f.bh,
      cy = f.cy;
    if (k === "drawers") {
      let rows = spec
          ? spec.map((v) => v / spec.reduce((a, b) => a + b, 0))
          : [0.3, 0.35, 0.35],
        yy = 0.085;
      rows.forEach((a) => {
        let hh = bh * a;
        doorPanel(0, yy + hh / 2, w, hh);
        yy += hh;
      });
    } else if (k === "cooktop" || k === "dishwasher") {
      if (k === "cooktop") {
        const { ovenH, hobH, hobW, hobD } = appliance;
        const space = bh - ovenH;
        oven(h - 0.035 - ovenH / 2);
        if (o.ovenDrawer) drawer(0, 0.085 + space / 2, w, space);
        else if (space > 0.003)
          box(
            g,
            w - 0.006,
            space - 0.002,
            0.022,
            0,
            0.085 + space / 2,
            front,
            cab,
          );
        if (!o.noHob) {
          const hob = relief(g, hobW, hobH, hobD, 0, h + hobH / 2, 0, black);
          hob.name = "hob";
          for (let x of [-hobW * 0.24, hobW * 0.24])
            for (let z of [-hobD * 0.23, hobD * 0.23]) {
              torus(
                g,
                Math.min(hobW, hobD) * 0.16,
                0.003,
                x,
                h + hobH + 0.001,
                z,
                steel,
              ).rotation.x = -Math.PI / 2;
            }
        }
      } else {
        box(g, w - 0.023, bh - 0.01, 0.024, 0, cy, front, shell);
        box(
          g,
          w - 0.035,
          0.065,
          0.028,
          0,
          cy + bh / 2 - 0.043,
          front + 0.014,
          black,
        );
        bar(0, cy + bh / 2 - 0.1, front + 0.03, 0.22);
      }
    } else if (k === "sink") {
      for (let i = 0; i < (spec || 2); i++)
        doorPanel(
          -w / 2 + (w * (i + 0.5)) / (spec || 2),
          cy,
          w / (spec || 2),
          bh,
        );
      let sw = w * 0.69,
        sd = d * 0.58;
      box(
        g,
        w + 0.012,
        0.035,
        (d - sd) / 2,
        0,
        h - 0.018,
        -(d + sd) / 4,
        counter,
      );
      box(
        g,
        w + 0.012,
        0.035,
        (d - sd) / 2,
        0,
        h - 0.018,
        (d + sd) / 4,
        counter,
      );
      box(g, (w - sw) / 2, 0.035, sd, -(w + sw) / 4, h - 0.018, 0, counter);
      box(g, (w - sw) / 2, 0.035, sd, (w + sw) / 4, h - 0.018, 0, counter);
      box(g, sw + 0.018, 0.013, sd + 0.018, 0, h - 0.006, 0, steel);
      box(
        g,
        sw - 0.03,
        0.016,
        sd - 0.03,
        0,
        h + 0.001,
        0,
        material("#52605d", 0.5, 0.4),
      );
      box(
        g,
        sw - 0.07,
        0.012,
        sd - 0.07,
        0,
        h + 0.009,
        0,
        material("#788581", 0.39, 0.6),
      );
      let path = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, h, -d * 0.37),
        new THREE.Vector3(0, h + 0.23, -d * 0.37),
        new THREE.Vector3(0, h + 0.3, -d * 0.29),
        new THREE.Vector3(0, h + 0.3, -d * 0.135),
        new THREE.Vector3(0, h + 0.225, -d * 0.06),
      ]);
      let tap = new THREE.Mesh(
        new THREE.TubeGeometry(path, 30, 0.014, 12, false),
        steel,
      );
      g.add(tap);
      cyl(g, 0.026, 0.03, 0.095, 0, h + 0.048, -d * 0.37, steel);
      cyl(g, 0.018, 0.019, 0.032, 0, h + 0.223, -d * 0.06, steel);
      relief(g, 0.013, 0.087, 0.013, 0.033, h + 0.092, -d * 0.37, steel);
      box(g, 0.042, 0.022, 0.021, 0.022, h + 0.058, -d * 0.37, steel);
    } else {
      let n = spec || (w > 0.73 ? Math.ceil(w / 0.6) : 1);
      for (let i = 0; i < n; i++)
        doorPanel(-w / 2 + (w / n) * (i + 0.5), cy, w / n, bh);
      if (k === "island")
        box(g, w + 0.04, 0.04, d + 0.12, 0, h - 0.02, 0, counter);
    }
  } else if (["upper", "glass", "tall", "ovenTall"].includes(k)) {
    carcass(0, h);
    if (k === "ovenTall") {
      const bottom = h * 0.39,
        top = bottom + appliance.ovenH;
      belowOven(bottom);
      oven(bottom + appliance.ovenH / 2);
      doorPanel(0, (h + top) / 2, w, h - top);
    } else {
      const n = spec || (w > 0.72 ? 2 : 1);
      for (let i = 0; i < n; i++)
        doorPanel(
          -w / 2 + (w / n) * (i + 0.5),
          h / 2,
          w / n,
          h,
          front,
          cab,
          k === "tall",
        );
    }
  } else if (k === "shelf") {
    if (spec > 1) {
      for (let i = 0; i < spec; i++)
        box(g, w, 0.032, d, 0, 0.016 + (i * (h - 0.032)) / (spec - 1), 0, cab);
      for (let s of [-1, 1])
        box(g, 0.025, h, d, s * (w / 2 - 0.013), h / 2, 0, cab);
    } else box(g, w, h, d, 0, h / 2, 0, counter);
    for (let i of [-1, 1])
      box(g, 0.035, 0.15, 0.035, i * w * 0.36, -0.045, -d * 0.36, dark);
  } else if (k === "hood") {
    box(g, w, h * 0.16, d, 0, h * 0.08, 0, shell);
    relief(g, w * 0.5, h * 0.84, d * 0.42, 0, h * 0.58, -d * 0.25, shell);
    for (let n = -2; n <= 2; n++)
      sphere(g, 0.008, 0.008, 0.006, n * 0.028, 0.037, d / 2 + 0.002, black);
    for (let n = 0; n < 6; n++)
      box(g, w * 0.33, 0.005, 0.005, 0, h * 0.94 - n * 0.014, -d * 0.04, dark);
    box(g, w * 0.75, 0.009, d * 0.72, 0, 0.002, 0, black);
  } else if (k === "microwave") {
    box(g, w, h, d, 0, h / 2, 0, shell);
    box(g, w * 0.7, h * 0.76, 0.015, -w * 0.1, h / 2, front, glass);
    box(g, w * 0.15, h * 0.13, 0.008, w * 0.35, h * 0.73, front, black);
    sphere(g, 0.024, 0.024, 0.01, w * 0.35, h * 0.3, front + 0.012, black);
  } else if (k === "table") {
    box(g, w, 0.055, d, 0, h - 0.027, 0, material("#b3936a", 0.6, 0, "wood"));
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        box(
          g,
          0.055,
          h - 0.055,
          0.055,
          i * (w / 2 - 0.08),
          (h - 0.055) / 2,
          j * (d / 2 - 0.08),
          dark,
        );
  } else if (k === "chair" || k === "stool") {
    let sy = k === "chair" ? Math.min(0.47, h * 0.53) : h - 0.045;
    const seat =
      o.color || o.finish
        ? material(c, 0.6, 0, o.finish || null)
        : material("#b89970", 0.6, 0, "wood");
    box(g, w, 0.055, d, 0, sy, 0, seat);
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        box(g, 0.03, sy, 0.03, i * w * 0.36, sy / 2, j * d * 0.36, dark);
    if (k === "stool" && o.variant >= 2)
      for (let s of [-1, 1])
        box(g, w * 0.75, 0.024, 0.024, 0, sy * 0.34, s * d * 0.36, dark);
    if (k === "chair" && [2, 5].includes(o.variant)) {
      for (let j = -2; j <= 2; j++)
        box(
          g,
          w * 0.085,
          h - sy,
          0.035,
          j * w * 0.19,
          (h + sy) / 2,
          -d * 0.42,
          seat,
        );
      box(g, w * 0.9, 0.05, 0.05, 0, h - 0.025, -d * 0.42, seat);
    } else if (k === "chair") {
      box(g, w * 0.9, h - sy, 0.055, 0, (h + sy) / 2, -d * 0.42, seat);
    }
  } else if (k === "plant") {
    cyl(
      g,
      w * 0.36,
      w * 0.25,
      h * 0.29,
      0,
      h * 0.145,
      0,
      material("#c7a988", 0.78),
    );
    let leaf = material("#426c45", 0.65);
    for (let n = 0; n < 11; n++) {
      let a = n * 2.39,
        y = h * (0.38 + (n % 4) * 0.12);
      sphere(
        g,
        w * 0.15,
        h * 0.14,
        w * 0.085,
        Math.cos(a) * w * 0.22,
        y,
        Math.sin(a) * w * 0.22,
        leaf,
      ).rotation.z = Math.sin(a) * 0.5;
    }
  } else if (k === "pendant") {
    cyl(g, 0.012, 0.012, h * 0.5, 0, h * 0.75, 0, dark);
    cyl(
      g,
      w * 0.27,
      w * 0.49,
      h * 0.32,
      0,
      h * 0.32,
      0,
      material("#e2d6c1", 0.58),
    );
    cyl(g, w * 0.28, w * 0.36, 0.02, 0, h * 0.15, 0, material("#fcf5dd", 0.35));
  }
  if (["dishwasher", "microwave"].includes(k)) {
    let y = k === "microwave" ? h * 0.78 : h * 0.92;
    let z = front + 0.05;
    relief(g, w * 0.29, 0.051, 0.011, 0, y, z, black);
    for (let j = -2; j <= 2; j++)
      box(g, 0.012, 0.014, 0.004, j * 0.021, y, z + 0.008, material("#9cdce1"));
    for (let j of [-1, 1]) {
      let a = cyl(g, 0.022, 0.022, 0.028, j * w * 0.31, y, z, steel);
      a.rotation.x = Math.PI / 2;
      box(g, 0.003, 0.014, 0.004, j * w * 0.31, y + 0.008, z + 0.016, dark);
    }
  }
  if (k === "sink") {
    cyl(g, 0.032, 0.032, 0.006, 0, h + 0.019, 0, steel);
    cyl(g, 0.021, 0.021, 0.008, 0, h + 0.02, 0, black);
  }
  if (k === "hood")
    for (let j = -9; j <= 9; j++)
      box(g, 0.013, 0.01, d * 0.64, j * w * 0.036, 0, 0, steel);
  g.position.set(o.x, o.y, o.z);
  g.rotation.y = (o.rot * Math.PI) / 180;
  g.traverse((n) => {
    if (n.isMesh) n.userData.itemId = o.id;
  });
  g.userData.itemId = o.id;
  return g;
}
function disposeGroup(g) {
  if (!g) return;
  g.traverse((o) => {
    if (o.isMesh || o.isLineSegments) {
      o.geometry?.dispose();
      if (o.material && ![...matCache.values()].includes(o.material)) {
        o.material.userData?.ownedTex?.dispose();
        o.material.dispose();
      }
    }
  });
}
function wallGeometry(name) {
  let r = current.room,
    isX = name === "back" || name === "front",
    length = isX ? r.w : r.d,
    openings = current.items.filter(
      (o) => defs[o.type].wall && o.wall === name,
    );
  let group = new THREE.Group(),
    wallMat = material(r.wall, 0.56, 0, r.wallType),
    xCuts = [-length / 2, length / 2],
    yCuts = [0, r.h];
  for (let o of openings) {
    let mid = isX ? o.x : o.z;
    xCuts.push(
      clamp(mid - o.w / 2, -length / 2, length / 2),
      clamp(mid + o.w / 2, -length / 2, length / 2),
    );
    yCuts.push(clamp(o.y, 0, r.h), clamp(o.y + o.h, 0, r.h));
  }
  xCuts = [...new Set(xCuts)].sort((a, b) => a - b);
  yCuts = [...new Set(yCuts)].sort((a, b) => a - b);
  for (let i = 0; i < xCuts.length - 1; i++)
    for (let j = 0; j < yCuts.length - 1; j++) {
      let x = (xCuts[i] + xCuts[i + 1]) / 2,
        y = (yCuts[j] + yCuts[j + 1]) / 2,
        ww = xCuts[i + 1] - xCuts[i],
        hh = yCuts[j + 1] - yCuts[j];
      if (
        openings.some(
          (o) =>
            Math.abs((isX ? o.x : o.z) - x) < o.w / 2 &&
            y > o.y &&
            y < o.y + o.h,
        )
      )
        continue;
      if (isX)
        box(
          group,
          ww,
          hh,
          0.105,
          x,
          y,
          name === "back" ? -r.d / 2 - 0.0525 : r.d / 2 + 0.0525,
          wallMat,
          false,
        );
      else
        box(
          group,
          0.105,
          hh,
          ww,
          name === "left" ? -r.w / 2 - 0.0525 : r.w / 2 + 0.0525,
          y,
          x,
          wallMat,
          false,
        );
    }
  group.children.forEach((m) =>
    uvSurface(
      m,
      isX ? "wall" : "side",
      ["tile", "metro"].includes(r.wallType) ? 1.2 : 2,
    ),
  );
  let kick = material("#d8d6ca", 0.8);
  for (let i = 1; i < xCuts.length; i++) {
    const width = xCuts[i] - xCuts[i - 1],
      mid = (xCuts[i] + xCuts[i - 1]) / 2;
    if (
      width < 0.001 ||
      openings.some(
        (o) => o.y < 0.075 && Math.abs(mid - (isX ? o.x : o.z)) < o.w / 2,
      )
    )
      continue;
    if (isX)
      box(
        group,
        width,
        0.075,
        0.028,
        mid,
        0.037,
        name === "back" ? -r.d / 2 + 0.012 : r.d / 2 - 0.012,
        kick,
        false,
      );
    else
      box(
        group,
        0.028,
        0.075,
        width,
        name === "left" ? -r.w / 2 + 0.012 : r.w / 2 - 0.012,
        0.037,
        mid,
        kick,
        false,
      );
  }
  group.userData.wall = name;
  roomWalls.push(group);
  roomGroup.add(group);
}
let shadowTex;
function contact(o) {
  if (o.y > 0.01 || defs[o.type].wall) return;
  if (!shadowTex) {
    let c = document.createElement("canvas");
    c.width = c.height = 128;
    let ctx = c.getContext("2d");
    ctx.filter = "blur(6px)";
    ctx.fillRect(13, 13, 102, 102);
    shadowTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(o.w * 1.29, o.d * 1.31),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: ["chair", "table", "stool"].includes(o.type) ? 0.14 : 0.42,
    }),
  );
  m.rotation.order = "YXZ";
  m.rotation.x = -Math.PI / 2;
  m.rotation.y = (o.rot * Math.PI) / 180;
  m.position.set(o.x, 0.004, o.z);
  roomGroup.add(m);
  m.userData.shadowId = o.id;
}
function rebuildScene() {
  if (!ready) return;
  scene.remove(roomGroup, modulesGroup);
  disposeGroup(roomGroup);
  disposeGroup(modulesGroup);
  roomGroup = new THREE.Group();
  modulesGroup = new THREE.Group();
  roomWalls = [];
  meshes.clear();
  let r = current.room;
  for (const o of current.items) {
    if (defs[o.type].wall) alignWall(o);
    if (o.type === "washer" && o.h === 0.85 && !o.worktopIncluded) {
      const taller = { ...o, h: 0.9 };
      if (
        within(taller) &&
        !current.items.some((b) => overlap(taller, b, 1e-8))
      )
        o.h = 0.9;
      o.worktopIncluded = true;
    }
  }
  const floor = material(r.floor, 0.86, 0, r.floorType);
  if (r.poly) planGeometry(r, floor);
  else {
    let slab = box(
      roomGroup,
      r.w + 0.2,
      0.13,
      r.d + 0.2,
      0,
      -0.076,
      0,
      material("#a0a698", 0.85),
      false,
    );
    let surface = box(roomGroup, r.w, 0.025, r.d, 0, -0.01, 0, floor, false);
    uvSurface(
      surface,
      "floor",
      ["tile", "metro"].includes(r.floorType) ? 1.2 : 1.75,
    );
    for (let name of ["back", "left", "right", "front"]) wallGeometry(name);
  }
  let grid = new THREE.GridHelper(
    Math.max(r.w, r.d) * 2,
    Math.round((Math.max(r.w, r.d) * 2) / 0.25),
    0x92a497,
    0xc3cbc0,
  );
  grid.position.y = 0.006;
  grid.material.transparent = true;
  grid.material.opacity = 0.26;
  gridHelper = grid;
  roomGroup.add(grid);
  for (let o of current.items) {
    if (!defs[o.type]) continue;
    contact(o);
    let g = buildModel(o);
    meshes.set(o.id, g);
    modulesGroup.add(g);
  }
  scene.add(roomGroup, modulesGroup);
  updateSelectionBox();
  invalidate();
}
function updateSelectionBox() {
  if (!ready) return;
  if (selectionBox) {
    scene.remove(selectionBox);
    selectionBox.geometry?.dispose();
    selectionBox.material?.dispose();
    selectionBox = null;
  }
  let g = meshes.get(selected);
  if (g) {
    selectionBox = new THREE.BoxHelper(g, 0x297c58);
    selectionBox.material.depthTest = false;
    selectionBox.material.transparent = true;
    selectionBox.material.opacity = 0.9;
    selectionBox.renderOrder = 10;
    scene.add(selectionBox);
  }
  invalidate();
}
function fitCamera(reset = true) {
  if (!ready) return;
  const oldAspect = camera3.aspect;
  const r = current.room,
    sz = Math.max(r.w, r.d),
    aspect = Math.max(
      0.2,
      $("canvasWrap").clientWidth / Math.max(1, $("canvasWrap").clientHeight),
    );
  let extent = Math.max(r.d + 1.1, (r.w + 1.1) / aspect) / 2;
  camera2.left = -extent * aspect;
  camera2.right = extent * aspect;
  camera2.top = extent;
  camera2.bottom = -extent;
  camera2.updateProjectionMatrix();
  if (!reset && controls && view === "3d" && oldAspect !== aspect) {
    let v = camera3.position.clone().sub(controls.target);
    if (v.length() > sz * 1.35)
      camera3.position
        .copy(controls.target)
        .add(
          v.multiplyScalar(
            Math.max(0.83, 0.91 / aspect) / Math.max(0.83, 0.91 / oldAspect),
          ),
        );
  }
  camera3.aspect = aspect;
  camera3.updateProjectionMatrix();
  if (reset) {
    let k = Math.max(0.83, 0.91 / aspect);
    camera3.position.set(sz * 1.22 * k, sz * 0.94 * k, sz * 1.3 * k);
    camera2.position.set(0, Math.max(10, r.h + 3), 0.0001);
    camera2.up.set(0, 0, -1);
    camera2.lookAt(0, 0, 0);
    camera2.zoom = 1;
    camera2.updateProjectionMatrix();
    if (controls) {
      controls.target.set(0, view === "3d" ? r.h * 0.35 : 0, 0);
      controls.update();
    }
  }
  invalidate();
}
function configureView(reset = false) {
  if (!ready) return;
  if (controls) controls.dispose();
  camera = view === "3d" ? camera3 : camera2;
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = false;
  controls.enableRotate = view === "3d";
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.minDistance = 1.2;
  controls.maxDistance = 30;
  controls.minZoom = 0.4;
  controls.maxZoom = 3.5;
  controls.maxPolarAngle = view === "3d" ? Math.PI / 2 - 0.04 : Math.PI;
  controls.minPolarAngle = view === "3d" ? 0.12 : 0;
  controls.target.set(0, view === "3d" ? current.room.h * 0.35 : 0, 0);
  controls.touches.ONE = view === "3d" ? THREE.TOUCH.ROTATE : THREE.TOUCH.PAN;
  controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;
  controls.enabled = true;
  controls.addEventListener("change", invalidate);
  if (reset) fitCamera(true);
  controls.update();
  invalidate();
}
function renderFrame() {
  if (!ready) return;
  let r = current.room;
  $("cutaway").hidden = view !== "3d" || !r.parts?.length;
  $("cutaway").textContent = cutaway ? "Ver tabiques" : "Ocultar tabiques";
  let cp = camera.position;
  for (let wall of roomWalls) {
    let e = wall.userData.edge;
    if (e) {
      wall.visible =
        view === "3d" &&
        (e.inner ? !cutaway : e.dx * (cp.z - e.z) - e.dz * (cp.x - e.x) > 0);
      continue;
    }
    let name = wall.userData.wall;
    wall.visible =
      view === "3d" &&
      (name === "back"
        ? cp.z > 0
        : name === "front"
          ? cp.z < 0
          : name === "left"
            ? cp.x > 0
            : cp.x < 0);
  }
  gridHelper.visible = view === "2d";
  for (let o of current.items) {
    let g = meshes.get(o.id);
    if (!g) continue;
    if (defs[o.type].wall && view === "3d") {
      const wall = roomWalls.find((x) => x.userData.wall === o.wall);
      g.visible = o.id === selected || wall?.visible !== false;
    } else if (view === "2d") {
      g.visible = o.type !== "pendant";
    } else g.visible = true;
  }
  renderer.render(scene, camera);
  renderPlanLabels();
}
function renderPlanLabels() {
  let c = $("planOverlay");
  c.hidden = view !== "2d";
  if (view !== "2d") return;
  let wrap = $("canvasWrap"),
    w = wrap.clientWidth,
    h = wrap.clientHeight,
    dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
  }
  let ctx = c.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  let r = current.room;
  const xy = (x, z) => {
    let p = new THREE.Vector3(x, 0, z).project(camera);
    return [((p.x + 1) * w) / 2, ((1 - p.y) * h) / 2];
  };
  let a = xy(-r.w / 2, -r.d / 2),
    b = xy(r.w / 2, r.d / 2);
  ctx.strokeStyle = "#557162";
  ctx.lineWidth = 1.1;
  ctx.setLineDash([4, 3]);
  if (r.poly) {
    ctx.setLineDash([]);
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#214d3d";
    for (let e of segments(r)) {
      let l = xy(...e.a),
        q = xy(...e.b);
      ctx.lineWidth = e.inner ? Math.max(3, (e.t * (b[0] - a[0])) / r.w) : 3;
      ctx.beginPath();
      ctx.moveTo(...l);
      ctx.lineTo(...q);
      ctx.stroke();
      if (dist(l, q) > 60) {
        ctx.save();
        ctx.translate((l[0] + q[0]) / 2, (l[1] + q[1]) / 2);
        let angle = Math.atan2(q[1] - l[1], q[0] - l[0]);
        ctx.rotate(angle + (Math.abs(angle) > Math.PI / 2 ? Math.PI : 0));
        ctx.fillStyle = "#f6faf3";
        ctx.fillRect(-28, -8, 56, 16);
        ctx.fillStyle = "#214d3d";
        ctx.fillText(
          (e.inner ? "T" : "M") + (+e.id.slice(1) + 1) + " · " + mm(e.L),
          0,
          4,
        );
        ctx.restore();
      }
    }
  } else ctx.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
  ctx.setLineDash([]);
  function dim(x1, y1, x2, y2, txt, vertical = false) {
    ctx.strokeStyle = "#597767";
    ctx.fillStyle = "#426452";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    if (vertical) {
      ctx.moveTo(x1 - 4, y1);
      ctx.lineTo(x1 + 4, y1);
      ctx.moveTo(x2 - 4, y2);
      ctx.lineTo(x2 + 4, y2);
    } else {
      ctx.moveTo(x1, y1 - 4);
      ctx.lineTo(x1, y1 + 4);
      ctx.moveTo(x2, y2 - 4);
      ctx.lineTo(x2, y2 + 4);
    }
    ctx.stroke();
    ctx.save();
    ctx.translate((x1 + x2) / 2, (y1 + y2) / 2);
    if (vertical) ctx.rotate(-Math.PI / 2);
    ctx.font = "600 11px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let tw = ctx.measureText(txt).width;
    ctx.fillStyle = "#edf1e9";
    ctx.fillRect(-tw / 2 - 5, -8, tw + 10, 16);
    ctx.fillStyle = "#3f6453";
    ctx.fillText(txt, 0, 0);
    ctx.restore();
  }
  if (!r.poly) dim(a[0], a[1] - 15, b[0], a[1] - 15, mm(r.w) + " mm");
  if (!r.poly) dim(a[0] - 16, a[1], a[0] - 16, b[1], mm(r.d) + " mm", true);
  let o = current.items.find((o) => o.id === selected);
  if (o) {
    let at = xy(o.x, o.z),
      f = footprint(o),
      pp = xy(o.x + f.w / 2, o.z + f.d / 2),
      label = mm(o.w) + " × " + mm(o.d);
    ctx.font = "600 10px sans-serif";
    let tw = ctx.measureText(label).width;
    ctx.fillStyle = "#ffffffed";
    ctx.fillRect(at[0] - tw / 2 - 5, at[1] - 8, tw + 10, 16);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#235b43";
    ctx.fillText(label, at[0], at[1]);
  }
}
function resize() {
  if (!ready) return;
  let e = $("canvasWrap");
  renderer.setSize(
    Math.max(1, e.clientWidth),
    Math.max(1, e.clientHeight),
    false,
  );
  fitCamera(false);
  invalidate();
}
function init3d() {
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, quality === "high" ? 1.5 : 1),
    );
    renderer.setClearColor(0xe9ede7);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = quality === "high";
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute(
      "aria-label",
      "Editor tridimensional de la cocina",
    );
    $("canvasWrap").appendChild(renderer.domElement);
    scene = new THREE.Scene();
    let pm = new THREE.PMREMGenerator(renderer),
      env = new RoomEnvironment();
    scene.environment = pm.fromScene(env, 0.04).texture;
    scene.environmentIntensity = 0.47;
    env.dispose();
    pm.dispose();
    camera3 = new THREE.PerspectiveCamera(42, 1, 0.05, 60);
    camera2 = new THREE.OrthographicCamera(-4, 4, 4, -4, 0.01, 70);
    let hemi = new THREE.HemisphereLight(0xfffaf0, 0xc4cec0, 0.86);
    scene.add(hemi);
    let sun = new THREE.DirectionalLight(0xfff1de, 2.4);
    sun.position.set(3.2, 5, 1.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536);
    sun.shadow.camera.left = -6;
    sun.shadow.camera.right = 6;
    sun.shadow.camera.top = 6;
    sun.shadow.camera.bottom = -6;
    sun.shadow.camera.near = 0.1;
    sun.shadow.camera.far = 18;
    sun.shadow.normalBias = 0.006;
    sun.shadow.radius = 3;
    sun.shadow.bias = -0.0001;
    scene.add(sun);
    let fill = new THREE.DirectionalLight(0xffffff, 0.75);
    fill.position.set(-4, 3, -3);
    scene.add(fill);
    roomGroup = new THREE.Group();
    modulesGroup = new THREE.Group();
    ready = true;
    rebuildScene();
    configureView(true);
    resize();
    new ResizeObserver(resize).observe($("canvasWrap"));
    setupPointer();
  } catch (e) {
    console.error(e);
    $("renderError").hidden = false;
    ready = false;
  }
}
function screenRay(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.set(
    ((e.clientX - rect.left) / rect.width) * 2 - 1,
    -((e.clientY - rect.top) / rect.height) * 2 + 1,
  );
  raycaster.setFromCamera(pointer, camera);
}
function pick(e) {
  screenRay(e);
  let hit = raycaster
    .intersectObjects(modulesGroup.children, true)
    .find(
      (h) => h.object.userData.itemId && h.object.parent?.visible !== false,
    );
  return hit?.object?.userData?.itemId || null;
}
function blockers(o) {
  return obstacles(
    o,
    current.items.filter((b) => !defs[b.type].wall),
    footprint,
    current.room.poly ? segments(current.room) : [],
  );
}
function constrained(o, target, boxes, magnet) {
  const f = footprint(o),
    r = current.room;
  const x = Math.max(0, (r.w - f.w) / 2),
    z = Math.max(0, (r.d - f.d) / 2);
  const pos = move(
    o,
    {
      x: clamp(target.x, -x, x),
      y: clamp(target.y, 0, Math.max(0, r.h - o.h)),
      z: clamp(target.z, -z, z),
    },
    boxes,
    magnet,
  );
  if (!within({ ...o, ...pos })) return { x: o.x, y: o.y, z: o.z };
  return pos;
}
function axisValues(o) {
  for (const b of $("axes").children)
    b.lastElementChild.textContent = mm(o[b.dataset.axis]) + " mm";
}
function previewMove(o) {
  meshes.get(o.id)?.position.set(o.x, o.y, o.z);
  const shadow = roomGroup.children.find((m) => m.userData.shadowId === o.id);
  if (shadow) {
    shadow.position.set(o.x, 0.004, o.z);
    shadow.visible = o.y <= 0.01;
  }
  axisValues(o);
  selectionBox?.update();
  invalidate();
}
function setupAxes() {
  let track;
  for (const b of $("axes").children) {
    const axis = b.dataset.axis;
    b.onpointerdown = (e) => {
      const o = current.items.find((v) => v.id === selected);
      if (!o || e.button !== 0 || track || dragState || !e.isPrimary) return;
      b.setPointerCapture(e.pointerId);
      track = {
        o,
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        origin: o[axis],
        boxes: blockers(o),
        saved: false,
      };
      b.classList.add("moving");
    };
    b.onpointermove = (e) => {
      if (track?.id !== e.pointerId) return;
      const { o, x, y, origin, boxes } = track;
      const pixels =
        axis === "x"
          ? e.clientX - x
          : (e.clientY - y) * (axis === "y" ? -1 : 1);
      if (!track.saved && Math.abs(pixels) < 4) return;
      if (!track.saved) {
        history();
        track.saved = true;
      }
      const target = { ...o, [axis]: origin + snap(pixels / 100) };
      Object.assign(o, constrained(o, target, boxes));
      previewMove(o);
    };
    b.onpointerup =
      b.onpointercancel =
      b.onlostpointercapture =
        (e) => {
          if (track?.id !== e.pointerId) return;
          const { saved, o } = track;
          track = null;
          b.classList.remove("moving");
          if (saved) changed(axis === "y");
          else if (e.type === "pointerup" && selected === o.id) {
            objectSheet();
            $("o" + axis)?.focus();
            $("o" + axis)?.select();
          }
        };
  }
}
function setupPointer() {
  setupAxes();
  function unlock() {
    controls.enablePan = true;
    controls.enableRotate = view === "3d";
  }
  let canvas = renderer.domElement,
    start = null,
    touchCount = 0;
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      touchCount++;
      if (touchCount > 1) {
        unlock();
        if (dragState?.saved) changed(!!defs[dragState.item.type].wall);
        dragState = null;
        start = null;
        return;
      }
      start = { x: e.clientX, y: e.clientY, id: e.pointerId };
      if (viewing || paused) return;
      if (selected && e.button === 0 && pick(e) === selected) {
        let id = selected;
        let o = current.items.find((o) => o.id === id);
        if (!o) return;
        screenRay(e);
        let pt = new THREE.Vector3();
        const hit = raycaster.intersectObject(meshes.get(id), true)[0];
        if (!hit) return;
        plane.constant = -hit.point.y;
        if (defs[o.type].wall && view === "3d")
          plane.setFromNormalAndCoplanarPoint(
            new THREE.Vector3(
              Math.sin((o.rot * Math.PI) / 180),
              0,
              Math.cos((o.rot * Math.PI) / 180),
            ),
            hit.point,
          );
        else plane.set(new THREE.Vector3(0, 1, 0), -hit.point.y);
        if (!raycaster.ray.intersectPlane(plane, pt)) return;
        controls.enableRotate = false;
        controls.enablePan = false;
        dragState = {
          item: o,
          boxes: defs[o.type].wall ? null : blockers(o),
          dx: o.x - pt.x,
          dz: o.z - pt.z,
          startX: o.x,
          startZ: o.z,
          saved: false,
        };
        canvas.setPointerCapture(e.pointerId);
        e.preventDefault();
      }
    },
    true,
  );
  canvas.addEventListener("pointermove", (e) => {
    if (!dragState) return;
    let p = new THREE.Vector3();
    screenRay(e);
    if (!raycaster.ray.intersectPlane(plane, p)) return;
    let o = dragState.item,
      r = current.room;
    if (
      !dragState.saved &&
      start &&
      Math.hypot(e.clientX - start.x, e.clientY - start.y) > 4
    ) {
      history();
      dragState.saved = true;
    }
    if (!dragState.saved) return;
    if (defs[o.type].wall) {
      let x = p.x + dragState.dx,
        z = p.z + dragState.dz;
      if (r.poly) {
        let e = segments(r).find((a) => a.id === o.wall);
        o.offset = snap((x - e.x) * e.dx + (z - e.z) * e.dz);
      } else {
        o.x = snap(x);
        o.z = snap(z);
      }
      alignWall(o);
    } else {
      const { startX, startZ, dx, dz, boxes } = dragState;
      Object.assign(
        o,
        constrained(
          o,
          {
            x: startX + snap(p.x + dx - startX),
            y: o.y,
            z: startZ + snap(p.z + dz - startZ),
          },
          boxes,
        ),
      );
    }
    previewMove(o);
  });
  function end(e) {
    unlock();
    touchCount = Math.max(0, touchCount - 1);
    if (dragState) {
      let wall = !!defs[dragState.item.type].wall,
        was = dragState.saved;
      dragState = null;
      if (was) {
        changed(wall);
      }
      start = null;
      return;
    }
    if (
      start &&
      Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8 &&
      start.id === e.pointerId
    ) {
      if (viewing) {
        body.classList.remove("quiet");
        focusTimer();
      } else if (!paused) {
        let id = pick(e);
        select(id);
        if (id && folded) fold(false);
      }
    }

    start = null;
  }
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", () => {
    unlock();
    touchCount = 0;
    start = null;
    if (dragState?.saved) changed(!!defs[dragState.item.type].wall);
    dragState = null;
  });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
}
function setView(v) {
  view = v;
  if (ready) renderer.shadowMap.enabled = quality === "high" && view === "3d";
  $("view3d").classList.toggle("active", v === "3d");
  $("view2d").classList.toggle("active", v === "2d");
  $("gestureHint").textContent =
    v === "3d"
      ? "Arrastra para girar · pellizca para acercar"
      : "Arrastra para desplazar · pellizca para acercar";
  configureView(true);
}
function select(id) {
  selected = id && current.items.some((o) => o.id === id) ? id : null;
  updateSelectionBox();
  updateSelectionUI();
  if (tab === "materials") renderCatalog();
}
function updateSelectionUI() {
  let o = current.items.find((o) => o.id === selected);
  $("selectionBar").hidden = !o;
  $("roomLabel").hidden = false;
  if (o) {
    $("axes").hidden = !!defs[o.type].wall;
    axisValues(o);
    $("selName").textContent = nameOf(o);
    $("selSize").textContent = `${mm(o.w)} × ${mm(o.d)} × ${mm(o.h)} mm`;
    $("rotate").disabled = !!defs[o.type].wall;
  }
}
function faceWall(o) {
  if (view !== "3d" || !ready) return;
  let v = camera.position.clone().sub(controls.target);
  if (current.room.poly) {
    let e = segments(current.room).find((e) => e.id === o.wall);
    if (e) {
      let l = Math.hypot(v.x, v.z);
      v.x = -e.dz * l;
      v.z = e.dx * l;
    }
  } else if (o.wall === "right" || o.wall === "left")
    v.x = (o.wall === "right" ? -1 : 1) * Math.max(Math.abs(v.x), 0.4);
  else v.z = (o.wall === "back" ? 1 : -1) * Math.max(Math.abs(v.z), 0.4);
  camera.position.copy(controls.target).add(v);
  controls.update();
  invalidate();
}
function addModule(type, data = null) {
  openPanel();
  history();
  let o = place(type, data);
  current.items.push(o);
  selected = o.id;
  changed();
  if (defs[type].wall) faceWall(o);
  if (!within(o) || current.items.some((b) => overlap(o, b)))
    toast("Añadido: ajusta su posición para evitar solapes");
  else toast(defs[type].name + " añadido");
}
function editSelected(callback, msg) {
  let o = current.items.find((o) => o.id === selected);
  if (!o) return;
  history();
  callback(o);
  changed();
  if (msg) toast(msg);
}
function duplicateSelected() {
  let o = current.items.find((o) => o.id === selected);
  if (!o) return;
  history();
  let n = place(o.type, o);
  current.items.push(n);
  selected = n.id;
  changed();
  toast("Módulo duplicado");
}
function checks() {
  let list = [],
    counts = 0;
  if (current.room.poly) {
    let conflicts = current.items.filter(
      (o, i) =>
        defs[o.type].wall &&
        current.items
          .slice(i + 1)
          .some(
            (v) =>
              defs[v.type].wall &&
              v.wall === o.wall &&
              Math.abs(v.offset - o.offset) < (v.w + o.w) / 2 - 0.001 &&
              v.y < o.y + o.h &&
              o.y < v.y + v.h,
          ),
    );
    if (conflicts.length)
      list.push({
        ok: false,
        title: "Huecos superpuestos",
        detail: "Revisa la posición de las puertas y ventanas en los muros.",
      });
  }
  let outside = current.items.filter((o) => !within(o));
  list.push({
    ok: !outside.length,
    title: "Límites de la estancia y tabiques",
    detail: outside.length
      ? outside.map((o) => nameOf(o)).join(", ") +
        " fuera del perímetro o en conflicto con un muro."
      : "Todos los módulos caben en la habitación.",
  });
  let col = [];
  for (let i = 0; i < current.items.length; i++)
    for (let j = i + 1; j < current.items.length; j++)
      if (overlap(current.items[i], current.items[j]))
        col.push(
          `${defs[current.items[i].type].name} / ${defs[current.items[j].type].name}`,
        );
  list.push({
    ok: !col.length,
    title: "Colisiones entre módulos",
    detail: col.length
      ? `${col.length} solape${col.length === 1 ? "" : "s"}: ${col.slice(0, 5).join("; ")}`
      : "No se han detectado solapes físicos.",
  });
  let [sink, cook, fridge] = ["sink", "cooktop", "fridge"].map((type) =>
    current.items.find(
      (o) =>
        (o.type === type && !(type === "cooktop" && o.noHob)) ||
        (type === "fridge" && o.type === "fridgeColumn" && !o.emptyColumn),
    ),
  );
  if (sink && cook && fridge) {
    let dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    let sides = [dist(sink, cook), dist(cook, fridge), dist(fridge, sink)];
    let good =
      sides.every((v) => v >= 0.8 && v <= 2.8) &&
      sides.reduce((a, b) => a + b, 0) <= 7.9;
    list.push({
      ok: good,
      title: "Triángulo de trabajo",
      detail: `Fregadero–placa: ${fmt(sides[0])} m · placa–frigorífico: ${fmt(sides[1])} m · frigorífico–fregadero: ${fmt(sides[2])} m. Comprobación orientativa.`,
    });
  } else
    list.push({
      ok: false,
      title: "Zona de trabajo incompleta",
      detail:
        "Añade fregadero, placa y frigorífico para comprobar la distribución.",
    });
  let islands = current.items.filter((o) => o.type === "island");
  if (islands.length) {
    let min = Infinity;
    for (let a of islands)
      for (let b of current.items.filter(
        (o) =>
          o.id !== a.id &&
          o.y < 0.3 &&
          ["cabinets", "appliances"].includes(defs[o.type].cat),
      )) {
        let f = footprint(a),
          g = footprint(b),
          dx = Math.max(0, Math.abs(a.x - b.x) - (f.w + g.w) / 2),
          dz = Math.max(0, Math.abs(a.z - b.z) - (f.d + g.d) / 2);
        min = Math.min(min, Math.hypot(dx, dz));
      }
    if (isFinite(min))
      list.push({
        ok: min >= 0.9,
        title: "Paso alrededor de la isla",
        detail: `Separación mínima entre módulos: ${fmt(min)} m. Recomendación orientativa: al menos 90 cm.`,
      });
  }
  return list;
}
function updateUI() {
  $("projectName").textContent = current.name;
  $("itemCount").textContent = current.items.length;
  $("roomLabel").innerHTML =
    `<span></span> ${fmt(current.room.w)} × ${fmt(current.room.d)} m · ${fmt(area(current.room))} m²`;
  $("basic").classList.toggle("active", mode === "basic");
  $("advanced").classList.toggle("active", mode === "advanced");
  $("qualityBtn").innerHTML =
    `Calidad: <b>${quality === "high" ? "Alta" : "Fluida"}</b>`;
  let warn = checks().filter((c) => !c.ok).length;
  $("statusDot").classList.toggle("warn", warn > 0);
  $("checkLabel").textContent = warn
    ? `${warn} aviso${warn === 1 ? "" : "s"}`
    : "Sin avisos";
  updateSelectionUI();
  updateUndo();
}
function thumbnail(canvas, d) {
  const ctx = canvas.getContext("2d");
  const W = 200,
    H = 128;
  canvas.width = W;
  canvas.height = H;
  ctx.clearRect(0, 0, W, H);
  const scale = Math.min(
    65 / (Math.max(d.w, d.d) * 1.1),
    88 / (d.h * 0.92 + d.d * 0.4),
    90,
  );
  const ox = W / 2,
    oy = H * 0.82;
  const p = (x, y, z) => [
    ox + (x - z) * 0.78 * scale,
    oy + (x + z) * 0.34 * scale - y * scale,
  ];
  function poly(points, fill, stroke = "#c7cfc2") {
    ctx.beginPath();
    points.forEach((v, i) => {
      const a = p(...v);
      i ? ctx.lineTo(...a) : ctx.moveTo(...a);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.85;
    ctx.stroke();
  }
  let w = d.w,
    h = d.h,
    z = d.d,
    k = d.kind;
  ctx.fillStyle = "#bdc8b650";
  ctx.beginPath();
  ctx.ellipse(ox, oy + 3, Math.max(28, w * scale * 0.7), 9, 0, 0, 2 * Math.PI);
  ctx.fill();
  let main = "#9aad96",
    left = "#6e8472",
    top = "#e4dfd1";
  if (["washer", "fridge", "hood", "dishwasher", "microwave"].includes(k)) {
    main = "#bec4bf";
    left = "#929d98";
    top = "#e4e6df";
  }
  if (["table", "chair", "stool", "door", "shelf"].includes(k)) {
    main = "#c8ad85";
    left = "#a48964";
    top = "#dfc59e";
  }
  let prism = (x0, x1, y0, y1, z0, z1, a, b, c) => {
    poly(
      [
        [x0, y0, z1],
        [x1, y0, z1],
        [x1, y1, z1],
        [x0, y1, z1],
      ],
      a,
    );
    poly(
      [
        [x1, y0, z1],
        [x1, y0, z0],
        [x1, y1, z0],
        [x1, y1, z1],
      ],
      b,
    );
    poly(
      [
        [x0, y1, z1],
        [x1, y1, z1],
        [x1, y1, z0],
        [x0, y1, z0],
      ],
      c,
    );
  };
  if (k === "plant") {
    prism(
      -w * 0.35,
      w * 0.35,
      0,
      h * 0.32,
      -z * 0.35,
      z * 0.35,
      "#c7ab8e",
      "#ac8c68",
      "#dfc8a9",
    );
    ctx.fillStyle = "#5c805b";
    for (let i = 0; i < 8; i++) {
      let a = p(
        Math.sin(i * 2.4) * w * 0.36,
        h * (0.45 + (i % 3) * 0.17),
        Math.cos(i * 2.4) * z * 0.25,
      );
      ctx.beginPath();
      ctx.ellipse(a[0], a[1], 6, 13, i * 0.8, 0, 2 * Math.PI);
      ctx.fill();
    }
    return;
  }
  if (["table", "chair", "stool"].includes(k)) {
    let sy = k === "chair" ? h * 0.55 : h;
    for (let xx of [-w * 0.4, w * 0.4])
      for (let zz of [-z * 0.38, z * 0.38])
        prism(
          xx - 0.025,
          xx + 0.025,
          0,
          sy,
          zz - 0.025,
          zz + 0.025,
          "#707a70",
          "#4e5e52",
          "#b0aa96",
        );
    prism(-w / 2, w / 2, sy - 0.06, sy, -z / 2, z / 2, main, left, top);
    if (k === "chair")
      prism(-w / 2, w / 2, sy, h, -z / 2, -z / 2 + 0.055, main, left, top);
    return;
  }
  if (k === "fridgeSide") {
    prism(-w / 2, w / 2, 0, h, -z / 2, z / 2, main, left, top);
    return;
  }
  if (k === "window") {
    prism(-w / 2, w / 2, 0, h, -z / 2, z / 2, "#b7cfd5", "#788c8d", "#d5dfe0");
    for (let i of [-w / 2, 0, w / 2])
      prism(
        i - 0.02,
        i + 0.02,
        0,
        h,
        z / 2,
        z / 2 + 0.02,
        "#465750",
        "#45564e",
        "#78847d",
      );
    for (let yy of [0, h])
      prism(
        -w / 2,
        w / 2,
        yy - 0.02,
        yy + 0.02,
        z / 2,
        z / 2 + 0.02,
        "#465750",
        "#45564e",
        "#78847d",
      );
    return;
  }
  if (k === "pendant") {
    prism(
      -0.012,
      0.012,
      h * 0.45,
      h,
      -0.012,
      0.012,
      "#65736d",
      "#47564f",
      "#78857c",
    );
    prism(
      -w / 2,
      w / 2,
      0,
      h * 0.45,
      -z / 2,
      z / 2,
      "#d7c6a9",
      "#b2a288",
      "#e5dbc6",
    );
    return;
  }
  prism(-w / 2, w / 2, 0, h, -z / 2, z / 2, main, left, top);
  function faceRect(x0, x1, y0, y1, fill) {
    poly(
      [
        [x0, y0, z / 2 + 0.004],
        [x1, y0, z / 2 + 0.004],
        [x1, y1, z / 2 + 0.004],
        [x0, y1, z / 2 + 0.004],
      ],
      fill,
      "#66796866",
    );
  }
  if (k === "washer") {
    prism(
      -w / 2,
      w / 2,
      h - 0.035,
      h,
      -z / 2,
      z / 2 + 0.02,
      "#baa994",
      "#afa18f",
      "#f0e9dd",
    );
    let [a, b] = p(0, h * 0.44, z / 2);
    ctx.beginPath();
    ctx.ellipse(
      a,
      b,
      w * 0.265 * scale,
      w * 0.32 * scale,
      0.35,
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = "#405957";
    ctx.fill();
    ctx.strokeStyle = "#818e89";
    ctx.lineWidth = 3;
    ctx.stroke();
    faceRect(0.1 * w, 0.39 * w, 0.8 * h, 0.9 * h, "#364345");
  } else if (k === "fridgeColumn") {
    faceRect(-w * 0.46, w * 0.46, 0.01, h * 0.84, "#93a3a6");
    faceRect(-w * 0.46, w * 0.46, h * 0.28, h * 0.29, "#384748");
    faceRect(w * 0.32, w * 0.36, h * 0.43, h * 0.71, "#384748");
    faceRect(-0.005, 0.005, h * 0.84, h, "#384748");
  } else if (k === "combo") {
    for (let [a, b] of [
      [0.34, 0.6],
      [0.61, 0.78],
    ]) {
      faceRect(-0.48 * w, 0.48 * w, a * h, b * h, "#212b2d");
      faceRect(-0.39 * w, 0.39 * w, (a + 0.02) * h, (b - 0.04) * h, "#607572");
      faceRect(-0.32 * w, 0.32 * w, (b - 0.03) * h, (b - 0.02) * h, "#c0cbc7");
    }
  } else if (k === "drawers") {
    for (let i = 0; i < 3; i++) {
      faceRect(
        -w / 2 + 0.012,
        w / 2 - 0.012,
        h * (0.075 + i * 0.3),
        h * (0.36 + i * 0.3),
        main,
      );
      faceRect(
        -w * 0.13,
        w * 0.13,
        h * (0.32 + i * 0.3),
        h * (0.345 + i * 0.3),
        "#4d5d50",
      );
    }
  } else if (
    k === "cooktop" ||
    k === "ovenTall" ||
    k === "microwave" ||
    k === "glass"
  ) {
    faceRect(-w * 0.42, w * 0.42, h * 0.15, h * 0.73, "#4e625d");
    faceRect(-w * 0.34, w * 0.34, h * 0.72, h * 0.76, "#223b32");
    if (k === "glass") {
      faceRect(-w * 0.42, w * 0.42, h * 0.08, h * 0.92, "#a2bfca");
      for (let j of [1, 2])
        faceRect(
          -w * 0.42,
          w * 0.42,
          h * (0.08 + 0.28 * j - 0.015),
          h * (0.08 + 0.28 * j + 0.015),
          main,
        );
      faceRect(-w * 0.02, w * 0.02, h * 0.08, h * 0.92, main);
    }
    if (d.ovenDrawer) {
      faceRect(-w * 0.47, w * 0.47, h * 0.06, h * 0.25, main);
      faceRect(-w * 0.22, w * 0.22, h * 0.18, h * 0.21, "#283e37");
    }
    if (k === "cooktop")
      poly(
        [
          [-w * 0.36, h + 0.008, -z * 0.36],
          [w * 0.36, h + 0.008, -z * 0.36],
          [w * 0.36, h + 0.008, z * 0.36],
          [-w * 0.36, h + 0.008, z * 0.36],
        ],
        "#3c4b46",
        "#2a3631",
      );
  } else if (k === "sink") {
    poly(
      [
        [-w * 0.34, h + 0.008, -z * 0.28],
        [w * 0.34, h + 0.008, -z * 0.28],
        [w * 0.34, h + 0.008, z * 0.28],
        [-w * 0.34, h + 0.008, z * 0.28],
      ],
      "#758a84",
      "#54665e",
    );
    prism(
      -0.018,
      0.018,
      h,
      h + 0.2,
      -0.11,
      -0.077,
      "#a4b3ad",
      "#788d83",
      "#d7ded9",
    );
  } else if (k === "fridge") {
    faceRect(-w * 0.48, w * 0.48, h * 0.32, h * 0.97, "#c5cac6");
    faceRect(-w * 0.48, w * 0.48, 0.02, h * 0.31, "#b7c0ba");
    faceRect(-w * 0.37, -w * 0.31, h * 0.47, h * 0.7, "#778980");
  } else {
    faceRect(-w * 0.47, w * 0.47, h * 0.08, h * 0.92, main);
    faceRect(-w * 0.12, w * 0.12, h * 0.79, h * 0.83, "#4f6053");
    if (w > 0.73) faceRect(-0.005, 0.005, h * 0.09, h * 0.92, "#657665");
  }
}
function renderCatalog() {
  const c = $("catalog");
  c.replaceChildren();
  if (tab === "materials") {
    surfaces(c);
    return;
  }
  for (let d of CATALOG.filter((x) => x.cat === tab)) {
    let card = document.createElement("button");
    card.className = "catalog-card";
    card.innerHTML = `<div class="thumb"><canvas aria-hidden="true"></canvas></div><strong>${esc(d.name)}</strong><small>${mm(d.w)} × ${mm(d.d)} mm</small><span class="plus">+</span>`;
    thumbnail(card.querySelector("canvas"), d);
    if (models[d.id]) {
      card.querySelector("small").textContent = "6 modelos";
      card.onclick = () => choose(d.id);
    } else card.onclick = () => addModule(d.id);
    c.append(card);
    if (d.id === "cooktop") {
      const withDrawer = card.cloneNode(true);
      withDrawer.querySelector("strong").textContent = "Horno con cajón";
      withDrawer.querySelector("small").textContent = "Vitro opcional";
      thumbnail(withDrawer.querySelector("canvas"), { ...d, ovenDrawer: true });
      withDrawer.onclick = () =>
        addModule("cooktop", { ...d, ovenDrawer: true });
      c.append(withDrawer);
    }
  }
}
function swatches(key, selectedColor, callback) {
  let el = document.createElement("div");
  el.className = "swatches";
  for (let [label, color] of FINISHES[key]) {
    const b = document.createElement("button");
    b.className = "swatch" + (selectedColor === color ? " active" : "");
    let sample = document.createElement("span");
    sample.className = "swatch-color";
    sample.style.backgroundColor = color;
    if (
      (key === "floor" && ["Nogal", "Roble claro"].includes(label)) ||
      label === "Roble" ||
      label === "Nogal"
    )
      sample.style.backgroundImage =
        "repeating-linear-gradient(90deg, transparent 0px, #462d1b14 2px, transparent 4px, transparent 8px)";
    if (label === "Mármol")
      sample.style.backgroundImage =
        "repeating-linear-gradient(135deg, transparent 0px, #999b991c 3px, transparent 6px, transparent 24px)";
    b.append(sample, document.createTextNode(label));
    b.onclick = () => callback(label, color);
    el.append(b);
  }
  return el;
}
function showSheet(title, html) {
  openPanel();
  $("toast").classList.remove("show");
  $("sheet").classList.toggle("drawing", title === "Muros y perímetro");
  $("sheetTitle").textContent = title;
  $("sheetBody").innerHTML = html;
  $("overlay").hidden = false;
  $("sheetBody").scrollTop = 0;
  return $("sheetBody");
}
function closeSheet() {
  $("overlay").hidden = true;
  $("sheetBody").innerHTML = "";
}
function field(
  label,
  id,
  value,
  type = "number",
  min = null,
  max = null,
  step = null,
) {
  return `<div class="field"><label for="${id}">${label}</label><input id="${id}" type="${type}" value="${esc(value)}" ${min !== null ? `min="${min}"` : ""} ${max !== null ? `max="${max}"` : ""} ${step !== null ? `step="${step}"` : ""} ${type === "number" ? 'inputmode="decimal"' : ""}></div>`;
}
function number(id, min, max) {
  let elm = $(id),
    v = Number(elm.value);
  if (!elm.value.trim() || !Number.isFinite(v) || v < min || v > max) {
    elm.focus();
    toast(`Valor válido: ${min}–${max}`);
    throw new Error("invalid");
  }
  return v;
}
function formAction(id, fun) {
  $(id).onclick = () => {
    try {
      fun();
    } catch (e) {
      if (e.message !== "invalid") console.error(e);
    }
  };
}
function roomSheet() {
  let r = current.room;
  showSheet(
    "Estancia",
    `<p>Define las medidas interiores exactas de tu cocina.</p><div class="fields three">${field("Ancho · mm", "rw", mm(r.w), "number", 1500, 12000, 10)}${field("Fondo · mm", "rd", mm(r.d), "number", 1500, 12000, 10)}${field("Altura · mm", "rh", mm(r.h), "number", 1800, 5000, 10)}</div><div class="metric-strip"><div class="metric"><small>Superficie</small><strong id="roomArea">${fmt(area(r))} m²</strong></div><div class="metric"><small>Perímetro</small><strong id="roomPerim">${fmt(lengthOf(r))} m</strong></div><div class="metric"><small>Volumen</small><strong id="roomVol">${fmt(area(r) * r.h)} m³</strong></div></div>${mode === "advanced" ? `<div class="field"><label for="grid">Ajuste de rejilla</label><select id="grid"><option value="0.005">5 mm</option><option value="0.01">10 mm</option><option value="0.05">50 mm</option><option value="0.10">100 mm</option></select></div><div class="field"><label for="handle">Tiradores</label><select id="handle"><option value="bar">Barra negra</option><option value="knob">Pomo</option><option value="none">Sin tirador visible</option></select></div>` : "<p>En el modo avanzado puedes configurar la rejilla y los tiradores.</p>"}<div class="form-actions"><button id="cancelRoom" class="outline">Cancelar</button><button id="applyRoom" class="primary">Aplicar</button></div>`,
  );
  if (mode === "advanced") {
    $("grid").value = String(r.grid || 0.05);
    $("handle").value = r.handle || "bar";
  }
  for (let id of ["rw", "rd", "rh"])
    $(id).oninput = () => {
      let [a, b, c] = ["rw", "rd", "rh"].map((k) => Number($(k).value) / 1000);
      $("roomArea").textContent = fmt(area({ ...r, w: a, d: b })) + " m²";
      $("roomPerim").textContent = fmt(lengthOf({ ...r, w: a, d: b })) + " m";
      $("roomVol").textContent = fmt(area({ ...r, w: a, d: b }) * c) + " m³";
    };
  $("cancelRoom").onclick = closeSheet;
  formAction("applyRoom", () => {
    let w = number("rw", 1500, 12000) / 1000,
      d = number("rd", 1500, 12000) / 1000,
      h = number("rh", 1800, 5000) / 1000;
    history();
    let old = copy(r);
    Object.assign(r, { w, d, h });
    for (let e of r.parts || []) e.h = Math.min(h, e.h === old.h ? h : e.h);
    if (mode === "advanced") {
      r.grid = Number($("grid").value);
      r.handle = $("handle").value;
    }
    for (let o of current.items) {
      if (defs[o.type].wall) alignWall(o);
      else {
        let f = footprint(o),
          oldBack = Math.abs(o.z - f.d / 2 + old.d / 2) < 0.03,
          oldFront = Math.abs(o.z + f.d / 2 - old.d / 2) < 0.03,
          oldLeft = Math.abs(o.x - f.w / 2 + old.w / 2) < 0.03,
          oldRight = Math.abs(o.x + f.w / 2 - old.w / 2) < 0.03;
        if (oldBack) o.z = -d / 2 + f.d / 2;
        if (oldFront) o.z = d / 2 - f.d / 2;
        if (oldLeft) o.x = -w / 2 + f.w / 2;
        if (oldRight) o.x = w / 2 - f.w / 2;
        o.x = clamp(
          o.x,
          -Math.max(0, w / 2 - f.w / 2),
          Math.max(0, w / 2 - f.w / 2),
        );
        o.z = clamp(
          o.z,
          -Math.max(0, d / 2 - f.d / 2),
          Math.max(0, d / 2 - f.d / 2),
        );
      }
    }
    changed();
    fitCamera(true);
    closeSheet();
    toast("Estancia actualizada");
  });
}
function alignWall(o) {
  if (current.room.poly) return attach(o);
  let r = current.room;
  o.d = 0.105;
  if (o.wall === "left") {
    o.x = -r.w / 2 - o.d / 2;
    o.rot = 90;
    o.z = clamp(
      o.z,
      -Math.max(0, r.d / 2 - o.w / 2),
      Math.max(0, r.d / 2 - o.w / 2),
    );
  } else if (o.wall === "right") {
    o.x = r.w / 2 + o.d / 2;
    o.rot = 270;
    o.z = clamp(
      o.z,
      -Math.max(0, r.d / 2 - o.w / 2),
      Math.max(0, r.d / 2 - o.w / 2),
    );
  } else if (o.wall === "front") {
    o.z = r.d / 2 + o.d / 2;
    o.rot = 180;
    o.x = clamp(
      o.x,
      -Math.max(0, r.w / 2 - o.w / 2),
      Math.max(0, r.w / 2 - o.w / 2),
    );
  } else {
    o.wall = "back";
    o.z = -r.d / 2 - o.d / 2;
    o.rot = 0;
    o.x = clamp(
      o.x,
      -Math.max(0, r.w / 2 - o.w / 2),
      Math.max(0, r.w / 2 - o.w / 2),
    );
  }
}
function fridgeControls(o) {
  const group = document.createElement("div");
  group.innerHTML =
    '<div class="section-label">Añadir a la nevera</div><div class="chip-row"><button id="sideLeft">Costado izquierdo</button><button id="sideRight">Costado derecho</button><button id="aboveFridge">Alto de nevera</button></div>';
  $("sheetBody").prepend(group);
  for (const [id, side] of [
    ["sideLeft", -1],
    ["sideRight", 1],
    ["aboveFridge", 0],
  ]) {
    $(id).onclick = () => {
      const y = o.y + o.h + 0.02;
      const height = Math.min(0.38, current.room.h - y);
      if (!side && height < 0.15)
        return toast(
          "Faltan 150 mm libres sobre la nevera y 20 mm de separación",
        );
      const rad = (o.rot * Math.PI) / 180,
        distance = (side * (o.w + 0.018)) / 2;
      const part = item(
        side ? "fridgeSide" : "fridgeTop",
        o.x + distance * Math.cos(rad),
        o.z - distance * Math.sin(rad),
        o.rot,
        {
          d: o.d,
          w: side ? 0.018 : o.w,
          y: side ? o.y : y,
          h: side ? Math.max(o.h, y + height - o.y) : height,
        },
      );
      if (!within(part) || current.items.some((b) => overlap(part, b, 1e-8)))
        return toast(
          side
            ? "Deja 18 mm libres en ese lado de la nevera"
            : "No hay espacio libre sobre la nevera",
        );
      history();
      current.items.push(part);
      closeSheet();
      changed();
      toast(nameOf(part) + " añadido");
    };
  }
}
function objectSheet() {
  let o = current.items.find((o) => o.id === selected);
  if (!o) return;
  let wall = defs[o.type].wall;
  showSheet(
    nameOf(o),
    `<p>${mode === "advanced" ? "Dimensiones, posición exacta y elevación de este módulo." : "Arrastra X, Y o Z en la selección, o escribe las medidas en milímetros."}</p><div class="fields three">${field("Ancho · mm", "ow", mm(o.w), "number", 80, 5000, 5)}${field("Fondo · mm", "od", mm(o.d), "number", 20, 3000, 5)}${field("Alto · mm", "oh", mm(o.h), "number", 20, 4000, 5)}</div>${wall ? `<div class="field"><label for="wallSide">Pared</label><select id="wallSide"><option value="back">Fondo</option><option value="left">Izquierda</option><option value="right">Derecha</option><option value="front">Frente</option></select></div>` : ""}<div class="section-label">Posición · X y Z desde el centro, Y desde el suelo</div>${wall ? field("Desplazamiento horizontal · mm", "wallPos", mm(o.wall === "left" || o.wall === "right" ? o.z : o.x), "number", -6000, 6000, 5) : `<div class="fields">${field("X · mm", "ox", mm(o.x), "number", -6000, 6000, 5)}${field("Z · mm", "oz", mm(o.z), "number", -6000, 6000, 5)}</div>`}<div class="fields">${field("Y · Altura desde el suelo · mm", "oy", mm(o.y), "number", 0, 5000, 5)}${!wall ? '<div class="field"><label for="angle">Rotación</label><select id="angle"><option value="0">0°</option><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select></div>' : ""}</div>${!wall ? '<div class="chip-row"><button id="nBack">Pegar al fondo</button><button id="nLeft">Pegar a izquierda</button><button id="nRight">Pegar a derecha</button><button id="nCenter">Centrar</button></div>' : ""}<div class="field"><label for="objectFinish">Acabado del mueble</label><select id="objectFinish"><option value="">Acabado general</option>${FINISHES.cabinet.map(([label, color]) => `<option value="${color}">${label}</option>`).join("")}</select></div><div class="form-actions"><button id="cancelObj" class="outline">Cancelar</button><button id="applyObj" class="primary">Aplicar cambios</button></div>`,
  );
  settings(o);
  if (wall) {
    $("od").value = mm(o.leafDepth ?? 0.03);
    $("od").min = 10;
    $("od").max = 200;
    $("od").step = 1;
    document.querySelector('label[for="od"]').textContent = "Grosor hoja · mm";
  }
  if (o.type === "fridgeSide") {
    $("ow").min = 10;
    $("ow").step = 1;
  }
  if (["drawers", "cooktop"].includes(o.type)) {
    const row = document.createElement("div");
    row.className = "field";
    row.innerHTML =
      '<label for="drawerDesign">Diseño del cajón</label><select id="drawerDesign">' +
      frontNames
        .map((name, i) => '<option value="' + i + '">' + name + "</option>")
        .join("") +
      "</select>";
    $("sheetBody").prepend(row);
    $("drawerDesign").value = frontStyle(o);
  }
  if (["cooktop", "ovenTall", "combo"].includes(o.type)) {
    const row = document.createElement("label");
    row.className = "oven-option";
    row.innerHTML =
      '<input id="ovenDrawer" type="checkbox"> Cajón debajo del horno';
    $("sheetBody").prepend(row);
    $("ovenDrawer").checked = !!o.ovenDrawer;
  }
  if (o.type === "fridgeColumn") {
    $("sheetBody").insertAdjacentHTML(
      "afterbegin",
      field(
        "Altura del hueco · mm",
        "openingH",
        mm(o.openingH ?? Math.min(2.07, o.h - 0.26)),
        "number",
        500,
        3900,
        1,
      ) +
        '<label class="oven-option"><input id="emptyColumn" type="checkbox"> Solo columna, sin frigorífico</label>',
    );
    $("emptyColumn").checked = !!o.emptyColumn;
  }
  if ($("ovenDrawer")) {
    const a = applianceSizes(o);
    $("sheetBody").querySelector("p").textContent =
      "Medidas exteriores del mueble · mm";
    const sizes = (prefix, title) =>
      '<div class="section-label">' +
      title +
      ' · mm</div><div class="fields three">' +
      ["W", "D", "H"]
        .map((key, i) =>
          field(
            ["Ancho", "Fondo", "Alto"][i],
            prefix + key,
            mm(a[prefix + key]),
            "number",
            1,
            5000,
            1,
          ),
        )
        .join("") +
      "</div>";
    $("ovenDrawer").parentElement.insertAdjacentHTML(
      "afterend",
      sizes("oven", "Horno") +
        (o.type === "cooktop"
          ? '<label class="oven-option"><input id="useHob" type="checkbox"> Incluir vitrocerámica</label><div id="hobOptions">' +
            sizes("hob", "Vitrocerámica") +
            "</div>"
          : ""),
    );
    if ($("useHob")) {
      $("useHob").checked = !o.noHob;
      $("useHob").onchange = () => {
        $("hobOptions").hidden = !$("useHob").checked;
      };
      $("useHob").onchange();
    }
  }
  if (o.type === "fridge") fridgeControls(o);
  if (models[o.type]) {
    let b = document.createElement("button");
    b.className = "outline";
    b.style.marginBottom = "12px";
    b.textContent = "Cambiar modelo · 6 opciones";
    b.id = "switchModel";
    b.onclick = () => choose(o.type, true);
    $("sheetBody").prepend(b);
  }
  if (o.color && !FINISHES.cabinet.some((v) => v[1] === o.color))
    $("objectFinish").add(new Option("Personalizado", o.color));
  $("objectFinish").value = o.color || "";
  if (defs[o.type].cat === "appliances") {
    document.querySelector('label[for="objectFinish"]').textContent =
      "Color del electrodoméstico";
    $("objectFinish").options[0].text = "Original";
  }
  if (wall && current.room.poly) {
    $("wallSide").innerHTML = segments(current.room)
      .map(
        (e) =>
          '<option value="' +
          e.id +
          '">' +
          (e.inner ? "Tabique " : "Muro ") +
          (+e.id.slice(1) + 1) +
          " · " +
          mm(e.L) +
          " mm</option>",
      )
      .join("");
    $("wallPos").value = mm(o.offset || 0);
  }
  if (wall) $("wallSide").value = o.wall || "back";
  if ($("angle")) $("angle").value = String(rotation(o));
  if ($("nBack")) {
    let position = (where) => {
      let a = Number($("ow").value) / 1000,
        b = Number($("od").value) / 1000;
      let r = current.room;
      if (where === "back") {
        $("angle").value = "0";
        $("oz").value = mm(-r.d / 2 + b / 2);
      }
      if (where === "left") {
        $("angle").value = "90";
        $("ox").value = mm(-r.w / 2 + b / 2);
      }
      if (where === "right") {
        $("angle").value = "270";
        $("ox").value = mm(r.w / 2 - b / 2);
      }
      if (where === "center") {
        $("ox").value = "0";
        $("oz").value = "0";
      }
    };
    $("nBack").onclick = () => position("back");
    $("nLeft").onclick = () => position("left");
    $("nRight").onclick = () => position("right");
    $("nCenter").onclick = () => position("center");
  }
  $("cancelObj").onclick = closeSheet;
  formAction("applyObj", () => {
    let w = number("ow", o.type === "fridgeSide" ? 10 : 80, 5000) / 1000,
      d = wall ? o.d : number("od", 20, 3000) / 1000,
      h = number("oh", 20, 4000) / 1000,
      vals = {
        ...readSettings(o),
        ...($("objectFinish").value !== (o.color || "")
          ? { finish: null }
          : {}),
        w,
        d,
        h,
        color: $("objectFinish").value || null,
      };
    if ($("openingH")) {
      if (w < 0.3 || h < 0.62 || d < 0.2)
        return toast("La columna necesita al menos 300 × 200 × 620 mm");
      vals.openingH = number("openingH", 500, mm(h) - 120) / 1000;
      vals.emptyColumn = $("emptyColumn").checked;
    }
    if ($("ovenDrawer")) {
      vals.ovenDrawer = $("ovenDrawer").checked;
      const limit = applianceSizes({ ...o, ...vals, ovenH: 5 }).ovenH;
      if (limit < 0.2 || w < 0.2 || d < 0.1)
        return toast("El módulo es demasiado pequeño para el horno");
      vals.ovenW = number("ovenW", 200, mm(w)) / 1000;
      vals.ovenD = number("ovenD", 100, mm(d)) / 1000;
      vals.ovenH =
        number("ovenH", 200, Math.floor(limit * 1000 + 0.0001)) / 1000;
      if ($("useHob")) {
        vals.noHob = !$("useHob").checked;
        if (!vals.noHob) {
          vals.hobW = number("hobW", 100, mm(w)) / 1000;
          vals.hobD = number("hobD", 100, mm(d)) / 1000;
          vals.hobH = number("hobH", 1, 100) / 1000;
        }
      }
    }
    if ($("drawerDesign")) vals.style = Number($("drawerDesign").value);
    if (o.type === "washer") vals.worktopIncluded = true;
    if (wall) {
      vals.leafDepth = number("od", 10, 200) / 1000;
      vals.wall = $("wallSide").value;
      let n = number("wallPos", -6000, 6000) / 1000;
      vals.y = number("oy", 0, 5000) / 1000;
      if (current.room.poly) vals.offset = n;
      if (["left", "right"].includes(vals.wall)) vals.z = n;
      else vals.x = n;
    } else {
      vals.x = number("ox", -6000, 6000) / 1000;
      vals.z = number("oz", -6000, 6000) / 1000;
      vals.y = number("oy", 0, 5000) / 1000;
      vals.rot = Number($("angle").value);
      const next = { ...o, ...vals };
      if (
        ["x", "y", "z", "w", "h", "d"].some((k) => mm(next[k]) !== mm(o[k])) ||
        vals.rot !== o.rot
      ) {
        if (
          !within(next) ||
          next.y + next.h > current.room.h + 1e-8 ||
          current.items.some((b) => overlap(next, b, 1e-8))
        ) {
          toast("No hay espacio libre en esa posición");
          return;
        }
      }
    }
    editSelected((item) => {
      Object.assign(item, vals);
      if (wall) alignWall(item);
    }, "Módulo actualizado");
    if (wall) faceWall(o);
    closeSheet();
  });
}
function checkSheet() {
  let list = checks();
  showSheet(
    "Verificar diseño",
    `<p>Revisión orientativa de la distribución. Comprueba las instalaciones y las especificaciones del fabricante antes de encargar los muebles.</p>${list.map((c) => `<div class="check-row"><span class="check-icon ${c.ok ? "" : "warning"}">${c.ok ? "✓" : "!"}</span><div><strong>${esc(c.title)}</strong><p>${esc(c.detail)}</p></div></div>`).join("")}<div class="form-actions"><button id="checkClose" class="primary">Volver al diseño</button></div>`,
  );
  $("checkClose").onclick = closeSheet;
}
function grouped() {
  let m = new Map();
  for (let o of current.items) {
    let k = [
      o.type,
      o.variant,
      ...extraSizes.map((key) => o[key]),
      o.emptyColumn,
      o.noHob,
      o.ovenDrawer,
      frontStyle(o),
      mm(o.w),
      mm(o.d),
      mm(o.h),
      mm(o.y),
      o.color || current.room.cabinet,
    ].join(":");
    if (m.has(k)) m.get(k).qty++;
    else m.set(k, { o, qty: 1 });
  }
  return [...m.values()];
}
function summarySheet() {
  let r = current.room,
    groups = grouped();
  let cabinets = current.items.filter(
    (o) => defs[o.type].cat === "cabinets",
  ).length;
  let counters = current.items
    .filter((o) =>
      [
        "base",
        "corner",
        "washer",
        "drawers",
        "sink",
        "island",
        "cooktop",
        "dishwasher",
      ].includes(o.type),
    )
    .reduce((acc, o) => acc + o.w * o.d, 0);
  showSheet(
    "Lista de módulos",
    `<div class="metric-strip"><div class="metric"><small>Elementos</small><strong>${current.items.length}</strong></div><div class="metric"><small>Muebles</small><strong>${cabinets}</strong></div><div class="metric"><small>Encimera</small><strong>${fmt(counters)} m²</strong></div></div><p>Inventario de módulos y medidas. No incluye despiece industrial ni precio de fabricación.</p>${groups.length ? groups.map(({ o, qty }) => `<button class="data-row module-row" data-module="${esc(o.id)}"><div><strong>${esc(nameOf(o))}</strong><small>${mm(o.w)} × ${mm(o.d)} × ${mm(o.h)} mm</small></div><span class="qty">${qty} ud.</span></button>`).join("") : "<p>No hay módulos en el proyecto.</p>"}<div class="form-actions"><button class="outline" id="csvExport">Exportar CSV</button><button class="primary" id="summaryClose">Cerrar</button></div>`,
  );
  $("summaryClose").onclick = closeSheet;
  $("csvExport").onclick = exportCsv;
  $("sheetBody")
    .querySelectorAll("[data-module]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          select(b.dataset.module);
          closeSheet();
        }),
    );
}
function safeName() {
  return (
    current.name
      .replace(/[^\p{L}\p{N}\-_. ]/gu, "")
      .trim()
      .replace(/ +/g, "-") || "cocina"
  );
}
function bytesBase64(text) {
  let bytes = new TextEncoder().encode(text),
    s = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.slice(i, i + 0x8000));
  return btoa(s);
}
function download(name, mime, data, alreadyBase64 = false) {
  let base64 = alreadyBase64 ? data : bytesBase64(data);
  if (window.AndroidBridge) {
    try {
      AndroidBridge.saveFile(name, mime, base64);
      return;
    } catch (e) {
      console.error(e);
      toast("No se pudo abrir la exportación");
      return;
    }
  }
  let a = document.createElement("a");
  let b = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)),
    url = URL.createObjectURL(new Blob([b], { type: mime }));
  a.download = name;
  a.href = url;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast("Archivo preparado");
}
function exportCsv() {
  const quote = (v) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
  let rows = [
    [
      "Módulo",
      "Cantidad",
      "Ancho (mm)",
      "Fondo (mm)",
      "Alto (mm)",
      "Elevación (mm)",
      "Acabado",
    ],
    ...grouped().map(({ o, qty }) => [
      nameOf(o),
      qty,
      mm(o.w),
      mm(defs[o.type].wall ? (o.leafDepth ?? 0.03) : o.d),
      mm(o.h),
      mm(o.y),
      o.color || current.room.cabinet,
    ]),
  ];
  download(
    `${safeName()}-modulos.csv`,
    "text/csv",
    "\uFEFF" + rows.map((row) => row.map(quote).join(";")).join("\n"),
  );
}
function exportProject() {
  download(
    `${safeName()}.cocina.json`,
    "application/json",
    JSON.stringify(
      { format: "CocinaStudio", version: 1, project: current },
      null,
      2,
    ),
  );
}
function capture() {
  if (!ready) {
    toast("Vista 3D no disponible");
    return;
  }
  try {
    renderFrame();
    let source = renderer.domElement;
    if (view === "2d") {
      let composite = document.createElement("canvas");
      composite.width = source.width;
      composite.height = source.height;
      let ctx = composite.getContext("2d");
      ctx.drawImage(source, 0, 0);
      ctx.drawImage($("planOverlay"), 0, 0, composite.width, composite.height);
      source = composite;
    }
    let data = source.toDataURL("image/png").split(",")[1];
    download(`${safeName()}-${view}.png`, "image/png", data, true);
  } catch (e) {
    toast("No se pudo generar la imagen");
  }
}
function projectsSheet() {
  showSheet(
    "Mis proyectos",
    `<div class="form-actions" style="margin:0 0 15px"><button class="primary" id="newProject">＋ Nuevo proyecto</button><button class="outline" id="importProject">Importar JSON</button></div><div class="project-list">${db.projects.map((p) => `<div class="project-item ${p.id === current.id ? "current" : ""}"><button data-open="${esc(p.id)}"><strong>${esc(p.name)}</strong><small>${fmt(area(p.room))} m² · ${p.items.length} elementos</small></button>${db.projects.length > 1 ? `<button class="trash" aria-label="Eliminar proyecto" data-remove="${esc(p.id)}">×</button>` : ""}</div>`).join("")}</div>`,
  );
  if (drive) {
    const login = document.createElement("button");
    login.className = "menu-row";
    login.id = "googleProfile";
    login.innerHTML = account
      ? `<span>${esc(account)}<small>${esc(cloudState || (drive.linked() ? "Google Drive · Vinculado" : "Configurar Google Drive"))}</small></span><span>›</span>`
      : "<span>Continuar con Google<small>Cuenta y proyectos en Drive</small></span><span>›</span>";
    login.onclick = profileSheet;
    $("sheetBody").prepend(login);
  }
  $("newProject").onclick = newProjectSheet;
  $("importProject").onclick = importFile;
  $("sheetBody")
    .querySelectorAll("[data-open]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          save();
          current = db.projects.find((p) => p.id === b.dataset.open);
          selected = null;
          undoStack = [];
          redoStack = [];
          changed();
          fitCamera(true);
          closeSheet();
          toast("Proyecto abierto");
        }),
    );
  $("sheetBody")
    .querySelectorAll("[data-remove]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          let id = b.dataset.remove,
            p = db.projects.find((p) => p.id === id);
          showSheet(
            "Eliminar proyecto",
            `<p>¿Eliminar «${esc(p.name)}»? Esta acción no se puede deshacer.</p><div class="form-actions"><button id="cancelDel" class="outline">Cancelar</button><button id="confirmDel" class="primary">Eliminar</button></div>`,
          );
          $("cancelDel").onclick = projectsSheet;
          $("confirmDel").onclick = () => {
            db.projects = db.projects.filter((p) => p.id !== id);
            if (current.id === id) {
              current = db.projects[0];
              selected = null;
              undoStack = [];
              redoStack = [];
              changed();
              fitCamera(true);
            }
            save();
            projectsSheet();
            toast("Proyecto eliminado");
          };
        }),
    );
}
function newProjectSheet() {
  showSheet(
    "Nuevo proyecto",
    `<p>Empieza de cero o genera una distribución para adaptar a tu estancia.</p>${field("Nombre", "newName", "Mi cocina", "text")}<div class="fields three">${field("Ancho · mm", "newW", 4800, "number", 1500, 12000, 10)}${field("Fondo · mm", "newD", 3800, "number", 1500, 12000, 10)}${field("Altura · mm", "newH", 2650, "number", 1800, 5000, 10)}</div><div class="field"><label for="layout">Distribución</label><select id="layout"><option value="empty">Estancia vacía</option><option value="line">Lineal</option><option value="l">En L</option><option value="u">En U</option><option value="island">Con isla</option></select></div><div class="form-actions"><button id="cancelNew" class="outline">Cancelar</button><button id="createNew" class="primary">Crear diseño</button></div>`,
  );
  if (account && !drive.linked()) {
    $("sheetBody").querySelector("p").textContent =
      "Se guardará en este dispositivo. Elige tu carpeta privada de Google Drive al crear el proyecto para guardar también los diseños de esta cuenta cada 30 segundos.";
  }
  $("cancelNew").onclick = projectsSheet;
  formAction("createNew", () => {
    let name = $("newName").value.trim().slice(0, 70) || "Mi cocina",
      w = number("newW", 1500, 12000) / 1000,
      d = number("newD", 1500, 12000) / 1000,
      h = number("newH", 1800, 5000) / 1000,
      layout = $("layout").value;
    save();
    let p = projectTemplate(name, layout, w, d, h);
    p.items = p.items.filter((o) => within(o, p.room));
    db.projects.push(p);
    current = p;
    selected = null;
    undoStack = [];
    redoStack = [];
    changed();
    fitCamera(true);
    closeSheet();
    flushProjects();
    toast("Proyecto creado");
    if (account && !drive.linked() && !inFlight) pickDrive(true);
  });
}
function importFile() {
  if (window.AndroidBridge) {
    AndroidBridge.openProject();
    return;
  }
  let inp = document.createElement("input");
  inp.type = "file";
  inp.accept = "application/json,.json";
  inp.onchange = async () => {
    if (inp.files[0]) {
      try {
        importData(await inp.files[0].text());
      } catch (e) {
        toast("Archivo no válido");
      }
    }
  };
  inp.click();
}
function decodeProject(data) {
  let p = data.project;
  if (
    data.format !== "CocinaStudio" ||
    data.version !== 1 ||
    !p ||
    !p.room ||
    !Array.isArray(p.items) ||
    p.items.length > 300
  )
    throw new Error("invalid");
  let r = { ...defaultRoom(), ...p.room };
  if (![0, 1, 2].includes(r.frontStyle)) delete r.frontStyle;
  if (
    ![r.w, r.d, r.h].every(Number.isFinite) ||
    r.w < 1.5 ||
    r.w > 12 ||
    r.d < 1.5 ||
    r.d > 12 ||
    r.h < 1.8 ||
    r.h > 5
  )
    throw new Error("invalid");
  for (let key of ["cabinet", "counter", "floor", "wall"])
    if (!/^#[\da-f]{6}$/i.test(r[key])) r[key] = defaultRoom()[key];
  if (!validShape(r)) throw Error("invalid");
  let newItems = p.items.map((o) => {
    if (
      !Object.prototype.hasOwnProperty.call(defs, o.type) ||
      ![o.x, o.z, o.w, o.d, o.h, o.y, o.rot].every(Number.isFinite) ||
      o.w < (o.type === "fridgeSide" ? 0.01 : 0.04) ||
      o.w > 5 ||
      o.d < 0.015 ||
      o.d > 3 ||
      o.h < 0.015 ||
      o.h > 4 ||
      Math.abs(o.x) > 15 ||
      Math.abs(o.z) > 15 ||
      o.y < 0 ||
      o.y > 5
    )
      throw new Error("invalid");
    return {
      id: uid(),
      type: o.type,
      x: o.x,
      z: o.z,
      rot: Math.round(o.rot / 90) * 90,
      w: o.w,
      d: o.d,
      h: o.h,
      y: o.y,
      color: /^#[\da-f]{6}$/i.test(o.color || "") ? o.color : null,
      style:
        [0, 1, 2, 3].includes(o.style) || (o.type === "glass" && o.style === 4)
          ? o.style
          : undefined,
      ...moduleOptions(o),
      ovenDrawer: !!o.ovenDrawer,
      worktopIncluded: !!o.worktopIncluded,
      angle: clamp(Number(o.angle) || 0, 0, 105),
      right: !!o.right,
      out: !!o.out,
      trim: o.trim !== false,
      finish: Object.prototype.hasOwnProperty.call(textures, o.finish)
        ? o.finish
        : null,
      variant:
        Number.isInteger(o.variant) && models[o.type]?.[o.variant]
          ? o.variant
          : undefined,
      offset: Number.isFinite(o.offset) ? o.offset : 0,
      wall:
        r.poly && segments(r).some((e) => e.id === o.wall)
          ? o.wall
          : ["left", "right", "back", "front"].includes(o.wall)
            ? o.wall
            : "back",
    };
  });
  return {
    id: uid(),
    name: String(p.name || "Proyecto importado").slice(0, 70),
    room: r,
    items: newItems,
    updated: Date.now(),
  };
}
function importData(raw) {
  try {
    const project = decodeProject(JSON.parse(raw));
    save();
    current = project;
    for (let o of current.items) if (defs[o.type].wall) alignWall(o);
    db.projects.push(current);
    undoStack = [];
    redoStack = [];
    selected = null;
    changed();
    fitCamera(true);
    closeSheet();
    toast("Proyecto importado");
  } catch (e) {
    toast("Archivo incompatible o dañado");
  }
}
window.onNativeProject = importData;
window.onNativeMessage = toast;
window.onNativeBack = () => {
  if (paused) {
    pauseSheet(false);
    return true;
  }
  if (panel) {
    openPanel();
    return true;
  }
  if (viewing) {
    toggleViewMode(false);
    return true;
  }
  if (!$("overlay").hidden) {
    closeSheet();
    return true;
  }
  if (folded) {
    fold(false);
    return true;
  }
  if (selected) {
    select(null);
    return true;
  }
  return false;
};
function menuSheet() {
  showSheet(
    "Proyecto",
    `<button class="menu-row" id="menuRename"><span>Cambiar nombre<small>Renombra el diseño actual</small></span><span class="arrow">›</span></button><button class="menu-row" id="menuRoom"><span>Estancia y medidas<small>Dimensiones de las paredes y altura</small></span><span class="arrow">›</span></button><button class="menu-row" id="menuExport"><span>Exportar proyecto<small>Archivo JSON editable e importable</small></span><span class="arrow">›</span></button><button class="menu-row" id="menuImage"><span>Guardar imagen<small>Vista actual en formato PNG</small></span><span class="arrow">›</span></button><button class="menu-row" id="menuCsv"><span>Exportar inventario<small>CSV para hojas de cálculo</small></span><span class="arrow">›</span></button><button class="menu-row" id="menuQuality"><span>Rendimiento<small>Ajusta sombras y resolución</small></span><span class="arrow">›</span></button><button class="menu-row" id="menuUpdate"><span>Buscar actualizaciones<small>Cocina Studio 0.6.5 · GitHub</small></span><span class="arrow">›</span></button><button class="menu-row" id="menuHelp"><span>Cómo usar Cocina Studio<small>Controles de edición y versión</small></span><span class="arrow">›</span></button>`,
  );
  $("menuRename").onclick = () => {
    showSheet(
      "Cambiar nombre",
      `${field("Nombre del proyecto", "rename", current.name, "text")}<div class="form-actions"><button class="outline" id="renameCancel">Cancelar</button><button class="primary" id="renameApply">Guardar</button></div>`,
    );
    $("renameCancel").onclick = menuSheet;
    $("renameApply").onclick = () => {
      current.name = $("rename").value.trim().slice(0, 70) || "Mi cocina";
      updateUI();
      save();
      closeSheet();
      toast("Nombre actualizado");
    };
  };
  if (drive) {
    const login = document.createElement("button");
    login.className = "menu-row";
    login.textContent = account
      ? "Mi cuenta y Google Drive"
      : "Continuar con Google";
    login.onclick = profileSheet;
    $("sheetBody").prepend(login);
  }
  $("menuRoom").onclick = roomSheet;
  $("menuExport").onclick = () => {
    closeSheet();
    exportProject();
  };
  $("menuImage").onclick = () => {
    closeSheet();
    capture();
  };
  $("menuCsv").onclick = () => {
    closeSheet();
    exportCsv();
  };
  $("menuQuality").onclick = qualitySheet;
  $("menuUpdate").onclick = () => {
    if (window.AndroidBridge?.checkUpdates) {
      save();
      AndroidBridge.checkUpdates();
    } else
      toast("Las actualizaciones se consultan desde la aplicación Android.");
  };
  $("menuHelp").onclick = () =>
    showSheet(
      "Cómo diseñar",
      `<p>Vista bloquea la edición y oculta los controles. Toca la pantalla para recuperarlos y pulsa Editar para volver. La flecha superior pliega los menús mientras editas. Usa el botón − para minimizar una ficha sin perder los cambios pendientes.</p><div class="check-row"><span class="check-icon">1</span><div><strong>Define la estancia</strong><p>Abre Herramientas → Estancia para introducir las medidas de las paredes.</p></div></div><div class="check-row"><span class="check-icon">2</span><div><strong>Añade módulos</strong><p>Toca las tarjetas del catálogo. La aplicación busca espacio disponible automáticamente.</p></div></div><div class="check-row"><span class="check-icon">3</span><div><strong>Ajusta y mueve</strong><p>Selecciona un mueble y arrástralo hasta tocar otro. Desliza X a izquierda o derecha, Y para subir o bajar y Z para cambiar el fondo. Toca un eje para escribir su posición en milímetros.</p></div></div><div class="check-row"><span class="check-icon">4</span><div><strong>Revisa el diseño</strong><p>Cambia entre plano y 3D. Puedes ajustar la posición y el giro en ambos modos. Revisa los avisos antes de exportar.</p></div></div><p style="margin-top:15px">Cocina Studio · 0.6.5 · Guardado local con copia opcional en Google Drive.</p>`,
    );
}
function qualitySheet() {
  showSheet(
    "Rendimiento",
    `<p>Elige entre sombras más detalladas o una vista ligera para dispositivos con menos recursos.</p><div class="chip-row"><button id="highQuality" class="${quality === "high" ? "active" : ""}">Alta · sombras</button><button id="fastQuality" class="${quality === "fast" ? "active" : ""}">Fluida · sin sombras</button></div><p>La vista se actualiza al editar o mover la cámara para ahorrar batería.</p>`,
  );
  $("highQuality").onclick = () => setQuality("high");
  $("fastQuality").onclick = () => setQuality("fast");
}
function setQuality(q) {
  quality = q;
  if (ready) {
    renderer.shadowMap.enabled = q === "high" && view === "3d";
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, q === "high" ? 1.5 : 1),
    );
    resize();
  }
  save();
  updateUI();
  closeSheet();
  toast(q === "high" ? "Calidad alta" : "Calidad fluida");
}
let viewing = false,
  panel = "",
  sleepTimer,
  oldSelection = null,
  folded = false,
  paused = false;
const body = document.body;
function focusTimer() {
  clearTimeout(sleepTimer);
  if (viewing && !panel && !paused)
    sleepTimer = setTimeout(() => body.classList.add("quiet"), 3000);
}
function openPanel(id = "") {
  panel = id;
  if (id) $("toast").classList.remove("show");
  for (let [key, btn] of Object.entries({
    library: "catalogToggle",
    tools: "toolsToggle",
    lens: "lensToggle",
  })) {
    $(key).hidden = key !== id;
    $(btn).setAttribute("aria-expanded", String(key === id));
  }
  body.classList.toggle("hasPanel", !!id);
  body.dataset.panel = id;
  if (id) $("toast").classList.remove("show");
  focusTimer();
}
function toggleViewMode(on) {
  if (paused) return;
  openPanel();
  viewing = on;
  body.classList.toggle("viewing", on);
  body.classList.remove("quiet");
  if (on) {
    oldSelection = selected;
    select(null);
    dragState = null;
    if (controls) controls.enabled = true;
    $("toast").classList.remove("show");
    $("viewHint").hidden = false;
  } else {
    $("viewHint").hidden = true;
    select(oldSelection);
    oldSelection = null;
  }
  focusTimer();
  invalidate();
}
function pauseSheet(on) {
  paused = on;
  body.classList.toggle("paused", on);
  $("overlay").hidden = on;
  $("resume").hidden = !on;
  if (on) {
    $("resume").textContent =
      "Volver a " + $("sheetTitle").textContent.toLowerCase();
    if (controls) controls.enabled = true;
    dragState = null;
  } else if (controls) controls.enabled = true;
}
function fold(on) {
  folded = on;
  body.classList.toggle("folded", on);
  $("fold").setAttribute("aria-expanded", String(!on));
  $("fold").setAttribute("aria-label", on ? "Mostrar menús" : "Ocultar menús");
  if (on) openPanel();
}
function setupUI() {
  const dock = $("dock");
  $("tools").append(
    document.querySelector(".mode-bar"),
    $("roomBtn"),
    $("summaryBtn"),
    $("qualityBtn"),
    $("capture"),
    $("roomLabel"),
  );
  $("lens").append(
    document.querySelector(".view-seg"),
    $("interior"),
    $("cameraBtn"),
    $("cutaway"),
    $("zooms"),
  );
  $("zooms").append($("zoomOut"), $("zoomIn"));
  $("roomBtn").textContent = "Estancia";
  $("capture").textContent = "Guardar imagen";
  $("cameraBtn").textContent = "Centrar";
  $("interior").textContent = "Vista interior";
  dock.insertBefore($("walls"), $("toolsToggle"));
  for (let [button, id] of [
    ["catalogToggle", "library"],
    ["toolsToggle", "tools"],
    ["lensToggle", "lens"],
  ]) {
    $(button).onclick = () => openPanel(panel === id ? "" : id);
    $(button).setAttribute("aria-controls", id);
  }
  $("closeCatalog").onclick = () => openPanel();
  $("fold").onclick = () => fold(!folded);
  $("viewMode").onclick = () => toggleViewMode(true);
  $("exitView").onclick = () => toggleViewMode(false);
  $("minimize").onclick = () => pauseSheet(true);
  $("resume").onclick = () => pauseSheet(false);
  $("deselect").onclick = () => select(null);
  $("selName").parentElement.onclick = objectSheet;
  $("tools").addEventListener("click", (e) => {
    if (e.target.closest("button")) openPanel();
  });
  $("lens").addEventListener("click", (e) => {
    if (e.target.closest("button") && !e.target.closest("#zooms")) openPanel();
  });
  $("canvasWrap").addEventListener(
    "pointerdown",
    () => {
      if (panel) openPanel();
      if (viewing) {
        body.classList.add("quiet");
        $("viewHint").hidden = true;
      }
    },
    true,
  );
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (
        panel &&
        !e.target.closest("#tools,#library,#lens,#dock,#lensToggle,#canvasWrap")
      )
        openPanel();
    },
    true,
  );
  let p;
  $("library")
    .querySelector(".library-top")
    .addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      p = e.clientY;
      e.currentTarget.setPointerCapture(e.pointerId);
    });
  $("library")
    .querySelector(".library-top")
    .addEventListener("pointerup", (e) => {
      if (e.clientY - p > 30) openPanel();
    });
  openPanel();
  fold(false);
}

function bind() {
  const btn = (id, fn) => ($(id).onclick = fn);
  btn("undo", () => revert("undo"));
  btn("redo", () => revert("redo"));
  btn("basic", () => {
    mode = "basic";
    updateUI();
    save();
    toast("Modo básico");
  });
  btn("advanced", () => {
    mode = "advanced";
    updateUI();
    save();
    toast("Modo avanzado: medidas y coordenadas exactas");
  });
  btn("view3d", () => setView("3d"));
  btn("view2d", () => setView("2d"));
  btn("cameraBtn", () => fitCamera(true));
  btn("interior", () => {
    if (!ready) return;
    setView("3d");
    let r = current.room;
    camera3.position.set(r.w * 0.24, 1.6, r.d * 0.48);
    controls.target.set(-r.w * 0.13, 1.21, -r.d * 0.4);
    controls.update();
    invalidate();
    if (!viewing) toast("Vista interior · pulsa centrar para volver");
  });
  for (let [id, mul] of [
    ["zoomIn", 0.8],
    ["zoomOut", 1.25],
  ])
    btn(id, () => {
      if (!ready) return;
      if (view === "3d") {
        let vec = camera.position
          .clone()
          .sub(controls.target)
          .multiplyScalar(mul);
        if (vec.length() > 1 && vec.length() < 30) {
          camera.position.copy(controls.target).add(vec);
          controls.update();
        }
      } else {
        camera.zoom = clamp(camera.zoom / mul, 0.4, 3.5);
        camera.updateProjectionMatrix();
      }
      invalidate();
    });
  btn("capture", capture);
  btn("rotate", () =>
    editSelected((o) => (o.rot = (rotation(o) + 90) % 360), "Girado 90°"),
  );
  btn("duplicate", duplicateSelected);
  btn("editObject", objectSheet);
  btn("deleteObject", () => {
    if (!selected) return;
    history();
    current.items = current.items.filter((o) => o.id !== selected);
    selected = null;
    changed();
    toast("Módulo eliminado · puedes deshacer");
  });
  btn("roomBtn", roomSheet);
  btn("roomFooter", roomSheet);
  btn("walls", wallEditor);
  btn("cutaway", () => {
    cutaway = !cutaway;
    invalidate();
  });
  btn("qualityBtn", qualitySheet);
  btn("projectBtn", projectsSheet);
  btn("checkBtn", checkSheet);
  btn("summaryBtn", summarySheet);
  btn("more", menuSheet);
  btn("closeSheet", closeSheet);
  $("overlay").addEventListener("click", (e) => {
    if (e.target === $("overlay")) closeSheet();
  });
  $("catalogTabs")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          tab = b.dataset.tab;
          $("catalogTabs")
            .querySelectorAll("button")
            .forEach((x) => x.classList.toggle("active", x === b));
          renderCatalog();
        }),
    );
  window.addEventListener("keydown", (e) => {
    if (viewing || paused || !$("overlay").hidden || panel) {
      if (e.key === "Escape") window.onNativeBack();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      revert(e.shiftKey ? "redo" : "undo");
    }
    if (e.key === "Escape") window.onNativeBack();
    if (e.key === "Delete" && $("overlay").hidden && selected)
      $("deleteObject").click();
  });
  setInterval(() => {
    if (!document.hidden) flushProjects();
  }, SAVE_INTERVAL);
  window.addEventListener("online", flushProjects);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) flushProjects();
  });
  window.addEventListener("pagehide", flushProjects);
}
bind();
setupUI();
renderCatalog();
updateUI();
init3d();
flushProjects();
if (account && sessionStorage.getItem("openDrive")) {
  sessionStorage.removeItem("openDrive");
  projectsSheet();
}
