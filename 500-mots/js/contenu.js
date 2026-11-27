// « 500 mots » — chapitre 1 : « La situation initiale ».
// D'après le dossier dramaturgique (docs/500-mots/dossier-dramaturgique-v2.md).
// Personnages fictifs. Le créole est à faire relire par un locuteur.

window.CONTENU_500 = {
  repliques: {
    // --- En classe, Montréal, novembre 2026 ---
    gagnon1: { qui: "gagnon", ton: "normal", direction: "Speak in Quebec French with a warm, energetic Montreal teacher's voice, addressing a class at the start of the period: ",
      texte: "Bon matin tout le monde ! On sort une feuille lignée. Aujourd'hui, c'est la production écrite de l'étape : quinze pour cent.",
      en: "Good morning everyone! Take out a lined sheet. Today is this term's writing assignment: fifteen percent." },
    gagnon2: { qui: "gagnon", ton: "joie", direction: "Speak in Quebec French, enthusiastic and sincere, a teacher who loves his subject, writing the topic on the board: ",
      texte: "Le sujet : racontez le voyage qui vous a le plus marqués. Cinq cents mots. Je veux du vécu : les cinq sens, un vrai dépaysement, un point culminant, vos émotions !",
      en: "The topic: tell the story of the trip that marked you the most. Five hundred words. I want real life: the five senses, a real change of scenery, a climax, your emotions!" },
    sam1: { qui: "sam", ton: "chuchote", direction: "Whisper in casual Montreal teenage Quebec French to the student next to you, friendly: ",
      texte: "Ayoye, cinq cents mots… Toi, tu vas écrire sur quoi ?",
      en: "Geez, five hundred words… What are you gonna write about?" },
    gagnon3: { qui: "gagnon", ton: "normal", direction: "Speak in Quebec French, warm and playful, walking between the desks: ",
      texte: "Pis là, je veux pas de « c'était le fun ». Je veux être là avec vous. Commencez par une belle situation initiale : où, quand, qui.",
      en: "And I don't want \"it was fun\". I want to be there with you. Start with a good opening situation: where, when, who." },
    gagnon4: { qui: "gagnon", ton: "tendre", direction: "Say in Quebec French, kind and encouraging, leaning over a student's desk, quietly: ",
      texte: "Bon départ, Kervens ! Mais montre-nous la scène. Les cinq sens : ce que tu voyais, ce que tu sentais, ce que tu touchais…",
      en: "Good start, Kervens! But show us the scene. The five senses: what you saw, what you smelled, what you touched…" },

    // --- Delmas, Port-au-Prince, novembre 2023 ---
    nadege0: { qui: "nadege", ton: "tendre", langue: "ht", direction: "Call out in native Haitian Creole, a warm mother calling her son for lunch across a courtyard: ",
      texte: "Kervens, vin manje ! Al rele papa w nan garaj la.",
      fr: "[En créole] Kervens, viens manger ! Va chercher ton père au garage.", en: "[In Creole] Kervens, come eat! Go get your father in the garage." },
    jeanmarc0: { qui: "jeanmarc", ton: "joie", langue: "ht", direction: "Say in native Haitian Creole, a proud mechanic father, cheerful, wiping his hands: ",
      texte: "M ap vini. Gade motè sa a, li prèske fini. Demen l ap woule.",
      fr: "[En créole] J'arrive. Regarde ce moteur, il est presque fini. Demain, il roulera.", en: "[In Creole] Coming. Look at this engine, it's almost done. Tomorrow it'll run." },
    nadege1: { qui: "nadege", ton: "peur", langue: "ht", direction: "Say in native Haitian Creole, a mother suddenly frightened by gunfire, firm and fast: ",
      texte: "Mélodie, antre ! Antre kounye a !",
      fr: "[En créole] Mélodie, rentre ! Rentre tout de suite !", en: "[In Creole] Mélodie, come inside! Inside, now!" },
    voisin1: { qui: "voisin", ton: "presse", langue: "ht", direction: "Say in native Haitian Creole, a worried neighbour at the gate at night, breathless, low voice: ",
      texte: "Jean-Marc ! Yo bloke wout lekòl la. Yo mande lajan pou pase.",
      fr: "[En créole] Jean-Marc ! Ils ont bloqué la route de l'école. Ils demandent de l'argent pour passer.", en: "[In Creole] Jean-Marc! They've blocked the road to the school. They want money to let people through." },
    melodie1: { qui: "melodie", ton: "peur", langue: "ht", direction: "Ask in native Haitian Creole, a scared 7-year-old girl, small voice: ",
      texte: "Manman, poukisa nou pa ka al lekòl demen ?",
      fr: "[En créole] Maman, pourquoi on ne peut pas aller à l'école demain ?", en: "[In Creole] Mom, why can't we go to school tomorrow?" },
    nadege2: { qui: "nadege", ton: "tendre", langue: "ht", direction: "Say softly in native Haitian Creole, a mother hiding her fear to calm her daughter: ",
      texte: "Dòmi, cheri. Demen n a wè.",
      fr: "[En créole] Dors, ma chérie. Demain, on verra.", en: "[In Creole] Sleep, darling. We'll see tomorrow." },
    acheteur1: { qui: "acheteur", ton: "froid", langue: "ht", direction: "Say in native Haitian Creole, a buyer haggling at night, flat and impatient: ",
      texte: "Se tout sa ? Mwen pa ka ba ou plis.",
      fr: "[En créole] C'est tout ? Je ne peux pas te donner plus.", en: "[In Creole] That's all? I can't give you more." },
    jeanmarc1: { qui: "jeanmarc", ton: "triste", langue: "ht", direction: "Say slowly in native Haitian Creole, a proud father selling his tools at night to pay for the journey, quiet and broken: ",
      texte: "Zouti yo ka rachte. Pitit yo pa ka rachte.",
      fr: "[En créole] Les outils, ça se rachète. Les enfants, non.", en: "[In Creole] Tools can be bought again. Children can't." },
    jeanmarc2: { qui: "jeanmarc", ton: "tendre", langue: "ht", direction: "Say very softly in native Haitian Creole, a father to his son, holding a small key: ",
      texte: "Sa a, m ap kenbe l.",
      fr: "[En créole] Celle-là, je la garde.", en: "[In Creole] This one, I'm keeping." },
  },

  // Ce que Kervens écrit (la copie) ; le mot qui ne tient pas, et ce qui le remplace.
  copie: {
    entete: ["Kervens P.-L.", "Français · 5e sec.", "Production écrite"],
    titre: "Le voyage qui m'a le plus marqué",
    phrase1: ["Il y a trois ans, ma famille a ", "décidé", " de faire un long voyage vers le nord."],
    remplacement1: "dû",
  },

  objetsInteractifs: [
    { id: "affiche_plan", nom: "L'affiche du texte narratif",
      texte: "Situation initiale · Élément déclencheur · Péripéties · Dénouement · Situation finale. Les cinq étapes que tout le monde connaît par cœur depuis le primaire.",
      contexte: "" },
    { id: "fenetre", nom: "La fenêtre",
      texte: "La première neige de l'année sur la cour d'école, les clôtures, les triplex de l'autre côté de la rue. Il y a neuf mois, Kervens n'avait jamais vu de neige.",
      contexte: "" },
    { id: "cahiers", nom: "Les cahiers de Nadège",
      texte: "Une pile de cahiers d'élèves, corrigés à l'encre rouge. Nadège enseigne en troisième année dans une école du quartier. Sur le dessus, une dictée : « La saison des pluies ».",
      contexte: "" },
    { id: "panneau", nom: "Le panneau d'outils",
      texte: "Les contours de chaque outil sont tracés au feutre sur le contreplaqué : la clé de 13, le marteau, la pince, le tournevis. Jean-Marc a mis vingt ans à les acheter un à un.",
      contexte: "" },
    { id: "panneau_vide", nom: "Le panneau vide",
      texte: "Il ne reste que les contours au feutre, comme des ombres. Les outils sont dans le sac de l'acheteur. L'argent servira à payer la traversée.",
      contexte: "HAÏTI, UN PAYS SOUS L'EMPRISE DES GANGS : Depuis l'assassinat du président Jovenel Moïse en juillet 2021, des groupes armés ont pris le contrôle d'une grande partie de Port-au-Prince. Routes bloquées, écoles et commerces fermés, enlèvements : des centaines de milliers de personnes ont dû quitter leur quartier. Les familles de classe moyenne, comme celle de Kervens, partent elles aussi." },
  ],

  fin: [
    "Fin du chapitre 1.",
    "Sur la copie de Kervens, un seul mot a changé : « décidé » est devenu « dû ».",
    "Chapitre 2 · Les cinq sens : la mer, de nuit, sans lumière.",
  ],

  // ---------- Mise en scène ----------
  voixGemini: { gagnon: "Iapetus", sam: "Puck", nadege: "Sulafat", jeanmarc: "Algieba", melodie: "Leda", voisin: "Enceladus", acheteur: "Schedar" },
  noms: { gagnon: "M. Gagnon", sam: "Sam", nadege: "Nadège, la mère", jeanmarc: "Jean-Marc, le père", melodie: "Mélodie", voisin: "Le voisin", acheteur: "L'acheteur" },
  nomsEn: { nadege: "Nadège, the mother", jeanmarc: "Jean-Marc, the father", voisin: "The neighbour", acheteur: "The buyer" },
  lieux: {
    classe: { lieu: "Montréal-Nord", moment: "Novembre 2026 · 10 h 15 · Cours de français" },
    delmas: { lieu: "Delmas, Port-au-Prince", moment: "Novembre 2023 · Midi" },
    soir: { lieu: "Delmas", moment: "Le soir même" },
    nuit: { lieu: "Delmas", moment: "Trois semaines plus tard · La nuit" },
    retour: { lieu: "Montréal-Nord", moment: "10 h 31" },
  },
  corps: {
    gagnon:   { taille: 1.80, haut: 0x4a5a78, bas: 0x2a2c34, peau: 0xd8b49a, couleurCheveux: 0x6a5a4a, chaussures: 0x3a2a1e },
    sam:      { taille: 1.74, haut: 0xb03a3a, bas: 0x2c3a4f, peau: 0xe0c0a8, coiffe: "casquette", couleurCoiffe: 0x1a1a1a },
    nadege:   { taille: 1.62, haut: 0xd8c27a, bas: 0x3a3a5a, jupe: 0x3a3a5a, peau: 0x4a3020, cheveux: "attaches", couleurCheveux: 0x140e0a },
    jeanmarc: { taille: 1.76, haut: 0x3a5a7a, bas: 0x2a2c30, peau: 0x3b2618, manches: "courtes", chaussures: 0x2a1e14 },
    melodie:  { taille: 1.20, haut: 0xe07a9a, bas: 0xe07a9a, jupe: 0xe07a9a, peau: 0x4a3020, cheveux: "tresse", couleurCheveux: 0x140e0a },
    voisin:   { taille: 1.70, haut: 0xe8e4d8, bas: 0x3a3428, peau: 0x3b2618, coiffe: "casquette", couleurCoiffe: 0x2a4a2a },
    acheteur: { taille: 1.74, haut: 0x2a2a2a, bas: 0x2a2c30, peau: 0x4a3020, manches: "courtes" },
  },
};
