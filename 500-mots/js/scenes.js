// « 500 mots » — chapitre 1 : « La situation initiale ».
// Une période de français à Montréal-Nord ; sous la rature, Delmas (Port-au-Prince), il y a trois ans.
// Moteur repris de Traversées (chapitre 4) : témoin à la première personne, objets à regarder (E), gestes (E).

window.Mots500 = (function () {
  const C = window.CONTENU_500;
  const A = window.Audio3D;

  // ---------- État ----------
  let R, scene, camera, P, K, horloge, onFin;
  let temps = 0, acceleration = 1;
  let groupe = null;           // décor du tableau courant
  let persos = [];             // personnages du tableau courant
  let objets = [];             // objets examinables du tableau courant
  let majTableau = null;       // mise à jour propre au tableau
  let limite = { x: 0, z: 0, r: 4 };
  let zone = null;               // rectangle où l'élève peut marcher (x0, x1, z0, z1)
  let solY = () => 0;
  let ilotCourant = "", debutIlot = 0;
  const attentes = [];
  const joueur = { x: 0, z: 0, yeux: 1.62, vx: 0, vz: 0, balance: 0, distPas: 0 };
  let voile, sousTitre, aide, fiche, carteLieu;
  let ficheOuverte = null, ficheFin = 0, sousTitreTimer = null;
  let graine = 7654321;
  function alea() { graine = (graine * 16807) % 2147483647; return (graine - 1) / 2147483646; }

  // ---------- Temps (s'arrête pendant la pause) ----------
  function attendre(s) { return new Promise((r) => attentes.push({ t: temps + s, r })); }
  function resoudreAttentes() {
    for (let i = attentes.length - 1; i >= 0; i--) if (attentes[i].t <= temps) attentes.splice(i, 1)[0].r();
  }
  const enPause = () => window.Pause && window.Pause.actif;

  // ---------- Fondus et cartes ----------
  function fondu(noir, duree) {
    voile.style.transition = "opacity " + duree + "s ease";
    voile.style.background = "#000";
    voile.style.opacity = noir ? "1" : "0";
    return attendre(duree);
  }
  async function carte(cle) {
    const l = C.lieux[cle];
    carteLieu.querySelector(".lieu").textContent = l.lieu;
    carteLieu.querySelector(".moment").textContent = l.moment;
    carteLieu.classList.add("visible");
    await attendre(3.6);
    carteLieu.classList.remove("visible");
  }

  // ---------- Répliques ----------
  function trouverPerso(qui) { return persos.find((p) => p.qui === qui); }
  async function dire(cle, apres) {
    const r = C.repliques[cle];
    const p = trouverPerso(r.qui);
    const pos = p ? { x: p.x, y: solY(p.x, p.z), z: p.z } : (r.telephone && C._posTelephone) || null;
    const duree = A.parler(r.qui, r.texte, r.ton, cle, pos, { telephone: r.telephone, langue: r.langue }) || 2.5;
    if (p) { p.parleJusqua = temps + duree; p.regardeJoueur = false; }
    const langue = window.LANGUE_SOUS_TITRES || "fr";
    const nom = (langue === "en" && C.nomsEn[r.qui]) || C.noms[r.qui] || "";
    sousTitre.querySelector(".st-nom").textContent = nom;
    // Seulement la traduction (ou la réplique telle quelle si elle est déjà dans la langue choisie).
    sousTitre.querySelector(".st-original").textContent = r[langue] || r.texte;
    sousTitre.querySelector(".st-trad").textContent = "";
    sousTitre.className = "visible" + (r.telephone ? " telephone" : "");
    clearTimeout(sousTitreTimer);
    sousTitreTimer = setTimeout(() => { sousTitre.className = ""; }, Math.max(3400, duree * 1000 + 1500));
    await attendre(duree + (apres === undefined ? 0.6 : apres));
  }

  // ---------- Construction ----------
  // Les personnages s'ajoutent au décor du tableau courant (retiré d'un coup ensuite).
  const env = {
    scene: { add: (o) => groupe.add(o) },
    hauteur: (x, z) => solY(x, z),
    alea, temps: () => temps, joueur: () => joueur, haute: true,
  };
  function boite(w, h, d, couleur, x, y, z, parent) {
    return P.maille(new THREE.BoxGeometry(w, h, d), couleur, parent || groupe, x, y, z);
  }
  function emissif(geo, couleur, force, parent, x, y, z) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: Rendu.lumineux(couleur, force) }));
    m.position.set(x || 0, y || 0, z || 0);
    (parent || groupe).add(m);
    return m;
  }
  function texte2D(lignes, opts) {
    opts = opts || {};
    const cv = document.createElement("canvas"); cv.width = opts.l || 512; cv.height = opts.h || 128;
    const c = cv.getContext("2d");
    c.fillStyle = opts.fond || "rgba(0,0,0,0)"; c.fillRect(0, 0, cv.width, cv.height);
    c.fillStyle = opts.couleur || "#222"; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = opts.police || "bold 64px Georgia, serif";
    [].concat(lignes).forEach((l, i, t) => c.fillText(l, cv.width / 2, cv.height / (t.length + 1) * (i + 1)));
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  function cielDegrade(haut, bas) {
    const cv = document.createElement("canvas"); cv.width = 2; cv.height = 256;
    const c = cv.getContext("2d"); const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, haut); g.addColorStop(1, bas); c.fillStyle = g; c.fillRect(0, 0, 2, 256);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function soleil(couleur, intensite, dir, rayon) {
    const l = new THREE.DirectionalLight(couleur, intensite);
    l.position.set(dir[0], dir[1], dir[2]);
    if (R.haute) {
      l.castShadow = true; l.shadow.mapSize.set(2048, 2048);
      const o = l.shadow.camera; o.left = o.bottom = -rayon; o.right = o.top = rayon; o.near = 1; o.far = 200;
      l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03;
    }
    groupe.add(l, l.target);
    return l;
  }
  function personnage(qui, x, z, cap, cible) {
    const p = P.creer(C.corps[qui] || C.corps.julio);
    p.qui = qui; p.x = x; p.z = z; p.cap = cap || 0; p.cible = cible || "debout";
    p.pose = Object.assign({}, P.POSES[p.cible]);
    persos.push(p);
    return p;
  }
  // Déplacement d'un personnage vers un point (renvoie une promesse).
  function allerVers(p, x, z, v) {
    return new Promise((r) => { p.but = { x, z, v: v || 1.1, r }; p.cible = "marche"; p.capVise = undefined; });
  }
  function deplacer(p, dt) {
    if (p.suivre) {
      // Marcher à côté de quelqu'un (Mateo à côté de sa mère).
      const l = p.suivre.leader;
      const recul = p.suivre.recul || 0; // derrière lui (pour passer une porte)
      p.x = l.x - Math.cos(l.cap) * p.suivre.cote - Math.sin(l.cap) * recul; p.z = l.z + Math.sin(l.cap) * p.suivre.cote - Math.cos(l.cap) * recul;
      p.cap = l.cap; p.vitesse = l.vitesse; p.cible = l.vitesse > 0.05 ? "marche" : "debout";
      return;
    }
    if (!p.but) { p.vitesse = 0; return; }
    const dx = p.but.x - p.x, dz = p.but.z - p.z, d = Math.hypot(dx, dz);
    if (d < 0.08) { const r = p.but.r; p.but = null; p.vitesse = 0; p.cible = p.cibleArrivee || "debout"; r(); return; }
    const v = Math.min(p.but.v, d * 2.5);
    p.x += dx / d * v * dt; p.z += dz / d * v * dt;
    let c = Math.atan2(dx, dz) - p.cap; while (c > Math.PI) c -= 2 * Math.PI; while (c < -Math.PI) c += 2 * Math.PI;
    p.cap += c * Math.min(1, dt * 6);
    p.vitesse = v;
  }
  function tourner(p, x, z) { p.capVise = Math.atan2(x - p.x, z - p.z); }
  function objet(id, mesh, x, y, z) {
    const def = C.objetsInteractifs.find((o) => o.id === id);
    const o = { id, def, x, y, z, mesh, vu: false };
    // Une très légère lueur pour qu'on le remarque.
    const l = new THREE.PointLight(0xfff0d0, 0.25, 1.2, 2); l.position.set(x, y + 0.35, z); groupe.add(l);
    o.lueur = l;
    objets.push(o);
    return o;
  }
  function viderTableau() {
    debutIlot = temps;
    if (groupe) {
      groupe.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) [].concat(o.material).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
      });
      scene.remove(groupe);
    }
    groupe = new THREE.Group(); scene.add(groupe);
    persos = []; objets = []; majTableau = null;
    zone = null; contrainte = null; passages.length = 0; retirerMylarJoueur(); objectif("");
    // Les matériaux partagés des personnages ont été libérés : on repart d'une fabrique neuve.
    P = Personnages(env);
  }
  function placerJoueur(x, z, lacet, tangage, r) {
    joueur.x = x; joueur.z = z; joueur.vx = joueur.vz = 0;
    K.etat.lacet = lacet; K.etat.tangage = tangage || 0;
    limite = { x, z, r: r || 4 };
  }

  // Rosa tient la main de Mateo.
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _m = new THREE.Vector3();
  function mainDansLaMain(rosa, mateo) {
    rosa.racine.updateMatrixWorld(true); mateo.racine.updateMatrixWorld(true);
    rosa.bras[0].epaule.getWorldPosition(_a); mateo.bras[1].epaule.getWorldPosition(_b);
    _m.lerpVectors(_a, _b, 0.48); _m.y = solY(_m.x, _m.z) + 0.84;
    P.pointerBras(rosa, 0, _m, 0.1); P.pointerBras(mateo, 1, _m, 0.05);
  }

  // ---------- Actions de l'élève ----------
  // Une interaction : quand on vise le point et qu'on appuie sur E, « agir » est appelé (une seule fois).
  function interaction(x, y, z, invite, agir) {
    const o = { id: "action", def: { nom: invite }, x, y, z, agir };
    objets.push(o);
    return o;
  }
  function retirerInteraction(o) { const i = objets.indexOf(o); if (i >= 0) objets.splice(i, 1); }
  let objectifEl = null;
  function objectif(texte) {
    if (!objectifEl) return;
    objectifEl.textContent = texte || "";
    objectifEl.classList.toggle("visible", !!texte);
  }
  // Attendre qu'une condition soit vraie (ou un délai maximal, pour que la classe n'attende jamais).
  function attendreQue(cond, max) {
    const t0 = temps;
    return new Promise((r) => { const tic = () => { if (cond() || temps - t0 > max) r(cond()); else attendre(0.15).then(tic); }; tic(); });
  }
  function zoneJoueur(x0, x1, z0, z1) { zone = { x0, x1, z0, z1 }; limite.r = 999; }
  const pres = (x, z, r) => Math.hypot(joueur.x - x, joueur.z - z) < r;

  // La couverture de l'élève : on la voit en bas du champ de vision, elle crépite quand on marche.
  const recit = { couverture: false, signe: null, donneeARosa: false };
  let mylarJoueur = null;
  function donnerMylarJoueur() {
    retirerMylarJoueur();
    const geo = froisser(new THREE.PlaneGeometry(1.1, 0.5, 16, 8), 0.04);
    mylarJoueur = new THREE.Mesh(geo, matMylar);
    mylarJoueur.position.set(0, -0.46, -0.42); mylarJoueur.rotation.set(-1.15, 0, 0);
    camera.add(mylarJoueur);
  }
  function retirerMylarJoueur() { if (mylarJoueur) { camera.remove(mylarJoueur); mylarJoueur = null; } }

  // Un choix : deux boutons à l'écran (souris ou doigt). Renvoie l'indice choisi.
  function choisir(question, options, max) {
    const el = document.getElementById("choix");
    el.querySelector(".question").textContent = question;
    const zoneB = el.querySelector(".options"); zoneB.innerHTML = "";
    fermerFiche(); K.montrerInvite("");
    if (document.exitPointerLock) document.exitPointerLock();
    return new Promise((r) => {
      let fini = false;
      const finir = (i) => {
        if (fini) return; fini = true;
        el.classList.remove("visible");
        const cv = R.renderer.domElement;
        if (cv.requestPointerLock && !document.body.classList.contains("tactile")) { try { cv.requestPointerLock(); } catch (e) {} }
        r(i);
      };
      options.forEach((t, i) => {
        const b = document.createElement("button"); b.textContent = t;
        b.addEventListener("click", () => finir(i)); zoneB.appendChild(b);
      });
      el.classList.add("visible");
      if (max) attendre(max).then(() => finir(-1));
    });
  }
  function flash(force) {
    voile.style.transition = "none"; voile.style.background = "#fff"; voile.style.opacity = String(force || 0.85);
    requestAnimationFrame(() => requestAnimationFrame(() => { voile.style.transition = "opacity 0.9s ease"; voile.style.opacity = "0"; }));
  }

  const regarder = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
  // ---------- Petits outils ----------
  let contrainte = null;            // règle de déplacement en plus de la zone (murs d'une maison…)
  const passages = [];
  function majPassages() {}
  function materiau(couleur, opts) {
    opts = opts || {};
    return R.haute
      ? new THREE.MeshStandardMaterial(Object.assign({ color: couleur, roughness: 0.85, metalness: 0 }, opts))
      : new THREE.MeshLambertMaterial(Object.assign({ color: couleur }, opts.map ? { map: opts.map } : {}, opts.side !== undefined ? { side: opts.side } : {}, opts.transparent ? { transparent: true, opacity: opts.opacity } : {}));
  }
  function plan(w, h, mat, x, y, z, rx, ry) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0, "YXZ");
    if (R.haute) m.receiveShadow = true;
    groupe.add(m); return m;
  }
  function toile(l, h, dessin, repet) {
    const cv = document.createElement("canvas"); cv.width = l; cv.height = h;
    dessin(cv.getContext("2d"), l, h);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    if (repet) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repet[0], repet[1]); }
    t.userData = { cv };
    return t;
  }
  const bruit = (c, l, h, n, coul, taille) => { for (let i = 0; i < n; i++) { c.fillStyle = coul(); c.fillRect(Math.random() * l, Math.random() * h, taille || 2, taille || 2); } };
  const ECRITURE = '"Segoe Print", "Bradley Hand", "Comic Sans MS", "Chalkboard SE", cursive';

  // =====================================================================
  //  La copie de Kervens : une feuille lignée sur le pupitre, écrite à la main
  // =====================================================================
  const copie = { mots: [], ecrit: 0, total: 0, clignote: null, rature: 0, remplace: "", texture: null, mesh: null };
  function preparerCopie() {
    const cv = document.createElement("canvas"); cv.width = 900; cv.height = 1164;
    copie.cv = cv; copie.c = cv.getContext("2d");
    copie.texture = new THREE.CanvasTexture(cv); copie.texture.colorSpace = THREE.SRGBColorSpace; copie.texture.anisotropy = 8;
    // Ce qui sera écrit, mot par mot : l'en-tête, le titre, la phrase
    const k = C.copie;
    copie.mots = [];
    k.entete.forEach((l, i) => copie.mots.push({ t: l, zone: "entete", ligne: i }));
    copie.mots.push({ t: k.titre, zone: "titre" });
    k.phrase1.forEach((t, i) => copie.mots.push({ t, zone: "texte", cible: i === 1 }));
    copie.total = copie.mots.reduce((a, m) => a + m.t.length, 0);
    copie.ecrit = 0; copie.rature = 0; copie.remplace = ""; copie.clignote = null;
    dessinerCopie();
  }
  function dessinerCopie() {
    const c = copie.c, L = 900, H = 1164;
    c.fillStyle = "#f7f4ea"; c.fillRect(0, 0, L, H);
    // Lignes bleues, marge rouge
    c.strokeStyle = "rgba(90,130,200,0.45)"; c.lineWidth = 2;
    for (let y = 190; y < H - 30; y += 62) { c.beginPath(); c.moveTo(0, y); c.lineTo(L, y); c.stroke(); }
    c.strokeStyle = "rgba(220,80,90,0.6)"; c.beginPath(); c.moveTo(118, 0); c.lineTo(118, H); c.stroke();
    // Trous de reliure
    c.fillStyle = "#d8d4c8"; [160, 580, 1000].forEach((y) => { c.beginPath(); c.arc(48, y, 16, 0, 7); c.fill(); });
    // L'écriture, jusqu'au caractère « ecrit »
    let reste = copie.ecrit;
    c.fillStyle = "#1c2f7a"; c.textBaseline = "alphabetic";
    let x = 140, y = 0, ligne = 0;
    const lignes = [190 + 62 * 3, 190 + 62 * 5];
    copie.boite = null;
    for (const m of copie.mots) {
      if (reste <= 0) break;
      const t = m.t.slice(0, Math.max(0, reste)); reste -= m.t.length;
      if (m.zone === "entete") { c.font = "34px " + ECRITURE; c.fillText(t, 520, 62 + m.ligne * 42); continue; }
      if (m.zone === "titre") { c.font = "48px " + ECRITURE; const w = c.measureText(m.t).width; c.fillText(t, Math.max(130, (L - w) / 2 + 40), 190 + 62 * 2 - 10); continue; }
      // Le texte, avec retour à la ligne mot à mot
      c.font = "50px " + ECRITURE;
      if (!y) { y = lignes[0] - 8; x = 150; }
      const morceaux = t.split(/(\s+)/);
      for (const mo of morceaux) {
        const w = c.measureText(mo).width;
        if (x + w > L - 40 && mo.trim()) { ligne++; x = 140; y += 62; }
        if (m.cible && mo.trim()) {
          // Le mot qui ne tient pas : il clignote doucement, puis il est raturé
          const a = copie.clignote ? 0.55 + 0.45 * Math.abs(Math.sin(temps * 3)) : 1;
          c.fillStyle = `rgba(28,47,122,${a})`; c.fillText(mo, x, y); c.fillStyle = "#1c2f7a";
          copie.boite = { x, y: y - 42, w, h: 52 };
        } else c.fillText(mo, x, y);
        x += w;
      }
    }
    // La rature : un gribouillis serré, de gauche à droite
    if (copie.rature > 0 && copie.boite) {
      const b = copie.boite; c.strokeStyle = "#16245e"; c.lineWidth = 3.2; c.lineJoin = "round";
      c.beginPath();
      const n = 26, fin = Math.floor(n * Math.min(1, copie.rature));
      for (let i = 0; i <= fin; i++) {
        const px = b.x - 4 + (b.w + 8) * (i / n), py = b.y + 6 + (i % 2 ? b.h - 8 : 0) + Math.sin(i * 7.3) * 4;
        i ? c.lineTo(px, py) : c.moveTo(px, py);
      }
      c.stroke();
      if (copie.rature >= 1) { c.lineWidth = 2.6; c.beginPath(); c.moveTo(b.x - 6, b.y + b.h / 2); c.lineTo(b.x + b.w + 6, b.y + b.h / 2 - 3); c.stroke(); }
    }
    if (copie.remplace && copie.boite) { c.font = "44px " + ECRITURE; c.fillStyle = "#1c2f7a"; c.fillText(copie.remplace, copie.boite.x + 6, copie.boite.y - 6); }
    copie.texture.needsUpdate = true;
  }
  // Écrire le texte, caractère par caractère, avec le bruit du stylo
  function ecrireCopie(jusqua, vitesse) {
    return new Promise((r) => {
      const pas = () => {
        if (copie.ecrit >= jusqua) { dessinerCopie(); return r(); }
        if (!enPause()) { copie.ecrit++; if (copie.ecrit % 2) A.trait(0.8); dessinerCopie(); }
        attendre(1 / (vitesse || 14)).then(pas);
      };
      pas();
    });
  }
  const longueurJusquA = (n) => copie.mots.slice(0, n).reduce((a, m) => a + m.t.length, 0);
  function raturer(duree) {
    const t0 = temps;
    return new Promise((r) => {
      const pas = () => { copie.rature = Math.min(1, (temps - t0) / duree); if (Math.random() < 0.6) A.trait(1.2); dessinerCopie(); if (copie.rature < 1) attendre(0.04).then(pas); else r(); };
      pas();
    });
  }

  // =====================================================================
  //  La classe : Montréal-Nord, novembre 2026
  // =====================================================================
  const PUPITRE = { x: 3.6, z: 0.5 };           // celui de Kervens, près des fenêtres
  const OEIL = { x: 3.6, z: 0.95, y: 1.2 };
  let tableau = null;                            // le tableau blanc (texte écrit par M. Gagnon)
  function salleDeClasse() {
    scene.background = new THREE.Color(0xdfe4e8); scene.fog = null;
    R.renderer.toneMappingExposure = 1.15;
    groupe.add(new THREE.HemisphereLight(0xeef2f8, 0x8a8478, 1.15));
    const jour = new THREE.DirectionalLight(0xdfe8f4, 0.9); jour.position.set(12, 8, 2);
    if (R.haute) { jour.castShadow = true; jour.shadow.mapSize.set(2048, 2048); const o = jour.shadow.camera; o.left = o.bottom = -8; o.right = o.top = 8; o.near = 1; o.far = 30; jour.shadow.bias = -0.0005; jour.shadow.normalBias = 0.02; }
    groupe.add(jour, jour.target);
    const H = 3.0;
    // Sol en tuiles, plafond en carreaux acoustiques
    const sol = toile(256, 256, (c) => { c.fillStyle = "#cfc8b6"; c.fillRect(0, 0, 256, 256); bruit(c, 256, 256, 3000, () => `rgba(${150 + Math.random() * 60},${140 + Math.random() * 50},${120 + Math.random() * 40},0.5)`, 2); c.strokeStyle = "rgba(120,112,96,0.5)"; c.lineWidth = 2; c.strokeRect(0, 0, 256, 256); }, [10, 11]);
    plan(10, 11, materiau(0xffffff, { map: sol, roughness: 0.55 }), 0, 0, -0.5, -Math.PI / 2);
    const pla = toile(128, 128, (c) => { c.fillStyle = "#e8e8e2"; c.fillRect(0, 0, 128, 128); bruit(c, 128, 128, 900, () => "rgba(150,150,140,0.35)", 1); c.strokeStyle = "#b8b8b0"; c.lineWidth = 3; c.strokeRect(0, 0, 128, 128); }, [10, 11]);
    plan(10, 11, materiau(0xffffff, { map: pla }), 0, H, -0.5, Math.PI / 2);
    const peinture = toile(256, 256, (c) => { c.fillStyle = "#dde3d2"; c.fillRect(0, 0, 256, 256); bruit(c, 256, 256, 1500, () => "rgba(170,180,160,0.25)", 3); }, [4, 1.2]);
    const mur = (l, x, z, ry) => { plan(l, H, materiau(0xffffff, { map: peinture }), x, H / 2, z, 0, ry); plan(l, 0.12, materiau(0x6a6458), x + Math.sin(ry) * 0.01, 0.06, z + Math.cos(ry) * 0.01, 0, ry); };
    mur(10, 0, -6, 0); mur(10, 0, 5, Math.PI); mur(11, -5, -0.5, Math.PI / 2);
    // Le mur des fenêtres (x = 5) : allège, linteau, trumeaux, et trois grandes fenêtres
    const mf = materiau(0xffffff, { map: peinture });
    plan(11, 0.9, mf, 5, 0.45, -0.5, 0, -Math.PI / 2); plan(11, 0.6, mf, 5, 2.7, -0.5, 0, -Math.PI / 2);
    [-5.6, -1.9, 1.8, 4.9].forEach((z) => plan(0.7, 1.5, mf, 5, 1.65, z, 0, -Math.PI / 2));
    [-3.75, -0.05, 3.35].forEach((z) => {
      boite(0.08, 1.5, 0.06, 0xb8bcbc, 4.98, 1.65, z); boite(0.08, 0.06, 3.0, 0xb8bcbc, 4.98, 1.65, z);
      const v = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.5), new THREE.MeshStandardMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0.12, roughness: 0.05 }));
      v.position.set(5.0, 1.65, z); v.rotation.y = -Math.PI / 2; groupe.add(v);
      boite(0.3, 0.05, 3.0, 0xcfcfc8, 4.85, 0.9, z); // rebord
    });
    boite(0.25, 0.5, 9.5, 0xd8d8d0, 4.85, 0.55, -0.5); // calorifère sous les fenêtres
    // Dehors : la cour enneigée, la clôture, les triplex, la neige qui tombe
    const dehors = new THREE.Group(); groupe.add(dehors);
    const neigeSol = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshBasicMaterial({ color: 0xf2f4f6 })); neigeSol.rotation.x = -Math.PI / 2; neigeSol.position.set(45, -0.6, 0); dehors.add(neigeSol);
    const ciel = new THREE.Mesh(new THREE.PlaneGeometry(120, 40), new THREE.MeshBasicMaterial({ map: cielDegrade("#c8ced6", "#e8ecef") })); ciel.position.set(70, 12, 0); ciel.rotation.y = -Math.PI / 2; dehors.add(ciel);
    for (let k = 0; k < 9; k++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(8, 9 + (k % 3), 7), new THREE.MeshLambertMaterial({ color: [0x8a5a44, 0x9a6a50, 0x7a4a3a][k % 3] }));
      b.position.set(34, 4, -28 + k * 7); dehors.add(b);
      for (let e = 0; e < 3; e++) for (let f = 0; f < 3; f++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), new THREE.MeshBasicMaterial({ color: 0x3a4048 })); w.position.set(29.99, 1.6 + e * 3, -30.2 + k * 7 + f * 2.2); w.rotation.y = -Math.PI / 2; dehors.add(w); }
      // Les escaliers extérieurs en fer, typiques de Montréal
      const esc = new THREE.Mesh(new THREE.BoxGeometry(0.1, 6, 0.1), new THREE.MeshLambertMaterial({ color: 0x1a1a1a })); esc.position.set(29.6, 3, -26 + k * 7); esc.rotation.z = 0.5; dehors.add(esc);
    }
    for (let k = 0; k < 40; k++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 4), new THREE.MeshLambertMaterial({ color: 0x5a5a5a })); p.position.set(16, 0.3, -30 + k * 1.5); dehors.add(p); }
    for (let k = 0; k < 7; k++) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 7, 6), new THREE.MeshLambertMaterial({ color: 0x3a342e })); a.position.set(10 + (k % 2) * 5, 2.8, -20 + k * 6); dehors.add(a); }
    const nb = 900, pn = new Float32Array(nb * 3);
    for (let i = 0; i < nb; i++) pn.set([5.4 + Math.random() * 25, Math.random() * 10 - 1, -14 + Math.random() * 28], i * 3);
    const gn = new THREE.BufferGeometry(); gn.setAttribute("position", new THREE.BufferAttribute(pn, 3));
    const flocons = new THREE.Points(gn, new THREE.PointsMaterial({ color: 0xffffff, size: 0.06, transparent: true, opacity: 0.9 }));
    dehors.add(flocons);
    // Néons
    [[-2.5, -3], [2.5, -3], [-2.5, 1.5], [2.5, 1.5]].forEach(([x, z]) => { boite(0.6, 0.05, 1.2, 0xc8c8c0, x, H - 0.03, z); emissif(new THREE.BoxGeometry(0.5, 0.02, 1.1), 0xf4f6ff, 1.8, groupe, x, H - 0.06, z); const l = new THREE.PointLight(0xf0f4ff, R.haute ? 3.2 : 2.5, 8, 1.4); l.position.set(x, H - 0.3, z); groupe.add(l); });
    // Le tableau blanc, et ce que M. Gagnon y écrit
    boite(4.2, 1.3, 0.04, 0xf4f4f0, 0, 1.6, -5.97);
    boite(4.3, 0.05, 0.1, 0x9a9a98, 0, 0.93, -5.92);
    tableau = toile(1024, 320, () => {});
    const tb = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 1.28), new THREE.MeshBasicMaterial({ map: tableau, transparent: true })); tb.position.set(0, 1.6, -5.94); groupe.add(tb);
    ecrireTableau(0);
    // L'horloge : 10 h 15
    const hor = toile(128, 128, (c) => { c.fillStyle = "#fff"; c.beginPath(); c.arc(64, 64, 60, 0, 7); c.fill(); c.strokeStyle = "#222"; c.lineWidth = 5; c.stroke();
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.lineWidth = 3; c.beginPath(); c.moveTo(64 + Math.sin(a) * 48, 64 - Math.cos(a) * 48); c.lineTo(64 + Math.sin(a) * 56, 64 - Math.cos(a) * 56); c.stroke(); }
      const aig = (a, l, e) => { c.lineWidth = e; c.beginPath(); c.moveTo(64, 64); c.lineTo(64 + Math.sin(a) * l, 64 - Math.cos(a) * l); c.stroke(); };
      aig((10.25 / 12) * Math.PI * 2, 30, 6); aig((15 / 60) * Math.PI * 2, 46, 4); });
    const horloge3d = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), new THREE.MeshBasicMaterial({ map: hor })); horloge3d.position.set(3.0, 2.55, -5.96); groupe.add(horloge3d);
    // Affiches : le plan du texte narratif, les accords
    const aff = (lignes, x, y, z, ry, fond, coul, l, h) => { const t = toile(512, Math.round(512 * h / l), (c, W, Hh) => { c.fillStyle = fond; c.fillRect(0, 0, W, Hh); c.fillStyle = coul; c.textAlign = "center"; lignes.forEach((s, i) => { c.font = (i ? "bold 30px" : "bold 40px") + " system-ui, sans-serif"; c.fillText(s, W / 2, 60 + i * (Hh - 80) / lignes.length); }); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, y, z); m.rotation.y = ry; groupe.add(m); return m; };
    aff(["LE TEXTE NARRATIF", "1. Situation initiale", "2. Élément déclencheur", "3. Péripéties", "4. Dénouement", "5. Situation finale"], -4.97, 1.7, -2.6, Math.PI / 2, "#f6e9b8", "#3a2a10", 1.1, 1.3);
    aff(["LES ACCORDS", "Le participe passé", "employé avec ÊTRE", "s'accorde avec le sujet"], -4.97, 1.7, 0.6, Math.PI / 2, "#cfe6f2", "#123a5a", 1.0, 0.9);
    aff(["5e SECONDAIRE · FRANÇAIS"], -2.8, 2.55, -5.96, 0, "#2a4a7a", "#ffffff", 1.4, 0.3);
    // Le bureau du prof
    boite(1.5, 0.75, 0.7, 0x8a6a4a, -1.8, 0.375, -4.6); boite(0.36, 0.02, 0.26, 0x2a2c30, -1.9, 0.77, -4.6); boite(0.36, 0.24, 0.02, 0x2a2c30, -1.9, 0.89, -4.72);
    // Les pupitres et les élèves
    const lignes = [-3.0, -1.6, -0.2, 1.2, 2.6], colonnes = [-3.6, -1.8, 0, 1.8, 3.6];
    const PEAUX = [0x3b2618, 0x6b4a36, 0xe0c0a8, 0x9c7254, 0x4a3020, 0xc49a7a, 0x8a6448];
    const HAUTS = [0x2a3a5a, 0x7a2a3a, 0x3a5a3a, 0x5a5a5a, 0xc8a040, 0x1a1a1a, 0x6a4a8a, 0xd8d8d0, 0x2a6a8a];
    const eleves = [];
    lignes.forEach((zr, r) => colonnes.forEach((xc, k) => {
      const z = zr + (r === 2 ? 0.7 : 0); // la rangée de Kervens
      pupitre(xc, z);
      if (xc === PUPITRE.x && Math.abs(z - PUPITRE.z) < 0.01) return; // la place de Kervens
      if ((r * 5 + k) % 7 === 3) return; // quelques places vides
      const sam = xc === 1.8 && Math.abs(z - PUPITRE.z) < 0.01;
      if (sam) { const s = personnage("sam", xc, z + 0.42, Math.PI, "dessine"); s.yExtra = 0; eleves.push(s); return; }
      const f = alea() < 0.5;
      C.corps._el = { taille: 1.55 + alea() * 0.25, haut: HAUTS[Math.floor(alea() * HAUTS.length)], bas: 0x2c3140, peau: PEAUX[Math.floor(alea() * PEAUX.length)], cheveux: f ? (alea() < 0.5 ? "longs" : "attaches") : undefined, couleurCheveux: 0x1a120c, coiffe: !f && alea() < 0.2 ? "casquette" : undefined };
      const e = personnage("_el", xc, z + 0.42, Math.PI, alea() < 0.7 ? "dessine" : "chaise"); e.qui = "eleve"; eleves.push(e);
    }));
    // Sur le pupitre de Kervens : la copie, un stylo, un étui ; son sac par terre
    preparerCopie();
    copie.mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.216, 0.279), new THREE.MeshStandardMaterial({ map: copie.texture, roughness: 0.9 }));
    copie.mesh.rotation.set(-Math.PI / 2, 0, 0.06); copie.mesh.position.set(PUPITRE.x - 0.01, 0.757, PUPITRE.z + 0.1); groupe.add(copie.mesh);
    P.maille(new THREE.CylinderGeometry(0.005, 0.005, 0.14, 8), 0x1c2f7a, groupe, PUPITRE.x + 0.13, 0.762, PUPITRE.z + 0.06).rotation.set(Math.PI / 2, 0, 0.5);
    boite(0.18, 0.035, 0.06, 0x3a3a46, PUPITRE.x - 0.24, 0.773, PUPITRE.z - 0.12).rotation.y = 0.3;
    boite(0.3, 0.38, 0.16, 0x1a3a2a, PUPITRE.x + 0.4, 0.19, PUPITRE.z + 0.5);
    objet("affiche_plan", null, -4.9, 1.7, -2.6);
    objet("fenetre", null, 4.9, 1.6, 0.6);
    return { flocons, eleves };
  }
  function pupitre(x, z) {
    boite(0.66, 0.03, 0.48, 0xc8b89a, x, 0.74, z);
    [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]].forEach(([dx, dz]) => P.maille(new THREE.CylinderGeometry(0.012, 0.012, 0.74, 6), 0x6a6a6a, groupe, x + dx, 0.37, z + dz));
    boite(0.6, 0.12, 0.4, 0x8a8a88, x, 0.66, z - 0.02); // casier sous le plateau
    // La chaise
    boite(0.42, 0.03, 0.4, 0x2a4a7a, x, 0.45, z + 0.42); boite(0.42, 0.32, 0.03, 0x2a4a7a, x, 0.72, z + 0.62);
    [[-0.18, 0.25], [0.18, 0.25], [-0.18, 0.6], [0.18, 0.6]].forEach(([dx, dz]) => P.maille(new THREE.CylinderGeometry(0.01, 0.01, 0.45, 5), 0x6a6a6a, groupe, x + dx, 0.225, z + dz));
  }
  // Le texte du tableau, écrit au fil de la leçon (0 → 1)
  const TEXTE_TABLEAU = ["Production écrite · 15 %", "Le voyage qui m'a le plus marqué", "500 mots · les 5 sens · le dépaysement", "un point culminant · vos émotions !"];
  function ecrireTableau(u) {
    const c = tableau.userData.cv.getContext("2d"); c.clearRect(0, 0, 1024, 320);
    const total = TEXTE_TABLEAU.join("").length; let reste = Math.floor(total * u);
    TEXTE_TABLEAU.forEach((l, i) => {
      if (reste <= 0) return;
      const t = l.slice(0, reste); reste -= l.length;
      c.font = (i === 1 ? "bold 58px " : "40px ") + '"Comic Sans MS", "Chalkboard SE", system-ui, sans-serif';
      c.fillStyle = i === 1 ? "#1a3a8a" : i === 0 ? "#a02020" : "#1a1a1a";
      c.fillText(t, 50, 70 + i * 72);
    });
    tableau.needsUpdate = true;
  }
  // Se pencher sur sa copie (la caméra descend et avance), ou se redresser
  function pencher(oui, duree) {
    const a = { y: joueur.yeux, z: joueur.z, t: K.etat.tangage }, b = oui ? { y: 1.08, z: OEIL.z - 0.08, t: -1.02 } : { y: OEIL.y, z: OEIL.z, t: -0.15 };
    const t0 = temps; duree = duree || 1.2;
    return new Promise((r) => {
      const pas = () => {
        let u = Math.min(1, (temps - t0) / duree); u = u * u * (3 - 2 * u);
        joueur.yeux = a.y + (b.y - a.y) * u; joueur.z = a.z + (b.z - a.z) * u; zone.z0 = zone.z1 = joueur.z;
        K.etat.tangage = a.t + (b.t - a.t) * u;
        if (u < 1) attendre(0.02).then(pas); else r();
      };
      pas();
    });
  }
  // Passage de la classe au souvenir : le grattement enfle, la page blanche recouvre tout
  async function versLaPage(sonGratte) {
    voile.style.transition = "opacity 1.6s ease";
    voile.style.background = "repeating-linear-gradient(#f7f4ea 0 44px, rgba(90,130,200,0.45) 44px 46px)";
    voile.style.opacity = "1";
    if (sonGratte) sonGratte.regler(1, 1.5);
    await attendre(1.8);
  }
  async function depuisLaPage(duree) {
    voile.style.transition = "opacity " + (duree || 2.2) + "s ease"; voile.style.opacity = "0";
    await attendre(duree || 2.2);
  }

  // =====================================================================
  //  Scène 1 : la classe, la consigne, la première phrase
  // =====================================================================
  let ambianceClasse = null;
  async function sceneClasse() {
    viderTableau(); ilotCourant = "classe";
    solY = () => 0;
    const cl = salleDeClasse();
    const gagnon = personnage("gagnon", -0.6, -5.3, 0, "travaille"); gagnon.cap = Math.PI; gagnon.capVise = Math.PI;
    const sam = cl.eleves.find((e) => e.qui === "sam");
    placerJoueur(OEIL.x, OEIL.z, 0.12, -0.12, 1); joueur.yeux = OEIL.y;
    zoneJoueur(OEIL.x, OEIL.x, OEIL.z, OEIL.z);
    A.reinitialiser();
    ambianceClasse = A.classe();
    let ecritureTableau = -1;
    majTableau = (dt) => {
      const a = cl.flocons.geometry.attributes.position.array;
      for (let i = 0; i < a.length; i += 3) { a[i + 1] -= dt * 0.6; a[i + 2] += Math.sin(temps + i) * dt * 0.05; if (a[i + 1] < -1) a[i + 1] = 9; }
      cl.flocons.geometry.attributes.position.needsUpdate = true;
      if (ecritureTableau >= 0 && ecritureTableau < 1) { ecritureTableau = Math.min(1, ecritureTableau + dt / 9); ecrireTableau(ecritureTableau); if (Math.random() < 0.3) A.trait(0.4); }
      if (gagnon.cible === "travaille") { _m.set(gagnon.x + 0.25, 1.75, -5.9); P.pointerBras(gagnon, 1, _m, 0.4); }
      if (copie.clignote) dessinerCopie();
    };
    await fondu(false, 2.5);
    await carte("classe");
    await attendre(1);
    gagnon.cible = "debout"; tourner(gagnon, 0, 0); gagnon.regardeJoueur = false;
    await dire("gagnon1", 0.5);
    ambianceClasse.murmure(0.09, 1); // on sort les feuilles
    await attendre(1.5);
    ambianceClasse.murmure(0.03, 2);
    gagnon.cible = "travaille"; tourner(gagnon, gagnon.x, -7);
    ecritureTableau = 0;
    await dire("gagnon2", 1.2);
    gagnon.cible = "debout"; tourner(gagnon, 0, 0);
    // Sam se penche
    sam.cible = "chaise"; tourner(sam, OEIL.x, OEIL.z); sam.regardeJoueur = true;
    await dire("sam1", 2.5);
    sam.cible = "dessine"; sam.capVise = Math.PI; sam.regardeJoueur = false;
    // Kervens ne répond pas. M. Gagnon descend l'allée.
    allerVers(gagnon, 2.7, -3.6, 0.6).then(() => allerVers(gagnon, 2.7, -1.2, 0.5));
    await attendre(1.5);
    await dire("gagnon3", 1.0);
    objectif("Regardez votre feuille.");
    await attendreQue(() => K.etat.tangage < -0.6, 8);
    objectif("");
    await pencher(true, 1.4);
    // Il écrit : l'en-tête, le titre, la phrase
    await ecrireCopie(longueurJusquA(4), 22);
    await attendre(0.8);
    await ecrireCopie(copie.total, 13);
    copie.clignote = true;
    await attendre(1.2);
    // Le mot qui ne tient pas
    const gratte = A.grattement(); gratte.regler(0.05, 0.5);
    objectif("Un mot ne tient pas. Raturez-le (E).");
    let fait = false;
    const ip = copie.mesh.position;
    interaction(ip.x, ip.y + 0.02, ip.z, "Raturer « " + C.copie.phrase1[1] + " »", () => { fait = true; });
    await attendreQue(() => fait, 40);
    objectif(""); copie.clignote = false;
    gratte.regler(0.35, 0.6);
    ambianceClasse.arreter(3);
    await raturer(2.2);
    await versLaPage(gratte);
    gratte.arreter(1.2);
  }

  // =====================================================================
  //  Scène 2 : Delmas, Port-au-Prince — le jour, le soir, la nuit des outils
  // =====================================================================
  function texturePeinture(fond, taches) {
    return toile(256, 256, (c) => {
      c.fillStyle = fond; c.fillRect(0, 0, 256, 256);
      bruit(c, 256, 256, 1800, () => `rgba(255,255,255,${Math.random() * 0.12})`, 3);
      for (let i = 0; i < (taches || 10); i++) { c.fillStyle = `rgba(60,50,40,${0.05 + Math.random() * 0.12})`; c.beginPath(); c.ellipse(Math.random() * 256, 180 + Math.random() * 80, 20 + Math.random() * 40, 8 + Math.random() * 20, 0, 0, 7); c.fill(); }
      c.strokeStyle = "rgba(60,50,40,0.35)"; c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { c.beginPath(); let x = Math.random() * 256, y = Math.random() * 120; c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - 0.5) * 30; y += 12 + Math.random() * 10; c.lineTo(x, y); } c.stroke(); }
    }, [2, 1]);
  }
  function tole(l, p, x, y, z, couleur) {
    const g = new THREE.PlaneGeometry(l, p, 40, 2); g.rotateX(-Math.PI / 2);
    const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, Math.sin(pa.getX(i) * 18) * 0.025);
    g.computeVertexNormals();
    const t = toile(128, 128, (c) => { c.fillStyle = "#8a8a84"; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(${140 + Math.random() * 60},${70 + Math.random() * 30},30,${0.2 + Math.random() * 0.4})`; c.beginPath(); c.ellipse(Math.random() * 128, Math.random() * 128, 3 + Math.random() * 14, 2 + Math.random() * 8, 0, 0, 7); c.fill(); } });
    const m = new THREE.Mesh(g, materiau(couleur || 0xffffff, { map: t, metalness: 0.3, roughness: 0.6, side: THREE.DoubleSide }));
    m.position.set(x, y, z); if (R.haute) { m.castShadow = true; m.receiveShadow = true; } groupe.add(m); return m;
  }
  function delmas() {
    const lum = {};
    lum.ciel = new THREE.HemisphereLight(0xcfe0f0, 0x8a6a4a, 1.0); groupe.add(lum.ciel);
    lum.soleil = soleil(0xfff0d8, 2.4, [10, 18, 6], 12);
    scene.background = cielDegrade("#6fa6d8", "#efe2c4");
    scene.fog = new THREE.Fog(0xe8dcc4, 30, 120);
    R.renderer.toneMappingExposure = 1.15;
    // Sol : terre battue, une dalle de béton devant la maison
    const terre = toile(256, 256, (c) => { c.fillStyle = "#a88a64"; c.fillRect(0, 0, 256, 256); bruit(c, 256, 256, 4000, () => { const v = 120 + Math.random() * 50; return `rgba(${v},${v * 0.8},${v * 0.58},0.35)`; }, 2); bruit(c, 256, 256, 300, () => "rgba(70,55,40,0.3)", 3); }, [8, 8]);
    plan(60, 60, materiau(0xffffff, { map: terre, roughness: 1 }), 0, 0, 0, -Math.PI / 2);
    boite(7.4, 0.06, 2.4, 0xb8b4aa, -2.5, 0.03, -0.9);
    // Les murs de la cour, peints, fissurés ; le portail vert
    const bleu = materiau(0xffffff, { map: texturePeinture("#7fa8c4") }), saumon = materiau(0xffffff, { map: texturePeinture("#d89a7a") });
    const murC = (l, x, z, ry, m) => { const w = new THREE.Mesh(new THREE.BoxGeometry(l, 2.4, 0.2), m); w.position.set(x, 1.2, z); w.rotation.y = ry; if (R.haute) { w.castShadow = w.receiveShadow = true; } groupe.add(w); };
    murC(14, -7, 0, Math.PI / 2, bleu); murC(14, 7, 0, Math.PI / 2, saumon);
    murC(4.2, -4.9, 6.6, 0, bleu); murC(6.4, 3.8, 6.6, 0, saumon);
    const portail = new THREE.Group(); portail.position.set(-1.6, 0, 6.6); groupe.add(portail);
    boite(2.8, 2.2, 0.06, 0x2f6a3a, 0, 1.15, 0, portail);
    for (let k = 0; k < 9; k++) boite(0.04, 2.2, 0.08, 0x245a30, -1.3 + k * 0.32, 1.15, 0.04, portail);
    // Tessons et fil de fer au sommet des murs
    for (let k = 0; k < 40; k++) P.maille(new THREE.ConeGeometry(0.04, 0.12, 4), 0x4a8a5a, groupe, -6.9, 2.45, -6.5 + k * 0.33);
    // La maison : béton peint, galerie, grilles aux fenêtres, fers à béton sur le toit, réservoir d'eau
    const creme = materiau(0xffffff, { map: texturePeinture("#e8dcc0", 6) });
    const maison = new THREE.Mesh(new THREE.BoxGeometry(7.6, 3.0, 4.4), creme); maison.position.set(-2.7, 1.5, -4.4); if (R.haute) { maison.castShadow = maison.receiveShadow = true; } groupe.add(maison);
    boite(8.2, 0.18, 2.0, 0xc8c0b0, -2.7, 2.9, -1.3); [-6.3, -2.7, 0.9].forEach((x) => boite(0.2, 2.8, 0.2, 0xd8d0c0, x, 1.4, -0.45));
    boite(1.0, 2.1, 0.06, 0x6a3a2a, -2.7, 1.05, -2.17);
    const fenetres = [];
    [-5.3, -0.4].forEach((x) => { const f = emissif(new THREE.PlaneGeometry(1.2, 1.0), 0x1a1a1a, 0.2, groupe, x, 1.6, -2.18); fenetres.push(f); for (let k = 0; k < 6; k++) boite(0.025, 1.0, 0.03, 0x1a1a1a, x - 0.5 + k * 0.2, 1.6, -2.15); });
    for (let k = 0; k < 8; k++) P.maille(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 4), 0x6a3a2a, groupe, -6 + k * 0.9, 3.45, -6.4 + (k % 2) * 3.6);
    P.maille(new THREE.CylinderGeometry(0.5, 0.5, 1.1, 14), 0x1a1a1a, groupe, -5.2, 3.55, -5.6);
    // Le garage de Jean-Marc : un toit de tôle sur quatre poteaux, l'établi, le panneau d'outils, la moto
    tole(4.6, 4.4, 4.4, 2.6, -3.4); [[2.2, -1.3], [6.6, -1.3], [2.2, -5.5], [6.6, -5.5]].forEach(([x, z]) => P.maille(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), 0x3a3a3a, groupe, x, 1.3, z));
    boite(1.5, 0.9, 0.7, 0x6a4a2a, 3.6, 0.45, -5.3); boite(1.6, 0.06, 0.8, 0x4a3420, 3.6, 0.92, -5.3);
    // Le panneau : contreplaqué, contours au feutre, outils
    const pan = toile(512, 256, (c) => { c.fillStyle = "#c8a878"; c.fillRect(0, 0, 512, 256); bruit(c, 512, 256, 800, () => "rgba(120,90,50,0.3)", 2); c.strokeStyle = "#1a1a1a"; c.lineWidth = 4;
      [[60, 40, 30, 160], [130, 40, 40, 150], [210, 50, 24, 140], [270, 40, 50, 120], [350, 40, 30, 170], [420, 60, 22, 120], [470, 40, 24, 90]].forEach(([x, y, w, h]) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, 10) : c.rect(x, y, w, h); c.stroke(); }); });
    const panneau = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.0), new THREE.MeshStandardMaterial({ map: pan, roughness: 0.9 })); panneau.position.set(4.6, 1.65, -6.48); groupe.add(panneau);
    const outils = [[-0.73, 0.06, 0.12, 0.6, 0x8a8a90], [-0.45, 0.04, 0.16, 0.56, 0x6a3a2a], [-0.13, 0.02, 0.1, 0.52, 0xb02020], [0.12, 0.08, 0.2, 0.46, 0x8a8a90], [0.42, 0.0, 0.12, 0.64, 0xd0b020], [0.71, 0.04, 0.09, 0.46, 0x8a8a90], [0.9, 0.12, 0.1, 0.34, 0x9a9aa0]]
      .map(([x, y, w, h, coul]) => boite(w * 0.8, h * 0.85, 0.03, coul, 4.6 + x, 1.65 + y - 0.05, -6.44));
    const cle = outils[6]; // la dernière clé, à droite
    // La moto à moitié démontée
    const moto = new THREE.Group(); moto.position.set(3.6, 0, -3.2); moto.rotation.y = 0.4; groupe.add(moto);
    [-0.65, 0.65].forEach((z) => P.maille(new THREE.TorusGeometry(0.3, 0.07, 8, 18), 0x1a1a1a, moto, 0, 0.3, z));
    boite(0.25, 0.25, 0.4, 0x5a5a5a, 0, 0.45, 0, moto); P.maille(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), 0x9a2020, moto, 0, 0.6, 0).rotation.x = Math.PI / 2;
    boite(0.3, 0.12, 0.5, 0x1a1a1a, 0, 0.78, 0.1, moto);
    for (let k = 0; k < 3; k++) P.maille(new THREE.TorusGeometry(0.32, 0.12, 8, 16), 0x141414, groupe, 6.1, 0.12 + k * 0.24, -2.2).rotation.x = Math.PI / 2;
    [[5.6, -1.8], [5.9, -1.7], [2.8, -5.0]].forEach(([x, z], i) => P.maille(new THREE.CylinderGeometry(0.12, 0.12, 0.34, 10), [0x2a5aa8, 0xc02020, 0x2a7a3a][i], groupe, x, 0.17, z));
    // La lampe rechargeable, sur l'établi (allumée la nuit)
    const lampe = emissif(new THREE.BoxGeometry(0.16, 0.1, 0.08), 0x8a8a8a, 0.4, groupe, 3.4, 1.0, -5.2);
    const led = new THREE.PointLight(0xeaf2ff, 0, 7, 1.6); led.position.set(3.4, 1.3, -5.0); groupe.add(led);
    if (R.haute) { led.castShadow = true; led.shadow.mapSize.set(512, 512); }
    // Le manguier, la table, les cahiers, le ballon, la corde à linge
    P.maille(new THREE.CylinderGeometry(0.22, 0.32, 2.4, 8), 0x5a4030, groupe, -3.6, 1.2, 2.6);
    for (let k = 0; k < 9; k++) P.maille(new THREE.SphereGeometry(1.0 + alea() * 0.5, 10, 8), [0x2a5a2a, 0x3a6a2a, 0x2a4a22][k % 3], groupe, -3.6 + (alea() - 0.5) * 2.6, 3.0 + alea() * 1.0, 2.6 + (alea() - 0.5) * 2.6);
    boite(1.4, 0.05, 0.8, 0x8a6a4a, -3.3, 0.74, 1.3); [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]].forEach(([dx, dz]) => P.maille(new THREE.CylinderGeometry(0.025, 0.025, 0.74, 5), 0x6a4a2a, groupe, -3.3 + dx, 0.37, 1.3 + dz));
    const cahiers = new THREE.Group(); cahiers.position.set(-3.1, 0.77, 1.3); groupe.add(cahiers);
    for (let k = 0; k < 6; k++) boite(0.2, 0.012, 0.27, [0x2a5aa8, 0xc02020, 0x2a7a3a, 0xd8b030][k % 4], (alea() - 0.5) * 0.04, k * 0.013, (alea() - 0.5) * 0.04, cahiers).rotation.y = (alea() - 0.5) * 0.3;
    boite(0.4, 0.45, 0.4, 0x8a6a4a, -2.4, 0.22, 1.3); // un tabouret
    const ballon = P.maille(new THREE.SphereGeometry(0.11, 14, 10), 0xf2f2f2, groupe, 0.6, 0.11, 3.5);
    P.maille(new THREE.CylinderGeometry(0.006, 0.006, 6, 4), 0x2a2a2a, groupe, -3.8, 2.0, -0.2).rotation.z = Math.PI / 2;
    [0xd84a4a, 0x4a7ad8, 0xf2f2f2, 0xd8b030].forEach((cl, k) => plan(0.5, 0.6, materiau(cl, { side: THREE.DoubleSide }), -6 + k * 1.2, 1.68, -0.2));
    // Au-delà des murs : les toits voisins, les mornes couverts de maisons, les poteaux et leurs fils
    for (let k = 0; k < 14; k++) { const h = 3 + alea() * 4; boite(4 + alea() * 3, h, 4, [0xd8c8a8, 0xc8a888, 0xe8d8b8, 0xa8b8c8][k % 4], -24 + k * 4, h / 2, -12 - alea() * 6); }
    const morne = toile(1024, 256, (c) => { c.fillStyle = "#7a8a7a"; c.beginPath(); c.moveTo(0, 256); for (let x = 0; x <= 1024; x += 16) c.lineTo(x, 90 + Math.sin(x * 0.006) * 50 + Math.sin(x * 0.021) * 14); c.lineTo(1024, 256); c.fill(); for (let i = 0; i < 1600; i++) { const x = Math.random() * 1024, y = 120 + Math.random() * 136; c.fillStyle = ["#e8e0d0", "#c8b8a0", "#a8b8c8", "#d8a888"][i % 4]; c.fillRect(x, y, 3 + Math.random() * 4, 2 + Math.random() * 3); } });
    const mo = new THREE.Mesh(new THREE.PlaneGeometry(160, 40), new THREE.MeshBasicMaterial({ map: morne, transparent: true, fog: true })); mo.position.set(0, 14, -70); groupe.add(mo);
    for (let k = 0; k < 4; k++) { P.maille(new THREE.CylinderGeometry(0.1, 0.12, 8, 6), 0x5a4a3a, groupe, -10 + k * 7, 4, 8.5); }
    for (let w = 0; w < 5; w++) { const pts = []; for (let k = 0; k <= 12; k++) pts.push(new THREE.Vector3(-10 + k * 1.75, 7.6 - w * 0.12 - Math.sin(k / 12 * Math.PI) * 0.6, 8.5 + (w - 2) * 0.1)); groupe.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x1a1a1a }))); }
    // Chez le voisin, une fenêtre éclairée par sa génératrice (le soir)
    const voisinFen = emissif(new THREE.PlaneGeometry(1.2, 0.9), 0x1a1a1a, 0.2, groupe, 8.5, 3.6, -12);
    return { lum, lampe, led, cle, outils, fenetres, voisinFen, ballon, cahiers, panneau, portail };
  }
  function nuitDelmas(d, mode) {
    // mode : "soir" (crépuscule, génératrice) ou "nuit" (noir, seule la lampe du garage)
    d.lum.soleil.intensity = mode === "soir" ? 0.25 : 0;
    d.lum.soleil.color.set(0xff9a60);
    d.lum.ciel.intensity = mode === "soir" ? 0.45 : 0.22; d.lum.ciel.color.set(0x5a6a9a); d.lum.ciel.groundColor.set(0x1a1410);
    scene.background = mode === "soir" ? cielDegrade("#1a2440", "#a0603a") : cielDegrade("#05070e", "#151a2a");
    scene.fog = new THREE.Fog(mode === "soir" ? 0x2a2430 : 0x070910, 15, 90);
    R.renderer.toneMappingExposure = mode === "soir" ? 1.3 : 1.5;
    d.voisinFen.material.color.copy(Rendu.lumineux(0xffc880, 2.2));
  }

  async function sceneDelmas() {
    viderTableau(); ilotCourant = "delmas";
    solY = () => 0;
    const d = delmas();
    const jm = personnage("jeanmarc", 3.7, -2.4, Math.PI + 0.4, "travaille");
    const nd = personnage("nadege", -3.3, 1.9, Math.PI, "dessine"); // elle corrige ses cahiers
    const mel = personnage("melodie", 0.2, 3.0, 0, "debout");
    placerJoueur(-0.4, 4.6, regarder(-0.4, 4.6, 1, -3), -0.08, 1);
    zoneJoueur(-6.5, 6.5, -5.0, 6.2);
    contrainte = (x, z) => [x, x < 1.6 && z < -0.6 ? -0.6 : z]; // pas dans la maison
    objet("cahiers", d.cahiers, -3.1, 0.82, 1.3);
    objet("panneau", d.panneau, 4.6, 1.65, -6.4);
    A.reinitialiser();
    let rue = A.rue();
    let balle = 0;
    majTableau = (dt) => {
      // Mélodie joue au ballon contre le mur
      if (balle >= 0) {
        balle += dt;
        const u = (Math.sin(balle * 1.6) + 1) / 2;
        d.ballon.position.set(0.6 + u * 3.2, 0.11 + Math.abs(Math.sin(balle * 3.2)) * 0.5, 3.5 + Math.sin(balle * 0.8) * 0.6);
        mel.x = 0.3 + u * 2.6; mel.z = 3.0 + Math.sin(balle * 0.8) * 0.4; mel.vitesse = 0.8; mel.cible = "marche"; mel.cap = Math.cos(balle * 1.6) > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
      if (jm.cible === "travaille") { _m.set(3.6, 0.5, -3.1); P.pointerBras(jm, 0, _m, 0.6); P.pointerBras(jm, 1, _m, 0.9); }
    };
    await depuisLaPage(2.4);
    await carte("delmas");
    objectif("Il y a trois ans. Regardez autour de vous (E pour regarder de près).");
    await attendre(12);
    objectif("");
    // Le dîner
    nd.cible = "debout"; tourner(nd, joueur.x, joueur.z); nd.regardeJoueur = true;
    await dire("nadege0", 0.6);
    nd.regardeJoueur = false;
    objectif("Allez chercher votre père au garage (E).");
    let appele = false;
    interaction(jm.x, 1.3, jm.z, "Appeler votre père", () => { appele = true; });
    await attendreQue(() => appele, 30);
    objectif("");
    jm.cible = "debout"; tourner(jm, joueur.x, joueur.z); jm.regardeJoueur = true;
    await dire("jeanmarc0", 1.0);
    jm.regardeJoueur = false;
    // La coupure, puis les rafales
    A.coupure(); rue.arreter(0.4); rue = null;
    await attendre(2.2);
    A.rafales(-40, -60, 7);
    balle = -1; mel.cible = "debout"; mel.vitesse = 0;
    await attendre(1.2);
    A.rafales(-35, -70, 4);
    tourner(nd, mel.x, mel.z);
    await dire("nadege1", 0.2);
    allerVers(mel, -2.7, -1.6, 1.6).then(() => { mel.racine.visible = false; });
    allerVers(nd, -2.4, -1.4, 1.4);
    tourner(jm, -1.6, 6.6);
    await attendre(2.5);
    await fondu(true, 2.5);

    // Le soir même
    nuitDelmas(d, "soir"); balle = -1;
    const gen = A.generatrice(8, -10);
    mel.racine.visible = true; mel.x = -2.3; mel.z = -1.0; mel.cible = "assis"; mel.cap = 0; mel.but = null;
    nd.x = -2.9; nd.z = -0.9; nd.cible = "assis"; nd.cap = 0; nd.but = null;
    jm.x = -1.4; jm.z = 5.6; jm.cible = "debout"; jm.cap = 0; jm.but = null;
    const vs = personnage("voisin", -1.5, 7.2, Math.PI, "debout");
    d.portail.position.x = -0.4; // le portail entrouvert
    placerJoueur(-0.6, 2.2, regarder(-0.6, 2.2, -1.4, 6.4), -0.05, 1);
    await fondu(false, 2);
    await carte("soir");
    A.rafales(-60, -80, 5);
    await attendre(1.5);
    await dire("voisin1", 0.8);
    tourner(jm, vs.x, vs.z);
    await attendre(1.0);
    await dire("melodie1", 0.4);
    tourner(nd, mel.x, mel.z);
    await dire("nadege2", 2.0);
    allerVers(vs, 3, 7.4, 1.0).then(() => { vs.racine.visible = false; });
    await attendre(4);
    await fondu(true, 2.5);
    gen.arreter(1);

    // La nuit des outils, trois semaines plus tard
    nuitDelmas(d, "nuit");
    d.voisinFen.material.color.set(0x111111);
    d.led.intensity = 6; d.lampe.material.color.copy(Rendu.lumineux(0xffffff, 4));
    d.portail.position.x = -1.6;
    mel.racine.visible = false; vs.racine.visible = false;
    nd.x = 2.4; nd.z = -1.4; nd.cible = "debout"; nd.cap = Math.PI + 0.6; nd.but = null;
    jm.x = 5.1; jm.z = -5.75; jm.cap = Math.PI; jm.cible = "debout"; jm.but = null;
    const ach = personnage("acheteur", 5.8, -3.6, -Math.PI / 2 - 0.4, "chaise");
    const sac = boite(0.5, 0.35, 0.3, 0x3a3a30, 5.4, 0.18, -3.4);
    placerJoueur(0.4, 0.8, regarder(0.4, 0.8, 4.6, -5.5), -0.1, 1);
    A.insectes();
    let reste = d.outils.slice(0, 6); // la clé, il la laisse pour l'instant
    let decroche = true, tAction = 0;
    majTableau = (dt) => {
      // Jean-Marc décroche les outils un à un et les pose dans le sac de l'acheteur
      if (decroche && reste.length) {
        tAction += dt;
        const o = reste[0]; _m.set(o.position.x, o.position.y, o.position.z); P.pointerBras(jm, 1, _m, 0.3);
        if (tAction > 2.6) { o.visible = false; reste.shift(); tAction = 0; A.trait(0.5); sac.scale.y = Math.min(1.6, sac.scale.y + 0.1); }
      }
    };
    await fondu(false, 2.5);
    await carte("nuit");
    objectif("Votre père vend ses outils. Allez le voir, au garage.");
    await attendreQue(() => pres(4.4, -4.2, 2.4), 25);
    objectif("");
    tourner(jm, nd.x, nd.z);
    await dire("acheteur1", 0.8);
    await dire("jeanmarc1", 1.5);
    await attendreQue(() => !reste.length, 20);
    decroche = false;
    tourner(jm, joueur.x, joueur.z);
    // La dernière clé : c'est vous qui la décrochez
    objectif("Décrochez la dernière clé du panneau (E).");
    let dansLaMain = false;
    interaction(d.cle.position.x, d.cle.position.y, d.cle.position.z + 0.05, "Décrocher la dernière clé", () => { dansLaMain = true; d.cle.visible = false; A.trait(0.8); });
    await attendreQue(() => dansLaMain, 30);
    if (!dansLaMain) { dansLaMain = true; d.cle.visible = false; }
    objectif("Donnez-la à votre père (E).");
    let donnee = false;
    interaction(jm.x, 1.25, jm.z, "Donner la clé à votre père", () => { donnee = true; });
    await attendreQue(() => donnee, 30);
    objectif("");
    jm.regardeJoueur = true; tourner(jm, joueur.x, joueur.z);
    _m.set(joueur.x, 1.1, joueur.z); P.pointerBras(jm, 1, _m, 0.3);
    await dire("jeanmarc2", 1.5);
    jm.regardeJoueur = false;
    // Le panneau vide
    const iP = objets.findIndex((o) => o.id === "panneau"); if (iP >= 0) objets.splice(iP, 1);
    objet("panneau_vide", d.panneau, 4.6, 1.65, -6.4);
    objectif("Regardez une dernière fois le garage.");
    await attendre(10);
    objectif("");
    const gratte = A.grattement(); gratte.regler(0.2, 0.4);
    await versLaPage(gratte);
    gratte.regler(0.05, 2);
    await attendre(1.5);
    gratte.arreter(1.5);
  }

  // =====================================================================
  //  Scène 3 : le retour en classe, 10 h 31
  // =====================================================================
  async function sceneRetour() {
    viderTableau(); ilotCourant = "retour";
    solY = () => 0;
    const cl = salleDeClasse();
    ecrireTableau(1);
    // La copie telle qu'il l'a laissée : le mot raturé, et « dû » au-dessus
    copie.ecrit = copie.total; copie.rature = 1; copie.remplace = ""; dessinerCopie();
    const gagnon = personnage("gagnon", 2.85, 0.0, 0, "debout");
    tourner(gagnon, OEIL.x, OEIL.z);
    placerJoueur(OEIL.x, OEIL.z - 0.08, 0.12, -1.02, 1); joueur.yeux = 1.08;
    zoneJoueur(OEIL.x, OEIL.x, OEIL.z - 0.08, OEIL.z - 0.08);
    A.reinitialiser();
    ambianceClasse = A.classe();
    majTableau = (dt) => {
      const a = cl.flocons.geometry.attributes.position.array;
      for (let i = 0; i < a.length; i += 3) { a[i + 1] -= dt * 0.6; if (a[i + 1] < -1) a[i + 1] = 9; }
      cl.flocons.geometry.attributes.position.needsUpdate = true;
    };
    await depuisLaPage(2.2);
    await carte("retour");
    // Il écrit le mot qui remplace
    await attendre(0.8);
    const mot = C.copie.remplacement1;
    for (let i = 1; i <= mot.length; i++) { copie.remplace = mot.slice(0, i); A.trait(1); dessinerCopie(); await attendre(0.25); }
    await attendre(1.2);
    // M. Gagnon se penche sur le pupitre
    await pencher(false, 1.2);
    gagnon.cible = "tete_basse"; gagnon.regardeJoueur = true;
    await dire("gagnon4", 1.4);
    gagnon.regardeJoueur = false; gagnon.cible = "debout";
    allerVers(gagnon, 2.7, -2.5, 0.6);
    await attendre(3);
    objectif("Il reste quarante-quatre minutes.");
    await attendre(4);
    objectif("");
    ambianceClasse.arreter(3);
    await fondu(true, 3);
  }

  // =====================================================================
  //  Joueur, objets, boucle
  // =====================================================================
  function majJoueur(dt) {
    const { av, lat } = K.deplacement(dt);
    const l = K.etat.lacet;
    const fx = -Math.sin(l), fz = -Math.cos(l), rx = Math.cos(l), rz = -Math.sin(l);
    const vMax = 1.3, kv = 1 - Math.exp(-dt * (av || lat ? 4 : 6));
    joueur.vx += ((fx * av + rx * lat) * vMax - joueur.vx) * kv;
    joueur.vz += ((fz * av + rz * lat) * vMax - joueur.vz) * kv;
    let nx = joueur.x + joueur.vx * dt, nz = joueur.z + joueur.vz * dt;
    const d = Math.hypot(nx - limite.x, nz - limite.z);
    if (d > limite.r) { nx = limite.x + (nx - limite.x) / d * limite.r; nz = limite.z + (nz - limite.z) / d * limite.r; }
    if (zone) { nx = Math.max(zone.x0, Math.min(zone.x1, nx)); nz = Math.max(zone.z0, Math.min(zone.z1, nz)); }
    if (contrainte) [nx, nz] = contrainte(nx, nz);
    const pas = Math.hypot(nx - joueur.x, nz - joueur.z);
    joueur.x = nx; joueur.z = nz;
    joueur.distPas += pas; joueur.balance += pas * 5.5;
    if (joueur.distPas > 0.72) { joueur.distPas = 0; A.pas(0.18); if (mylarJoueur) A.froissement(joueur.x, 1.0, joueur.z, 0.35); }
    camera.position.set(joueur.x, solY(joueur.x, joueur.z) + joueur.yeux + Math.sin(joueur.balance) * 0.025, joueur.z);
    camera.rotation.set(K.etat.tangage, l, 0, "YXZ");
  }

  const _dir = new THREE.Vector3(), _versObj = new THREE.Vector3();
  let objetVise = null;
  function majObjets() {
    objetVise = null;
    if (ficheOuverte) { if (temps > ficheFin) fermerFiche(); K.montrerInvite(""); return; }
    camera.getWorldDirection(_dir);
    // L'objet le plus au centre du regard ; les gestes (prendre, donner, écouter) passent avant les fiches.
    let meilleur = 0;
    for (const o of objets) {
      _versObj.set(o.x - camera.position.x, o.y - camera.position.y, o.z - camera.position.z);
      const d = _versObj.length();
      const vise = _versObj.normalize().dot(_dir);
      const score = vise + (o.agir ? 0.05 : 0);
      if (d < 2.6 && vise > 0.82 && score > meilleur) { objetVise = o; meilleur = score; }
    }
    objets.forEach((o) => { if (o.lueur) o.lueur.intensity = o === objetVise ? 0.6 : o.vu ? 0 : 0.25; });
    K.montrerInvite(objetVise ? (objetVise.agir ? "[E] " + objetVise.def.nom : "[E] Regarder : " + objetVise.def.nom) : "");
  }
  function action() {
    if (ficheOuverte) return fermerFiche();
    if (!objetVise) return;
    if (objetVise.agir) { const o = objetVise; retirerInteraction(o); objetVise = null; o.agir(); return; }
    ficheOuverte = objetVise; objetVise.vu = true; ficheFin = temps + (objetVise.def.contexte ? 22 : 14);
    fiche.querySelector(".nom").textContent = objetVise.def.nom;
    fiche.querySelector(".texte").textContent = objetVise.def.texte;
    fiche.querySelector(".contexte").textContent = objetVise.def.contexte || "";
    fiche.classList.add("visible");
  }
  function fermerFiche() { ficheOuverte = null; fiche.classList.remove("visible"); }

  function persosMaj(dt) {
    persos.forEach((p) => {
      deplacer(p, dt);
      if (p.capVise !== undefined && !p.but) {
        let c = p.capVise - p.cap; while (c > Math.PI) c -= 2 * Math.PI; while (c < -Math.PI) c += 2 * Math.PI;
        p.cap += c * Math.min(1, dt * 3);
      }
      P.animer(p, dt);
    });
  }

  const _avant = new THREE.Vector3();
  function boucle() {
    const dtReel = horloge.getDelta();
    const dt = Math.min(0.05, dtReel) * acceleration;
    if (enPause()) { R.rendre(); return; }
    temps += dt;
    resoudreAttentes();
    majJoueur(dt);
    persosMaj(dt);
    if (majTableau) majTableau(dt);
    majPassages();
    majObjets();
    A.auditeur(camera.position, _avant.set(0, 0, -1).applyQuaternion(camera.quaternion));
    R.surveiller(dtReel);
    R.rendre();
  }

  // =====================================================================
  //  Lancement
  // =====================================================================
  async function lancer(options) {
    onFin = options.fin;
    acceleration = options.acceleration || 1;
    voile = document.getElementById("voile");
    sousTitre = document.getElementById("sous-titre");
    aide = document.getElementById("aide");
    fiche = document.getElementById("fiche");
    carteLieu = document.getElementById("carte-lieu");
    R = Rendu.creer({ qualite: options.qualite, exposition: 1.3 });
    scene = R.scene; camera = R.camera; env.haute = R.haute;
    if (!camera.parent) scene.add(camera); // pour voir la couverture que l'élève tient
    objectifEl = document.getElementById("objectif");
    K = Controles.creer({ canvas: R.renderer.domElement, action, actif: () => ilotCourant !== "fin" });
    fiche.addEventListener("click", fermerFiche);
    aide.classList.add("visible", "controles");
    setTimeout(() => aide.classList.remove("controles"), 15000);
    horloge = new THREE.Clock();
    R.renderer.setAnimationLoop(boucle);
    A.prechargerVoix();


    const ordre = [["classe", sceneClasse], ["delmas", sceneDelmas], ["retour", sceneRetour]];
    const depart = Math.max(0, ordre.findIndex(([n]) => n === options.ilot));
    for (const [, f] of ordre.slice(depart)) await f();

    ilotCourant = "fin";
    objectif("");
    K.liberer();
    aide.classList.remove("visible");
    R.detruire();
    if (onFin) onFin();
  }

  return {
    lancer,
    _etat: () => ({ ilot: ilotCourant, temps, t: temps - debutIlot, brume: scene && scene.fog ? [scene.fog.density, scene.fog.color.getHexString(), scene.background.getHexString ? scene.background.getHexString() : "tex"] : null, joueur: { x: joueur.x, z: joueur.z }, objets: objets.map((o) => o.id), persos: persos.map((p) => [p.qui, Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10, p.cible]), qualite: R && R.etat() }),
    _placer: (x, z, l, t) => { joueur.x = x; joueur.z = z; K.etat.lacet = l; K.etat.tangage = t || 0; limite.r = 99; },
    _action: action,
    _scene: () => scene, // tests
  };
})();
