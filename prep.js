/* Appleworm — onglet « Prépa » : objectifs du jour pour préparer le départ à New York.
   Un plan type (admin, logement, réseau, événements, matos vidéo, budget) est réparti automatiquement
   entre aujourd'hui et le jour du départ ; + des petites habitudes quotidiennes. Tout est modifiable. */
"use strict";
const PREP_CATS = {
  admin: {n: "Admin", e: "🛂", c: "#FFE600"}, logement: {n: "Housing", e: "🏠", c: "#C6FF00"},
  reseau: {n: "Networking", e: "🤝", c: "#19F0E8"}, events: {n: "Events", e: "🎟️", c: "#FF8A00"},
  matos: {n: "Camera gear", e: "🎥", c: "#FF2E88"}, budget: {n: "Budget", e: "💵", c: "#8C5BFF"}, j1: {n: "J-1 visa", e: "🎓", c: "#FF5A5A"}};

/* Plan réaliste. Pour chaque tâche : [catégorie, au plus tôt J-x, au plus tard J-y, titre, lien, pendant les fêtes ?]
   – « au plus tôt » : inutile de la faire avant (ex. charger les batteries la veille) ;
   – « au plus tard » : après, ça devient risqué (ex. ESTA, logement) ;
   – nh : demande de joindre des gens → pas entre le 21 déc. et le 3 janv. (personne ne répond, ni à NYC ni en France).
   Le planificateur place au maximum 2 tâches par jour, rien les 24-25 et 31 déc.-1er janv., l'urgent d'abord. */
const PREP_DEPS = {14: [13, 5], 20: [16, 2], 19: [59, 1], 21: [19, 7], 23: [19, 5], 24: [21, 4], 25: [23, 3], 29: [28, 1], 30: [29, 2], 36: [34, 2], 59: [15, 1], 60: [15, 1], 61: [15, 1], 62: [19, 1]};   // tâche : [tâche préalable, jours d'attente]
const PREP_PLAN = [
  ["admin", 60, 30, "Check passport: biometric, valid 6 months past return"],
  ["admin", 60, 18, "Free J-1 eligibility review with a Paris sponsor (Parenthèse, CIEE France): start by July 16, 2027, how many weeks for the file?", "", 1],
  ["admin", 60, 29, "Apply for the ESTA now, on the official site only (approved well before Jan 29)", "https://esta.cbp.dhs.gov/"],
  ["admin", 60, 14, "Buy the Heymondo travel insurance (Tranquillité): Jan 29 → Mar 12", "https://heymondo.fr/assurance-voyage/etats-unis/", 0, "2027-01-02"],
  ["admin", 60, 28, "Round trip booked: Jan 29 → Mar 11, 2027"],
  ["admin", 40, 12, "No-fee card abroad + tell the bank your dates"],
  ["admin", 21, 3, "US eSIM or plan (data + a US number for meetings)"],
  ["admin", 14, 3, "Digital copies of documents (passport, ESTA, insurance) in the cloud"],
  ["admin", 7, 2, "Border folder: return flight Mar 11, accommodation, proof of funds for 6 weeks (printed + offline)"],
  ["admin", 1, 0, "Online check-in + check baggage weight"],
  ["logement", 60, 28, "Pick 2 or 3 neighborhoods for the sublet, Feb 3 → Mar 11 (rent cap set: $1,300 / month, bills included)"],
  ["logement", 60, 28, "Join sublet sites/groups and set up alerts", "https://www.listingsproject.com/"],
  ["logement", 50, 26, "Look at the 10 sublets pinned on the map (Dec 29 selection), keep your 6 favorites", "https://www.craigslist.org/search/area/newyork?cat=sub"],
  ["logement", 28, 22, "Message 10 sublets free from Feb 3: ask to visit between Jan 30 and Feb 2", ""],
  ["logement", 20, 4, "Lock 6–8 sublet visits for Jan 30 → Feb 2, two a day, times + addresses in the calendar"],
  ["reseau", 60, 23, "Build a target list in People: 30 independent production companies in New York (starter list in the notes)"],
  ["reseau", 60, 22, "Update English CV, reel, website and LinkedIn (location: New York)"],
  ["reseau", 60, 25, "Settings: your name, portfolio link and the outreach message (who you are, why them, 15 min in February)"],
  ["reseau", 50, 20, "Ask my network in France for intros to independent producers in New York", "", 1],
  ["reseau", 18, 14, "Outreach wave 1: write to 15 independent production companies (📋 Message), ask for a 15-min meeting", "", 1],
  ["reseau", 30, 7, "One-page resume / portfolio card (QR to reel) for the coffees"],
  ["reseau", 18, 6, "Outreach wave 2: 15 more companies + first follow-up to wave 1", "", 1],
  ["reseau", 40, 7, "Join 1–2 pro networks (The Gotham, French film community in NYC…)", "https://thegotham.org/"],
  ["reseau", 14, 3, "Lock 6–8 meetings with production companies for weeks 1–2 before landing", "", 1],
  ["reseau", 14, 3, "Second follow-up to companies that haven't replied: offer 2 precise dates between Feb 1 and Mar 10", "", 1],
  ["reseau", 5, 1, "Confirm first-week meetings (date, pinned place)", "", 1],
  ["events", 60, 20, "Follow Q&A screenings: IFC Center, Metrograph, Anthology Film Archives, UnionDocs + NYU Tisch & SVA calendars", "https://www.ifccenter.com/"],
  ["events", 60, 18, "Find festivals between Jan 29 and Mar 11 and add them to the calendar"],
  ["events", 40, 14, "Find free / RSVP screenings (libraries, L'Alliance, film schools)"],
  ["events", 30, 3, "Register for RSVP events (Calendar tab: the shaking ones)"],
  ["events", 14, 2, "Plan week one: 1 networking event + 2 screenings"],
  ["matos", 60, 14, "Travel light: no pro kit (ESTA = zero on-set work, don't hold gear or edit)"],
  ["admin", 14, 2, "Rehearse the CBP answers, short and truthful: 6-week visit, meetings and screenings, no work on the ESTA, return flight Mar 11"],
  ["reseau", 10, 2, "Reel + portfolio offline on phone/laptop for the coffees"],
  ["matos", 30, 5, "US adapters, chargers, memory cards, backup drive"],
  ["matos", 14, 3, "Lithium batteries: carry-on only, check allowed Wh"],
  ["matos", 10, 3, "Test laptop and phone, offline copies of your reel"],
  ["matos", 2, 1, "Charge all batteries, format cards"],
  ["budget", 60, 20, "Re-check the total budget for 42 days: rent first, then what is left per day (⚙)"],
  ["budget", 40, 12, "Plan deposit + first rent + an emergency fund"],
  ["budget", 10, 2, "Get some dollars for arrival (MetroCard/OMNY, cab)"],
  // plan ESTA → J-1 (NYC_Film_ESTA_to_J1_Action_Plan_2027) ; les dernières ont une date fixe (après le voyage)
  ["j1", 60, 22, "Get your attestation de réussite: the J-1 must start by July 16, 2027"],
  ["j1", 40, 10, "Bank statements ready for the sponsor (proof of ~$1,500–2,000 / month), to send in March"],
  ["j1", 0, 0, "Last thank-yous + J-1 next steps to everyone you met (📋 Follow-up)", "", 0, "2027-03-13"],
  ["j1", 0, 0, "Pick your sponsor (Parenthèse / CIEE France) and open the J-1 Intern file", "", 0, "2027-03-15"],
  ["j1", 0, 0, "Send the sponsor: internship offer, resume, attestation, bank statements", "", 0, "2027-03-22"],
  ["j1", 0, 0, "Host company signs the DS-7002 training plan (full time, 32 h/week minimum; sponsor site visit if < 25 staff)", "", 0, "2027-04-12"],
  ["j1", 0, 0, "DS-2019 received → DS-160, SEVIS fee, $185 visa fee, book the embassy slot", "", 0, "2027-05-03"],
  ["j1", 0, 0, "J-1 visa interview at the U.S. Embassy in Paris", "", 0, "2027-05-24"],
  ["j1", 0, 0, "Fly to NYC on the J-1: internship starts July 1 (legal deadline: July 16)", "", 0, "2027-06-24"],
  // objectifs sur place : billets pris, 29 janv. → 11 mars 2027
  ["reseau", 0, 0, "Week 1 goal: 4 meetings with independent production companies + 2 screenings, notes in People the same day", "", 0, "2027-02-05"],
  ["events", 0, 0, "🎟️ Book Winter Film Festival tickets (sale expected Jan 15, check their site)", "https://winterfilmfest.org/", 0, "2027-01-15"],
  ["reseau", 0, 0, "Week 2 goal: 8 meetings in total + outreach wave 3 (15 companies, ask each meeting for 2 intros)", "", 0, "2027-02-12"],
  ["j1", 0, 0, "Week 3 goal: shortlist 5 production companies open to hosting a J-1 intern from July 1", "", 0, "2027-02-19"],
  ["j1", 0, 0, "Week 4 goal: second meeting with your top 3: possible dates, tasks, pay, who would sign the DS-7002", "", 0, "2027-02-26"],
  ["events", 0, 0, "🎟️ Book Rendez-Vous with French Cinema, Mar 4–10 (sale expected around Feb 3, noon NY; date to confirm)", "https://www.filmlinc.org/", 0, "2027-02-03"],
  ["j1", 0, 0, "Week 5 goal: written internship offer from one company, start July 1 (July 16 at the latest)", "", 0, "2027-03-05"],
  ["reseau", 0, 0, "Week 6 goal: goodbye coffees with your 3 best contacts", "", 0, "2027-03-09"],
  ["admin", 0, 0, "Online check-in for the Mar 11 flight, pack, return the keys / deposit", "", 0, "2027-03-10"],
  // démarchage des boîtes de production indépendantes
  ["reseau", 40, 20, "For each company, find the right person (producer, head of development, office coordinator) + a direct email"],
  ["reseau", 40, 17, "Pick your top 10 and watch one recent film from each: fill in « Their work I admire »"],
  ["j1", 40, 16, "Check which target companies take interns (their site, NYWIFT jobs) and note it in People", "https://www.nywift.org/jobs/"],
  ["reseau", 12, 2, "Prepare the meeting: 1-min pitch, 5 questions, and the J-1 in one sentence (no visa paperwork to file, sponsor handles it, training plan to sign)"],
  // entre le voyage et le retour en juillet
  ["reseau", 0, 0, "Keep in touch: short news + one question to every company you met", "", 0, "2027-04-20"],
  ["j1", 0, 0, "No host yet? Write again to your whole list: the DS-7002 must be signed in April", "", 0, "2027-03-29"],
  ["j1", 0, 0, "Apply to the 4th Row Films summer internship (applications Feb–March, runs May → Aug)", "https://www.4throwfilms.com/internships", 0, "2027-02-10"],
  // billets : dates de mise en vente relevées le 29 déc. 2026
  ["events", 0, 0, "🎟️ Book Animation First, Feb 2–7 (on sale now) + RSVP the free pro panel and Speak/Easy on Feb 4", "https://lallianceny.org/animation-first-schedule-2027/", 0, "2026-12-30"],
  ["events", 0, 0, "🎟️ Reserve 3 free LitFilm seats (open now): Siri Hustvedt Jan 30, Steal This Story + Edward Said Jan 31", "https://www.bklynlibrary.org/litfilm", 0, "2027-01-04"],
  ["events", 0, 0, "Check the Rendez-Vous with French Cinema line-up and the exact on-sale date (last year: Jan 29)", "https://www.filmlinc.org/", 0, "2027-01-28"],
  ["events", 0, 0, "Winter Film Festival: register for the free parties, mixers and sessions (Feb 24–28)", "https://winterfilmfest.org/", 0, "2027-02-08"],
  ["events", 0, 0, "🎟️ Doc Fortnight at MoMA: first tickets at 10:30 AM (each screening goes on sale 7 days before)", "https://www.moma.org/calendar/film", 0, "2027-02-18"],
  ["events", 0, 0, "🎟️ Doc Fortnight at MoMA, week 2: tickets for Mar 4 at 10:30 AM, then one new day each morning", "https://www.moma.org/calendar/film", 0, "2027-02-25"],
  // premières nuits à l'auberge, visites de sublets sur place
  ["logement", 0, 0, "Book Chelsea International Hostel, Jan 29 → Feb 3 (5 nights): take the Standard rate, not the non-refundable one", "https://hotels.cloudbeds.com/reservation/kEPTKg?checkin=2027-01-29&checkout=2027-02-03&adults=1&currency=usd", 0, "2026-12-31"],
  ["logement", 0, 0, "Sublet visits, day 1: check heating, water, wifi, lock, and who holds the lease", "", 0, "2027-01-30"],
  ["logement", 0, 0, "Sublet visits, day 2: note rent, deposit and move-in date for each place", "", 0, "2027-01-31"],
  ["logement", 0, 0, "Sublet visits, day 3 + backup: nothing solid yet? Add hostel nights now (14 nights max in total)", "", 0, "2027-02-01"],
  ["logement", 0, 0, "Last sublet visits, choose tonight: written agreement first, then deposit, only for a place you visited", "", 0, "2027-02-02"],
  ["logement", 0, 0, "Check out of the hostel before noon and move into the sublet (Feb 3 → Mar 11)", "", 0, "2027-02-03"],
];
/* notes ajoutées aux tâches du plan (seulement si la note est vide) */
const PREP_NOTES = {3: `The Condor insurance does not cover medical costs.
Quote: United States, January 29 → March 12, 2027 (43 days), 1 adult, Tranquillité plan (about €90 expected).
Check before paying: medical cover €600,000, no medical excess in the US, exclusions, and personal liability (low, about €100,000).
Then save the certificate in « Projet New York » > Assurance and keep the 24/7 emergency number on your phone.`,
  13: `Message to adapt (Craigslist: reply button; Listings Project: free account needed):

Hi! I'm a recent Master's graduate from Paris, coming to New York for six weeks to meet film production companies. I travel light and I'll be out at meetings most days.
I'm looking for a furnished room from February 3 to March 10 or 11, 2027. Is that possible for you, even if your dates are a little different?
I land on January 29 and I'm staying at a hostel until February 3, so I can visit any time between January 30 and February 2. Happy to do a video call before that.
What would the total be for those dates, with utilities and deposit? I'd like to sign a short written agreement after the visit.
Thanks!`,
  15: `Starter list (July start, sites checked Dec 29, 2026; the full list is in the doc « Boîtes de production à New York »):
• 4th Row Films (docs): summer internship May → Aug, apply in February–March, info@4throwfilms.com
• Maven Screen Media: internship program, internship@mavenpic.com
• Gigantic Pictures: giganticpictures.intern@gmail.com
• Rooftop Films (Brooklyn): internships section on their site
• Animal Kingdom, Department of Motion Pictures, Wavelength, Washington Square Films, Dream Three
• Docs: Loki Films, Motto Pictures, Jigsaw, Story Syndicate, Firelight, Insignia
• Bigger: Park Pictures (jobs@parkpictures.com), RadicalMedia (careers@radicalmedia.com)
Ask each one: a full-time internship (32 h/week minimum for the J-1), starting July 1, 2027 (July 16 at the latest), open to graduates?
More names: end credits of recent indie films shot in New York, festival line-ups (Winter Film Festival, Tribeca, Rooftop Films).`};
/* anciens titres du plan sur des tâches à date fixe : remplacés seulement s'ils n'ont pas été modifiés à la main */
const PREP_OLD = ["🎟️ Reserve LitFilm on Jan 30 (free, reservation required): check if it is open", "Pick neighborhoods and rent cap for a 5-week sublet: Feb 3 → Mar 11 (36 nights)", "Pin 10 listings on the Appleworm map", "Pick neighborhoods and rent cap for a 6-week sublet: Jan 29 → Mar 11 (42 nights)", "Contact 5 landlords, ask for a video tour", "Book housing for Jan 29 → Mar 11 (or at least the first 2 weeks) — never wire money without a tour", "Week 3 goal: shortlist 5 production companies open to hosting a J-1 intern later", "Week 5 goal: one company ready to host you, confirmed by email, before leaving", "Week 1 goal: 4 coffee chats + 2 screenings, everyone you met logged in People", "Week 2 goal: 8 coffees in total + outreach wave 3 (15 people, ask each coffee for 2 intros)", "Week 3 goal: shortlist 5 companies open to hosting a J-1 intern", "Week 4 goal: second meeting with your top 3 hosts, intro call with the sponsor", "Week 5 goal: one written internship offer (or a firm yes) before leaving", "Send 2 outreach messages"];
const PREP_HABITS = [
  ["reseau", "Contact 2 independent production companies"],
  ["reseau", "Do 1 follow-up"],
  ["events", "Find 1 event and add it to the calendar"],
  ["logement", "10 min scanning housing listings", "https://www.craigslist.org/search/area/newyork?cat=sub"],
];

/* ---- tâches quotidiennes précises : un secteur et deux boîtes par jour, une vraie relance, une source différente
   (liste relevée le 29 déc. 2026, voir le doc des boîtes ; un titre modifié à la main n'est jamais remplacé) */
const PRODS = {
  indie: {n: "indie fiction", l: [
    ["Maven Screen Media", "films, series, theater · internship@mavenpic.com", "https://www.mavenscreenmedia.com/contact"],
    ["Gigantic Pictures", "indie films, W 25th St · giganticpictures.intern@gmail.com", "https://www.giganticpictures.com/"],
    ["The Department of Motion Pictures", "auteur films, Brooklyn · info@thedofmp.com", "https://departmentofmotionpictures.com/contact-us/"],
    ["Animal Kingdom", "films and series · +1 212 206 1801", "https://animalkingdom.nyc/contact/"],
    ["Wavelength", "films, branded content, Brooklyn · form on their site", "https://www.wavelengthproductions.com/contact"],
    ["Dream Three", "films, series, stage · careers page", "https://www.dreamthree.com/careers"],
    ["Washington Square Films", "films, series, commercials · contact on their site", "https://wsfilms.com/about/"],
    ["Level Forward", "socially engaged films and theater · contact on their site", "https://www.levelforward.co/about"],
    ["Rathaus", "production, Brooklyn and Detroit · contact on their site", "https://www.rathausfilms.com/"],
    ["Likely Story", "“Eternal Sunshine”, “Enough Said” · no unsolicited scripts: ask for a coffee only", "https://www.likely-story.com/contact.html"]]},
  docs: {n: "documentary", l: [
    ["4th Row Films", "features, summer internship · info@4throwfilms.com", "https://www.4throwfilms.com/internships"],
    ["Rooftop Films", "festival and production support, Brooklyn · info@rooftopfilms.com", "https://rooftopfilms.com/"],
    ["Loki Films", "Heidi Ewing and Rachel Grady, DUMBO · form on their site", "https://lokifilms.com/contact/"],
    ["Motto Pictures", "production and financing, 68 Jay St, Brooklyn · contact on their site", "https://www.mottopictures.com/"],
    ["Elsewhere Films", "Tia Lessin and Carl Deal, Brooklyn · they are at LitFilm on Jan 31", "https://elsewherefilms.org/about"],
    ["Story Syndicate", "films and series, Brooklyn · contact on their site", "https://www.storysyndicate.com/"],
    ["Jigsaw Productions", "Alex Gibney's company · +1 212 352 3010", "https://www.jigsawprods.com/contact/"],
    ["Firelight Films", "films and filmmaker support, Harlem · +1 212 222 1068", "https://www.firelightmedia.tv/"],
    ["Steeplechase Films", "Ric Burns, history films · mail@steeplechasefilms.com", "https://www.ricburns.com/contact"],
    ["Insignia Films", "history and current affairs · contact on their site", "https://insigniafilms.com/"],
    ["Fork Films", "socially engaged films, E 21st St · contact on their site", "https://www.forkfilms.com/"],
    ["Stick Figure Productions", "films and series, W 45th St · contact on their site", "https://www.stickfigureproductions.com/"],
    ["Pennebaker Hegedus Films", "direct cinema, W 91st St · contact on their site", "https://phfilms.com/"],
    ["Meerkat Media", "filmmakers' cooperative · contact on their site", "https://meerkatmedia.org/"],
    ["UnionDocs", "documentary art center, Ridgewood · contact on their site", "https://uniondocs.org/"],
    ["Kunhardt Films", "portraits and series, north of the city · contact on their site", "https://kunhardtfilms.com/"]]},
  brand: {n: "commercials & branded content", l: [
    ["Park Pictures", "commercials, films, series, Fifth Ave · jobs@parkpictures.com", "https://parkpictures.com/contact"],
    ["RadicalMedia", "commercials, films, series, Hudson St · careers@radicalmedia.com", "https://www.radicalmedia.com/"],
    ["Smuggler", "commercials, music videos, films · contact on their site", "https://smugglersite.com/"],
    ["Hungry Man", "commercials, 7th Ave · +1 212 625 5600", "https://hungryman.com/contact"],
    ["Epoch Films", "commercials, 5th Ave · contact on their site", "https://epochfilms.com/"],
    ["Station Film", "commercials, W 30th St · contact on their site", "https://stationfilm.com/"],
    ["Supply & Demand", "commercials, Broadway · contact on their site", "https://www.supplyanddemand.tv/"],
    ["1stAveMachine", "commercials, VFX, animation, Brooklyn · contact on their site", "https://www.1stavemachine.com/"],
    ["BUCK", "animation and design, Brooklyn · contact on their site", "https://www.buck.co/"],
    ["Psyop", "animation, commercials · contact on their site", "https://www.psyop.com/contact/"]]},
  tv: {n: "TV & animation", l: [
    ["Left/Right", "docuseries and TV, W 19th St · contact on their site", "https://www.leftright.tv/"],
    ["Broadway Video", "comedy, founded by Lorne Michaels · contact on their site", "https://www.broadwayvideo.com/"],
    ["Tribeca Studios", "films, branded content, Greenwich St · jobs and internships page", "https://tribecafilm.com/festival/careers"],
    ["BRIC", "media and arts nonprofit, Brooklyn · bric@bricartsmedia.org", "https://bricartsmedia.org/"],
    ["Augenblick Studios", "animation, Brooklyn · +1 718 855 9226", "https://www.augenblickstudios.com/"],
    ["Sharp Entertainment", "unscripted TV · +1 212 784 7770", "https://sharpentertainment.com/contact/"],
    ["The WNET Group", "public television · careers page", "https://www.wnet.org/careers/"],
    ["Sesame Workshop", "children's programs, Broadway · contact on their site", "https://sesameworkshop.org/"]]},
  dist: {n: "distribution", l: [
    ["Oscilloscope", "indie distributor, Brooklyn · contact on their site", "https://oscilloscope.net/"],
    ["Magnolia Pictures", "distributor, W 27th St · +1 212 924 6701", "https://www.magnoliapictures.com/contact"],
    ["A24", "production and distribution · job board", "https://job-boards.greenhouse.io/a24"],
    ["NEON", "distribution and production · job board", "https://apply.workable.com/neon-rated/"]]}};
const PROD_WEEK = ["indie", "docs", "brand", "indie", "docs", "tv", "dist"];
const PROD_MORE = [   // toute la liste est contactée : où trouver de nouveaux noms
  ["in the end credits of 2 recent indie films shot in New York", "", "indie fiction"], ["in the City's directory of production companies", "https://www.nyc.gov/site/mome/industries/production-companies.page", "all kinds"],
  ["in the NYWIFT job listings", "https://www.nywift.org/jobs/", "film and TV"], ["in the Winter Film Festival line-up", "https://winterfilmfest.org/", "indie films"], ["among the films Rooftop Films has supported", "https://rooftopfilms.com/", "documentary and indie"]];
const EVENT_DAYS = [
  ["a screening with a Q&A at Film at Lincoln Center", "https://www.filmlinc.org/"], ["a writers' event at WGA East (check non-members can come)", "https://www.wgaeast.org/upcoming-events/"],
  ["a free screening or talk at Brooklyn Public Library", "https://discover.bklynlibrary.org/?event=true"], ["a documentary night at UnionDocs, Ridgewood", "https://uniondocs.org/"],
  ["a filmmakers' meetup", "https://www.meetup.com/find/?keywords=filmmakers&location=us--ny--New%20York"], ["a French film event at L'Alliance New York", "https://lallianceny.org/events/"],
  ["a panel or mixer at NYWIFT (women in film, open events)", "https://www.nywift.org/events/"], ["a screening or class at BRIC, Brooklyn", "https://bricartsmedia.org/"], ["a screening with guests at Metrograph", "https://metrograph.com/"]];
const HOUSE_DAYS = [["Craigslist sublets", "https://www.craigslist.org/search/area/newyork?cat=sub"], ["Listings Project", "https://www.listingsproject.com/"],
  ["Craigslist sublets", "https://www.craigslist.org/search/area/newyork?cat=sub"], ["the Facebook group « Les Français de New York »", "https://www.facebook.com/groups/750177135050925/"]];
const prodFind = n => { for (const k in PRODS) { const c = PRODS[k].l.find(x => x[0] === n); if (c) return {k, sector: PRODS[k].n, c}; } };
const WAVE1 = "2027-01-11";   // avant ce jour, on prépare les messages sans les envoyer
const dayNo = t => Math.max(0, daysBetween("2026-12-31", t));
const cutTxt = (s, n) => s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
function prodPick(t) {   // deux boîtes jamais cochées ni déjà contactées dans « People », dans le secteur du jour (ou le suivant s'il est épuisé)
  const h = S.prep.find(x => x.id === "habit-0"), low = s => String(s || "").trim().toLowerCase();
  const seen = new Set(Object.values(h?.log || {}).flatMap(x => x.n || []).map(low));
  live(S.people).forEach(p => { if (p.status !== "todo") { seen.add(low(p.company)); seen.add(low(p.name)); } });
  if (t < WAVE1) {   // préparation : rien n'est coché « contacté », on avance donc dans la liste selon la date
    const k = PROD_WEEK[dayNo(t) % PROD_WEEK.length]; let nth = 0;
    for (let d = 0; d < dayNo(t); d++) if (PROD_WEEK[d % PROD_WEEK.length] === k) nth++;
    const l = PRODS[k].l.filter(c => !seen.has(low(c[0]))).slice(nth * 2, nth * 2 + 2);
    if (l.length) return {sec: PRODS[k], l};
  }
  for (let i = 0; i < PROD_WEEK.length; i++) {
    const sec = PRODS[PROD_WEEK[(dayNo(t) + i) % PROD_WEEK.length]], l = sec.l.filter(c => !seen.has(low(c[0]))).slice(0, 2);
    if (l.length) return {sec, l};
  }
  return null;
}
function habitDay(x, t = today()) {   // {title, sub, links, n} du jour, ou null si la tâche n'est pas (ou plus) une des quatre du plan
  const i = PREP_HABITS.findIndex((h, k) => x.id === "habit-" + k && x.title === h[1]); if (i < 0) return null;
  const old = x.log?.[t]; if (old) return {title: old.title, links: [], n: old.n || []};
  const d = dayNo(t);
  if (i === 0) {
    const p = prodPick(t);
    if (!p) { const m = PROD_MORE[d % PROD_MORE.length]; return {title: `Contact 2 new companies (${m[2]}): find them ${m[0]}`, links: m[1] ? [["source", m[1]]] : [], n: []}; }
    if (t < WAVE1) return {title: `Prepare your message to ${p.l.map(c => c[0]).join(" + ")} (send from ${fmtDay(WAVE1)})`, sub: p.l.map(c => c[0] + ": " + c[1]), links: p.l.map(c => [c[0], c[2]]), n: []};
    return {title: `Contact ${p.l.length} ${p.sec.n} ${p.l.length > 1 ? "companies" : "company"}: ${p.l.map(c => c[0]).join(" + ")}`, sub: p.l.map(c => c[0] + ": " + c[1]), links: p.l.map(c => [c[0], c[2]]), n: p.l.map(c => c[0])};
  }
  if (i === 1) {
    const mine = x.log || {}, last = n => Object.keys(mine).filter(k => (mine[k].n || []).includes(n)).sort().pop();
    const age = u => u > 1e12 ? daysBetween(ymd(new Date(u)), t) : 0, opts = [];
    const pe = live(S.people).filter(p => ["sent", "followup"].includes(p.status) && !p.due && age(p.updated) >= 5 && !(last(p.name) && daysBetween(last(p.name), t) < 7)).sort((a, b) => a.updated - b.updated)[0];
    if (pe) opts.push({title: `Follow up with ${pe.name}${pe.company ? " at " + pe.company : ""}`, sub: [`No news for ${age(pe.updated)} days${pe.role ? " · " + pe.role : ""}`], links: [], n: [pe.name]});
    const sent = S.prep.find(y => y.id === "habit-0")?.log || {};
    const co = Object.keys(sent).sort().filter(k => daysBetween(k, t) >= 7).flatMap(k => (sent[k].n || []).map(n => [n, k])).find(([n]) => !last(n) && prodFind(n));
    if (co) { const f = prodFind(co[0]); opts.push({title: `Follow up with ${co[0]} (${f.sector})`, sub: [`First contact on ${fmtDay(co[1])} · ${f.c[1]}`], links: [[co[0], f.c[2]]], n: [co[0]]}); }
    const homes = live(S.places).filter(p => p.kind === "logement");
    const ho = !homes.some(p => p.status === "Chosen ✓") && homes.filter(p => p.status === "Contacted" && age(p.updated) >= 7 && !(last(p.name) && daysBetween(last(p.name), t) < 5)).sort((a, b) => a.updated - b.updated)[0];
    if (ho) opts.push({title: `Follow up on housing: ${cutTxt(ho.name, 60)}`, sub: [`No news for ${age(ho.updated)} days: is it still free?`], links: ho.url ? [["listing", ho.url]] : [], n: [ho.name]});
    if (opts.length) return opts[d % opts.length];
    const h0 = S.prep.find(y => y.id === "habit-0"), nm = h0?.log?.[t]?.n?.[0] || prodPick(t)?.l[0][0], f = nm && prodFind(nm);
    return f ? {title: `Nobody to chase yet: find a producer's name at ${nm} (${f.sector})`, sub: ["A message to a named person gets more answers than a general address."], links: [[nm, f.c[2]]], n: []} : null;
  }
  if (i === 2) { const e = EVENT_DAYS[d % EVENT_DAYS.length]; return {title: `Find 1 event and add it to the calendar: ${e[0]}`, links: [["calendar", e[1]]], n: []}; }
  const m = HOUSE_DAYS[d % HOUSE_DAYS.length]; return {title: `10 min scanning ${m[0]}: $1,300/month max, all in`, links: [["listings", m[1]]], n: []};
}
const taskTitle = x => (x.habit && habitDay(x)?.title) || x.title;

const PREP_FR = ["Vérifier le passeport : biométrique, valide 6 mois après le retour", "Choisir le statut : ESTA = 90 jours max et pas de travail payé ; au-delà ou pour être payé → visa (J-1, O-1…)", "Faire la demande d'ESTA (ou de visa) sur le site officiel uniquement", "Souscrire une assurance santé voyage qui couvre les frais médicaux aux USA", "Acheter les billets d'avion (aller + retour dans les 90 jours)", "Carte bancaire sans frais à l'étranger + prévenir la banque des dates", "eSIM ou forfait US (données + numéro américain pour les rendez-vous)", "Copies numériques des papiers (passeport, ESTA, assurance) dans le cloud", "Imprimer l'adresse du premier logement + le billet retour (douane)", "Enregistrement en ligne du vol + vérifier le poids des bagages", "Définir quartiers visés, budget loyer et dates (sublet 3 mois)", "S'inscrire aux sites/groupes de sublets et créer des alertes", "Épingler 10 annonces sur la carte Appleworm", "Contacter 5 propriétaires, demander une visite vidéo", "Réserver le logement (ou au moins les 2 premières semaines) — jamais de virement sans visite", "Lister 30 personnes à contacter dans l'onglet « À contacter » (prods, réals, techniciens, agents)", "Mettre à jour CV anglais, showreel, site et LinkedIn (localisation : New York)", "Écrire un message d'approche court en anglais (qui je suis / ce que je demande / ce que j'offre)", "Demander à mon réseau en France des présentations à des gens de NYC", "Première vague : 10 messages de prise de contact", "Cartes de visite / QR code vers le showreel", "Deuxième vague : 10 messages + relances de la première", "Adhérer à 1–2 réseaux pros (The Gotham, communauté française du cinéma à NYC…)", "Caler 5 cafés / visios pour la première semaine sur place", "Relancer tous les « contactés » sans réponse", "Confirmer les RDV de la première semaine (date, lieu épinglé)", "S'abonner aux newsletters : Film at Lincoln Center, IFC Center, MoMA Film, Anthology, BAM, L'Alliance", "Repérer les festivals pendant le séjour et les mettre dans l'agenda", "Repérer les projections gratuites / RSVP (bibliothèques, L'Alliance, écoles de cinéma)", "S'inscrire aux événements qui demandent un RSVP (onglet Agenda : ceux qui tremblent)", "Préparer la première semaine : 1 événement réseau + 2 projections", "Inventaire du matos vidéo + liste de ce qui manque", "Factures / liste de série du matériel pour la douane (carnet ATA si usage pro)", "Assurance du matériel à l'étranger", "Adaptateurs US, chargeurs, cartes mémoire, disque de sauvegarde", "Batteries lithium : en cabine uniquement, vérifier les Wh autorisés", "Tester tout le matos, nettoyer capteurs et objectifs", "Charger toutes les batteries, formater les cartes", "Fixer le budget total et les dates dans Appleworm (⚙)", "Prévoir la caution et le premier loyer + une réserve d'urgence", "Retirer un peu de dollars pour l'arrivée (MetroCard/OMNY, taxi)", "Envoyer 2 messages de prise de contact", "Faire 1 relance", "Repérer 1 événement et l'ajouter à l'agenda", "10 min de veille sur les annonces de logement"];   // anciens titres français (pour les traduire)
function prepDaysLeft() { return daysBetween(today(), S.settings.start); }
/* jours de fête : pas de tâche (0) ou une seule (1) ; période où l'on ne joint personne */
const PREP_CAP = {"12-24": 0, "12-25": 0, "12-26": 1, "12-31": 0, "01-01": 0, "01-02": 1};
const quietHolidays = d => d.slice(5) >= "12-21" || d.slice(5) <= "01-03";
const weekend = d => [0, 6].includes(parseD(d).getDay());   // on n'écrit pas aux boîtes le week-end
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
    const pool = todo.filter(o => !due[o.x.id] && o.early <= d && ready(o) && !(o.x.nh && (quietHolidays(d) || weekend(d)) && o.deadline > d))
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
  const v = "18";
  // anciennes dates prévues de chaque étape à date fixe (une date mise à la main n'est pas touchée)
  const OLD_DUE = {43: ["02-16", "03-03"], 44: ["02-20", "03-06", "04-05"], 45: ["03-10", "03-20", "05-03"], 46: ["03-25", "04-05", "05-24"], 47: ["04-15", "04-26", "06-14"],
    48: ["04-30", "05-11", "07-06"], 49: ["05-25", "06-01", "08-26"], 64: ["06-01"], 51: ["02-08"], 55: ["03-01"]};
  if (localStorage.getItem(KEY + ":prepSeed") === v) return;
  let changed = false;
  PREP_PLAN.forEach(([cat, j, dl, title, url, nh, fixed], i) => {
    const id = "plan-" + i, ex = S.prep.find(x => x.id === id);
    const dep = PREP_DEPS[i], after = dep ? "plan-" + dep[0] : "", gap = dep ? dep[1] : 0;
    if (!ex) { S.prep.push({id, cat, j, dl, nh: !!nh, after, gap, title, url: url || "", ...(fixed ? {due: fixed} : {}), updated: 1}); changed = true; }
    else if (!ex.deleted && !ex.due) { Object.assign(ex, {cat, j, dl, nh: !!nh, after, gap, title, url: url || ""}); changed = true; }
    else if (!ex.deleted && PREP_FR.includes(ex.title)) { ex.title = title; changed = true; }   // date fixée à la main : on traduit seulement
    if (ex && !ex.deleted && !ex.done && PREP_OLD.includes(ex.title)) { ex.title = title; ex.updated = Math.max((ex.updated || 0) + 1, 1798543493762); changed = true; }
    if (i === 3 && ex && !ex.deleted && !ex.done && !(ex.due && ex.due !== fixed)) { ex.title = title; ex.url = url; ex.due = fixed; ex.updated = Math.max((ex.updated || 0) + 1, 1798714000000); changed = true; }   // assurance santé choisie le 31 déc. : Heymondo, à prendre vite
    const cur = ex || S.prep.find(x => x.id === id);
    if (PREP_NOTES[i] && !cur.deleted && !cur.done && (!cur.note || /^Starter list \((sites )?checked Dec 29/.test(cur.note) && cur.note.endsWith("Rooftop Films)."))) { cur.note = PREP_NOTES[i]; changed = true; }
    if (ex && fixed && !ex.done && OLD_DUE[i]?.includes(String(ex.due).slice(5))) { ex.due = fixed; ex.title = title; ex.updated = Math.max((ex.updated || 0) + 1, TRIP_STAMP); changed = true; }   // étape J-1 encore à l'ancienne date prévue
  });
  PREP_HABITS.forEach(([cat, title, url], i) => {
    const id = "habit-" + i;
    const ex = S.prep.find(x => x.id === id);
    if (!ex) { S.prep.push({id, cat, title, ...(url ? {url} : {}), habit: true, updated: 1}); changed = true; }
    else if (url && !ex.deleted && !ex.url) { ex.url = url; changed = true; }
    else if (!ex.deleted && (PREP_FR.includes(ex.title) || PREP_OLD.includes(ex.title))) { ex.title = title; changed = true; }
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

/* Liste du jour transmise à Appleworm.exe (rien sur iPhone) : Gyoshido attend qu'elle soit finie pour s'ouvrir */
let _dayMsg = "";
function postDay() {
  if (!window.chrome?.webview) return;
  prepSeed();
  const t = today(), prep = live(S.prep);
  const tasks = prep.filter(x => x.habit || (x.done ? x.doneOn === t : prepDue(x) <= t));
  const people = live(S.people).filter(p => p.due && p.due <= t && p.status !== "done");
  const msg = JSON.stringify({day: t, done: tasks.filter(isDone).length, total: tasks.length + people.length,
    left: [...people.map(p => (p.status === "todo" ? "Reach out to " : p.status === "meet" ? "Meet " : "Follow up with ") + p.name), ...tasks.filter(x => !isDone(x)).map(taskTitle)]});
  if (msg !== _dayMsg) { _dayMsg = msg; window.chrome.webview.postMessage(msg); }
}
setInterval(postDay, 1500);

let prepFilter = localStorage.getItem(KEY + ":prepf") || "all";
function renderPrep() {
  prepSeed();
  const t = today(), left = prepDaysLeft(), feas = prepFeasibility();
  const tasks = live(S.prep).filter(x => !x.habit), habits = live(S.prep).filter(x => x.habit);
  const dueToday = tasks.filter(x => !x.done && prepDue(x) <= t).sort((a, b) => prepDue(a).localeCompare(prepDue(b)));
  const doneToday = tasks.filter(x => x.done && x.doneOn === t);
  const todayList = [...habits, ...dueToday, ...doneToday].sort((a, b) => isDone(a) - isDone(b));   // cochées en bas (tri stable)
  const nDone = todayList.filter(isDone).length, nAll = todayList.length;
  const allDone = tasks.filter(x => x.done).length;
  // gens à relancer aujourd'hui (ou en retard) et événements du jour
  const relance = live(S.people).filter(p => p.due && p.due <= t && p.status !== "done").sort((a, b) => a.due.localeCompare(b.due));
  const evNow = live(S.events).filter(e => e.date <= t && evLast(e) >= t);
  const nAllX = nAll + relance.length;
  const b = budgetToday(), onTrip = left <= 0 && t <= S.settings.end;
  const next = live(S.events).filter(e => e.date > t).sort((a, c) => (a.date + (a.time || "")).localeCompare(c.date + (c.time || "")))[0];

  $("#prep-head").innerHTML = `
    <div class="card stat"><div class="k">To do today</div><div class="ring-wrap">${ring(nAllX ? nDone / nAllX : 0, nDone === nAllX && nAllX ? "var(--lime)" : "var(--mag)")}
      <div><div class="big num">${nDone}/${nAllX}</div><div class="sub">${nDone === nAllX && nAllX ? "Day done 🔥" : relance.length ? `incl. ${relance.length} follow-up${relance.length > 1 ? "s" : ""}` : "get them done tonight"}</div></div></div></div>
    <div class="card stat"><div class="k">${left > 0 ? "Departure" : "Trip"}</div><div class="big num">${left > 0 ? "D-" + left : left === 0 ? "D-Day" : "Day " + (1 - left)}</div>
      <div class="sub">${fmtLong(S.settings.start)}<br>${feas.ok ? `<b style="color:var(--green)">✓ timeline works</b>` : `<b style="color:var(--orange)">⚠ ${feas.late.length} task${feas.late.length > 1 ? "s" : ""} past deadline</b>${feas.sug ? ` · more comfortable: ${fmtDay(feas.sug)}` : ""}`}</div></div>
    <div class="card stat" style="cursor:pointer" onclick="go('budget')"><div class="k">${onTrip ? "Budget today" : "Budget per day"}</div>
      ${onTrip ? `<div class="big num" style="color:${b.spent > b.avail ? "var(--red)" : "var(--green)"}">${trip(Math.max(0, b.avail - b.spent))}</div><div class="sub">left · ${trip(b.spent)} spent of ${trip(b.avail)}</div>`
        : `<div class="big num">${trip(b.avail)}</div><div class="sub">in NYC, rent included · total ${trip(+S.settings.total || 0)}</div>`}</div>
    <div class="card stat" ${next ? `style="cursor:pointer" onclick="eventSheet('${next.id}')"` : ""}><div class="k">Next event</div>
      ${next ? `<div class="big" style="font-size:19px;line-height:1.15">${esc(next.title)}</div><div class="sub">${esc(fmtLong(next.date))}${next.time ? " · " + next.time : ""}</div><div class="meta" style="margin-top:6px">${regBtn(next)}</div>`
        : `<div class="sub">Nothing planned. <a href="#" onclick="go('cal');return false">Add →</a></div>`}</div>`;

  const row = x => {
    const c = PREP_CATS[x.cat] || PREP_CATS.admin, done = isDone(x), due = !x.habit && prepDue(x);
    const late = due && !done && (due < t || prepSchedule().late.includes(x.id));
    const hd = x.habit && habitDay(x);   // version du jour d'une tâche quotidienne
    return `<div class="ptask ${done ? "done" : ""}" style="--cc:${c.c}">
      <button class="check ${done ? "on" : ""}" onclick="togglePrep('${x.id}')">${done ? "✓" : ""}</button>
      <div class="grow" onclick="prepSheet('${x.id}')"><div class="pt">${esc(hd ? hd.title : x.title)}</div>
        ${hd?.sub && !done ? `<div class="faint" style="font-size:12.5px;margin:3px 0 5px">${hd.sub.map(esc).join("<br>")}</div>` : ""}<div class="meta"><span class="tag pcat">${c.e} ${c.n}</span>${x.habit ? `<span class="tag">↻ every day</span>` : `<span class="tag ${late ? "late" : ""}">${late ? (due < t ? "overdue · " : "past deadline · ") : ""}${fmtDay(due)}</span>`}
        ${(hd ? hd.links : x.url ? [["link", x.url]] : []).map(([n, u]) => `<a class="tag" href="${esc(extUrl(u))}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${esc(n)} ↗</a>`).join("")}
        ${sprintMins(x) && !done ? `<button class="tag sprint-go" onclick="event.stopPropagation();startSprint('${x.id}')">⏱ Sprint ${sprintMins(x)} min</button>` : ""}</div></div></div>`;
  };
  const relRow = p => `<div class="ptask" style="--cc:#FA114F">
      <button class="check" title="Done" onclick="relDone('${p.id}')"></button>
      <div class="grow" onclick="personSheet('${p.id}')"><div class="pt">${p.status === "todo" ? "Reach out to" : p.status === "meet" ? "Meet" : "Follow up with"} ${esc(p.name)}</div>
        <div class="meta"><span class="tag ${p.due < t ? "late" : ""}">⏰ ${p.due < t ? "since " : ""}${fmtDay(p.due)}</span>${p.ask ? `<span class="tag">${esc(p.ask.slice(0, 48))}${p.ask.length > 48 ? "…" : ""}</span>` : ""}
        <button class="tag" onclick="event.stopPropagation();copyApproach('${p.id}')">📋 Message</button></div></div></div>`;
  const evRow = e => `<div class="ptask ${e.registered ? "" : evClass(e)}" style="--cc:${e.registered ? "#3DFF8A" : "#FFE600"}">
      <div class="badge" style="width:30px;text-align:center">${e.registered ? "✅" : "📅"}</div>
      <div class="grow" onclick="eventSheet('${e.id}')"><div class="pt">${esc(e.title)}</div>
        <div class="meta">${e.time ? `<span class="tag">${e.time}</span>` : ""}${regBtn(e)}${e.lat != null ? `<button class="tag" onclick="event.stopPropagation();go('map');setTimeout(()=>focusPin('${e.id}'),300)">📍 Map</button>` : ""}
        <button class="tag" onclick="event.stopPropagation();metSomeone('${e.id}')">👋 Met${metPeople(e).length ? " · " + metPeople(e).length : ""}</button></div></div></div>`;
  $("#prep-today").innerHTML = (evNow.map(evRow).join("") + relance.map(relRow).join("") + todayList.map(row).join(""))
    || `<div class="empty">Nothing for today. Enjoy.</div>`;
  // bientôt : 7 prochains jours (événements + relances prévues)
  const soon = [...live(S.events).filter(e => e.date > t && e.date <= addDays(t, 7)).map(e => ({d: e.date, h: `<div class="item" style="--cc:${e.registered ? "#3DFF8A" : "#FFE600"}" onclick="eventSheet('${e.id}')"><div class="badge">${e.registered ? "✅" : "📅"}</div><div class="grow"><div class="t">${esc(e.title)}</div><div class="s">${esc(fmtDay(e.date))}${e.time ? " · " + e.time : ""}</div><div class="meta">${regBtn(e)}</div></div></div>`})),
    ...live(S.people).filter(p => p.due > t && p.due <= addDays(t, 7) && p.status !== "done").map(p => ({d: p.due, h: `<div class="item" style="--cc:#FA114F" onclick="personSheet('${p.id}')"><div class="badge">⏰</div><div class="grow"><div class="t">Follow up with ${esc(p.name)}</div><div class="s">${esc(fmtDay(p.due))}</div></div></div>`}))]
    .sort((a, c) => a.d.localeCompare(c.d));
  $("#prep-soon").innerHTML = soon.length ? soon.map(x => x.h).join("") : `<div class="empty" style="padding:12px">Nothing in the next 7 days.</div>`;
  // le plan de prépa : seulement tant qu'il reste des tâches
  const nLeft = tasks.length - allDone;
  $("#prep-plan").style.display = nLeft ? "" : "none";
  $("#prep-plan-h").innerHTML = `Plan: prep + trip <span class="right faint" style="font-size:13px">${allDone}/${tasks.length} · ${Math.round(allDone / Math.max(1, tasks.length) * 100)} %</span>`;

  const cats = [["all", "All"], ...Object.entries(PREP_CATS).map(([k, v]) => [k, v.e + " " + v.n])];
  $("#prep-filter").innerHTML = cats.map(([k, n]) => `<button class="${prepFilter === k ? "on" : ""}" onclick="prepFilter='${k}';localStorage.setItem(KEY+':prepf','${k}');renderPrep()">${n}</button>`).join("");
  const upcoming = tasks.filter(x => !x.done && prepDue(x) > t && (prepFilter === "all" || x.cat === prepFilter)).sort((a, b) => prepDue(a).localeCompare(prepDue(b)));
  const done = tasks.filter(x => x.done && (prepFilter === "all" || x.cat === prepFilter));
  let h = "", last = "";
  upcoming.forEach(x => {
    const d = prepDue(x), wk = daysBetween(t, d) <= 7 ? "This week" : daysBetween(t, d) <= 14 ? "Next week" : "Later";
    if (wk !== last) { h += `<div class="agenda-day">${wk}</div>`; last = wk; }
    h += row(x);
  });
  if (done.length) h += `<div class="agenda-day">Done · ${done.length}</div>` + done.map(row).join("");
  $("#prep-list").innerHTML = h || `<div class="empty">All done in this category.</div>`;
}
function relDone(id) {   // relance / prise de contact faite : on attend sa réponse (RDV passé → terminé)
  const p = S.people.find(x => x.id === id); if (!p) return;
  upsert("people", {...p, status: p.status === "meet" ? "done" : "sent", due: ""}); toast("Done ✓");
}
function togglePrep(id) {
  const x = S.prep.find(p => p.id === id); if (!x) return;
  if (x.habit) {
    const days = new Set(x.doneDays || []), t = today();
    const log = {...(x.log || {})}, hd = habitDay(x);
    if (days.has(t)) { days.delete(t); delete log[t]; }
    else { days.add(t); if (hd) log[t] = {title: hd.title, n: hd.n}; }   // retient ce qui a été fait : pas deux fois la même boîte
    upsert("prep", {...x, log, doneDays: [...days].filter(d => d >= addDays(t, -120))});
  } else upsert("prep", {...x, done: !x.done, doneOn: !x.done ? today() : ""});
  const r = S.prep.find(p => p.id === id);
  if (isDone(r)) congrats();
}
function prepSheet(id) {
  const ex = id && S.prep.find(p => p.id === id);
  const o = ex ? {...ex} : {id: uid(), cat: prepFilter !== "all" ? prepFilter : "reseau", due: today()};
  openSheet(`<h3>${ex ? "Edit task" : "New task"}</h3>
    <label>Task</label><input id="f-title" value="${esc(o.title)}" placeholder="e.g. call the bank, email Sarah…">
    <label>Category</label><div class="kind-pick" style="grid-template-columns:repeat(3,1fr)" id="f-cat">${Object.entries(PREP_CATS).map(([k, v]) =>
      `<button type="button" data-k="${k}" style="--cc:${v.c}" class="${o.cat === k ? "on" : ""}" onclick="this.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===this))">${v.e} ${v.n}</button>`).join("")}</div>
    <div class="row2"><div><label>When</label><select id="f-habit"><option value="0" ${!o.habit ? "selected" : ""}>Once</option><option value="1" ${o.habit ? "selected" : ""}>Every day</option></select></div>
      <div><label>Due</label><input id="f-due" type="date" value="${esc(o.habit ? "" : prepDue(o))}"></div></div>
    <label>Link</label><input id="f-url" value="${esc(o.url)}" placeholder="https://…">
    <label>Notes</label><textarea id="f-note">${esc(o.note)}</textarea>
    <div class="foot">${ex ? `<button class="btn danger left" onclick="remove('prep','${o.id}');closeSheet()">Delete</button>` : ""}
      <button class="btn" onclick="closeSheet()">Cancel</button><button class="btn primary" onclick="savePrep()">Save</button></div>`);
  prepSheet.cur = o;
  if (!ex) setTimeout(() => $("#f-title").focus(), 50);
}
function savePrep() {
  const o = prepSheet.cur, title = val("f-title");
  if (!title) return $("#f-title").focus();
  const habit = val("f-habit") === "1";
  Object.assign(o, {title, cat: $("#f-cat .on")?.dataset.k || o.cat, habit, url: val("f-url"), note: val("f-note")});
  if (!habit) { const d = val("f-due"); if (d && d !== prepDue({...o, due: ""})) o.due = d; }
  upsert("prep", o); closeSheet(); toast("Saved");
}
if (tab === "prep") render();

/* ------------------------------------------------------------------ chrono sprint
   Les tâches qui annoncent une durée (« 10 min … ») ont un bouton ⏱ : compte à rebours plein écran,
   écran gardé allumé, bip + vibration à la fin, tâche cochée. Survit à un rechargement (heure de fin enregistrée). */
function sprintMins(x) { const m = /^\s*(\d+)\s*(?:min|minutes?)\b/i.exec(x.title || ""); return m ? Math.min(+m[1], 180) : 0; }   // « 10 min … » en tête du titre
var sprintTick = 0, sprintLock = null, sprintAudio = null;   // (var : l'écran Today est dessiné avant la fin de ce fichier)
function sprintGet() { try { return JSON.parse(localStorage.getItem(KEY + ":sprint") || "null"); } catch (e) { return null; } }
function sprintSet(v) { v ? localStorage.setItem(KEY + ":sprint", JSON.stringify(v)) : localStorage.removeItem(KEY + ":sprint"); }
function startSprint(id) {
  const x = S.prep.find(p => p.id === id), m = x && sprintMins(x); if (!m) return;
  sprintSet({id, total: m * 60e3, endAt: NOW() + m * 60e3, paused: 0});
  sprintBeep(1, 660); showSprint();
}
function showSprint() {
  const sp = sprintGet(); if (!sp) return;
  let el = $("#sprint");
  if (!el) { el = document.createElement("div"); el.id = "sprint"; document.body.appendChild(el); }
  const x = S.prep.find(p => p.id === sp.id) || {title: "Sprint"};
  el.innerHTML = `<div class="sp-box">
    <div class="sp-k">⏱ Sprint</div><div class="sp-t">${esc(x.title)}</div>
    <div class="sp-time num" id="sp-time"></div>
    <div class="sp-bar"><i id="sp-bar"></i></div>
    <div class="sp-btns" id="sp-btns"></div></div>`;
  el.classList.add("on");
  try { navigator.wakeLock?.request("screen").then(l => sprintLock = l).catch(() => {}); } catch (e) {}
  clearInterval(sprintTick); sprintTick = setInterval(sprintDraw, 250); sprintDraw();
}
function sprintDraw() {
  const sp = sprintGet(); if (!sp) return closeSprint();
  const left = sp.paused || Math.max(0, sp.endAt - NOW()), done = !sp.paused && left <= 0;
  const s = Math.ceil(left / 1000);
  $("#sp-time").textContent = done ? "TIME!" : `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  $("#sp-bar").style.width = (100 * (1 - left / sp.total)).toFixed(1) + "%";
  $("#sprint").classList.toggle("done", done);
  const btns = done ? `<button class="btn" onclick="sprintMore()">＋5 min</button><button class="btn primary" onclick="closeSprint()">Done ✓</button>`
    : `<button class="btn" onclick="sprintPause()">${sp.paused ? "▶ Resume" : "⏸ Pause"}</button><button class="btn" onclick="sprintMore()">＋5 min</button><button class="btn danger" onclick="stopSprint()">Stop</button>`;
  if ($("#sp-btns").dataset.k !== btns) { $("#sp-btns").innerHTML = btns; $("#sp-btns").dataset.k = btns; }
  if (done && !sp.rang) {   // fin : bip, vibration, tâche cochée
    sprintSet({...sp, rang: 1}); sprintBeep(3, 880); navigator.vibrate?.([300, 120, 300, 120, 500]);
    const x = S.prep.find(p => p.id === sp.id); if (x && !isDone(x)) togglePrep(x.id); else toast("Sprint done 🔥");
  }
}
function sprintPause() {
  const sp = sprintGet(); if (!sp) return;
  sprintSet(sp.paused ? {...sp, endAt: NOW() + sp.paused, paused: 0} : {...sp, paused: Math.max(1000, sp.endAt - NOW())}); sprintDraw();
}
function sprintMore() {
  const sp = sprintGet(); if (!sp) return;
  const left = sp.paused || Math.max(0, sp.endAt - NOW());
  sprintSet({...sp, total: sp.total + 5 * 60e3, endAt: NOW() + left + 5 * 60e3, paused: sp.paused ? left + 5 * 60e3 : 0, rang: 0}); sprintDraw();
}
function stopSprint() { if (confirm("Stop this sprint?")) closeSprint(); }
function closeSprint() {
  sprintSet(null); clearInterval(sprintTick); $("#sprint")?.classList.remove("on");
  try { sprintLock?.release(); } catch (e) {} sprintLock = null; render();
}
function sprintBeep(n, f) {
  try {
    sprintAudio = sprintAudio || new (window.AudioContext || window.webkitAudioContext)();
    for (let i = 0; i < n; i++) {
      const o = sprintAudio.createOscillator(), g = sprintAudio.createGain(), t0 = sprintAudio.currentTime + i * 0.28;
      o.frequency.value = f; o.type = "square"; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2); o.connect(g).connect(sprintAudio.destination); o.start(t0); o.stop(t0 + 0.22);
    }
  } catch (e) {}
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && sprintGet()) showSprint(); });
setTimeout(() => { if (sprintGet()) showSprint(); }, 300);   // chrono en cours avant la fermeture de l'appli

/* ------------------------------------------------------------------ congra-TOUF-lations
   Chaque tâche cochée : la tête du chat (une des deux photos, au hasard) surgit dans un feu d'artifice. */
var congratsRaf = 0, congratsEnd = 0;
function congrats() {
  let o = $("#congrats");
  if (!o) {
    o = document.createElement("div"); o.id = "congrats";
    o.innerHTML = `<canvas></canvas><div class="cg-pop"><img alt=""><div class="cg-txt">CONGRA-<b>TOUF</b>-LATIONS</div></div>`;
    o.onclick = () => { congratsEnd = 0; };
    document.body.appendChild(o);
  }
  const img = o.querySelector("img"); img.src = `icons/cat${1 + Math.floor(Math.random() * 2)}.png`;
  o.classList.remove("on"); void o.offsetWidth; o.classList.add("on");
  const cv = o.querySelector("canvas"), dpr = Math.min(devicePixelRatio || 1, 2);
  const W = innerWidth, H = innerHeight; cv.width = W * dpr; cv.height = H * dpr;
  const g = cv.getContext("2d"); g.scale(dpr, dpr);
  const cols = ["#FFE14D", "#3DF2FF", "#FF5AA8", "#7CFF6B", "#FF8A3D", "#B48CFF", "#fff"];
  const parts = [], rockets = [];
  const burst = (x, y) => {
    const c = cols[Math.floor(Math.random() * cols.length)], n = 46 + Math.floor(Math.random() * 20);
    for (let i = 0; i < n; i++) { const a = Math.PI * 2 * i / n + Math.random() * .2, v = 2.2 + Math.random() * 3.6;
      parts.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: Math.random() < .2 ? "#fff" : c}); }
  };
  const launch = () => rockets.push({x: W * (.15 + Math.random() * .7), y: H, vy: -(H * .011 + Math.random() * 4), ty: H * (.12 + Math.random() * .38)});
  for (let i = 0; i < 3; i++) burst(W * (.2 + .3 * i), H * (.22 + Math.random() * .2));
  let t0 = performance.now(), last = t0, nextL = t0 + 150;
  congratsEnd = t0 + 2900;
  cancelAnimationFrame(congratsRaf);
  const step = now => {
    const dt = Math.min((now - last) / 16.7, 3); last = now;
    if (now < congratsEnd - 900 && now > nextL) { launch(); nextL = now + 220 + Math.random() * 260; }
    g.clearRect(0, 0, W, H); g.globalCompositeOperation = "lighter";
    for (let i = rockets.length - 1; i >= 0; i--) { const r = rockets[i]; r.y += r.vy * dt;
      g.fillStyle = "#fff"; g.fillRect(r.x - 1.5, r.y, 3, 10);
      if (r.y <= r.ty) { burst(r.x, r.y); rockets.splice(i, 1); } }
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i];
      p.vx *= .985; p.vy = p.vy * .985 + .06 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= .014 * dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      g.globalAlpha = p.life; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, 2.4 * p.life + .6, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    if (now < congratsEnd || parts.length && now < congratsEnd + 600) congratsRaf = requestAnimationFrame(step);
    else { o.classList.remove("on"); g.clearRect(0, 0, W, H); }
  };
  congratsRaf = requestAnimationFrame(step);
  navigator.vibrate?.(40);
}
