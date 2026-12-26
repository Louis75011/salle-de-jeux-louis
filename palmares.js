/*
 * Palmarès de la salle : temps de jeu et trophées réunis sur le portail.
 * Chaque jeu a son propre site : il rapporte ses totaux dans l'adresse (#sj=...) quand le joueur
 * revient par « Salle de jeux ». Rien ne part vers un serveur ; tout reste dans ce navigateur.
 */
(function () {
  'use strict';

  const KEY = 'salle_palmares';
  const JEUX = window.JEUX || [];
  const host_of = (url) => new URL(url).hostname;

  // ---- Trophées. Une clé avec « * » additionne (ou prend le maximum de) tous les relevés qui correspondent ----
  const sum = (pattern, goal) => ({ pattern, goal, mode: 'sum' });
  const max = (pattern, goal) => ({ pattern, goal, mode: 'max' });
  const t = (nom, texte, rule) => ({ nom, texte, rule });
  const EXPLOITS = {
    'bataille-champions': [t('Vainqueur', 'Gagner un duel.', sum('duel_v_*', 1)), t('Conquérant', 'Franchir les neuf étapes de l’aventure.', max('aventure', 9))],
    'frater-fortis-legio-invicta': [t('Première mission', 'Terminer un niveau.', sum('time_*', 1)), t('Libérateur', 'Délivrer vingt compagnons.', sum('freed', 20))],
    'cursus-honorum-ludus-insidiarum': [t('Premier laurier', 'Gagner une partie.', sum('wins', 1)), t('Coureur', 'Atteindre dix fois le drapeau.', sum('flags', 10))],
    'turris-invicta': [t('Sentinelle', 'Tenir cinq étages.', sum('stages', 5)), t('Tour invaincue', 'Atteindre le quinzième étage.', max('stage_max', 15))],
    'gladius-arcis': [t('Premier acte', 'Achever l’acte I.', sum('campaigns', 1)), t('Second acte', 'Achever l’acte II.', sum('acts2', 1))],
    'arx-citharoedi-salus-rockstarii': [t('Première arène', 'Tenir un lieu.', sum('loci', 1)), t('Salut obtenu', 'Achever une campagne.', sum('campaigns', 1))],
    'trias-balambiana': [t('Premier duel', 'Gagner un duel.', sum('wins', 1)), t('Collectionneur', 'Réunir cinquante cartes.', max('cards', 50))],
    'abyss-ball-mare-nostrum': [t('Première victoire', 'Gagner un match.', sum('wins', 1)), t('Coupe des Abysses', 'Remporter la coupe.', sum('cups', 1))],
    'castrum-aquilae-obsidio-montis': [t('Premier assaut repoussé', 'Gagner une bataille.', sum('victoires', 1)), t('Mont tenu', 'Achever la campagne.', sum('campagnes', 1))],
    'insula-chartarum-bestiarium': [t('Premier duel', 'Gagner un duel.', sum('won', 1)), t('Bestiaire', 'Réunir quarante cartes.', max('cards', 40))],
    'arx-vigilia-custodia-civitatis': [t('En service', 'Mener une intervention.', sum('interventions', 1)), t('Juste mesure', 'Obtenir 90 de justesse.', max('justesse', 90))],
    'secret-of-latinus': [t('Premier gardien', 'Vaincre un gardien.', sum('gardiens', 1)), t('Quatre strates', 'Vaincre les quatre gardiens.', sum('gardiens', 4))],
    'veilleurs-ambre': [t('Porte-lanterne', 'Dissiper dix brumerons.', sum('brumerons', 10)), t('Chasse-brume', 'Dissiper cinquante brumerons.', sum('brumerons', 50))],
    'chocobo-odyssey': [t('Grand Prix', 'Remporter une course.', sum('gp_victoires', 1)), t('Grand plateau', 'Remporter un tournoi de plateau.', sum('plateau_victoires', 1))],
    'porta-fracta-manipulus': [t('Porte forcée', 'Réussir une mission.', sum('victoires', 1)), t('Bélier', 'Enfoncer cinquante portes.', sum('portes_enfoncees', 50))],
    'ludi-bestiarum-spectaculum': [t('En piste', 'Franchir une émission.', sum('stages', 1)), t('Grande finale', 'Achever une campagne.', sum('campaigns', 1))],
    'vivarium-sanctum': [t('Soigneur', 'Capturer dix monstres.', max('Monstres capturés', 10)), t('Vivarium complet', 'Terminer l’aventure.', sum('Aventures terminées', 1))],
    'machina-sancta-automata': [t('Première bataille', 'Gagner une bataille.', sum('Batailles gagnées', 1)), t('Chronique close', 'Terminer l’aventure.', sum('Aventures terminées', 1))],
    'mare-stellarum-filius-viatoris': [t('Naturaliste', 'Inscrire dix créatures au bestiaire.', max('Bestiaire (record)', 10)), t('Fils du voyageur', 'Terminer l’aventure.', sum('Aventures terminées', 1))]
  };

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(KEY) || '{}');
      return data && typeof data.jeux === 'object' && data.jeux ? data : { jeux: {} };
    } catch (e) { return { jeux: {} }; }
  }
  const save = (data) => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* private mode */ } };

  // The address is untrusted: known games only, numbers only.
  function receive() {
    const found = /[#&]sj=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (!found) return null;
    history.replaceState(null, '', location.pathname + location.search);
    try {
      const bytes = Uint8Array.from(atob(found[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
      const sent = JSON.parse(new TextDecoder().decode(bytes));
      const game = JEUX.find((g) => host_of(g.url) === sent.h);
      if (!game || sent.v !== 1) return null;
      const data = load();
      const old = data.jeux[game.dossier] || { t: 0, s: 0 };
      const number = (v) => (Number.isFinite(v) && v >= 0 ? v : 0);
      const r = {};
      Object.entries(sent.r || {}).slice(0, 120).forEach(([name, value]) => {
        if (typeof value === 'boolean' || Number.isFinite(value)) r[String(name).slice(0, 60)] = Number(value);
      });
      const before = unlocked(data);
      data.jeux[game.dossier] = { t: Math.max(number(sent.t), number(old.t)), s: Math.max(number(sent.s), number(old.s)), r };
      save(data);
      return unlocked(data).filter((name) => !before.includes(name));
    } catch (e) { return null; }
  }

  function measure(records, rule) {
    const prefix = rule.pattern.endsWith('*') ? rule.pattern.slice(0, -1) : null;
    const values = Object.entries(records || {})
      .filter(([name]) => (prefix === null ? name === rule.pattern : name.startsWith(prefix)))
      .map(([, value]) => value);
    if (!values.length) return 0;
    // « time_* » holds durations: each one present counts for one finished level
    if (rule.pattern === 'time_*') return values.length;
    return rule.mode === 'max' ? Math.max(...values) : values.reduce((a, b) => a + b, 0);
  }

  function game_trophies(data, game) {
    const own = data.jeux[game.dossier];
    const list = [{ nom: 'Fidèle', texte: 'Une heure de jeu.', got: !!own && own.t >= 3600 }];
    (EXPLOITS[game.dossier] || []).forEach((def) => list.push({ nom: def.nom, texte: def.texte, got: !!own && measure(own.r, def.rule) >= def.rule.goal }));
    return list;
  }

  function hall_trophies(data) {
    const seen = JEUX.filter((g) => data.jeux[g.dossier]);
    const total = seen.reduce((n, g) => n + data.jeux[g.dossier].t, 0);
    const genres = new Set(seen.map((g) => g.genre));
    const duo = seen.filter((g) => g.joueurs[1] >= 2).length;
    return [
      { nom: 'Ave', texte: 'Revenir d’un premier jeu.', got: seen.length >= 1 },
      { nom: 'Tres viae', texte: 'Essayer trois jeux.', got: seen.length >= 3 },
      { nom: 'Decem', texte: 'Essayer dix jeux.', got: seen.length >= 10 },
      { nom: 'Omnia', texte: 'Essayer tous les jeux de la salle.', got: JEUX.length > 0 && seen.length >= JEUX.length },
      { nom: 'Universitas', texte: 'Un jeu de chaque genre.', got: genres.size >= new Set(JEUX.map((g) => g.genre)).size },
      { nom: 'Comites', texte: 'Essayer cinq jeux jouables à deux.', got: duo >= 5 },
      { nom: 'Decem horae', texte: 'Dix heures de jeu au total.', got: total >= 36000 },
      { nom: 'Perseverantia', texte: 'Cinquante heures de jeu au total.', got: total >= 180000 }
    ];
  }

  function unlocked(data) {
    const names = hall_trophies(data).filter((x) => x.got).map((x) => x.nom);
    JEUX.forEach((g) => game_trophies(data, g).filter((x) => x.got).forEach((x) => names.push(x.nom + ' (' + g.titre + ')')));
    return names;
  }

  function duration(seconds) {
    const minutes = Math.floor(seconds / 60);
    if (minutes < 1) return 'moins d’une minute';
    if (minutes < 60) return minutes + ' min';
    return Math.floor(minutes / 60) + ' h ' + String(minutes % 60).padStart(2, '0');
  }

  const fresh = receive();

  window.Palmares = {
    fresh,
    /** Line shown on a card once the game has been played, or ''. */
    line(game) {
      const data = load();
      const own = data.jeux[game.dossier];
      if (!own) return '';
      const list = game_trophies(data, game);
      return duration(own.t) + ' · ' + list.filter((x) => x.got).length + '/' + list.length + ' trophées';
    },
    summary() {
      const data = load();
      const hall = hall_trophies(data);
      const games = JEUX.map((g) => ({ g, own: data.jeux[g.dossier], list: game_trophies(data, g) }));
      const all = hall.concat(...games.map((x) => x.list));
      return {
        hall,
        games: games.filter((x) => x.own).sort((a, b) => b.own.t - a.own.t),
        seen: games.filter((x) => x.own).length,
        count: JEUX.length,
        time: duration(games.reduce((n, x) => n + (x.own ? x.own.t : 0), 0)),
        got: all.filter((x) => x.got).length,
        total: all.length
      };
    },
    duration
  };
})();
