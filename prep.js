/* Appleworm — onglet « Prépa » : objectifs du jour pour préparer le départ à New York.
   Un plan type (admin, logement, réseau, événements, matos vidéo, budget) est réparti automatiquement
   entre aujourd'hui et le jour du départ ; + des petites habitudes quotidiennes. Tout est modifiable. */
"use strict";
const PREP_CATS = {
  admin: {n: "Admin", e: "🛂", c: "#FFE600"}, logement: {n: "Logement", e: "🏠", c: "#C6FF00"},
  reseau: {n: "Réseau & RDV", e: "🤝", c: "#19F0E8"}, events: {n: "Événements", e: "🎟️", c: "#FF8A00"},
  matos: {n: "Matos vidéo", e: "🎥", c: "#FF2E88"}, budget: {n: "Budget", e: "💵", c: "#8C5BFF"}};

/* Plan réaliste. Pour chaque tâche : [catégorie, au plus tôt J-x, au plus tard J-y, titre, lien, pendant les fêtes ?]
   – « au plus tôt » : inutile de la faire avant (ex. charger les batteries la veille) ;
   – « au plus tard » : après, ça devient risqué (ex. ESTA, logement) ;
   – nh : demande de joindre des gens → pas entre le 21 déc. et le 3 janv. (personne ne répond, ni à NYC ni en France).
   Le planificateur place au maximum 2 tâches par jour, rien les 24-25 et 31 déc.-1er janv., l'urgent d'abord. */
const PREP_DEPS = {2: [1, 1], 14: [13, 5], 20: [16, 2], 19: [17, 1], 21: [19, 7], 23: [19, 5], 24: [21, 4], 25: [23, 3], 29: [28, 1], 30: [29, 2], 36: [34, 2]};   // tâche : [tâche préalable, jours d'attente]
const PREP_PLAN = [
  ["admin", 60, 30, "Vérifier le passeport : biométrique, valide 6 mois après le retour"],
  ["admin", 60, 32, "Choisir le statut : ESTA = 90 jours max et pas de travail payé ; au-delà ou pour être payé → visa (J-1, O-1…)", "https://esta.cbp.dhs.gov/"],
  ["admin", 60, 21, "Faire la demande d'ESTA (ou de visa) sur le site officiel uniquement", "https://esta.cbp.dhs.gov/"],
  ["admin", 60, 14, "Souscrire une assurance santé voyage qui couvre les frais médicaux aux USA"],
  ["admin", 60, 28, "Acheter les billets d'avion (aller + retour dans les 90 jours)"],
  ["admin", 40, 10, "Carte bancaire sans frais à l'étranger + prévenir la banque des dates"],
  ["admin", 21, 3, "eSIM ou forfait US (données + numéro américain pour les rendez-vous)"],
  ["admin", 14, 3, "Copies numériques des papiers (passeport, ESTA, assurance) dans le cloud"],
  ["admin", 7, 2, "Imprimer l'adresse du premier logement + le billet retour (douane)"],
  ["admin", 1, 0, "Enregistrement en ligne du vol + vérifier le poids des bagages"],
  ["logement", 60, 30, "Définir quartiers visés, budget loyer et dates (sublet 3 mois)"],
  ["logement", 60, 28, "S'inscrire aux sites/groupes de sublets et créer des alertes", "https://www.listingsproject.com/"],
  ["logement", 50, 21, "Épingler 10 annonces sur la carte Appleworm"],
  ["logement", 40, 14, "Contacter 5 propriétaires, demander une visite vidéo", "", 1],
  ["logement", 30, 7, "Réserver le logement (ou au moins les 2 premières semaines) — jamais de virement sans visite"],
  ["reseau", 60, 28, "Lister 30 personnes à contacter dans l'onglet « À contacter » (prods, réals, techniciens, agents)"],
  ["reseau", 60, 24, "Mettre à jour CV anglais, showreel, site et LinkedIn (localisation : New York)"],
  ["reseau", 60, 24, "Écrire un message d'approche court en anglais (qui je suis / ce que je demande / ce que j'offre)"],
  ["reseau", 50, 21, "Demander à mon réseau en France des présentations à des gens de NYC", "", 1],
  ["reseau", 40, 18, "Première vague : 10 messages de prise de contact", "", 1],
  ["reseau", 30, 7, "Cartes de visite / QR code vers le showreel"],
  ["reseau", 30, 10, "Deuxième vague : 10 messages + relances de la première", "", 1],
  ["reseau", 40, 7, "Adhérer à 1–2 réseaux pros (The Gotham, communauté française du cinéma à NYC…)", "https://thegotham.org/"],
  ["reseau", 21, 4, "Caler 5 cafés / visios pour la première semaine sur place", "", 1],
  ["reseau", 14, 3, "Relancer tous les « contactés » sans réponse", "", 1],
  ["reseau", 5, 1, "Confirmer les RDV de la première semaine (date, lieu épinglé)", "", 1],
  ["events", 60, 28, "S'abonner aux newsletters : Film at Lincoln Center, IFC Center, MoMA Film, Anthology, BAM, L'Alliance", "https://www.filmlinc.org/"],
  ["events", 60, 21, "Repérer les festivals pendant le séjour et les mettre dans l'agenda"],
  ["events", 40, 14, "Repérer les projections gratuites / RSVP (bibliothèques, L'Alliance, écoles de cinéma)"],
  ["events", 30, 3, "S'inscrire aux événements qui demandent un RSVP (onglet Agenda : ceux qui tremblent)"],
  ["events", 14, 2, "Préparer la première semaine : 1 événement réseau + 2 projections"],
  ["matos", 60, 21, "Inventaire du matos vidéo + liste de ce qui manque"],
  ["matos", 40, 10, "Factures / liste de série du matériel pour la douane (carnet ATA si usage pro)"],
  ["matos", 40, 10, "Assurance du matériel à l'étranger"],
  ["matos", 30, 5, "Adaptateurs US, chargeurs, cartes mémoire, disque de sauvegarde"],
  ["matos", 14, 3, "Batteries lithium : en cabine uniquement, vérifier les Wh autorisés"],
  ["matos", 10, 3, "Tester tout le matos, nettoyer capteurs et objectifs"],
  ["matos", 2, 1, "Charger toutes les batteries, formater les cartes"],
  ["budget", 60, 28, "Fixer le budget total et les dates dans Appleworm (⚙)"],
  ["budget", 40, 10, "Prévoir la caution et le premier loyer + une réserve d'urgence"],
  ["budget", 10, 2, "Retirer un peu de dollars pour l'arrivée (MetroCard/OMNY, taxi)"],
];
const PREP_HABITS = [
  ["reseau", "Envoyer 2 messages de prise de contact"],
  ["reseau", "Faire 1 relance"],
  ["events", "Repérer 1 événement et l'ajouter à l'agenda"],
  ["logement", "10 min de veille sur les annonces de logement"],
];

function prepDaysLeft() { return daysBetween(today(), S.settings.start); }
/* jours de fête : pas de tâche (0) ou une seule (1) ; période où l'on ne joint personne */
const PREP_CAP = {"12-24": 0, "12-25": 0, "12-26": 1, "12-31": 0, "01-01": 0, "01-02": 1};
const quietHolidays = d => d.slice(5) >= "12-21" || d.slice(5) <= "01-03";
let _sched = {key: "", due: {}, late: []};
/* planificateur : chaque jour, on prend jusqu'à 2 tâches disponibles, la plus urgente d'abord */
function prepSchedule() {
  const t = today(), start = S.settings.start, tasks = live(S.prep).filter(x => !x.habit);
  const key = t + start + tasks.map(x => x.id + (x.done ? 1 : 0) + (x.due || "") + (x.dl ?? "") + (x.j ?? "")).join();
  if (_sched.key === key) return _sched;
  const due = {}, late = [], used = {};
  tasks.forEach(x => { if (x.due) { due[x.id] = x.due; used[x.due] = (used[x.due] || 0) + 1; } else if (x.done) due[x.id] = x.doneOn || t; });
  const todo = tasks.filter(x => !x.due && !x.done).map(x => {
    let early = addDays(start, -(x.j ?? 30)); if (early < t) early = t;
    const deadline = addDays(start, -(x.dl ?? 1));
    return {x, early, deadline};
  });
  const last = addDays(start, -1) < t ? t : addDays(start, -1);
  for (let d = t; todo.some(o => !due[o.x.id]); d = addDays(d, 1)) {
    const cap = d > last ? 99 : (PREP_CAP[d.slice(5)] ?? 2);
    const ready = o => !o.x.after || (due[o.x.after] && addDays(due[o.x.after], o.x.gap || 1) <= d) || !tasks.some(y => y.id === o.x.after);
    const pool = todo.filter(o => !due[o.x.id] && o.early <= d && ready(o) && !(o.x.nh && quietHolidays(d) && o.deadline > d))
      .sort((a, b) => a.deadline.localeCompare(b.deadline) || (b.x.j ?? 0) - (a.x.j ?? 0));
    for (const o of pool) {
      if ((used[d] || 0) >= cap) break;
      due[o.x.id] = d; used[d] = (used[d] || 0) + 1;
      if (d > o.deadline) late.push(o.x.id);
    }
    if (daysBetween(t, d) > 400) break;
  }
  return (_sched = {key, due, late});
}
function prepDue(t) { return t.due || prepSchedule().due[t.id] || today(); }
function prepSeed() {   // le plan type est ajouté une fois (identifiants fixes : pas de doublon entre l'iPhone et le PC), puis tenu à jour
  const v = "3";
  if (localStorage.getItem(KEY + ":prepSeed") === v) return;
  let changed = false;
  PREP_PLAN.forEach(([cat, j, dl, title, url, nh], i) => {
    const id = "plan-" + i, ex = S.prep.find(x => x.id === id);
    const dep = PREP_DEPS[i], after = dep ? "plan-" + dep[0] : "", gap = dep ? dep[1] : 0;
    if (!ex) { S.prep.push({id, cat, j, dl, nh: !!nh, after, gap, title, url: url || "", updated: 1}); changed = true; }
    else if (!ex.deleted && !ex.due) { Object.assign(ex, {cat, j, dl, nh: !!nh, after, gap, title, url: url || ""}); changed = true; }
  });
  PREP_HABITS.forEach(([cat, title], i) => {
    const id = "habit-" + i;
    if (!S.prep.some(x => x.id === id)) { S.prep.push({id, cat, title, habit: true, updated: 1}); changed = true; }
  });
  localStorage.setItem(KEY + ":prepSeed", v);
  if (changed) persist();
}
/* faisabilité : le départ choisi laisse-t-il le temps de tout faire ? sinon, première date où tout tient */
function prepFeasibility() {
  const sc = prepSchedule();
  if (!sc.late.length) return {ok: true};
  const saved = S.settings.start;
  let sug = null;
  for (let k = 7; k <= 90 && !sug; k += 7) {
    S.settings.start = addDays(saved, k); _sched.key = "";
    if (!prepSchedule().late.length) sug = S.settings.start;
  }
  S.settings.start = saved; _sched.key = "";
  return {ok: false, late: prepSchedule().late, sug};
}
const isDone = t => t.habit ? (t.doneDays || []).includes(today()) : !!t.done;

let prepFilter = localStorage.getItem(KEY + ":prepf") || "all";
function renderPrep() {
  prepSeed();
  const t = today(), left = prepDaysLeft(), feas = prepFeasibility();
  const tasks = live(S.prep).filter(x => !x.habit), habits = live(S.prep).filter(x => x.habit);
  const dueToday = tasks.filter(x => !x.done && prepDue(x) <= t).sort((a, b) => prepDue(a).localeCompare(prepDue(b)));
  const doneToday = tasks.filter(x => x.done && x.doneOn === t);
  const todayList = [...habits, ...dueToday, ...doneToday];
  const nDone = todayList.filter(isDone).length, nAll = todayList.length;
  const allDone = tasks.filter(x => x.done).length;
  // gens à relancer aujourd'hui (ou en retard) et événements du jour
  const relance = live(S.people).filter(p => p.due && p.due <= t && p.status !== "done").sort((a, b) => a.due.localeCompare(b.due));
  const evNow = live(S.events).filter(e => e.date <= t && evLast(e) >= t);
  const nAllX = nAll + relance.length;
  const b = budgetToday(), onTrip = left <= 0 && t <= S.settings.end;
  const next = live(S.events).filter(e => e.date > t).sort((a, c) => (a.date + (a.time || "")).localeCompare(c.date + (c.time || "")))[0];

  $("#prep-head").innerHTML = `
    <div class="card stat"><div class="k">À faire aujourd'hui</div><div class="ring-wrap">${ring(nAllX ? nDone / nAllX : 0, nDone === nAllX && nAllX ? "var(--lime)" : "var(--mag)")}
      <div><div class="big num">${nDone}/${nAllX}</div><div class="sub">${nDone === nAllX && nAllX ? "Journée bouclée 🔥" : relance.length ? `dont ${relance.length} relance${relance.length > 1 ? "s" : ""}` : "fais-les avant ce soir"}</div></div></div></div>
    <div class="card stat"><div class="k">${left > 0 ? "Départ" : "Séjour"}</div><div class="big num">${left > 0 ? "J-" + left : left === 0 ? "Jour J" : "J+" + (-left)}</div>
      <div class="sub">${fmtLong(S.settings.start)}<br>${feas.ok ? `<b style="color:var(--green)">✓ timeline tenable</b>` : `<b style="color:var(--orange)">⚠ ${feas.late.length} tâche${feas.late.length > 1 ? "s" : ""} hors délai</b>${feas.sug ? ` · plus confortable : ${fmtDay(feas.sug)}` : ""}`}</div></div>
    <div class="card stat" style="cursor:pointer" onclick="go('budget')"><div class="k">${onTrip ? "Budget aujourd'hui" : "Budget par jour"}</div>
      ${onTrip ? `<div class="big num" style="color:${b.spent > b.avail ? "var(--red)" : "var(--green)"}">${trip(Math.max(0, b.avail - b.spent))}</div><div class="sub">encore dispo · ${trip(b.spent)} dépensés sur ${trip(b.avail)}</div>`
        : `<div class="big num">${trip(b.avail)}</div><div class="sub">sur place, logement compris · total ${trip(+S.settings.total || 0)}</div>`}</div>
    <div class="card stat" ${next ? `style="cursor:pointer" onclick="eventSheet('${next.id}')"` : ""}><div class="k">Prochain événement</div>
      ${next ? `<div class="big" style="font-size:19px;line-height:1.15">${esc(next.title)}</div><div class="sub">${esc(fmtLong(next.date))}${next.time ? " · " + next.time : ""}</div><div class="meta" style="margin-top:6px">${regBtn(next)}</div>`
        : `<div class="sub">Rien de prévu. <a href="#" onclick="go('cal');return false">Ajouter →</a></div>`}</div>`;

  const row = x => {
    const c = PREP_CATS[x.cat] || PREP_CATS.admin, done = isDone(x), due = !x.habit && prepDue(x);
    const late = due && !done && (due < t || prepSchedule().late.includes(x.id));
    return `<div class="ptask ${done ? "done" : ""}" style="--cc:${c.c}">
      <button class="check ${done ? "on" : ""}" onclick="togglePrep('${x.id}')">${done ? "✓" : ""}</button>
      <div class="grow" onclick="prepSheet('${x.id}')"><div class="pt">${esc(x.title)}</div>
        <div class="meta"><span class="tag pcat">${c.e} ${c.n}</span>${x.habit ? `<span class="tag">↻ chaque jour</span>` : `<span class="tag ${late ? "late" : ""}">${late ? (due < t ? "en retard · " : "hors délai · ") : ""}${fmtDay(due)}</span>`}
        ${x.url ? `<a class="tag" href="${esc(extUrl(x.url))}" target="_blank" rel="noopener" onclick="event.stopPropagation()">lien ↗</a>` : ""}</div></div></div>`;
  };
  const relRow = p => `<div class="ptask" style="--cc:#FA114F">
      <button class="check" title="C'est fait" onclick="relDone('${p.id}')"></button>
      <div class="grow" onclick="personSheet('${p.id}')"><div class="pt">${p.status === "todo" ? "Contacter" : p.status === "meet" ? "RDV avec" : "Relancer"} ${esc(p.name)}</div>
        <div class="meta"><span class="tag ${p.due < t ? "late" : ""}">⏰ ${p.due < t ? "depuis " : ""}${fmtDay(p.due)}</span>${p.ask ? `<span class="tag">${esc(p.ask.slice(0, 48))}${p.ask.length > 48 ? "…" : ""}</span>` : ""}
        <button class="tag" onclick="event.stopPropagation();copyApproach('${p.id}')">📋 Message</button></div></div></div>`;
  const evRow = e => `<div class="ptask ${e.registered ? "" : evClass(e)}" style="--cc:${e.registered ? "#3DFF8A" : "#FFE600"}">
      <div class="badge" style="width:30px;text-align:center">${e.registered ? "✅" : "📅"}</div>
      <div class="grow" onclick="eventSheet('${e.id}')"><div class="pt">${esc(e.title)}</div>
        <div class="meta">${e.time ? `<span class="tag">${e.time}</span>` : ""}${regBtn(e)}${e.lat != null ? `<button class="tag" onclick="event.stopPropagation();go('map');setTimeout(()=>focusPin('${e.id}'),300)">📍 Carte</button>` : ""}
        <button class="tag" onclick="event.stopPropagation();metSomeone('${e.id}')">👋 Rencontré${metPeople(e).length ? " · " + metPeople(e).length : ""}</button></div></div></div>`;
  $("#prep-today").innerHTML = (evNow.map(evRow).join("") + relance.map(relRow).join("") + todayList.map(row).join(""))
    || `<div class="empty">Rien pour aujourd'hui. Profites-en.</div>`;
  // bientôt : 7 prochains jours (événements + relances prévues)
  const soon = [...live(S.events).filter(e => e.date > t && e.date <= addDays(t, 7)).map(e => ({d: e.date, h: `<div class="item" style="--cc:${e.registered ? "#3DFF8A" : "#FFE600"}" onclick="eventSheet('${e.id}')"><div class="badge">${e.registered ? "✅" : "📅"}</div><div class="grow"><div class="t">${esc(e.title)}</div><div class="s">${esc(fmtDay(e.date))}${e.time ? " · " + e.time : ""}</div><div class="meta">${regBtn(e)}</div></div></div>`})),
    ...live(S.people).filter(p => p.due > t && p.due <= addDays(t, 7) && p.status !== "done").map(p => ({d: p.due, h: `<div class="item" style="--cc:#FA114F" onclick="personSheet('${p.id}')"><div class="badge">⏰</div><div class="grow"><div class="t">Relancer ${esc(p.name)}</div><div class="s">${esc(fmtDay(p.due))}</div></div></div>`}))]
    .sort((a, c) => a.d.localeCompare(c.d));
  $("#prep-soon").innerHTML = soon.length ? soon.map(x => x.h).join("") : `<div class="empty" style="padding:12px">Rien dans les 7 prochains jours.</div>`;
  // le plan de prépa : seulement tant qu'il reste des tâches
  const nLeft = tasks.length - allDone;
  $("#prep-plan").style.display = nLeft ? "" : "none";
  $("#prep-plan-h").innerHTML = `Le plan jusqu'au départ <span class="right faint" style="font-size:13px">${allDone}/${tasks.length} · ${Math.round(allDone / Math.max(1, tasks.length) * 100)} %</span>`;

  const cats = [["all", "Tout"], ...Object.entries(PREP_CATS).map(([k, v]) => [k, v.e + " " + v.n])];
  $("#prep-filter").innerHTML = cats.map(([k, n]) => `<button class="${prepFilter === k ? "on" : ""}" onclick="prepFilter='${k}';localStorage.setItem(KEY+':prepf','${k}');renderPrep()">${n}</button>`).join("");
  const upcoming = tasks.filter(x => !x.done && prepDue(x) > t && (prepFilter === "all" || x.cat === prepFilter)).sort((a, b) => prepDue(a).localeCompare(prepDue(b)));
  const done = tasks.filter(x => x.done && (prepFilter === "all" || x.cat === prepFilter));
  let h = "", last = "";
  upcoming.forEach(x => {
    const d = prepDue(x), wk = daysBetween(t, d) <= 7 ? "Cette semaine" : daysBetween(t, d) <= 14 ? "La semaine prochaine" : "Plus tard";
    if (wk !== last) { h += `<div class="agenda-day">${wk}</div>`; last = wk; }
    h += row(x);
  });
  if (done.length) h += `<div class="agenda-day">Fait · ${done.length}</div>` + done.map(row).join("");
  $("#prep-list").innerHTML = h || `<div class="empty">Tout est fait dans cette catégorie.</div>`;
}
function relDone(id) {   // relance / prise de contact faite : on attend sa réponse (RDV passé → terminé)
  const p = S.people.find(x => x.id === id); if (!p) return;
  upsert("people", {...p, status: p.status === "meet" ? "done" : "sent", due: ""}); toast("Coché ✓");
}
function togglePrep(id) {
  const x = S.prep.find(p => p.id === id); if (!x) return;
  if (x.habit) {
    const days = new Set(x.doneDays || []), t = today();
    days.has(t) ? days.delete(t) : days.add(t);
    upsert("prep", {...x, doneDays: [...days].filter(d => d >= addDays(t, -120))});
  } else upsert("prep", {...x, done: !x.done, doneOn: !x.done ? today() : ""});
  const r = S.prep.find(p => p.id === id);
  if (isDone(r)) toast(["Bien joué !", "Coché ✓", "Une de moins !", "Ça avance 🔥"][Math.floor(Math.random() * 4)]);
}
function prepSheet(id) {
  const ex = id && S.prep.find(p => p.id === id);
  const o = ex ? {...ex} : {id: uid(), cat: prepFilter !== "all" ? prepFilter : "reseau", due: today()};
  openSheet(`<h3>${ex ? "Modifier l'objectif" : "Nouvel objectif"}</h3>
    <label>Objectif</label><input id="f-title" value="${esc(o.title)}" placeholder="ex. appeler la banque, écrire à Sarah…">
    <label>Catégorie</label><div class="kind-pick" style="grid-template-columns:repeat(3,1fr)" id="f-cat">${Object.entries(PREP_CATS).map(([k, v]) =>
      `<button type="button" data-k="${k}" style="--cc:${v.c}" class="${o.cat === k ? "on" : ""}" onclick="this.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===this))">${v.e} ${v.n}</button>`).join("")}</div>
    <div class="row2"><div><label>Quand</label><select id="f-habit"><option value="0" ${!o.habit ? "selected" : ""}>Une fois</option><option value="1" ${o.habit ? "selected" : ""}>Chaque jour</option></select></div>
      <div><label>Pour le</label><input id="f-due" type="date" value="${esc(o.habit ? "" : prepDue(o))}"></div></div>
    <label>Lien</label><input id="f-url" value="${esc(o.url)}" placeholder="https://…">
    <label>Notes</label><textarea id="f-note">${esc(o.note)}</textarea>
    <div class="foot">${ex ? `<button class="btn danger left" onclick="remove('prep','${o.id}');closeSheet()">Supprimer</button>` : ""}
      <button class="btn" onclick="closeSheet()">Annuler</button><button class="btn primary" onclick="savePrep()">Enregistrer</button></div>`);
  prepSheet.cur = o;
  if (!ex) setTimeout(() => $("#f-title").focus(), 50);
}
function savePrep() {
  const o = prepSheet.cur, title = val("f-title");
  if (!title) return $("#f-title").focus();
  const habit = val("f-habit") === "1";
  Object.assign(o, {title, cat: $("#f-cat .on")?.dataset.k || o.cat, habit, url: val("f-url"), note: val("f-note")});
  if (!habit) { const d = val("f-due"); if (d && d !== prepDue({...o, due: ""})) o.due = d; }
  upsert("prep", o); closeSheet(); toast("Enregistré");
}
if (tab === "prep") render();
