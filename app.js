/* Appleworm — programme, réseau, logement et budget pour 3 mois à New York.
   Données : dans le navigateur (localStorage), synchronisées dans ton Google Drive (dossier caché de l'appli). */
"use strict";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const NOW = () => Date.now();
const KEY = "appleworm-v1";
const CFG = window.APPLEWORM_CONFIG || {};

/* ------------------------------------------------------------------ dates */
const pad = n => String(n).padStart(2, "0");
const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const today = () => ymd(new Date());
const parseD = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); };
const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);
const fmtDay = (s, o) => parseD(s).toLocaleDateString("en-US", o || {weekday: "short", day: "numeric", month: "short"});
const fmtLong = s => fmtDay(s, {weekday: "long", day: "numeric", month: "long"});

/* ------------------------------------------------------------------ données */
const CATS = [
  {id: "loyer", n: "Rent", e: "🏠", c: "#30D158"}, {id: "transport", n: "Transport", e: "🚇", c: "#0A84FF"},
  {id: "resto", n: "Eating out", e: "🍜", c: "#FF9F0A"}, {id: "courses", n: "Groceries", e: "🛒", c: "#A6FF00"},
  {id: "sorties", n: "Going out", e: "🍸", c: "#BF5AF2"}, {id: "cine", n: "Movies & culture", e: "🎬", c: "#FA114F"},
  {id: "reseau", n: "Networking", e: "🤝", c: "#00E5FF"}, {id: "shopping", n: "Shopping", e: "🛍️", c: "#FF375F"},
  {id: "tel", n: "Phone & subs", e: "📱", c: "#64D2FF"}, {id: "autre", n: "Other", e: "✨", c: "#a1a1a6"}];
const KINDS = {
  contact: {n: "Contact", e: "👤", c: "#19F0E8"}, logement: {n: "Housing", pl: "Housing", e: "🏠", c: "#C6FF00"},
  event: {n: "Event", e: "📅", c: "#FFE600"}};
const LOG_STATUS = ["To check", "Contacted", "Viewing booked", "Viewed", "Applied", "Chosen ✓", "Turned down / taken"];
const LOG_STATUS_FR = ["À voir", "Contacté", "Visite prévue", "Visité", "Dossier envoyé", "Retenu ✓", "Refusé / pris"];
const P_STATUS = [
  {id: "todo", n: "To contact", c: "#0A84FF"}, {id: "sent", n: "Contacted", c: "#FF9F0A"},
  {id: "followup", n: "Follow up", c: "#FA114F"}, {id: "meet", n: "Meeting set", c: "#BF5AF2"}, {id: "done", n: "Done", c: "#30D158"}];
const EV_TYPES = ["Screening", "Festival", "Networking night", "Masterclass / talk", "Shoot", "Meeting", "Other"];
const EV_TYPES_FR = ["Projection", "Festival", "Soirée réseau", "Masterclass / talk", "Tournage", "Rendez-vous", "Autre"];
/* moyens de joindre quelqu'un : un champ chacun */
const handle = (v, re) => { const m = String(v).match(re); return m ? m[1] : String(v).replace(/^@/, "").replace(/\/$/, ""); };
const LINKS = [
  {id: "email", n: "Email", ic: "✉️", ph: "name@prod.com", type: "email", href: v => "mailto:" + v, show: v => v},
  {id: "phone", n: "Phone", ic: "📞", ph: "+1 212 555 0123", type: "tel", href: v => "tel:" + v.replace(/[^\d+]/g, ""), show: v => v},
  {id: "insta", n: "Instagram", ic: "📸", ph: "@handle or link", href: v => "https://instagram.com/" + handle(v, /instagram\.com\/([^/?#]+)/i), show: v => "@" + handle(v, /instagram\.com\/([^/?#]+)/i)},
  {id: "linkedin", n: "LinkedIn", ic: "in", ph: "profile link or handle", href: v => /^https?:|linkedin\.com/i.test(v) ? extUrl(v) : "https://www.linkedin.com/in/" + handle(v, /in\/([^/?#]+)/i), show: v => handle(v, /linkedin\.com\/in\/([^/?#]+)/i)},
  {id: "imdb", n: "IMDb", ic: "🎬", ph: "IMDb link or nm1234567", href: v => /^nm\d+$/i.test(v) ? `https://www.imdb.com/name/${v}/` : extUrl(v), show: v => "IMDb"},
  {id: "site", n: "Website", ic: "🌐", ph: "vimeo, portfolio…", href: v => extUrl(v), show: v => v.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "")}];
/* anciennes fiches (un seul champ « contact » + canal) → champs séparés */
const migratePerson = p => {
  if (p.contact && p.channel && !p[p.channel === "other" ? "site" : p.channel]) p[p.channel === "other" ? "site" : p.channel] = p.contact;
  if (p.contact) { p.prefer = p.prefer || (p.channel === "other" ? "site" : p.channel); delete p.contact; delete p.channel; }
  return p;
};

function defaults() {
  const t = today();
  return {places: [], people: [], events: [], expenses: [], prep: [],
    settings: {updated: 0, start: "2027-01-29", end: "2027-03-11", total: 5000, cur: "USD", home: "EUR", rate: 0.92, rateAuto: true, rateDate: ""}};
}
const TRIP_STAMP = 1798540585159;   // 29 déc. 2026, billets pris
let S = load();
S.places.forEach(p => { if (p.kind === "lieu") p.kind = "contact"; });   // l'ancien type « Lieu » n'existe plus
function toEnglish() {   // l'appli est passée en anglais : on traduit les valeurs déjà enregistrées
  S.places.forEach(p => { const i = LOG_STATUS_FR.indexOf(p.status); if (i >= 0) p.status = LOG_STATUS[i];
    const tr = HOUSING_EN[p.id]; if (tr && p.note === tr[0]) { p.name = tr[1]; p.note = tr[2]; } });
  S.events.forEach(e => { const i = EV_TYPES_FR.indexOf(e.type); if (i >= 0) e.type = EV_TYPES[i];
    const sg = SUGGESTED_EVENTS.find(x => x.id === e.id); if (sg && e.note === sg.noteFr) { e.title = sg.title; e.note = sg.note; e.address = sg.address; } });
  persist();
}
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) return {...defaults(), ...d, settings: {...defaults().settings, ...d.settings}}; } catch (e) {}
  return defaults();
}
function persist() { localStorage.setItem(KEY, JSON.stringify(S)); }
const live = a => a.filter(x => !x.deleted);
function upsert(coll, obj) {
  obj.updated = NOW();
  const i = S[coll].findIndex(x => x.id === obj.id);
  if (i >= 0) S[coll][i] = obj; else S[coll].push(obj);
  changed();
}
function remove(coll, id) {
  const o = S[coll].find(x => x.id === id); if (!o) return;
  Object.keys(o).forEach(k => { if (!["id"].includes(k)) delete o[k]; });
  o.deleted = true; o.updated = NOW(); changed();
}
function setSettings(patch) { S.settings = {...S.settings, ...patch, updated: NOW()}; changed(); }
function changed() { persist(); render(); tickCountdown(); Sync.soon(); }

/* ------------------------------------------------------------------ argent */
const toCur = (amt, from, to) => {
  if (from === to) return amt;
  const r = +S.settings.rate || 1;   // r = EUR pour 1 USD (ou monnaie maison pour 1 monnaie du voyage)
  return from === S.settings.cur ? amt * r : amt / r;
};
const money = (v, c, dec) => new Intl.NumberFormat("en-US", {style: "currency", currency: c || S.settings.cur, currencyDisplay: "narrowSymbol",
  maximumFractionDigits: dec ?? (Math.abs(v) >= 100 ? 0 : 2), minimumFractionDigits: 0}).format(v || 0);
const trip = v => money(v, S.settings.cur), home = v => money(toCur(v, S.settings.cur, S.settings.home), S.settings.home);
async function refreshRate(force) {
  const s = S.settings;
  if (!s.rateAuto || (!force && s.rateDate === today())) return;
  try {
    const r = await fetch(`https://api.frankfurter.dev/v1/latest?base=${s.cur}&symbols=${s.home}`).then(r => r.json());
    const v = r?.rates?.[s.home];
    if (v) { S.settings = {...S.settings, rate: +v.toFixed(4), rateDate: today()}; persist(); render(); }
  } catch (e) {}
}

/* ------------------------------------------------------------------ interface générale */
const TABS = [{id: "prep", n: "Today", e: "☀️"}, {id: "map", n: "Map", e: "🗺️"}, {id: "people", n: "People", e: "✉️"}, {id: "cal", n: "Calendar", e: "📅"}, {id: "budget", n: "Budget", e: "💵"}];
let tab = localStorage.getItem(KEY + ":tab") || "map";
function nav() {
  const h = TABS.map(t => `<button class="${t.id === tab ? "on" : ""}" onclick="go('${t.id}')"><span class="ic">${t.e}</span>${t.n}</button>`).join("");
  $("#nav-top").innerHTML = h; $("#nav-bottom").innerHTML = h;
}
function go(t) {
  const from = TABS.findIndex(x => x.id === tab), to = TABS.findIndex(x => x.id === t);
  tab = t; localStorage.setItem(KEY + ":tab", t);
  $$(".view").forEach(v => {
    const on = v.id === "v-" + t;
    v.classList.toggle("on", on);
    if (on && from !== to && from >= 0) {   // glisse depuis la droite ou la gauche selon l'onglet d'où l'on vient
      v.classList.toggle("slide-l", false); v.classList.toggle("slide-r", false); void v.offsetWidth;
      v.classList.toggle(to > from ? "slide-r" : "slide-l", true);
    }
  });
  nav(); render();
  if (t === "map") { initMap(); setTimeout(() => map && map.resize(), 60); }
  window.scrollTo(0, 0);
}
function render() {
  const s = S.settings, d = daysBetween(s.start, today());
  $("#trip-sub").textContent = d < 0 ? `New York · leaving in ${-d} d` : d > daysBetween(s.start, s.end) ? "New York · trip over"
    : `New York · day ${d + 1} / ${daysBetween(s.start, s.end) + 1}`;
  if (tab === "map") { renderPins(); renderPlaceList(); renderFilters(); }
  if (tab === "people") renderPeople();
  if (tab === "cal") renderCal();
  if (tab === "budget") renderBudget();
  if (tab === "prep" && window.renderPrep) renderPrep();
}
function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 2200); }
function openSheet(html) { $("#sheet").innerHTML = html; $("#scrim").classList.add("open"); }
function closeSheet() { $("#scrim").classList.remove("open"); }
$("#scrim").addEventListener("mousedown", e => { if (e.target.id === "scrim") closeSheet(); });
addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });
const val = id => ($("#" + id)?.value ?? "").trim();
const extUrl = u => !u ? "" : /^https?:\/\//i.test(u) ? u : "https://" + u;
const dirUrl = o => `https://www.google.com/maps/dir/?api=1&destination=${o.lat},${o.lng}`;

/* ------------------------------------------------------------------ géocodage (OpenStreetMap / Nominatim) */
// adresse courte : [nom du lieu,] n° + rue, quartier, borough — le reste (comté, État, code postal, pays) est coupé
function shortAddr(r) {
  const a = r.address || {}, nm = r.name && r.name !== a.road ? r.name : "";
  const borough = a.borough || a.suburb || a.city || a.town || a.village || "";
  const parts = [nm, [a.house_number, a.road].filter(Boolean).join(" "), a.neighbourhood || a.quarter, borough];
  const out = parts.filter((x, i) => x && parts.indexOf(x) === i);
  return out.length ? out.join(", ") : (r.display_name || "").split(", ").slice(0, 3).join(", ");
}
let geoAbort = null;
async function geocode(q) {
  if (geoAbort) geoAbort.abort();
  geoAbort = new AbortController();
  const u = "https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&accept-language=en&countrycodes=us"
    + "&viewbox=-74.32,41.0,-73.65,40.45&bounded=1&q=" + encodeURIComponent(q);
  const seen = new Set();
  return (await fetch(u, {signal: geoAbort.signal}).then(r => r.json()))
    .map(r => ({lat: +r.lat, lng: +r.lon, label: shortAddr(r)}))
    .filter(r => !seen.has(r.label) && seen.add(r.label));
}
async function revgeo(lat, lng) {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=en&lat=${lat}&lon=${lng}`).then(r => r.json());
    return shortAddr({...r, name: ""});
  } catch (e) { return ""; }
}
let geoPick = null;   // {lat, lng} choisi dans la feuille ouverte
let geoTimer = 0;
function geoLive() {   // suggestions pendant la frappe (Nominatim : 1 requête/s max → petite pause)
  clearTimeout(geoTimer);
  const q = val("f-addr").trim();
  if (q.length < 3) { $("#geo-res").innerHTML = ""; return; }
  geoTimer = setTimeout(geoSearch, 550);
}
async function geoSearch() {
  clearTimeout(geoTimer);
  const q = val("f-addr").trim(); if (q.length < 3) return;
  const box = $("#geo-res"); if (!box.children.length) box.innerHTML = `<div class="faint" style="font-size:12px">Searching…</div>`;
  try {
    const res = await geocode(q.match(/new york|ny\b|brooklyn|queens|bronx|manhattan|jersey/i) ? q : q + ", New York");
    box.innerHTML = res.length ? res.map((r, i) => `<button type="button" data-i="${i}">📍 ${esc(r.label)}</button>`).join("")
      : `<div class="faint" style="font-size:12px">Address not found.</div>`;
    box.querySelectorAll("button").forEach(b => b.onclick = () => {
      const r = res[+b.dataset.i]; geoPick = {lat: r.lat, lng: r.lng};
      $("#f-addr").value = r.label;
      box.innerHTML = `<div style="font-size:12px;color:var(--green)">✓ Location found</div>`;
    });
  } catch (e) { if (e.name !== "AbortError") box.innerHTML = `<div class="faint" style="font-size:12px">Search unavailable (offline?)</div>`; }
}
const geoField = (addr, has) => `<label>Address</label>
  <input id="f-addr" value="${esc(addr)}" placeholder="type an address or a place: 75 Grand St, MoMA…" autocomplete="off"
    oninput="geoLive()" onkeydown="if(event.key==='Enter'){event.preventDefault();geoSearch()}">
  <div class="geo-res" id="geo-res">${has ? `<div style="font-size:12px;color:var(--green)">✓ Pinned on the map</div>` : ""}</div>`;

/* ------------------------------------------------------------------ CARTE
   Carte 100 % locale : données OpenStreetMap de New York (carte/nyc.pmtiles, vectorielle),
   dessinée par MapLibre avec un halo néon sur chaque rue. Marche sans connexion. */
// New York et alentours proches : Jersey City/Hoboken/Newark à l'ouest, Yonkers au nord, Long Island proche à l'est, Staten Island au sud
const NYC_BOUNDS = [[-74.32, 40.45], [-73.65, 41.0]];
const HERE = location.href.replace(/[#?].*$/, "").replace(/[^/]*$/, "");
let map = null, pinning = false, filt = JSON.parse(localStorage.getItem(KEY + ":filt") || '{"contact":1,"logement":1,"event":1}');

/* chaque fichier carte est téléchargé une fois (puis gardé hors ligne) et lu par morceaux depuis le disque */
class WholeFileSource {
  constructor(url) { this.url = url; this.blob = null; }
  getKey() { return this.url; }
  async getBytes(offset, length) {
    if (!this.blob) this.blob = fetch(this.url).then(r => { if (!r.ok) throw new Error("carte " + r.status); return r.blob(); });
    return {data: await (await this.blob).slice(offset, offset + length).arrayBuffer()};
  }
}

let detOn = false;   // le fichier des petites rues est-il chargé ?
function neonStyle() {
  const st = neonBase();
  if (!detOn) { delete st.sources.det; return st; }   // vue d'ensemble seule : au-delà du zoom 14 on agrandit ses tuiles
  st.layers = st.layers.flatMap(l => !l.source ? [l] : (l.minzoom || 0) >= 15 ? [{...l, source: "det"}] : [
    {...l, maxzoom: Math.min(l.maxzoom ?? 24, 15)},
    ...((l.maxzoom ?? 24) > 15 ? [{...l, id: l.id + "-15", source: "det", minzoom: 15}] : [])]);
  return st;
}
function neonBase() {
  const F = ["Noto Sans Regular"], FM = ["Noto Sans Medium"];
  const road = (id, kinds, color, core, glow, minzoom = 0, extra = {}) => [
    {id: id + "-glow", type: "line", source: "nyc", "source-layer": "roads", minzoom, filter: ["all", ["in", ["get", "kind"], ["literal", kinds]], ["!", ["to-boolean", ["get", "is_tunnel"]]]],
      layout: {"line-cap": "round", "line-join": "round"},
      paint: {"line-color": color, "line-blur": ["interpolate", ["exponential", 1.6], ["zoom"], 10, glow[0] * .8, 18, glow[1] * .8],
        "line-width": ["interpolate", ["exponential", 1.6], ["zoom"], 10, glow[0], 18, glow[1]], "line-opacity": .32, ...extra}},
    {id: id, type: "line", source: "nyc", "source-layer": "roads", minzoom, filter: ["in", ["get", "kind"], ["literal", kinds]],
      layout: {"line-cap": "round", "line-join": "round"},
      paint: {"line-color": color, "line-width": ["interpolate", ["exponential", 1.6], ["zoom"], 10, core[0], 18, core[1]],
        "line-opacity": ["case", ["to-boolean", ["get", "is_tunnel"]], .18, .95], ...extra}},
  ];
  return {
    version: 8,
    glyphs: HERE + "carte/fonts/{fontstack}/{range}.pbf",
    sources: {nyc: {type: "vector", url: "pmtiles://" + HERE + "carte/nyc.pmtiles",
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> · <a href="https://protomaps.com" target="_blank">Protomaps</a>'},
      det: {type: "vector", url: "pmtiles://" + HERE + "carte/nyc-detail.pmtiles"}},
    layers: [
      {id: "bg", type: "background", paint: {"background-color": "#05061a"}},
      {id: "earth", type: "fill", source: "nyc", "source-layer": "earth", paint: {"fill-color": "#0b0d2b"}},
      {id: "parks", type: "fill", source: "nyc", "source-layer": "landuse",
        filter: ["in", ["get", "kind"], ["literal", ["park", "garden", "golf_course", "nature_reserve", "forest", "wood", "grass", "cemetery", "playground", "pitch"]]],
        paint: {"fill-color": "#0d2a2c", "fill-opacity": .8}},
      {id: "water", type: "fill", source: "nyc", "source-layer": "water", paint: {"fill-color": "#071640"}},
      {id: "water-glow", type: "line", source: "nyc", "source-layer": "water", paint: {"line-color": "#19F0E8", "line-opacity": .25,
        "line-width": ["interpolate", ["linear"], ["zoom"], 10, 1.5, 16, 5], "line-blur": ["interpolate", ["linear"], ["zoom"], 10, 1.5, 16, 5]}},
      {id: "buildings", type: "fill", source: "nyc", "source-layer": "buildings", minzoom: 13,
        paint: {"fill-color": "#15184a", "fill-opacity": ["interpolate", ["linear"], ["zoom"], 13, 0, 15, .7], "fill-outline-color": "#2a2f7a"}},
      ...road("paths", ["path"], "#8C5BFF", [.3, 1.4], [1.5, 6], 13, {"line-opacity": .6}),
      ...road("minor", ["minor_road", "other"], "#19F0E8", [.35, 2.6], [2, 12], 11),
      ...road("major", ["major_road"], "#FFB21A", [.8, 4.5], [4, 20]),
      ...road("highway", ["highway"], "#FF2E88", [1.2, 6], [6, 26]),
      {id: "rail", type: "line", source: "nyc", "source-layer": "roads", minzoom: 12, filter: ["==", ["get", "kind"], "rail"],
        paint: {"line-color": "#C6FF00", "line-opacity": .45, "line-width": 1, "line-dasharray": [2, 2]}},
      {id: "transit", type: "line", source: "nyc", "source-layer": "transit", minzoom: 12,
        paint: {"line-color": "#C6FF00", "line-opacity": .4, "line-width": 1, "line-dasharray": [2, 2]}},
      {id: "road-names", type: "symbol", source: "nyc", "source-layer": "roads", minzoom: 14,
        filter: ["in", ["get", "kind"], ["literal", ["highway", "major_road", "minor_road"]]],
        layout: {"symbol-placement": "line", "text-field": ["get", "name"], "text-font": F, "text-size": ["interpolate", ["linear"], ["zoom"], 14, 10, 18, 14], "text-max-angle": 30},
        paint: {"text-color": "#fff8ec", "text-halo-color": "#05061a", "text-halo-width": 1.6, "text-opacity": .9}},
      {id: "water-names", type: "symbol", source: "nyc", "source-layer": "water", minzoom: 10,
        layout: {"text-field": ["get", "name"], "text-font": ["Noto Sans Italic"], "text-size": 12, "text-letter-spacing": .1},
        paint: {"text-color": "#5fd4ff", "text-halo-color": "#05061a", "text-halo-width": 1.2}},
      {id: "hoods", type: "symbol", source: "nyc", "source-layer": "places", minzoom: 11.5,
        filter: ["in", ["get", "kind"], ["literal", ["neighbourhood", "macrohood"]]],
        layout: {"text-field": ["upcase", ["coalesce", ["get", "name:fr"], ["get", "name"]]], "text-font": FM, "text-size": ["interpolate", ["linear"], ["zoom"], 12, 10, 16, 14],
          "text-letter-spacing": .12, "text-max-width": 8},
        paint: {"text-color": "#19F0E8", "text-halo-color": "#05061a", "text-halo-width": 1.8, "text-opacity": .85}},
      {id: "cities", type: "symbol", source: "nyc", "source-layer": "places",
        filter: ["in", ["get", "kind"], ["literal", ["locality", "region"]]], maxzoom: 13,
        layout: {"text-field": ["coalesce", ["get", "name:fr"], ["get", "name"]], "text-font": FM, "text-size": ["interpolate", ["linear"], ["zoom"], 9, 12, 13, 18], "text-letter-spacing": .05},
        paint: {"text-color": "#FFE600", "text-halo-color": "#000", "text-halo-width": 2}},
    ]
  };
}

function initMap() {
  if (map || !window.maplibregl || !window.pmtiles) return;
  const proto = new pmtiles.Protocol();
  maplibregl.addProtocol("pmtiles", proto.tile);
  proto.add(new pmtiles.PMTiles(new WholeFileSource(HERE + "carte/nyc.pmtiles")));
  const detSrc = new WholeFileSource(HERE + "carte/nyc-detail.pmtiles");
  proto.add(new pmtiles.PMTiles(detSrc));
  map = new maplibregl.Map({container: "map", style: neonStyle(), center: [-73.9866, 40.7306], zoom: 12,
    maxBounds: NYC_BOUNDS, minZoom: 9, maxZoom: 19.5, attributionControl: {compact: true}, dragRotate: false, pitchWithRotate: false});
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibregl.NavigationControl({showCompass: false}), "bottom-left");
  map.on("click", async e => {
    if (!pinning) return;
    pinMode(false);
    const {lat, lng} = e.lngLat;
    placeSheet({lat, lng, address: "…"});
    const a = await revgeo(lat, lng);
    const f = $("#f-addr"); if (f && f.value === "…") f.value = a || "";
  });
  map.on("error", e => console.warn("carte", e.error?.message || e));
  map.once("load", () => renderPins(true));
  // petites rues : 82 Mo, téléchargés une seule fois, au premier zoom rapproché (puis gardés hors ligne)
  let detBusy = false;
  const wantDetail = async () => {
    if (detOn || detBusy || map.getZoom() < 14) return;
    detBusy = true;
    const slow = setTimeout(() => toast("Loading street details… (only once)"), 400);
    try { await detSrc.getBytes(0, 16); detOn = true; map.setStyle(neonStyle()); }
    catch (e) { detSrc.blob = null; toast("Street details unavailable offline for now"); }
    clearTimeout(slow); detBusy = false;
  };
  map.on("zoomend", wantDetail); map.once("load", wantDetail);
}
function pinMode(on) { pinning = on; $("#v-map").classList.toggle("pin-mode", on); if (on) toast("Tap the map where you want the pin"); }
let meMarker = null;
function locateMe() {
  if (!map || !navigator.geolocation) return toast("Location unavailable");
  navigator.geolocation.getCurrentPosition(p => {
    const ll = [p.coords.longitude, p.coords.latitude];
    if (!meMarker) { const el = document.createElement("div"); el.className = "me-dot"; meMarker = new maplibregl.Marker({element: el}); }
    meMarker.setLngLat(ll).addTo(map);
    map.flyTo({center: ll, zoom: Math.max(map.getZoom(), 15)});
  }, () => toast("Location unavailable"), {enableHighAccuracy: true, timeout: 10000});
}
function pinEl(kind, past, label) {
  const k = KINDS[kind], el = document.createElement("div");
  el.className = "pin-wrap";
  el.innerHTML = `<div class="pin-in"><div class="pin ${past ? "past" : ""}" style="--cc:${k.c}"><span>${k.e}</span></div>${label ? `<div class="pin-date">${esc(label)}</div>` : ""}</div>`;
  return el;
}
function mapItems() {
  const t = today(), out = [];
  live(S.places).filter(p => p.lat != null).forEach(p => out.push({kind: p.kind, o: p, coll: "places"}));
  live(S.events).filter(e => e.lat != null).forEach(e => out.push({kind: "event", o: e, coll: "events", past: evLast(e) < t}));
  return out;
}
function renderFilters() {
  const n = k => mapItems().filter(x => x.kind === k).length;
  $("#map-filters").innerHTML = Object.entries(KINDS).map(([k, v]) =>
    `<button class="chip ${filt[k] ? "on" : ""}" style="--cc:${v.c}" onclick="toggleFilt('${k}')"><i></i>${v.pl || v.n + "s"} · ${n(k)}</button>`).join("");
}
function toggleFilt(k) { filt[k] = filt[k] ? 0 : 1; localStorage.setItem(KEY + ":filt", JSON.stringify(filt)); render(); }
function popupHtml(it) {
  const o = it.o, k = KINDS[it.kind];
  let body = "";
  if (it.kind === "event") body = `<div class="muted">${esc(fmtLong(o.date))}${o.until && o.until > o.date ? " → " + esc(fmtLong(o.until)) : ""}${o.time ? " · " + esc(o.time) : ""}${o.end ? "–" + esc(o.end) : ""}</div>
    <div class="meta" style="display:flex;gap:5px;flex-wrap:wrap;margin-top:5px">${o.type ? `<span class="tag">${esc(o.type)}</span>` : ""}${regBtn(o)}</div>`;
  if (it.kind === "logement") body = `<div class="muted">${o.price ? trip(+o.price) + " / month · " : ""}${esc(o.status || "To check")}</div>`;
  if (it.kind === "contact") {
    const ppl = live(S.people).filter(p => p.placeId === o.id);
    body = ppl.length ? `<div class="muted">${ppl.map(p => "👤 " + esc(p.name)).join("<br>")}</div>` : "";
  }
  return `<b>${k.e} ${esc(o.name || o.title)}</b>${o.address ? `<div class="faint" style="font-size:12px;margin:2px 0 4px">${esc(o.address)}</div>` : ""}${body}
    ${o.note ? `<div style="margin-top:6px;font-size:12.5px">${esc(o.note).slice(0, 220)}</div>` : ""}
    <div class="pop-acts">
      <button class="btn sm" onclick="${it.kind === "event" ? `eventSheet('${o.id}')` : `placeSheet('${o.id}')`}">Edit</button>
      ${o.url ? `<a class="btn sm" target="_blank" rel="noopener" href="${esc(extUrl(o.url))}">${it.kind === "logement" ? "See listing" : "Link"} ↗</a>` : ""}
      <a class="btn sm" target="_blank" rel="noopener" href="${dirUrl(o)}">Directions</a></div>`;
}
let markers = {};
function renderPins(fit) {
  if (!map) return;
  Object.values(markers).forEach(m => m.remove()); markers = {};
  const items = mapItems().filter(x => filt[x.kind]);
  items.forEach(it => {
    const label = it.kind === "event" ? fmtDay(it.o.date, {day: "numeric", month: "short"}) : it.kind === "logement" && it.o.price ? trip(+it.o.price) : "";
    const pop = new maplibregl.Popup({offset: [0, -30], maxWidth: "300px", closeButton: true});
    pop.on("open", () => pop.setHTML(popupHtml(it)));
    const el = pinEl(it.kind, it.past, label); if (it.kind === "event") { const c = evClass(it.o); if (c) el.classList.add(c); }
    const m = new maplibregl.Marker({element: el, anchor: "bottom"})
      .setLngLat([it.o.lng, it.o.lat]).setPopup(pop).addTo(map);
    if (it.past) m.getElement().style.zIndex = 0;
    markers[it.o.id] = m;
  });
  if (fit && items.length) {
    const b = new maplibregl.LngLatBounds();
    items.forEach(i => b.extend([i.o.lng, i.o.lat]));
    map.fitBounds(b, {padding: 80, maxZoom: 14, duration: 0});
  }
}
function focusPin(id) {
  go("map");
  setTimeout(() => {
    const m = markers[id]; if (!m) return;
    map.flyTo({center: m.getLngLat(), zoom: Math.max(map.getZoom(), 15)});
    if (!m.getPopup().isOpen()) m.togglePopup();
  }, 120);
}
function renderPlaceList() {
  const q = ($("#place-q")?.value || "").toLowerCase(), t = today();
  const items = [
    ...live(S.places).map(p => ({kind: p.kind, o: p, sort: "1" + (p.name || "")})),
    ...live(S.events).filter(e => evLast(e) >= t).map(e => ({kind: "event", o: e, sort: "0" + e.date + (e.time || "")}))]
    .filter(x => filt[x.kind])
    .filter(x => !q || JSON.stringify(x.o).toLowerCase().includes(q))
    .sort((a, b) => a.sort.localeCompare(b.sort));
  $("#side-title").firstChild.textContent = `Places · ${items.length} `;
  $("#place-list").innerHTML = items.length ? items.map(x => {
    const o = x.o, k = KINDS[x.kind];
    const sub = x.kind === "event" ? fmtLong(o.date) + (o.time ? " · " + o.time : "") : o.address || "";
    const meta = [x.kind === "logement" && o.price ? `<span class="tag">${trip(+o.price)}/mo</span>` : "",
      x.kind === "logement" ? `<span class="tag">${esc(o.status || "To check")}</span>` : "",
      o.lat == null ? `<span class="tag" style="color:var(--orange)">not pinned</span>` : ""].join("");
    return `<div class="item" style="--cc:${k.c}" onclick="${o.lat != null ? `focusPin('${o.id}')` : x.kind === "event" ? `eventSheet('${o.id}')` : `placeSheet('${o.id}')`}">
      <div class="badge">${k.e}</div><div class="grow"><div class="t">${esc(o.name || o.title)}</div><div class="s">${esc(sub)}</div>
      ${meta ? `<div class="meta">${meta}</div>` : ""}</div></div>`;
  }).join("") : `<div class="empty">Nothing here yet.<br>Add a place to pin it on the map.</div>`;
}

/* feuille : adresse (contact, logement) */
function placeSheet(idOrInit) {
  const ex = typeof idOrInit === "string" ? S.places.find(p => p.id === idOrInit) : null;
  const o = ex ? {...ex} : {id: uid(), kind: "contact", ...(idOrInit || {})};
  placeSheet.linkPerson = null;
  geoPick = o.lat != null ? {lat: o.lat, lng: o.lng} : null;
  const kindBtns = Object.entries(KINDS).map(([k, v]) =>
    `<button type="button" class="${o.kind === k ? "on" : ""}" style="--cc:${v.c}" onclick="placeKind('${k}')">${v.e} ${v.n}</button>`).join("");
  const ppl = live(S.people).filter(p => p.placeId === o.id);
  openSheet(`<h3>${ex ? "Edit place" : "New place"}</h3>
    <label>Type</label><div class="kind-pick" id="kind-pick">${kindBtns}</div>
    <label>Name</label><input id="f-name" value="${esc(o.name)}" placeholder="e.g. production office, Bushwick studio…">
    ${geoField(o.address, o.lat != null)}
    <div id="f-kindbox"></div>
    <label>Link</label><input id="f-url" value="${esc(o.url)}" placeholder="https://…">
    <label>Notes</label><textarea id="f-note">${esc(o.note)}</textarea>
    ${ppl.length ? `<label>People at this address</label>${ppl.map(p => `<span class="tag" style="margin:0 4px 4px 0;cursor:pointer" onclick="personSheet('${p.id}')">👤 ${esc(p.name)}</span>`).join("")}` : ""}
    <div class="foot">${ex ? `<button class="btn danger left" onclick="if(confirm('Delete this place?')){remove('places','${o.id}');closeSheet()}">Delete</button>` : ""}
      <button class="btn" onclick="closeSheet()">Cancel</button><button class="btn primary" onclick="savePlace('${o.id}')">Save</button></div>`);
  placeSheet.cur = o; placeKind(o.kind, true);
  if (!ex) setTimeout(() => $("#f-name").focus(), 50);
}
function placeKind(k, first) {
  const o = placeSheet.cur;
  if (k === "event") {   // un événement a sa propre fiche (date, heure…)
    const init = {title: val("f-name"), address: val("f-addr"), url: val("f-url"), note: val("f-note"), ...(geoPick || {})};
    return eventSheet(null, null, init);
  }
  o.kind = k;
  $$("#kind-pick button").forEach((b, i) => b.classList.toggle("on", Object.keys(KINDS)[i] === k));
  const box = $("#f-kindbox");
  if (k === "logement") box.innerHTML = `<div class="row2">
      <div><label>Rent (${S.settings.cur} / month)</label><input id="f-price" type="number" inputmode="decimal" value="${esc(o.price)}"></div>
      <div><label>Status</label><select id="f-status">${LOG_STATUS.map(s => `<option ${s === o.status ? "selected" : ""}>${s}</option>`).join("")}</select></div></div>
    <div class="row2"><div><label>Available from</label><input id="f-from" type="date" value="${esc(o.from)}"></div>
      <div><label>Landlord contact</label><input id="f-owner" value="${esc(o.owner)}" placeholder="name, phone, email"></div></div>`;
  else if (k === "contact") box.innerHTML = live(S.people).length || !first ? `<label>Link to someone on my list</label>
      <select id="f-person"><option value="">—</option>${live(S.people).map(p => `<option value="${p.id}" ${p.placeId === o.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select>` : "";
}
function savePlace(id) {
  const o = placeSheet.cur, name = val("f-name");
  if (!name) return $("#f-name").focus();
  Object.assign(o, {name, address: val("f-addr"), url: val("f-url"), note: val("f-note")});
  if (geoPick) Object.assign(o, geoPick);
  if (o.kind === "logement") Object.assign(o, {price: val("f-price"), status: val("f-status"), from: val("f-from"), owner: val("f-owner")});
  const pid = $("#f-person")?.value || placeSheet.linkPerson;
  placeSheet.linkPerson = null;
  upsert("places", o);
  if (pid) { const p = S.people.find(x => x.id === pid); if (p && p.placeId !== o.id) upsert("people", {...p, placeId: o.id}); }
  closeSheet(); toast(o.lat != null ? "Place pinned" : "Place saved (not pinned yet)");
  if (o.lat != null && tab === "map") focusPin(o.id);
}

/* ------------------------------------------------------------------ À CONTACTER */
let pFilter = localStorage.getItem(KEY + ":pf") || "open";
function renderPeople() {
  const fl = [["open", "Active"], ["todo", "To contact"], ["followup", "Follow up"], ["meet", "Meetings"], ["done", "Done"], ["all", "All"]];
  $("#people-filter").innerHTML = fl.map(([k, n]) => `<button class="${pFilter === k ? "on" : ""}" onclick="pFilter='${k}';localStorage.setItem(KEY+':pf','${k}');renderPeople()">${n}</button>`).join("");
  const q = ($("#people-q")?.value || "").toLowerCase(), t = today();
  let list = live(S.people).filter(p => pFilter === "all" || (pFilter === "open" ? p.status !== "done" : p.status === pFilter))
    .filter(p => !q || JSON.stringify(p).toLowerCase().includes(q));
  const rank = p => (p.status === "done" ? "9" : "0") + (p.due || "9999") + (p.name || "");
  list.sort((a, b) => rank(a).localeCompare(rank(b)));
  $("#people").innerHTML = list.length ? list.map(p => {
    const st = P_STATUS.find(s => s.id === p.status) || P_STATUS[0];
    const due = p.due ? (p.due < t && p.status !== "done" ? `<span class="tag late">⏰ ${fmtDay(p.due)}</span>`
      : daysBetween(t, p.due) <= 2 && p.status !== "done" ? `<span class="tag soon">⏰ ${fmtDay(p.due)}</span>` : `<span class="tag">⏰ ${fmtDay(p.due)}</span>`) : "";
    const place = p.placeId && S.places.find(x => x.id === p.placeId && !x.deleted);
    const ch = linkTags(migratePerson(p));
    return `<div class="person ${p.status === "done" ? "done" : ""}">
      <div class="hd"><button class="check ${p.status === "done" ? "on" : ""}" title="Mark as done" onclick="togglePerson('${p.id}')">${p.status === "done" ? "✓" : ""}</button>
        <div class="grow" style="cursor:pointer" onclick="personSheet('${p.id}')"><div class="name">${esc(p.name)}</div>
        <div class="role">${esc([p.role, p.company].filter(Boolean).join(" · "))}</div></div>
        <button class="tag" style="background:color-mix(in srgb,${st.c} 18%,transparent);color:${st.c};cursor:pointer" onclick="cycleStatus('${p.id}')" title="Change status">${st.n}</button></div>
      ${p.ask || p.offer ? `<div class="qa" onclick="personSheet('${p.id}')" style="cursor:pointer">${p.ask ? `<div class="ask"><b>I want to ask</b>${esc(p.ask)}</div>` : ""}${p.offer ? `<div class="offer"><b>I can offer</b>${esc(p.offer)}</div>` : ""}</div>` : ""}
      ${ch ? `<div class="links">${ch}</div>` : ""}
      <div class="ft"><button class="tag" onclick="copyApproach('${p.id}')" title="${isFollowUp(p) ? "Copy the follow-up message" : "Copy my outreach message"}">📋 ${isFollowUp(p) ? "Follow-up" : "Message"}</button>${p.mail && p.status === "todo" ? `<span class="tag">✉️ ${p.mail === "draft" ? "draft ready" : "leaves " + fmtDay(p.mail)}</span>` : ""}${due}${place ? `<button class="tag" onclick="focusPin('${place.id}')">📍 ${esc(place.name)}</button>` : ""}${p.via ? `<span class="tag">via ${esc(p.via)}</span>` : ""}</div></div>`;
  }).join("") : `<div class="empty" style="grid-column:1/-1">${live(S.people).length ? "Nobody here." : "Your list is empty.<br>Add the people you want to reach, what you want to ask them and what you can offer."}</div>`;
}
function linkTags(p) {
  const ls = LINKS.filter(l => p[l.id]).sort((a, b) => (b.id === p.prefer) - (a.id === p.prefer));
  return ls.map(l => `<a class="lk lk-${l.id} ${l.id === p.prefer ? "pref" : ""}" href="${esc(l.href(p[l.id]))}" target="_blank" rel="noopener"
    onclick="event.stopPropagation()" title="${l.n}${l.id === p.prefer ? " · preferred" : ""}"><i>${l.ic}</i>${esc(l.show(p[l.id]))}</a>`).join("");
}
function togglePerson(id) { const p = S.people.find(x => x.id === id); upsert("people", {...p, status: p.status === "done" ? "todo" : "done"}); }
function cycleStatus(id) {
  const p = S.people.find(x => x.id === id), i = P_STATUS.findIndex(s => s.id === p.status);
  upsert("people", {...p, status: P_STATUS[(i + 1) % P_STATUS.length].id});
}
function personSheet(id, init) {
  const ex = id && S.people.find(p => p.id === id);
  const o = migratePerson(ex ? {...ex} : {id: uid(), status: "todo", ...(init || {})});
  const met = o.metAt && S.events.find(e => e.id === o.metAt && !e.deleted);
  const contacts = live(S.places).filter(p => p.kind === "contact" || p.id === o.placeId);
  openSheet(`<h3>${ex ? esc(o.name) : met ? "👋 Met at " + esc(met.title) : "Someone to reach out to"}</h3>
    <div class="row2"><div><label>Name</label><input id="f-name" value="${esc(o.name)}" placeholder="First Last"></div>
      <div><label>Job / role</label><input id="f-role" value="${esc(o.role)}" placeholder="producer, 1st AD…"></div></div>
    <div class="row2"><div><label>Company</label><input id="f-company" value="${esc(o.company)}" placeholder="production company, festival…"></div>
      <div><label>Introduced by</label><input id="f-via" value="${esc(o.via)}" placeholder="who gave you the contact"></div></div>
    <label>Their work I admire <span class="faint" style="font-size:12px;letter-spacing:0">(goes in the message)</span></label><input id="f-work" value="${esc(o.work || "")}" placeholder="a recent project or commercial + one specific detail">
    <label>I want to ask</label><textarea id="f-ask" placeholder="a spot on the crew of…, a coffee to talk about…">${esc(o.ask)}</textarea>
    <label>I can offer</label><textarea id="f-offer" placeholder="my short film, a hand on set, French translation…">${esc(o.offer)}</textarea>
    <div class="link-fields">${LINKS.map(l => `<div><label><span class="lk-ic lk-${l.id}">${l.ic}</span>${l.n}</label>
      <input id="f-${l.id}" type="${l.type || "text"}" value="${esc(o[l.id])}" placeholder="${l.ph}" autocapitalize="off" autocorrect="off" spellcheck="false"></div>`).join("")}</div>
    <label>Best reached by</label><div class="seg" id="f-prefer">${[["", "—"], ...LINKS.map(l => [l.id, l.n.split(" ")[0]])].map(([k, n]) =>
      `<button type="button" data-k="${k}" class="${(o.prefer || "") === k ? "on" : ""}" onclick="this.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===this))">${n}</button>`).join("")}</div>
    <div class="row2"><div><label>Status</label><select id="f-status">${P_STATUS.map(s => `<option value="${s.id}" ${o.status === s.id ? "selected" : ""}>${s.n}</option>`).join("")}</select></div>
      <div><label>Follow up on</label><input id="f-due" type="date" value="${esc(o.due)}"></div></div>
    <label>Address on the map</label><select id="f-place"><option value="">—</option>${contacts.map(p => `<option value="${p.id}" ${o.placeId === p.id ? "selected" : ""}>${esc(p.name)}${p.address ? " · " + esc(p.address) : ""}</option>`).join("")}
      <option value="__new">＋ Pin a new address…</option></select>
    <label>Notes</label><textarea id="f-note" placeholder="what you talked about, their projects…">${esc(o.note)}</textarea>
    ${met ? `<div class="faint" style="font-size:12px;margin-top:6px">Met at <a href="#" onclick="eventSheet('${met.id}');return false">${esc(met.title)}</a> · ${fmtDay(met.date)}</div>` : ""}
    <div class="foot">${ex ? `<button class="btn danger left" onclick="if(confirm('Remove ${esc(o.name)} from the list?')){remove('people','${o.id}');closeSheet()}">Delete</button>` : ""}
      <button class="btn" onclick="copyApproach(null,false)" title="Copy the coffee-chat message with their details">📋 Message</button>
      <button class="btn" onclick="copyApproach(null,true)" title="Copy the post-coffee follow-up (J-1 next steps)">📋 Follow-up</button>
      <button class="btn" onclick="closeSheet()">Cancel</button><button class="btn primary" onclick="savePerson('${o.id}')">Save</button></div>`);
  personSheet.cur = o;
  if (!ex) setTimeout(() => $("#f-name").focus(), 50);
}
/* ---- message d'approche prêt à copier (modèle dans ⚙ Réglages) */
const DEFAULT_MSG = `Hi {first},

I'm a recent Master's graduate in Communications & Media from Paris, and I'll be in New York from {arrival} to {return} meeting with indie producers and production teams.
{via} suggested I get in touch.
I really admired {company}'s work on {work}.

I'm planning to come back to New York in July 2027 for a full-time J-1 internship in production: I qualify as a recent graduate and cover all of my own sponsorship fees, so there's no legal or financial lift for a host studio.

Would you have 15 minutes for a quick coffee near your office while I'm in town? No expectations at all, I'd just love to learn about your workflow in NYC and get your advice on breaking into the local indie scene.

Best,
{me}
{links}`;
/* relance après le café (plan J-1, étape 3) */
const FOLLOW_MSG = `Hi {first},

Thanks again for taking the time to meet with me.
Hearing about how {company} works was super helpful.

As I mentioned, I'm ready to kick off my J-1 Intern paperwork for a July 1, 2027 start (July 16 at the latest). If you have room for a full-time production/post-production intern this summer, my sponsor agency handles all the visa forms directly: I just need to connect them with whoever oversees interns on your team for a quick training plan sign-off.

Let me know if you'd be open to a quick 10-minute intro call with them this week!

Best,
{me}
{links}`;
const isFollowUp = p => !!p.metAt || p.status === "done";
function approachText(p, follow) {
  const s = S.settings, en = d => parseD(d).toLocaleDateString("en-US", {month: "long", day: "numeric"});
  const v = {"first": (p.name || "").trim().split(/\s+/)[0], "name": p.name || "", "company": p.company || "", "via": p.via || "",
    "ask": p.ask || "", "offer": p.offer || "", "me": s.me || "[your name]", "arrival": en(s.start), "return": en(s.end), "work": p.work || "", "links": s.links || ""};
  return (follow ? s.msg2 || FOLLOW_MSG : s.msg || DEFAULT_MSG).split("\n")
    .filter(l => !(l.match(/\{[^}]+\}/g) || []).some(k => k.slice(1, -1) in v && !v[k.slice(1, -1)]))   // ligne sans info → enlevée
    .map(l => l.replace(/\{([^}]+)\}/g, (m, k) => k in v ? v[k] : m)).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
async function copyApproach(id, follow) {
  let p = id ? S.people.find(x => x.id === id) : null;
  if (!p) {   // depuis la fiche ouverte
    const o = personSheet.cur || {};
    p = {...o, name: val("f-name") || o.name, company: val("f-company"), via: val("f-via"), ask: val("f-ask"), offer: val("f-offer"), work: val("f-work"), work: val("f-work")};
  }
  const txt = approachText(p, follow ?? isFollowUp(p));
  try { await navigator.clipboard.writeText(txt); toast((follow ?? isFollowUp(p)) ? "Follow-up copied: paste it anywhere" : "Message copied: paste it anywhere"); }
  catch (e) { prompt("Copy the message:", txt); }
}
function savePerson() {
  const o = personSheet.cur, name = val("f-name");
  if (!name) return $("#f-name").focus();
  const pl = $("#f-place").value;
  Object.assign(o, {name, role: val("f-role"), company: val("f-company"), via: val("f-via"), ask: val("f-ask"), offer: val("f-offer"),
    ...Object.fromEntries(LINKS.map(l => [l.id, val("f-" + l.id)])), prefer: $("#f-prefer .on")?.dataset.k || "", status: val("f-status"), due: val("f-due"), note: val("f-note"),
    placeId: pl === "__new" ? o.placeId : pl});
  upsert("people", o); closeSheet();
  if (tab === "cal" && o.metAt) renderCal();
  if (pl === "__new") { placeSheet({id: uid(), kind: "contact", name: o.company || o.name}); placeSheet.linkPerson = o.id; }
  else toast("Saved");
}

/* ------------------------------------------------------------------ inscription aux événements */
const evLast = e => e.until && e.until > e.date ? e.until : e.date;
const evNeedsReg = e => e.reg !== "no";
const evPending = e => evNeedsReg(e) && !e.registered && evLast(e) >= today();
const evClass = e => e.registered ? "ev-ok" : evPending(e) ? "ev-todo" : "";
function toggleReg(id) {
  const e = S.events.find(x => x.id === id); if (!e) return;
  upsert("events", {...e, registered: !e.registered});
  toast(!e.registered ? "Registered ✓" : "Registration removed");
}

/* ------------------------------------------------------------------ billets / tickets joints (stockés sur l'appareil + Google Drive) */
const FileStore = {
  db: null,
  open() {
    return this.db || (this.db = new Promise((ok, ko) => {
      const r = indexedDB.open("appleworm-files", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("files");
      r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
    }));
  },
  async tx(mode, fn) { const db = await this.open(); return new Promise((ok, ko) => { const t = db.transaction("files", mode), st = t.objectStore("files"), r = fn(st); t.oncomplete = () => ok(r && r.result); t.onerror = () => ko(t.error); }); },
  put(id, blob) { return this.tx("readwrite", st => st.put(blob, id)); },
  get(id) { return this.tx("readonly", st => st.get(id)); },
  del(id) { return this.tx("readwrite", st => st.delete(id)); },
};
async function addTickets(files) {
  const o = eventSheet.cur; o.tickets = [...(o.tickets || [])];
  for (const f of files) {
    if (f.size > 15e6) { toast("File too large (15 MB max)"); continue; }
    const id = uid(); await FileStore.put(id, f);
    o.tickets.push({id, name: f.name, type: f.type, size: f.size});
  }
  renderTicketList();
}
function renderTicketList() {
  const o = eventSheet.cur, box = $("#f-tickets"); if (!box) return;
  box.innerHTML = (o.tickets || []).map((t, i) => `<div class="ticket"><button type="button" class="tk-open" onclick="openTicket(eventSheet.cur.tickets[${i}])">
      <i>${/pdf/.test(t.type) ? "📄" : /image/.test(t.type) ? "🖼️" : "🎫"}</i><span>${esc(t.name)}</span><small>${Math.max(1, Math.round((t.size || 0) / 1024))} KB</small></button>
      <button type="button" class="tk-del" title="Remove" onclick="dropTicket(${i})">✕</button></div>`).join("")
    || `<div class="faint" style="font-size:12.5px">No ticket attached.</div>`;
}
function dropTicket(i) { const o = eventSheet.cur; const [t] = o.tickets.splice(i, 1); if (t) { FileStore.del(t.id).catch(() => {}); Sync.dropFile(t); } renderTicketList(); }
async function openTicket(t) {
  const w = window.open("", "_blank");   // ouvert tout de suite (sinon bloqué sur iPhone), rempli ensuite
  let blob = await FileStore.get(t.id).catch(() => null);
  if (!blob && t.drive) blob = await Sync.fetchFile(t).catch(() => null);
  if (!blob) { w && w.close(); return toast(t.drive ? "Connect Google to get this ticket" : "Ticket not found on this device"); }
  const url = URL.createObjectURL(blob);
  if (w) w.location.href = url; else location.href = url;
  setTimeout(() => URL.revokeObjectURL(url), 60e3);
}

/* ------------------------------------------------------------------ AGENDA */
let calMonth = today().slice(0, 7), calSel = null;
function calMove(n) { const d = parseD(calMonth + "-01"); d.setMonth(d.getMonth() + n); calMonth = ymd(d).slice(0, 7); renderCal(); }
function calToday() { calMonth = today().slice(0, 7); calSel = null; renderCal(); }
function dayItems(d) {
  // plusieurs jours d'abord (même ordre chaque jour → les barres restent alignées), puis par heure
  const multi = e => evLast(e) > e.date;
  const ev = live(S.events).filter(e => e.date <= d && d <= evLast(e))
    .sort((a, b) => (multi(b) - multi(a)) || (multi(a) ? (a.date + a.id).localeCompare(b.date + b.id) : (a.time || "").localeCompare(b.time || "")))
    .map(e => ({t: "ev", o: e, c: e.registered ? "#3DFF8A" : KINDS.event.c, label: (e.time && d === e.date ? e.time + " " : "") + e.title,
      cls: evClass(e) + (multi(e) ? " sp" + (d > e.date ? " spL" : "") + (d < evLast(e) ? " spR" : "") : ""), si: multi(e) ? daysBetween(e.date, d) : 0}));
  const rel = live(S.people).filter(p => p.due === d && p.status !== "done").map(p => ({t: "p", o: p, c: "#FA114F", label: "⏰ " + p.name}));
  return [...ev, ...rel];
}
function renderCal() {
  const first = parseD(calMonth + "-01"), t = today(), s = S.settings;
  $("#cal-title").textContent = first.toLocaleDateString("en-US", {month: "long", year: "numeric"}).replace(/^./, c => c.toUpperCase());
  const start = addDays(calMonth + "-01", -((first.getDay() + 6) % 7));
  let h = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => `<div class="dow">${d}</div>`).join("");
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i);
    if (i >= 35 && d.slice(0, 7) !== calMonth) break;
    const it = dayItems(d);
    h += `<div class="day ${d.slice(0, 7) !== calMonth ? "out" : ""} ${d >= s.start && d <= s.end ? "trip" : ""} ${d === t ? "today" : ""} ${d === calSel ? "sel" : ""}"
      onclick="calPick('${d}')" ondblclick="eventSheet(null,'${d}')"><div class="n">${+d.slice(8)}</div>
      ${it.slice(0, 3).map(x => `<div class="ev ${x.cls || ""}" style="--cc:${x.c};--i:${x.si || 0}">${x.cls && x.cls.includes("spL") && i % 7 ? "&nbsp;" : esc(x.label)}</div>`).join("")}${it.length > 3 ? `<div class="more">+${it.length - 3}</div>` : ""}</div>`;
  }
  $("#cal").innerHTML = h;
  renderAgenda();
}
function calPick(d) { calSel = calSel === d ? null : d; renderCal(); if (innerWidth < 821) $("#agenda").scrollIntoView({behavior: "smooth", block: "start"}); }
function regBtn(e) {
  if (!evNeedsReg(e) && !e.registered) return `<span class="tag">no sign-up</span>`;
  return `<button class="tag regbtn ${e.registered ? "on" : ""}" onclick="event.stopPropagation();toggleReg('${e.id}')">${e.registered ? "☑ Registered" : "☐ Registered?"}</button>`;
}
function renderAgenda() {
  const t = today();
  let days;
  if (calSel) { days = [calSel]; $("#agenda-title").innerHTML = `${esc(fmtLong(calSel))} <span class="right"><button class="btn sm primary" onclick="eventSheet(null,'${calSel}')">＋ Add</button></span>`; }
  else {
    const set = new Set([...live(S.events).map(e => e.date < t && evLast(e) >= t ? t : e.date), ...live(S.people).filter(p => p.due && p.status !== "done").map(p => p.due)].filter(d => d >= t));
    days = [...set].sort().slice(0, 30); $("#agenda-title").textContent = "Coming up";
  }
  const h = days.map(d => {
    const it = dayItems(d);
    return (calSel ? "" : `<div class="agenda-day">${esc(fmtLong(d))}${d === t ? " · today" : ""}</div>`) + "" + (``) + (it.length ? it.map(x => x.t === "ev"
      ? `<div class="item ${x.cls}" style="--cc:${x.c}" onclick="eventSheet('${x.o.id}')"><div class="badge">${x.o.registered ? "✅" : "📅"}</div><div class="grow"><div class="t">${esc(x.o.title)}</div>
         <div class="s">${esc([x.o.until && x.o.until > x.o.date ? "until " + fmtDay(x.o.until) : "", x.o.time && x.o.time + (x.o.end ? "–" + x.o.end : ""), x.o.type, x.o.address].filter(Boolean).join(" · "))}</div>
         <div class="meta">${regBtn(x.o)}${(x.o.tickets || []).length ? `<span class="tag">🎫 ${x.o.tickets.length} ticket${x.o.tickets.length > 1 ? "s" : ""}</span>` : ""}
         ${x.o.lat != null ? `<button class="tag" onclick="event.stopPropagation();focusPin('${x.o.id}')">📍 Map</button>` : ""}
         ${x.o.date <= t ? `<button class="tag" onclick="event.stopPropagation();metSomeone('${x.o.id}')">👋 Met${metPeople(x.o).length ? " · " + metPeople(x.o).length : ""}</button>` : ""}</div></div></div>`
      : `<div class="item" style="--cc:${x.c}" onclick="personSheet('${x.o.id}')"><div class="badge">⏰</div><div class="grow"><div class="t">Follow up with ${esc(x.o.name)}</div>
         <div class="s">${esc(x.o.ask || x.o.role || "")}</div></div></div>`).join("") : `<div class="empty" style="padding:12px">Nothing planned.</div>`);
  }).join("");
  $("#agenda").innerHTML = h || `<div class="empty">No upcoming events.<br>Add the screenings, festivals and parties you want to go to.</div>`;
}
function eventSheet(id, date, init) {
  const ex = id && S.events.find(e => e.id === id);
  const o = ex ? {...ex} : {id: uid(), date: date || (today() < S.settings.start ? S.settings.start : today()), type: "Screening", ...(init || {})};
  geoPick = o.lat != null ? {lat: o.lat, lng: o.lng} : null;
  openSheet(`<h3>${ex ? "Edit event" : "New event"}</h3>
    <label>What</label><input id="f-title" value="${esc(o.title)}" placeholder="e.g. Tribeca screening, IFP mixer…">
    <div class="row2"><div><label>Date</label><input id="f-date" type="date" value="${esc(o.date)}"></div>
      <div><label>Until (multi-day)</label><input id="f-until" type="date" value="${esc(o.until)}"></div></div>
    <div class="row3"><div><label>Start</label><input id="f-time" type="time" value="${esc(o.time)}"></div><div><label>End</label><input id="f-end" type="time" value="${esc(o.end)}"></div>
      <div><label>Type</label><select id="f-type">${EV_TYPES.map(t => `<option ${o.type === t ? "selected" : ""}>${t}</option>`).join("")}</select></div></div>
    <div class="row2"><div><label>Sign-up</label><select id="f-reg">${[["yes", "Required"], ["check", "To check"], ["no", "Not needed"]].map(([k, n]) => `<option value="${k}" ${(o.reg || "yes") === k ? "selected" : ""}>${n}</option>`).join("")}</select></div>
      <div><label>&nbsp;</label><label class="regcheck"><input type="checkbox" id="f-registered" ${o.registered ? "checked" : ""}><span>I'm registered</span></label></div></div>
    <label>Tickets</label><div id="f-tickets" class="tickets"></div>
    <label class="btn sm" style="margin-top:8px;display:inline-flex;color:var(--text)">🎫 Attach a ticket…<input type="file" hidden multiple accept="image/*,application/pdf,.pkpass" onchange="addTickets([...this.files]);this.value=''"></label>
    ${geoField(o.address, o.lat != null)}
    <label>Link (tickets, event page)</label><input id="f-url" value="${esc(o.url)}" placeholder="https://…">
    <label>Notes (who'll be there, dress code…)</label><textarea id="f-note">${esc(o.note)}</textarea>
    ${noteLinks(o.note)}
    ${ex ? metBlock(o) : ""}
    <div class="foot">${ex ? `<button class="btn danger left" onclick="if(confirm('Delete this event?')){remove('events','${o.id}');closeSheet()}">Delete</button>` : ""}
      <button class="btn" onclick="closeSheet()">Cancel</button><button class="btn primary" onclick="saveEvent()">Save</button></div>`);
  eventSheet.cur = o; renderTicketList();
  if (!ex) setTimeout(() => $("#f-title").focus(), 50);
}
/* liens trouvés dans les notes : cliquables sous le champ */
function noteLinks(t) {
  const us = [...new Set((t || "").match(/https?:\/\/[^\s)]+/g) || [])].map(u => u.replace(/[.,;]+$/, ""));
  return us.length ? `<div class="met" style="margin-top:6px">${us.map(u => `<a class="tag" target="_blank" rel="noopener" href="${esc(u)}">🔗 ${esc(u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""))} ↗</a>`).join("")}</div>` : "";
}
/* ---- « qui j'ai rencontré » : après un événement, ajouter vite une personne, reliée à l'événement */
const metPeople = e => live(S.people).filter(p => p.metAt === e.id);
function metBlock(e) {
  const ps = metPeople(e);
  return `<label>Who I met</label><div class="met">${ps.map(p => `<span class="tag" style="cursor:pointer" onclick="personSheet('${p.id}')">👤 ${esc(p.name)}</span>`).join("")}
    <button type="button" class="btn sm" onclick="metSomeone('${e.id}')">👋 + Someone</button></div>`;
}
function metSomeone(id) {
  const e = S.events.find(x => x.id === id); if (!e) return;
  personSheet(null, {metAt: e.id, via: "", status: "followup", due: addDays(evLast(e) > today() ? evLast(e) : today(), 1),
    note: `Met at ${e.title} (${fmtDay(e.date)}).`});
}
function saveEvent() {
  const o = eventSheet.cur, title = val("f-title");
  if (!title) return $("#f-title").focus();
  if (!val("f-date")) return $("#f-date").focus();
  const until = val("f-until");
  Object.assign(o, {title, date: val("f-date"), until: until > val("f-date") ? until : "", time: val("f-time"), end: val("f-end"), type: val("f-type"),
    reg: val("f-reg"), registered: $("#f-registered").checked, address: val("f-addr"), url: val("f-url"), note: val("f-note")});
  if (geoPick) Object.assign(o, geoPick);
  upsert("events", o); closeSheet(); toast("Event saved");
  if (tab === "cal") { calMonth = o.date.slice(0, 7); renderCal(); }
}

/* ------------------------------------------------------------------ BUDGET (façon TravelSpend) */
function allocations() {   // montant (monnaie du voyage) par jour ; une dépense « répartie » compte un peu chaque jour
  const out = {};
  live(S.expenses).forEach(e => {
    const v = toCur(+e.amount || 0, e.currency || S.settings.cur, S.settings.cur), n = Math.max(1, +e.spread || 1);
    for (let i = 0; i < n; i++) { const d = addDays(e.date, i); out[d] = (out[d] || 0) + v / n; }
  });
  return out;
}
function ring(frac, color, size = 74) {
  const r = size / 2 - 7, c = 2 * Math.PI * r, f = Math.min(1, Math.max(0, frac));
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="flex:none"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="var(--field)" stroke-width="9" fill="none"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${color}" stroke-width="9" fill="none" stroke-linecap="round" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`;
}
function budgetToday() {
  const s = S.settings, t = today(), al = allocations(), total = +s.total || 0, nDays = daysBetween(s.start, s.end) + 1;
  const daysLeftIncl = Math.max(1, daysBetween(t < s.start ? s.start : t, s.end) + 1);
  const before = Object.entries(al).filter(([d]) => d !== t || t < s.start).reduce((a, [, v]) => a + v, 0);   // déjà dépensé + déjà engagé pour les jours à venir
  return {daily: total / nDays, avail: Math.max(0, (total - before) / daysLeftIncl), spent: al[t] || 0};
}
function renderBudget() {
  const s = S.settings, t = today(), al = allocations();
  const total = +s.total || 0, nDays = daysBetween(s.start, s.end) + 1, daily = total / nDays;
  const spent = Object.values(al).reduce((a, b) => a + b, 0);
  const elapsed = Math.min(nDays, Math.max(0, daysBetween(s.start, t) + 1)), left = Math.max(1, nDays - Math.max(0, elapsed - (al[t] ? 1 : 0)));
  const daysLeftIncl = Math.max(1, daysBetween(t < s.start ? s.start : t, s.end) + 1);
  const committed = Object.entries(al).filter(([d]) => d !== t || t < s.start).reduce((a, [, v]) => a + v, 0);   // déjà dépensé + déjà engagé pour les jours à venir (solde de l'auberge…)
  const todayBudget = Math.max(0, (total - committed) / daysLeftIncl);
  const spentToDate = Object.entries(al).filter(([d]) => d <= t).reduce((a, [, v]) => a + v, 0);
  const todaySpent = al[t] || 0, preTrip = Object.entries(al).filter(([d]) => d < s.start).reduce((a, [, v]) => a + v, 0),   // payé avant le départ (vol…) : compté une fois, pas dans la moyenne par jour
    avg = elapsed ? (spentToDate - preTrip) / elapsed : 0, proj = avg * nDays + preTrip;
  void left;
  $("#budget-stats").innerHTML = `
    <div class="card stat"><div class="k">Today</div><div class="ring-wrap">${ring(todayBudget ? todaySpent / todayBudget : 0, todaySpent > todayBudget ? "var(--red)" : "var(--lime)")}
      <div><div class="big num">${trip(todaySpent)}</div><div class="sub">of ${trip(todayBudget)} available today</div></div></div></div>
    <div class="card stat"><div class="k">Left per day</div><div class="big num" style="color:${todayBudget < daily ? "var(--orange)" : "var(--green)"}">${trip(todayBudget)}</div>
      <div class="sub">planned: ${trip(daily)} / day · ${daysLeftIncl} days left</div></div>
    <div class="card stat"><div class="k">Spent</div><div class="big num">${trip(spent)}</div>
      <div class="bar" style="margin:8px 0 4px"><i style="width:${Math.min(100, total ? spent / total * 100 : 0)}%;--cc:${spent > total ? "var(--red)" : "var(--accent)"}"></i></div>
      <div class="sub">of ${trip(total)} · ${trip(total - spent)} left (${home(total - spent)})</div></div>
    <div class="card stat"><div class="k">Average / day</div><div class="big num">${trip(avg)}</div>
      <div class="sub">${elapsed ? `at this pace: ${trip(proj)} total <b style="color:${proj > total ? "var(--red)" : "var(--green)"}">${proj > total ? "▲ " + trip(proj - total) + " over" : "▼ " + trip(total - proj) + " under"}</b>` : `trip starts ${fmtDay(s.start)}`}</div></div>`;
  // 14 jours
  const days = [...Array(14)].map((_, i) => addDays(t, i - 13)), mx = Math.max(daily * 1.3, ...days.map(d => al[d] || 0)) || 1;
  $("#spark-legend").textContent = `line = ${trip(daily)} / day`;
  $("#spark").innerHTML = `<div class="spark-line"><div class="lim" style="bottom:${daily / mx * 90}px"></div><div class="spark">${days.map(d =>
    `<i class="${(al[d] || 0) > daily ? "over" : ""} ${d === t ? "today" : ""}" style="height:${(al[d] || 0) / mx * 100}%" title="${fmtDay(d)} : ${trip(al[d] || 0)}"></i>`).join("")}</div></div>
    <div class="row muted" style="font-size:11px;margin-top:4px"><span>${fmtDay(days[0], {day: "numeric", month: "short"})}</span><span class="spacer"></span><span>today</span></div>`;
  // catégories
  const byCat = {};
  live(S.expenses).forEach(e => byCat[e.cat] = (byCat[e.cat] || 0) + toCur(+e.amount || 0, e.currency || s.cur, s.cur));
  const cmax = Math.max(1, ...Object.values(byCat));
  $("#cats").innerHTML = Object.keys(byCat).length ? CATS.filter(c => byCat[c.id]).sort((a, b) => byCat[b.id] - byCat[a.id]).map(c =>
    `<div class="cat-row"><div class="ico">${c.e}</div><div><div class="lbl"><span>${c.n}</span><span class="num muted">${spent ? Math.round(byCat[c.id] / spent * 100) : 0} %</span></div>
      <div class="bar"><i style="width:${byCat[c.id] / cmax * 100}%;--cc:${c.c}"></i></div></div><div class="num" style="font-weight:600">${trip(byCat[c.id])}</div></div>`).join("")
    : `<div class="empty">No expenses yet.</div>`;
  // liste
  const by = {};
  live(S.expenses).forEach(e => (by[e.date] = by[e.date] || []).push(e));
  const ds = Object.keys(by).sort().reverse();
  $("#exp-list").innerHTML = ds.length ? ds.map(d => {
    const tot = by[d].reduce((a, e) => a + toCur(+e.amount || 0, e.currency || s.cur, s.cur), 0);
    return `<div class="day-total"><span>${esc(fmtLong(d))}</span><span class="${(al[d] || 0) > daily ? "over" : ""}">${trip(tot)}</span></div>` + by[d].map(e => {
      const c = CATS.find(x => x.id === e.cat) || CATS[CATS.length - 1], v = +e.amount || 0, cur = e.currency || s.cur;
      return `<div class="exp" onclick="expenseSheet('${e.id}')"><div class="ico" style="--cc:${c.c}">${c.e}</div>
        <div class="grow"><div style="font-weight:600">${esc(e.note || c.n)}</div><div class="muted" style="font-size:12px">${c.n}${+e.spread > 1 ? ` · spread over ${e.spread} d` : ""}</div></div>
        <div class="amt num">${money(v, cur)}<small>${cur === s.cur ? money(toCur(v, cur, s.home), s.home) : money(toCur(v, cur, s.cur), s.cur)}</small></div></div>`;
    }).join("");
  }).join("") : `<div class="empty">Log every expense here: coffee, MetroCard, rent…<br>Your daily budget updates itself.</div>`;
}
let expCat = "resto";
function expenseSheet(id) {
  const ex = id && S.expenses.find(e => e.id === id), s = S.settings;
  const o = ex ? {...ex} : {id: uid(), date: today(), currency: s.cur, cat: expCat, spread: 1};
  openSheet(`<h3>${ex ? "Edit expense" : "New expense"}</h3>
    <div class="row" style="margin-top:12px"><input id="f-amount" class="amount-input num" type="number" inputmode="decimal" step="0.01" value="${esc(o.amount)}" placeholder="0">
      <select id="f-cur" style="width:96px;font-size:18px;font-weight:600">${[s.cur, s.home].map(c => `<option ${o.currency === c ? "selected" : ""}>${c}</option>`).join("")}</select></div>
    <div class="muted num" id="f-conv" style="text-align:center;font-size:12.5px;margin-top:6px"></div>
    <label>Category</label><div class="cat-pick" id="cat-pick">${CATS.map(c => `<button type="button" style="--cc:${c.c}" class="${o.cat === c.id ? "on" : ""}" data-c="${c.id}"><span>${c.e}</span>${c.n}</button>`).join("")}</div>
    <label>Note</label><input id="f-note" value="${esc(o.note)}" placeholder="e.g. bagel + coffee, 7-day MetroCard…">
    <div class="row2"><div><label>Date</label><input id="f-date" type="date" value="${esc(o.date)}"></div>
      <div><label>Spread over (days)</label><input id="f-spread" type="number" min="1" inputmode="numeric" value="${esc(o.spread || 1)}" title="e.g. monthly rent: 30"></div></div>
    <div class="faint" style="font-size:12px;margin-top:6px">Spread: for rent or a subscription, the amount counts a little each day instead of hitting one day.</div>
    <div class="foot">${ex ? `<button class="btn danger left" onclick="remove('expenses','${o.id}');closeSheet()">Delete</button>` : ""}
      <button class="btn" onclick="closeSheet()">Cancel</button><button class="btn primary" onclick="saveExpense()">Save</button></div>`);
  expenseSheet.cur = o;
  $$("#cat-pick button").forEach(b => b.onclick = () => { o.cat = b.dataset.c; $$("#cat-pick button").forEach(x => x.classList.toggle("on", x === b)); if (b.dataset.c === "loyer" && +$("#f-spread").value <= 1) $("#f-spread").value = 30; });
  const conv = () => { const v = +$("#f-amount").value || 0, c = $("#f-cur").value, other = c === s.cur ? s.home : s.cur;
    $("#f-conv").textContent = v ? `≈ ${money(toCur(v, c, other), other)} · 1 ${s.cur} = ${s.rate} ${s.home}` : `1 ${s.cur} = ${s.rate} ${s.home}`; };
  $("#f-amount").oninput = conv; $("#f-cur").onchange = conv; conv();
  setTimeout(() => $("#f-amount").focus(), 60);
}
function saveExpense() {
  const o = expenseSheet.cur, v = parseFloat(String($("#f-amount").value).replace(",", "."));
  if (!v) return $("#f-amount").focus();
  Object.assign(o, {amount: v, currency: val("f-cur"), note: val("f-note"), date: val("f-date") || today(), spread: Math.max(1, parseInt(val("f-spread")) || 1)});
  expCat = o.cat; upsert("expenses", o); closeSheet(); toast("Expense added");
}

/* ------------------------------------------------------------------ RÉGLAGES */
function settingsSheet() {
  const s = S.settings;
  openSheet(`<h3>Settings</h3><div class="lead">Your trip and your budget.</div>
    <div class="row3"><div><label>Arrival in New York</label><input id="s-start" type="date" value="${s.start}"></div>
      <div><label>Outbound flight time</label><input id="s-time" type="time" value="${s.flight || ""}"></div>
      <div><label>Return</label><input id="s-end" type="date" value="${s.end}"></div></div>
    <div class="row2"><div><label>Total trip budget</label><input id="s-total" type="number" inputmode="decimal" value="${s.total}"></div>
      <div><label>Budget currency</label><select id="s-cur">${["USD", "EUR"].map(c => `<option ${s.cur === c ? "selected" : ""}>${c}</option>`).join("")}</select></div></div>
    <div class="row2"><div><label>Home currency</label><select id="s-home">${["EUR", "USD", "CHF", "GBP", "CAD"].map(c => `<option ${s.home === c ? "selected" : ""}>${c}</option>`).join("")}</select></div>
      <div><label>Rate (1 ${s.cur} = … ${s.home})</label><input id="s-rate" type="number" step="0.0001" value="${s.rate}" ${s.rateAuto ? "disabled" : ""}></div></div>
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="s-auto" style="width:auto" ${s.rateAuto ? "checked" : ""} onchange="$('#s-rate').disabled=this.checked"> Update the rate automatically every day${s.rateDate ? ` (last: ${fmtDay(s.rateDate)})` : ""}</label>
    <div class="row2"><div><label>Your full name (signature)</label><input id="s-me" value="${esc(s.me || "")}" placeholder="First Last"></div>
      <div><label>Portfolio / LinkedIn link</label><input id="s-links" value="${esc(s.links || "")}" placeholder="vimeo.com/… · linkedin.com/in/…" autocapitalize="off" spellcheck="false"></div></div>
    <label>Coffee-chat message</label><textarea id="s-msg" rows="9" style="font-size:13px">${esc(s.msg || DEFAULT_MSG)}</textarea>
    <label>Follow-up message (after you've met)</label><textarea id="s-msg2" rows="9" style="font-size:13px">${esc(s.msg2 || FOLLOW_MSG)}</textarea>
    <div class="faint" style="font-size:11.5px;margin-top:4px">Filled in automatically: {first} {name} {company} {work} {via} {ask} {offer} {me} {links} {arrival} {return}. A line whose info is missing is dropped.</div>
    <label>Backup</label><div class="row"><button class="btn sm" onclick="exportData()">Export (file)</button>
      <label class="btn sm" style="margin:0;color:var(--text)">Import…<input type="file" accept=".json" hidden onchange="importData(this.files[0])"></label></div>
    <div class="foot"><button class="btn" onclick="closeSheet()">Cancel</button><button class="btn primary" onclick="saveSettings()">Save</button></div>`);
}
function saveSettings() {
  const start = val("s-start"), end = val("s-end");
  if (!start || !end || end < start) return toast("Check the dates");
  const auto = $("#s-auto").checked, cur = val("s-cur"), homeC = val("s-home");
  const curChanged = cur !== S.settings.cur || homeC !== S.settings.home;
  setSettings({start, end, flight: val("s-time"), total: +val("s-total") || 0, cur, home: homeC, rateAuto: auto, rate: auto ? S.settings.rate : +val("s-rate") || 1, rateDate: curChanged ? "" : S.settings.rateDate,
    me: val("s-me"), links: val("s-links"), msg: val("s-msg") === DEFAULT_MSG.trim() ? "" : $("#s-msg").value,
    msg2: val("s-msg2") === FOLLOW_MSG.trim() ? "" : $("#s-msg2").value});
  closeSheet(); refreshRate(curChanged);
}
function exportData() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], {type: "application/json"}));
  a.download = `appleworm-${today()}.json`; a.click();
}
async function importData(f) {
  if (!f) return;
  try { const d = JSON.parse(await f.text()); S = merge(S, d); changed(); closeSheet(); toast("Imported"); } catch (e) { toast("Unreadable file"); }
}

/* ------------------------------------------------------------------ fusion (deux appareils) */
function merge(a, b) {
  const out = {...a};
  for (const c of ["places", "people", "events", "expenses", "prep"]) {
    const m = new Map();
    [...(a[c] || []), ...(b[c] || [])].forEach(x => { const y = m.get(x.id); if (!y || (x.updated || 0) > (y.updated || 0)) m.set(x.id, x); });
    out[c] = [...m.values()];
  }
  out.settings = (b.settings?.updated || 0) > (a.settings?.updated || 0) ? {...a.settings, ...b.settings} : a.settings;
  return out;
}

/* ------------------------------------------------------------------ SYNCHRO GOOGLE DRIVE (dossier caché de l'appli) */
const Sync = {
  token: null, exp: 0, fileId: localStorage.getItem(KEY + ":fid") || null, client: null, busy: false, last: 0, timer: 0, error: "",
  scope: "https://www.googleapis.com/auth/drive.appdata",
  get configured() { return !!CFG.GOOGLE_CLIENT_ID; },
  get linked() { return localStorage.getItem(KEY + ":g") === "1"; },
  init() {
    // retour de la connexion Google par redirection (appli installée sur iPhone) : #access_token=…&state=appleworm
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.get("access_token") && h.get("state") === "appleworm") {
      this.saveToken(h.get("access_token"), +h.get("expires_in") || 3600);
      history.replaceState(null, "", location.pathname + location.search);
      setTimeout(() => toast("Google connected"), 300);
    } else if (h.get("error") && h.get("state") === "appleworm") { this.error = h.get("error"); history.replaceState(null, "", location.pathname + location.search); }
    try { const t = JSON.parse(localStorage.getItem(KEY + ":tok") || "null"); if (t && t.exp > NOW() + 60e3) { this.token = t.v; this.exp = t.exp; } } catch (e) {}
    this.status();
    if (this.linked) this.run();
    document.addEventListener("visibilitychange", () => { if (!document.hidden) this.run(); });
    setInterval(() => { if (!document.hidden) this.run(); }, 90e3);
  },
  makeClient() {
    if (this.client || !window.google?.accounts?.oauth2) return this.client;
    this.client = google.accounts.oauth2.initTokenClient({client_id: CFG.GOOGLE_CLIENT_ID, scope: this.scope,
      callback: r => {
        if (r.error) { this.error = r.error; this.status(); return; }
        this.saveToken(r.access_token, r.expires_in); closeSheet(); toast("Google connected"); this.run();
      }});
    return this.client;
  },
  saveToken(tok, sec) {
    this.token = tok; this.exp = NOW() + (sec - 60) * 1000; this.error = "";
    localStorage.setItem(KEY + ":tok", JSON.stringify({v: this.token, exp: this.exp})); localStorage.setItem(KEY + ":g", "1");
  },
  // l'accès donné par Google ne dure qu'une heure : on en redemande un sans rien afficher, tant que le compte est connecté dans ce navigateur
  renewing: null, wait: 0,
  renew() {
    if (!this.linked || !this.configured || !navigator.onLine || NOW() < this.wait) return Promise.resolve(false);
    return this.renewing || (this.renewing = this.askSilently().then(h => {
      const ok = !!h?.get("access_token") && this.linked;
      if (ok) { this.saveToken(h.get("access_token"), +h.get("expires_in") || 3600); this.wait = 0; }
      else this.wait = NOW() + (h ? 10 : 2) * 60e3;   // refus de Google : inutile d'insister ; pas de réponse : réseau lent
      return ok;
    }).finally(() => { this.renewing = null; }));
  },
  askSilently() {
    return new Promise(done => {
      const f = document.createElement("iframe"), t0 = NOW(); f.hidden = true;
      f.src = "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({client_id: CFG.GOOGLE_CLIENT_ID, redirect_uri: location.origin + location.pathname,
        response_type: "token", scope: this.scope, state: "appleworm-silent", prompt: "none"});
      document.body.append(f);
      const iv = setInterval(() => {
        let h = null; try { h = new URLSearchParams(f.contentWindow.location.hash.slice(1)); } catch (e) {}   // encore chez Google : illisible
        const got = h && h.get("state") === "appleworm-silent" && (h.get("access_token") || h.get("error"));
        if (got || NOW() - t0 > 12e3) { clearInterval(iv); f.remove(); done(got ? h : null); }
      }, 100);
    });
  },
  // appli installée sur l'écran d'accueil de l'iPhone : les fenêtres pop-up de Google n'y reviennent pas → redirection
  get iosApp() { return navigator.standalone === true || (/iPhone|iPad|iPod/.test(navigator.userAgent) && matchMedia("(display-mode: standalone)").matches); },
  connect() {
    if (!this.configured) return syncSheet();
    if (this.iosApp) {
      const q = new URLSearchParams({client_id: CFG.GOOGLE_CLIENT_ID, redirect_uri: location.origin + location.pathname, response_type: "token",
        scope: this.scope, include_granted_scopes: "true", state: "appleworm", prompt: this.linked ? "" : "consent"});
      if (this.linked) q.delete("prompt");
      location.href = "https://accounts.google.com/o/oauth2/v2/auth?" + q;
      return;
    }
    const c = this.makeClient(); if (!c) return toast("Google not loaded yet, try again in 2 s");
    c.requestAccessToken({prompt: this.linked ? "" : "consent"});
  },
  disconnect() {
    if (this.token && window.google?.accounts?.oauth2) google.accounts.oauth2.revoke(this.token, () => {});
    this.token = null; localStorage.removeItem(KEY + ":tok"); localStorage.removeItem(KEY + ":g"); this.status(); closeSheet();
  },
  soon() { clearTimeout(this.timer); this.timer = setTimeout(() => this.run(), 2500); },
  async pushFiles() {   // envoie dans le Drive les billets pas encore envoyés
    for (const e of live(S.events)) for (const t of e.tickets || []) {
      if (t.drive) continue;
      const blob = await FileStore.get(t.id).catch(() => null); if (!blob) continue;
      const fd = new FormData();
      fd.append("metadata", new Blob([JSON.stringify({name: "billet-" + t.id, parents: ["appDataFolder"]})], {type: "application/json"}));
      fd.append("file", blob);
      const r = await (await this.api("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", {method: "POST", body: fd})).json();
      const ev = S.events.find(x => x.id === e.id);
      upsert("events", {...ev, tickets: ev.tickets.map(x => x.id === t.id ? {...x, drive: r.id} : x)});
    }
  },
  async fetchFile(t) {
    if (!this.token) throw new Error("hors ligne");
    const blob = await (await this.api(`https://www.googleapis.com/drive/v3/files/${t.drive}?alt=media`)).blob();
    const typed = t.type ? new Blob([blob], {type: t.type}) : blob;
    await FileStore.put(t.id, typed); return typed;
  },
  dropFile(t) { if (t.drive && this.token) this.api(`https://www.googleapis.com/drive/v3/files/${t.drive}`, {method: "DELETE"}).catch(() => {}); },
  async api(url, opt = {}) {
    const r = await fetch(url, {...opt, headers: {Authorization: "Bearer " + this.token, ...(opt.headers || {})}});
    if (r.status === 401) { this.token = null; localStorage.removeItem(KEY + ":tok"); throw new Error("auth"); }
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r;
  },
  async run() {
    if (!this.token || this.exp < NOW() + 5 * 60e3) {
      const p = this.renew(); this.status(); await p;
      if (!this.token || this.exp < NOW()) { this.token = null; this.status(); return; }
    }
    if (this.busy) return this.soon();
    this.busy = true; this.status();
    try {
      if (!this.fileId) {
        const q = encodeURIComponent("name='appleworm.json'");
        const l = await (await this.api(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id)`)).json();
        this.fileId = l.files?.[0]?.id || null;
      }
      let remote = null;
      if (this.fileId) {
        try { remote = await (await this.api(`https://www.googleapis.com/drive/v3/files/${this.fileId}?alt=media`)).json(); }
        catch (e) { if (e.message === "auth") throw e; this.fileId = null; }
      }
      const merged = remote ? merge(S, remote) : S, body = JSON.stringify(merged);
      if (JSON.stringify(merged) !== JSON.stringify(S)) { S = merged; persist(); render(); }
      if (!remote || JSON.stringify(remote) !== body) {
        if (this.fileId) await this.api(`https://www.googleapis.com/upload/drive/v3/files/${this.fileId}?uploadType=media`, {method: "PATCH", headers: {"Content-Type": "application/json"}, body});
        else {
          const fd = new FormData();
          fd.append("metadata", new Blob([JSON.stringify({name: "appleworm.json", parents: ["appDataFolder"]})], {type: "application/json"}));
          fd.append("file", new Blob([body], {type: "application/json"}));
          this.fileId = (await (await this.api("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", {method: "POST", body: fd})).json()).id;
        }
      }
      if (this.fileId) localStorage.setItem(KEY + ":fid", this.fileId);
      await this.pushFiles();
      this.last = NOW(); this.error = "";
    } catch (e) { this.error = e.message === "auth" ? "" : e.message; }
    this.busy = false; this.status();
  },
  status() {
    const dot = $("#sync-dot"), lbl = $("#sync-lbl");
    dot.className = "dot " + (this.busy || this.renewing ? "busy" : this.error ? "err" : this.token ? "on" : "");
    lbl.textContent = this.busy || this.renewing ? "Syncing…" : this.error ? "Sync error" : this.token ? (this.last ? "Synced" : "Google connected")
      : this.linked ? "Reconnect Google" : "On this device";
  }
};
function syncSheet() {
  if (!Sync.configured) return openSheet(`<h3>Google sync</h3>
    <div class="lead">To get your data on both your iPhone and here, the app keeps it in a hidden folder of your Google Drive (invisible in Drive, nothing else is read).</div>
    <p class="muted" style="margin-top:10px">The app's Google client ID still has to be created (once, 5 minutes) and pasted into <b>config.js</b>. Until then, everything is saved on this device only.</p>
    <div class="foot"><button class="btn primary" onclick="closeSheet()">OK</button></div>`);
  const lastTxt = Sync.last ? new Date(Sync.last).toLocaleTimeString("fr-FR", {hour: "2-digit", minute: "2-digit"}) : "";
  openSheet(`<h3>Google sync</h3>
    <div class="lead">Your data lives in a hidden folder of your Google Drive: open the app on your iPhone and connect the same account to get everything.</div>
    <div class="pill" style="margin-top:12px"><span class="dot ${Sync.token ? "on" : ""}"></span><b>${Sync.token ? "Connected" : Sync.linked ? "Session expired" : "Not connected"}</b>${lastTxt ? " · last sync " + lastTxt : ""}</div>
    ${Sync.error ? `<p style="color:var(--red);margin-top:10px">Last error: ${esc(Sync.error)}</p>` : ""}
    <div class="foot">${Sync.linked ? `<button class="btn danger left" onclick="Sync.disconnect()">Disconnect</button>` : ""}
      <button class="btn" onclick="closeSheet()">Close</button>
      ${Sync.token ? `<button class="btn primary" onclick="Sync.run();closeSheet()">Sync now</button>` : `<button class="btn primary" onclick="Sync.connect()">Sign in with Google</button>`}</div>`);
}

/* logements trouvés le 18 déc. 2026 : [note française d'origine, nom anglais, note anglaise] */
const HOUSING_EN = {
  "log-ch-rogers": ["⭐ Meilleur rapport qualité-prix. Chambre queen meublée dans un 4 ch./2 sdb, terrasse, gym, rooftop, AC. Bail flexible dès 1 mois. Charges en plus (à demander, ~150 $ chez Settle). Caution à demander. Opérateur de coliving (pas un particulier).",
    "Furnished room, Rogers Ave (Settle) — Crown Heights", "⭐ Best value. Furnished queen room in a 4BR/2BA, terrace, gym, rooftop, AC. Flexible lease from 1 month. Utilities extra (ask; ~$150 at Settle). Ask about the deposit. Co-living company, not a private person."],
  "log-ch-11213": ["⭐ La moins chère : 1 100 $ tout compris, meublée, pas de durée minimum. Demander si un départ fin janv. → fin mars est OK. Commerces à 2-5 min.",
    "Large furnished room — Crown Heights (bills incl.)", "⭐ Cheapest: $1,100 all-in, furnished, no minimum stay. Ask if late Jan → late March works. Shops 2–5 min away."],
  "log-lg-subletny": ["Vrai sublet, meublé, charges incluses, salle de bain privée, lave-linge, AC, wifi. Séjour minimum 2 semaines. Emplacement approximatif (quartier seulement).",
    "Room + private bath — Lefferts Gardens (SubletNY)", "Real sublet, furnished, bills included, private bathroom, washer, AC, wifi. 2-week minimum. Location approximate (neighborhood only)."],
  "log-bw-madison": ["Quartier créatif (Bushwick Collective, House of Yes, Elsewhere). L à 3 min, Manhattan en 14 min. Bail 1-18 mois. ⚠ + 170 $/mois de charges → ~1 660 $ : au-dessus du budget.",
    "Furnished room, Madison St (Settle) — Bushwick", "Creative area (Bushwick Collective, House of Yes, Elsewhere). L train 3 min away, Manhattan in 14 min. 1–18 month lease. ⚠ + $170/mo utilities → ~$1,660: over budget."],
  "log-as-park": ["Pas cher, mais à négocier : sublet prévu du 1er janv. au 1er avril (3 mois), NON meublé, charges en plus, caution 1 000 $. N/W à 12-15 min à pied. Annonce « Early Bird » : contact possible après 7 jours sans compte payant.",
    "Room in a house on Astoria Park — Jan–Apr sublet", "Cheap but needs negotiating: sublet runs Jan 1 → Apr 1 (3 months), UNfurnished, utilities extra, $1,000 deposit. N/W 12–15 min walk. “Early Bird” ad: free contact only after 7 days."],
};

/* ------------------------------------------------------------------ événements proposés (ajoutés une fois) */
const SUGGESTED_EVENTS = [
  {id: "sugg-hostel", title: "🛏️ Chelsea International Hostel (5 nights)", date: "2027-01-29", until: "2027-02-03", type: "Other",
    address: "251 W 20th St, Manhattan", lat: 40.7432, lng: -73.9990, url: "https://hotels.cloudbeds.com/reservation/kEPTKg?checkin=2027-01-29&checkout=2027-02-03&adults=1&currency=usd", reg: "yes",
    note: "Tick “Registered” once booked. Rates seen Dec 29 for these dates: dorm bed $39/night (about $241 for 5 nights with taxes), private single with shared bath $75/night (about $448). Check-in from 3 PM, check-out by noon. Bring your passport (no photocopy). Standard rate: cancel more than 48 h ahead; any online deposit is not refunded. 14 nights max in 30 days, no visitors inside, no breakfast.",
    noteFr: ""},
  {id: "sugg-animation-first", title: "Animation First festival (10th edition)", date: "2027-02-02", until: "2027-02-07", type: "Festival",
    address: "L'Alliance New York, 22 E 60th St, Manhattan", lat: 40.7640, lng: -73.9706, url: "https://lallianceny.org/animation-first-schedule-2027/", reg: "yes",
    note: "On sale now. Free with RSVP on Thu Feb 4: professional panel “The Leap to Features & Series” (5:30 PM), then Animation Speak/Easy (7 PM). Nights with a reception or party: Feb 2 opening (Persepolis), Feb 5 centerpiece, Feb 7 closing.",
    noteFr: ""},
  {id: "sugg-wff2027", title: "Winter Film Festival 2027 (15th edition)", date: "2027-02-24", until: "2027-02-28", type: "Festival",
    address: "Regal Union Square, 850 Broadway, Manhattan", lat: 40.7346, lng: -73.9907, url: "https://winterfilmfest.org/", reg: "yes",
    note: "Indie festival, all genres. Screenings at Regal Union Square: $12.50 in advance, $16.50 at the door, $5 at the door with student ID; 20-min Q&A with the filmmakers after each block. Education sessions, mixers and parties are FREE but you must REGISTER IN ADVANCE (21+ for parties). 2027 program not out yet; last year's for reference: https://winterfilmfest.org/wff2026/schedule/",
    noteFr: ""},
  {id: "sugg-wff2027-bash", title: "WFF Opening Night Bash & Networking Party", date: "2027-02-24", time: "19:00", end: "23:00", type: "Networking night",
    address: "Venue TBA (2026: Somewhere Nowhere, 112 W 25th St)", url: "https://winterfilmfest.org/", reg: "yes",
    note: "Free, register in advance, 21+ with ID. Filmmakers' reception: meet the selected filmmakers and sponsors. Time and venue based on 2026 (Wed 7–11 PM): confirm when the 2027 schedule is out.",
    noteFr: ""},
  {id: "sugg-bpl-litfilm", title: "LitFilm: “Talking Story” (doc on Maxine Hong Kingston)", date: "2027-01-30", time: "18:00", end: "19:00", type: "Screening",
    address: "Central Library, Dweck Center, 10 Grand Army Plaza, Brooklyn", lat: 40.6725, lng: -73.9683, url: "https://www.bklynlibrary.org/litfilm", reg: "yes",
    note: "Free, reservation required. Found on an aggregator: confirm on the Brooklyn Public Library site.",
    noteFr: "Gratuit, réservation obligatoire. Info relevée sur un agrégateur : à confirmer sur le site de la Brooklyn Public Library."},
  {id: "sugg-alliance-anim", title: "Animated shorts — L'Alliance New York", date: "2027-02-06", time: "10:30", type: "Screening",
    address: "L'Alliance New York, 22 E 60th St, Manhattan", lat: 40.7640, lng: -73.9706, url: "https://lallianceny.org/events/", reg: "yes",
    note: "Free with RSVP. May be aimed at kids: check. Good spot for the French network in New York.",
    noteFr: "Gratuit sur RSVP. Peut-être orienté jeune public : à vérifier. Bon lieu pour le réseau français à New York."},
  {id: "sugg-moma-docfortnight", title: "Doc Fortnight (MoMA)", date: "2027-02-25", until: "2027-03-11", type: "Festival",
    address: "MoMA, 11 W 53rd St, Manhattan", lat: 40.7614, lng: -73.9776, url: "https://www.moma.org/visit/film", reg: "check",
    note: "Documentary festival, 26th year. Tickets go on sale 7 days before each screening at 10:30 AM (2 weeks before for Explore members). Film admission is free with a MoMA ticket, but you still need a screening ticket. https://www.moma.org/visit/film",
    noteFr: "Festival documentaire. Dates et gratuité à confirmer ; les billets cinéma du MoMA se retirent au comptoir."},
  {id: "sugg-rdv-french-cinema", title: "Rendez-Vous with French Cinema", date: "2027-03-04", until: "2027-03-14", type: "Festival",
    address: "Film at Lincoln Center, 165 W 65th St, Manhattan", lat: 40.7735, lng: -73.9835,
    url: "https://www.filmlinc.org/daily/film-at-lincoln-center-unveils-winter-2027-lineup/", reg: "yes",
    note: "Paid, but great for networking: French film crews, Unifrance, distributors. Unifrance dates still tentative. You fly home on Mar 11: aim for Mar 4–10.",
    noteFr: "Payant, mais idéal pour le réseau : équipes de films français, Unifrance, distributeurs. Dates Unifrance encore provisoires."},
  {id: "sugg-nyc-cinema-week", title: "NYC Cinema Week", date: "2027-03-19", until: "2027-03-25", type: "Festival",
    address: "All over New York", url: "https://newsroomamerica.com/a/H8zKQontCMpmVelI0hcol0vlq9T/mayor_mamdani_and_mome_unveil_film_concierge_services_a_3_million_filmmaker_fund_free_indie_films_on_nyc_media_and_a_2027_cinema_week_to_boost_local_production.html",
    reg: "check", note: "The city's cinema week: cheap screenings, free tickets, events. Watch for the lineup.",
    noteFr: "Semaine du cinéma de la Ville : séances à petit prix, places offertes, événements. Programme à surveiller."},
];
function seedEvents() {
  if (localStorage.getItem(KEY + ":evSeed1") === "4") return;
  let added = false;
  SUGGESTED_EVENTS.forEach(e => { if (!S.events.some(x => x.id === e.id)) { S.events.push({...e, updated: 1}); added = true; } });
  localStorage.setItem(KEY + ":evSeed1", "4");
  if (added) persist();
}
seedEvents(); toEnglish();
if (!localStorage.getItem(KEY + ":planJ1")) {
  localStorage.setItem(KEY + ":planJ1", "1");
  if (S.settings.end === "2027-03-25") { S.settings = {...S.settings, end: "2027-02-14", updated: NOW()}; persist(); }
}
/* voyage décalé pour inclure le Winter Film Festival (24-28 fév.) : 10 fév. → 1er mars 2027 (une fois, si les dates n'ont pas été changées à la main) */
if (!localStorage.getItem(KEY + ":tripWFF")) {
  localStorage.setItem(KEY + ":tripWFF", "1");
  if (S.settings.start === "2027-01-24" && ["2027-02-14", "2027-03-25", "2027-04-23"].includes(S.settings.end)) {
    S.settings = {...S.settings, start: "2027-02-10", end: "2027-03-01", updated: NOW()}; persist();
  }
}
/* billets pris : 29 janv. → 11 mars 2027 (une fois). Les deux projections du début sont de nouveau possibles, NYC Cinema Week tombe après le retour.
   Horodatage fixe : un appareil en retard n'écrase pas une modification faite depuis sur un autre. */
if (!localStorage.getItem(KEY + ":tripBooked")) {
  localStorage.setItem(KEY + ":tripBooked", "1");
  const stamp = o => Math.max((o.updated || 0) + 1, TRIP_STAMP);
  if ((S.settings.updated || 0) < TRIP_STAMP && (S.settings.start !== "2027-01-29" || S.settings.end !== "2027-03-11"))
    S.settings = {...S.settings, start: "2027-01-29", end: "2027-03-11", updated: stamp(S.settings)};
  S.events = S.events.map(e => {
    const sg = SUGGESTED_EVENTS.find(x => x.id === e.id);
    if (e.deleted && ["sugg-bpl-litfilm", "sugg-alliance-anim"].includes(e.id)) return {...sg, updated: stamp(e)};
    if (!e.deleted && !e.registered && e.id === "sugg-nyc-cinema-week") return {id: e.id, deleted: true, updated: stamp(e)};
    if (!e.deleted && e.id === "sugg-rdv-french-cinema" && sg.note.startsWith(e.note)) return {...e, note: sg.note, updated: stamp(e)};
    return e;
  });
  persist();
}

/* dates officielles de Doc Fortnight (25 fév. → 11 mars) et billetterie, une fois */
if (!localStorage.getItem(KEY + ":docFort")) {
  localStorage.setItem(KEY + ":docFort", "1");
  const e = S.events.find(x => x.id === "sugg-moma-docfortnight"), sg = SUGGESTED_EVENTS.find(x => x.id === "sugg-moma-docfortnight");
  if (e && !e.deleted && e.until === "2027-02-28") {
    e.until = sg.until; if (/^Documentary festival\. Dates and pricing/.test(e.note || "")) e.note = sg.note;
    e.updated = Math.max((e.updated || 0) + 1, 1798564688580); persist();
  }
}

/* sublets repérés le 29 déc. 2026 pour le 3 fév. → 11 mars (ajoutés une fois ; une annonce supprimée ne revient pas) */
const SUBLETS_DEC29 = [
  {"id": "s29-ridgewood-short", "kind": "logement", "name": "⭐ Furnished room, short stays — Ridgewood", "price": 1275, "address": "Ridgewood, Queens (approximate)", "lat": 40.7026, "lng": -73.8952, "status": "To check", "url": "https://www.craigslist.org/view/d/ridgewood-light-filled-furnished-room/2wSC9yXpGoxbHgMNwxBNyn", "note": "Best fit: made for short stays, dates open. $1,275 for a month, $625 for a week, $200 deposit. Private entrance, big windows, AC, deck. Shared with one person. M train 7 min walk, Manhattan about 35 min. Ask: exact price Feb 3 → Mar 11, bills included? For 36 nights, count about $1,530 pro rata.", "updated": 1},
  {"id": "s29-midtown-west", "kind": "logement", "name": "⭐ Room Feb 5 → Mar 5 — Hell's Kitchen, 52nd & 9th", "price": 1699, "address": "W 52nd St & 9th Ave, Manhattan (approximate)", "lat": 40.7651, "lng": -73.9858, "status": "To check", "url": "https://www.craigslist.org/view/d/new-york-feb-march/mKdfPxAiEB8sKJ2k4Tefuv", "note": "Closest dates, best location: walk to Lincoln Center and MoMA. $1,699 with all bills, two roommates, quiet courtyard side, laundry in the building, one flight up. Ask: Feb 3 → Mar 10 instead? If not, 2 more hostel nights and 6 nights to find at the end. Is it furnished? For 36 nights, count about $2,039 pro rata.", "from": "2027-02-05", "updated": 1},
  {"id": "s29-park-slope", "kind": "logement", "name": "⭐ Room, 1–3 months, flexible dates — Park Slope", "price": 1455, "address": "North Park Slope, Brooklyn (approximate)", "lat": 40.6669, "lng": -73.9828, "status": "To check", "url": "https://www.craigslist.org/view/d/brooklyn-private-bedroom-in-north-park/g7sww5vRofUUv3H3pwgA3S", "note": "$1,455 with bills, furnished. Dates flexible, 3 months max. The host sleeps in the living room, so the shared space is small. Ask: start on Feb 3? For 36 nights, count about $1,746 pro rata.", "from": "2027-01-01", "updated": 1},
  {"id": "s29-crown-heights", "kind": "logement", "name": "Room Jan 10 → Apr 1 — Crown Heights", "price": 1400, "address": "Crown Heights, Brooklyn (approximate)", "lat": 40.6682, "lng": -73.9534, "status": "To check", "url": "https://www.craigslist.org/view/d/brooklyn-crown-heights-sublet/qqb9qQWtKKygK6RoHLSTiZ", "note": "$1,400 with bills, furnished, $700 refundable deposit. 2 and 5 trains on the corner, 10 min walk to Prospect Park. Two calm roommates. “Some flexibility” on dates: Feb 3 → Mar 11 needs negotiating. For 36 nights, count about $1,680 pro rata.", "from": "2027-01-10", "updated": 1},
  {"id": "s29-clinton-hill", "kind": "logement", "name": "2 rooms to choose from — Clinton Hill / Bed-Stuy", "price": 1250, "address": "Lafayette Ave between Bedford and Nostrand, Brooklyn", "lat": 40.6893, "lng": -73.9545, "status": "To check", "url": "https://www.craigslist.org/view/d/brooklyn-sunny-furnished-rooms-private/fp4RgARXbWywLKYTbVpguK", "note": "Bills included: small room $1,250 (air mattress unless they add a bed), big room $1,600 (queen bed, desk, linens). Jan 10 → Apr 30, some flexibility. G train half a block away. Deposit + first month. For 36 nights, count about $1,500 pro rata.", "from": "2027-01-10", "updated": 1},
  {"id": "s29-morningside", "kind": "logement", "name": "Room, month to month — Morningside Heights", "price": 1700, "address": "W 126th St, Manhattan (approximate)", "lat": 40.8116, "lng": -73.955, "status": "To check", "url": "https://www.craigslist.org/view/d/new-york-room-in-morningside-heights/n8fs4TFtVWp78dhLwbJLEF", "note": "Month to month accepted, $1,700 + electricity and wifi. Furnished, 4th floor walk-up, one roommate who is into film. A/C, B/D and 1 trains. Ask: 5 weeks from Feb 3? For 36 nights, count about $2,040 pro rata.", "updated": 1},
  {"id": "s29-beverley", "kind": "logement", "name": "Cheapest solid one — East Flatbush, Beverley Rd", "price": 900, "address": "Near Beverley Rd station (2/5), Brooklyn (approximate)", "lat": 40.6451, "lng": -73.949, "status": "To check", "url": "https://www.listingsproject.com/listings/sunny-room-in-east-flatbush-near-beverley-rd-2-5-900-mo-jan-1-flexible-term", "note": "$900 + bills (under $100). Furnished if you ask. $450 deposit for 3 months or less. Three roommates. Flexible, but they prefer 6 months, and the landlord must approve you. Free account needed to write. For 36 nights, count about $1,080 pro rata.", "from": "2027-01-01", "updated": 1},
  {"id": "s29-kensington", "kind": "logement", "name": "Large room to Feb 28, may extend — Kensington", "price": 1350, "address": "Near Church Ave station (F/G), Brooklyn (approximate)", "lat": 40.6441, "lng": -73.9796, "status": "To check", "url": "https://www.listingsproject.com/listings/bright-spacious-room-for-rent-in-kensington-apartment-jan-1-feb-28", "note": "$1,350, doorman, elevator, laundry, F/G next door. Shared with an artist. Ends Feb 28, month-to-month extension possible: get Mar 11 in writing. Bed and desk on request. Ask about bills. Free account needed to write. For 36 nights, count about $1,620 pro rata.", "from": "2027-01-01", "updated": 1},
  {"id": "s29-ridgewood-lux", "kind": "logement", "name": "Room + private bathroom, 1–3 months — Ridgewood", "price": 1850, "address": "Ridgewood, Queens (approximate)", "lat": 40.704, "lng": -73.903, "status": "To check", "url": "https://www.listingsproject.com/listings/bright-room-available-in-luxury-ridgewood-building-jan-1-march31-flexible-1-3-month-stay", "note": "The comfortable option: private bathroom, gym, workspace, elevator, balcony. 1, 2 or 3-month terms, until Mar 31. $1,850: at the top of the budget. Ask about bills and deposit. Free account needed to write. For 36 nights, count about $2,220 pro rata.", "from": "2027-01-01", "updated": 1},
  {"id": "s29-astoria", "kind": "logement", "name": "Room from Feb 1 — Astoria, 30 Ave (check carefully)", "price": 950, "address": "30th Ave, Astoria, Queens (approximate)", "lat": 40.7627, "lng": -73.9149, "status": "To check", "url": "https://www.craigslist.org/view/d/astoria-furnished-apartment-for-rent-in/1xZQM3LvViYFLjswZAH9f2", "note": "$950 with bills, furnished, free on Feb 1, N/Q trains. Low price and no photo in the ad: video call first, pay nothing before the visit. $950 deposit returned with the keys. Ask: is 5 weeks OK? For 36 nights, count about $1,140 pro rata.", "from": "2027-02-01", "updated": 1},
];
if (!localStorage.getItem(KEY + ":sublets29")) {
  localStorage.setItem(KEY + ":sublets29", "1");
  const add = SUBLETS_DEC29.filter(x => !S.places.some(p => p.id === x.id));
  if (add.length) { S.places.push(...add); persist(); }
}

/* sublets contactés le 29 déc. 2026, en deux vagues (une fois chacune ; un statut déjà changé à la main n'est pas touché) */
[["sublets29c", 1798572651213, ["s29-ridgewood-short", "s29-midtown-west", "s29-park-slope"]], ["sublets29d", 1798574041794, ["s29-astoria", "s29-beverley"]]].forEach(([k, stamp, ids]) => {
  if (localStorage.getItem(KEY + ":" + k)) return;
  localStorage.setItem(KEY + ":" + k, "1");
  let ch = false;
  S.places.forEach(p => {
    if (!p.deleted && p.status === "To check" && ids.includes(p.id)) {
      p.status = "Contacted"; p.note = "✉️ Written on Dec 29.\n" + (p.note || ""); p.updated = Math.max((p.updated || 0) + 1, stamp); ch = true;
    }
  });
  if (ch) persist();
});

/* vol Condor payé le 28 déc. 2026 (ajouté une fois, sauf si un vol est déjà noté ; supprimé, il ne revient pas) */
if (!localStorage.getItem(KEY + ":flightExp")) {
  localStorage.setItem(KEY + ":flightExp", "1");
  if (!S.expenses.some(e => e.id === "exp-flight" || !e.deleted && (Math.abs(+e.amount - 607.96) < 1 || /condor|flight|avion/i.test(e.note || "")))) {
    S.expenses.push({id: "exp-flight", date: "2026-12-28", currency: "EUR", amount: 607.96, cat: "transport", spread: 1, note: "Condor flights Paris ⇄ New York (23 kg bag and Condor insurance included)", updated: 1798714000000}); persist();
  }
}

/* auberge réservée le 31 déc. 2026 : acompte payé + solde à régler sur place, tâche cochée, événement confirmé (une fois) */
if (!localStorage.getItem(KEY + ":hostelBooked")) {
  localStorage.setItem(KEY + ":hostelBooked", "1");
  const stamp = 1798714500000, up = x => x.updated = Math.max((x.updated || 0) + 1, stamp);
  if (!S.expenses.some(e => /^exp-hostel/.test(e.id) || !e.deleted && /hostel/i.test(e.note || ""))) S.expenses.push(
    {id: "exp-hostel-deposit", date: "2026-12-31", currency: "EUR", amount: 33.42, cat: "loyer", spread: 1, note: "Chelsea International Hostel: deposit paid online", updated: stamp},
    {id: "exp-hostel-balance", date: "2027-01-29", currency: "USD", amount: 209.72, cat: "loyer", spread: 5, note: "Chelsea International Hostel: balance to pay at the desk, 5 nights, taxes included", updated: stamp});
  const ev = S.events.find(e => e.id === "sugg-hostel" && !e.deleted);
  if (ev) { ev.registered = true; ev.url = "https://www.chelseahostel.com/"; up(ev);
    ev.note = "Booked on Dec 31 (Hostelworld): bed in a 4-bed male dorm with bathroom. Deposit paid, $209.72 left to pay at the desk (card or cash).\nFree cancellation until Jan 27, 4:59 AM New York time (so Jan 26 at the latest, to be safe).\nCheck-in from 3 PM, check-out by noon, desk open 24 h. Bring your passport, a medium/large padlock and toiletries; linen and one towel are provided. 14 nights max in 30 days, no breakfast.\nFrom JFK: AirTrain to Jamaica, then E train to 23rd St."; }
  const tk = S.prep.find(x => !x.deleted && !x.done && /^Book Chelsea International Hostel/.test(x.title || ""));
  if (tk) { tk.done = true; tk.doneOn = "2026-12-31"; up(tk); }
  persist();
}

/* ESTA demandée et payée le 31 déc. 2026 : frais au budget, tâche cochée, réponse à vérifier (une fois) */
if (!localStorage.getItem(KEY + ":estaPaid")) {
  localStorage.setItem(KEY + ":estaPaid", "1");
  const stamp = 1798715600000;
  if (!S.expenses.some(e => e.id === "exp-esta" || !e.deleted && /esta/i.test(e.note || "")))
    S.expenses.push({id: "exp-esta", date: "2026-12-31", currency: "USD", amount: 40.62, cat: "autre", spread: 1, note: "ESTA application fee", updated: stamp});
  const tk = S.prep.find(x => !x.deleted && !x.done && /^Apply for the ESTA/.test(x.title || ""));
  if (tk) { tk.done = true; tk.doneOn = "2026-12-31"; tk.updated = Math.max((tk.updated || 0) + 1, stamp); }
  if (!S.prep.some(x => x.id === "esta-status")) S.prep.push({id: "esta-status", cat: "admin", title: "Check that the ESTA is approved (no email is sent), then save the page in « Projet New York » > ESTA", url: "https://esta.cbp.dhs.gov/", due: "2027-01-03",
    note: "Paid on Dec 31, status « Authorization pending ». Check ESTA Status > Individual: application number (or passport details), date of birth. The answer usually comes within 72 hours.", updated: stamp});
  persist();
}

/* assurance santé Heymondo prise le 31 déc. 2026 : dépense + tâche cochée (une fois) */
if (!localStorage.getItem(KEY + ":insurPaid")) {
  localStorage.setItem(KEY + ":insurPaid", "1");
  const stamp = 1798718400000;
  if (!S.expenses.some(e => e.id === "exp-insurance" || !e.deleted && /heymondo/i.test(e.note || "")))
    S.expenses.push({id: "exp-insurance", date: "2026-12-31", currency: "EUR", amount: 112, cat: "autre", spread: 1, note: "Heymondo travel insurance (Tranquillité, Jan 29 → Mar 12)", updated: stamp});
  const tk = S.prep.find(x => x.id === "plan-3" && !x.deleted);
  if (tk) {
    if (!tk.done) { tk.done = true; tk.doneOn = "2026-12-31"; }
    tk.note = "Bought on Dec 31: Jan 29 → Mar 12, €600,000 medical cover in the US.\nIn an emergency call Heymondo BEFORE paying for care: +33 5 49 16 36 68 (24/7), or use their app. Contract in « Projet New York » > Assurance.";
    tk.updated = Math.max((tk.updated || 0) + 1, stamp);
  }
  persist();
}

/* L'Alliance New York : 4 billets pris le 31 déc. 2026 (événements, dépense, tâche, une fois) */
if (!localStorage.getItem(KEY + ":fiafBooked")) {
  localStorage.setItem(KEY + ":fiafBooked", "1");
  const stamp = 1798722000000, tk4 = "\nTicket (QR code) in « Projet New York » > Billets, and in Gmail.";
  const at = {address: "L'Alliance New York, 22 E 60th St, Manhattan", lat: 40.7640, lng: -73.9706, reg: "yes", registered: true, updated: stamp};
  [
    {...at, id: "fiaf-panel", title: "Pro panel: The Leap to Features & Series", date: "2027-02-04", time: "17:30", end: "18:45", type: "Masterclass / talk",
      url: "https://lallianceny.org/event/next-big-step-professional-panel-af27/", note: "Free, booked. Le Skyroom, 8th floor. With Anca Damian, Quentin Rigaux and Christine Noël: from an idea, script or short to a feature or a series." + tk4},
    {...at, id: "fiaf-speakeasy", title: "Animation Speak/Easy", date: "2027-02-04", time: "19:00", end: "21:00", type: "Networking night",
      url: "https://lallianceny.org/event/animation-speak-easy-2027/", note: "Free, booked. Tinker Auditorium, same building, right after the panel. Three guest artists each show a short that inspires them, then discussion and drinks." + tk4},
    {...at, id: "fiaf-starseed", title: "First Look: Starseed (Anca Damian)", date: "2027-02-07", time: "13:45", end: "15:00", type: "Masterclass / talk",
      url: "https://lallianceny.org/event/first-look-starseed/", note: "Free, booked. Le Skyroom, 8th floor. The director shows images and clips of her new feature." + tk4},
    {...at, id: "fiaf-mountain-pass", title: "Mountain Pass / Passe montagne (J.-F. Stévenin, 1978)", date: "2027-03-02", time: "19:00", end: "21:00", type: "Screening",
      address: "Florence Gould Theater, 55 E 59th St, Manhattan", lat: 40.7634, lng: -73.9712, url: "https://lallianceny.org/event/mountain-pass/",
      note: "Booked, paid $8.60 (28 & under price: bring ID). 108 min, introduced by the series curators." + tk4}
  ].forEach(e => { if (!S.events.some(x => x.id === e.id)) S.events.push(e); });
  if (!S.expenses.some(e => e.id === "exp-fiaf"))
    S.expenses.push({id: "exp-fiaf", date: "2026-12-31", currency: "USD", amount: 8.6, cat: "cine", spread: 1, note: "L'Alliance New York: Mountain Pass ticket, Mar 2", updated: stamp});
  const tk = S.prep.find(x => !x.deleted && !x.done && /Book Animation First/.test(x.title || ""));
  if (tk) { tk.done = true; tk.doneOn = "2026-12-31"; tk.updated = Math.max((tk.updated || 0) + 1, stamp); }
  const af = S.events.find(e => e.id === "sugg-animation-first" && !e.deleted);
  if (af && /^On sale now\./.test(af.note || "")) {
    af.note = "Booked: Feb 4 pro panel + Speak/Easy, Feb 7 Starseed. Not booked: opening (Feb 2, Persepolis), centerpiece (Feb 5) and closing (Feb 7), paid, each with a reception or party. Also free with RSVP: First Look: The Wolf, Sun Feb 7, 3:45 PM, just after Starseed.";
    af.updated = Math.max((af.updated || 0) + 1, stamp);
  }
  persist();
}

/* ESTA approuvée le 31 déc. 2026 : tâche cochée (une fois) */
if (!localStorage.getItem(KEY + ":estaOk")) {
  localStorage.setItem(KEY + ":estaOk", "1");
  const tk = S.prep.find(x => x.id === "esta-status" && !x.deleted);
  if (tk) {
    if (!tk.done) { tk.done = true; tk.doneOn = "2026-12-31"; }
    tk.note = "Approved on Dec 31, 2026, valid until Dec 31, 2028 (90 days max per stay). Saved in « Projet New York » > ESTA, with a PDF to print.\nA new passport means a new ESTA.";
    tk.updated = Math.max((tk.updated || 0) + 1, 1798724400000);
    persist();
  }
}

/* L'Alliance New York : 2 billets gratuits de plus pour le 7 février (une fois) */
if (!localStorage.getItem(KEY + ":fiafBooked2")) {
  localStorage.setItem(KEY + ":fiafBooked2", "1");
  const stamp = 1798725600000, tk4 = "\nTicket (QR code) in « Projet New York » > Billets, and in Gmail.";
  const at = {address: "L'Alliance New York, 22 E 60th St, Manhattan", lat: 40.7640, lng: -73.9706, reg: "yes", registered: true, date: "2027-02-07", updated: stamp};
  [
    {...at, id: "fiaf-student-shorts", title: "Student Shorts Program", time: "10:15", end: "11:45", type: "Screening",
      url: "https://lallianceny.org/event/student-films-2027-competition-af27/", note: "Free, booked. Le Skyroom, 8th floor. Selection from the student competition: Gobelins, CalArts, Pratt, SVA, USC…" + tk4},
    {...at, id: "fiaf-wolf", title: "First Look: The Wolf (Benjamin Massoubre)", time: "15:45", end: "17:00", type: "Masterclass / talk",
      url: "https://lallianceny.org/event/the-wolf/", note: "Free, booked. Le Skyroom, 8th floor. The director presents the making of his new film: a shepherd's vendetta against a wolf." + tk4}
  ].forEach(e => { if (!S.events.some(x => x.id === e.id)) S.events.push(e); });
  const af = S.events.find(e => e.id === "sugg-animation-first" && !e.deleted);
  if (af && /^Booked: Feb 4 pro panel/.test(af.note || "")) {
    af.note = "Booked: Feb 4 pro panel + Speak/Easy; Feb 7 student shorts, Starseed and The Wolf. Not booked: opening (Feb 2, Persepolis), centerpiece (Feb 5) and closing (Feb 7), paid, each with a reception or party.";
    af.updated = Math.max((af.updated || 0) + 1, stamp);
  }
  persist();
}

/* chambre dans une famille française (New Jersey), contactée le 31 déc. 2026 (une fois) */
if (!localStorage.getItem(KEY + ":briceNJ")) {
  localStorage.setItem(KEY + ":briceNJ", "1");
  if (!S.places.some(p => p.id === "s31-nj-family")) {
    S.places.push({id: "s31-nj-family", kind: "logement", name: "Room with a French family (Brice) — New Jersey", status: "Contacted", address: "", url: "https://www.facebook.com/groups/750177135050925/search/?q=chambre%20new%20jersey%20bus%20time%20square",
      note: "✉️ Written on Dec 31 (Facebook).\nFree Feb 1 → Apr 2, so it fits Feb 3 → Mar 11. Bus 50 m away, 10–15 min to Times Square (his words).\nTo ask: total price and deposit, town, bus line and late-night service, furnished, wifi, kitchen, laundry. Visit between Jan 30 and Feb 2, no payment before that.", updated: 1798726800000});
    persist();
  }
}

/* LitFilm (Brooklyn Public Library), choisi le 31 déc. 2026 : trois séances, à la place de « Talking Story » (une fois) */
if (!localStorage.getItem(KEY + ":litfilm3")) {
  localStorage.setItem(KEY + ":litfilm3", "1");
  const at = 1798722000000, lib = {type: "Screening", address: "Central Library, Dweck Center, 10 Grand Army Plaza, Brooklyn", lat: 40.6725, lng: -73.9683, reg: "yes", updated: at};
  const tip = "Free, reservation required. Be early: empty reserved seats are given away 10 minutes before the start.";
  const put = e => {
    const i = S.events.findIndex(x => x.id === e.id);
    if (i < 0) S.events.push({...lib, ...e});
    else if ((S.events[i].updated || 0) < at) S.events[i] = {...lib, ...e, ...(S.events[i].registered && e.id !== "sugg-bpl-litfilm" ? {registered: true} : {})};
  };
  put({id: "litfilm-siri", title: "LitFilm: “Siri Hustvedt: Dance Around the Self”", date: "2027-01-30", time: "19:30", end: "21:30",
    url: "https://www.bklynlibrary.org/calendar/litfilm-2027-siri-central-library-dweck-20270130-0730pm", note: "Introduced by Siri Hustvedt herself. " + tip});
  put({id: "sugg-bpl-litfilm", title: "LitFilm: “Steal This Story, Please!” + talkback", date: "2027-01-31", time: "17:00", end: "19:00",
    url: "https://www.bklynlibrary.org/calendar/litfilm-2027-steal-story-central-library-dweck-20270131-0500pm",
    note: "⭐ Talkback with Amy Goodman and the directors, Tia Lessin and Carl Deal. They produce their own films (Elsewhere Films, Brooklyn): go and say hello. https://elsewherefilms.org/about\n" + tip});
  put({id: "litfilm-said", title: "LitFilm: “Edward Said: Between Worlds” + talkback", date: "2027-01-31", time: "19:15", end: "21:15",
    url: "https://www.bklynlibrary.org/litfilm", note: "Same room, right after “Steal This Story, Please!”. " + tip});
  persist();
}

/* Writing Under the Influence (Meetup, Ridgewood) : tous les mardis du séjour sauf le 2 mars, déjà pris (une fois) */
if (!localStorage.getItem(KEY + ":wuti1")) {
  localStorage.setItem(KEY + ":wuti1", "1");
  ["2027-02-02|318011933", "2027-02-09|pzcxptykcdbmb", "2027-02-16|pzcxptykcdbvb", "2027-02-23|pzcxptykcdbfc", "2027-03-09|pzcxptykcfbmb"].forEach(x => {
    const [date, ref] = x.split("|"), id = "wuti-" + date;
    if (!S.events.some(e => e.id === id)) S.events.push({id, title: "✍️ Writing Under the Influence — The Keep", date, time: "19:30", end: "21:30", type: "Networking night",
      address: "The Keep, 205 Cypress Ave, Ridgewood, Queens", lat: 40.7083, lng: -73.9196, url: "https://www.meetup.com/writing-under-influence/events/" + ref + "/", reg: "yes",
      note: "Writers' night at a bar: 20-minute writing sprints with breaks, on your own project or a prompt. Free, RSVP on Meetup. Drinks are cash only. 21+: bring your passport.", updated: 1798722000000});
  });
  persist();
}

/* ------------------------------------------------------------------ compte à rebours jusqu'au départ */
function tickCountdown() {
  const s = S.settings, el = $("#countdown"); if (!el) return;
  const dep = parseD(s.start); if (s.flight) { const [h, m] = s.flight.split(":"); dep.setHours(+h, +m); }
  const ret = parseD(s.end), now = new Date();
  let ms = dep - now, lbl;
  if (ms > 0) lbl = "Takeoff in";
  else { ms = ret - now; lbl = ms > 0 ? "Flying home in" : null; }
  if (!lbl) { el.hidden = true; return; }
  el.hidden = false;
  const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, sec = Math.floor(ms / 1e3) % 60;
  el.innerHTML = `<span class="cd-l">${lbl === "Takeoff in" ? "✈️" : "🗽"} ${lbl}</span><span class="cd-n num"><b style="--n:${String(d).length}">${d}</b><small>d</small><b>${pad(h)}</b><small>h</small><b>${pad(m)}</b><small>m</small><b class="cd-s">${pad(sec)}</b><small class="cd-s">s</small></span>`;
}
setInterval(tickCountdown, 1000);

/* pas de zoom de la page : pincement (pavé tactile, iPhone), Ctrl + molette, Ctrl +/−/0. La carte reçoit ses gestes avant et zoome toujours. */
addEventListener("wheel", e => { if (e.ctrlKey) e.preventDefault(); }, {passive: false});
for (const g of ["gesturestart", "gesturechange"]) document.addEventListener(g, e => e.preventDefault(), {passive: false});
document.addEventListener("touchmove", e => { if (e.touches.length > 1 && e.cancelable && !e.target.closest?.("#map")) e.preventDefault(); }, {passive: false});
addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && ["+", "-", "=", "0", "_"].includes(e.key) || (e.ctrlKey && /^Numpad(Add|Subtract|0)$/.test(e.code))) e.preventDefault(); });

/* l'appli reste ouverte des jours entiers : à minuit (ou au réveil du PC), tout l'écran passe au jour suivant */
let shownDay = today();
function newDay() {
  const t = today(); if (t === shownDay) return;
  if (calMonth === shownDay.slice(0, 7)) calMonth = t.slice(0, 7);
  shownDay = t; if (window.hideTomorrow) hideTomorrow();
  render(); refreshRate();
}
setInterval(newDay, 1000);
document.addEventListener("visibilitychange", newDay);

/* ------------------------------------------------------------------ démarrage */
go(TABS.some(t => t.id === tab) ? tab : "map");
tickCountdown();
Sync.init();
refreshRate();
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
navigator.storage?.persist?.().catch(() => {});
// écran de chargement : on le retire dès que l'appli est dessinée (et les polices prêtes, 1,5 s max)
(function () {
  const sp = document.getElementById("splash"); if (!sp) return;
  const bye = () => { sp.classList.add("out"); setTimeout(() => sp.remove(), 400); };
  Promise.race([document.fonts?.ready || Promise.resolve(), new Promise(r => setTimeout(r, 1500))]).then(() => setTimeout(bye, 250));
})();   // demande à garder la carte hors-ligne (iPhone)
