// Listes utilisées par Dreep : catégories, marques, couleurs, tailles, états, matières.
// Ce fichier est partagé par le site (formulaire) et par le serveur (vérification des suggestions de l'IA).
//
// IMPORTANT : Vinted n'offre pas de liste officielle à copier. Ces listes reproduisent la structure
// habituelle de Vinted pour les vêtements, chaussures, sacs et accessoires. Pour ajouter ou corriger
// un élément, modifie simplement ce fichier (un nom entre guillemets, séparé par des virgules).
(function (root) {
  // L('a', 'b') = une liste de choix finaux (sans sous-niveau)
  const L = (...names) => Object.fromEntries(names.map((n) => [n, null]));

  const CATEGORIES = {
    Femmes: {
      'Vêtements': {
        Robes: L('Robes courtes', 'Robes midi', 'Robes longues', 'Robes de soirée', 'Robes de mariée', 'Robes d\'été', 'Autres robes'),
        'Manteaux et vestes': L('Manteaux', 'Doudounes', 'Parkas', 'Trenchs', 'Vestes en jean', 'Vestes en cuir', 'Blousons', 'Blazers', 'Gilets sans manches', 'Ponchos et capes', 'Imperméables', 'Autres manteaux et vestes'),
        'Pulls et sweats': L('Pulls', 'Gilets', 'Sweats à capuche', 'Sweats', 'Pulls à col roulé', 'Pulls de Noël', 'Autres pulls et sweats'),
        'Hauts et t-shirts': L('T-shirts', 'Chemises', 'Blouses', 'Débardeurs', 'Tops courts', 'Polos', 'Bodies', 'Tuniques', 'Autres hauts'),
        Jeans: L('Jeans slim', 'Jeans skinny', 'Jeans droits', 'Jeans évasés', 'Jeans boyfriend', 'Jeans taille haute', 'Jeans déchirés', 'Autres jeans'),
        'Pantalons et leggings': L('Pantalons', 'Pantalons larges', 'Pantalons cargo', 'Leggings', 'Joggings', 'Pantacourts', 'Autres pantalons'),
        Jupes: L('Jupes courtes', 'Jupes mi-longues', 'Jupes longues', 'Jupes en jean', 'Jupes-culottes'),
        Shorts: L('Shorts en jean', 'Shorts en toile', 'Shorts de sport', 'Autres shorts'),
        'Combinaisons et salopettes': L('Combinaisons', 'Combishorts', 'Salopettes'),
        'Maillots de bain': L('Bikinis', 'Maillots une pièce', 'Hauts de maillot', 'Bas de maillot', 'Paréos et tuniques de plage'),
        'Lingerie et pyjamas': L('Soutiens-gorge', 'Culottes et slips', 'Pyjamas', 'Chemises de nuit', 'Peignoirs', 'Collants et chaussettes'),
        'Tenues de sport': L('Leggings de sport', 'Hauts de sport', 'Brassières', 'Vestes de sport', 'Ensembles de sport', 'Autres tenues de sport'),
        'Costumes et tailleurs': L('Tailleurs', 'Ensembles', 'Vestes de tailleur', 'Pantalons de tailleur'),
        'Vêtements de grossesse': L('Robes de grossesse', 'Hauts de grossesse', 'Pantalons de grossesse', 'Autres'),
        'Autres vêtements': null
      },
      Chaussures: L('Baskets', 'Bottes', 'Bottines', 'Sandales', 'Escarpins', 'Ballerines', 'Mocassins et chaussures bateau', 'Mules et sabots', 'Tongs et claquettes', 'Espadrilles', 'Chaussons', 'Chaussures de sport', 'Autres chaussures'),
      Sacs: L('Sacs à main', 'Sacs bandoulière', 'Sacs à dos', 'Pochettes', 'Cabas et tote bags', 'Sacs banane', 'Sacs de voyage', 'Portefeuilles', 'Trousses', 'Autres sacs'),
      Accessoires: L('Bijoux', 'Écharpes et foulards', 'Ceintures', 'Chapeaux et casquettes', 'Bonnets', 'Lunettes de soleil', 'Gants', 'Montres', 'Accessoires pour cheveux', 'Parapluies', 'Autres accessoires')
    },

    Hommes: {
      'Vêtements': {
        'Manteaux et vestes': L('Manteaux', 'Doudounes', 'Parkas', 'Blousons', 'Vestes en jean', 'Vestes en cuir', 'Imperméables', 'Blazers et vestes de costume', 'Gilets sans manches', 'Autres manteaux et vestes'),
        'Pulls et sweats': L('Pulls', 'Gilets', 'Sweats à capuche', 'Sweats', 'Pulls à col roulé', 'Autres pulls et sweats'),
        'Hauts et t-shirts': L('T-shirts', 'Chemises', 'Polos', 'Débardeurs', 'Autres hauts'),
        Jeans: L('Jeans slim', 'Jeans skinny', 'Jeans droits', 'Jeans larges', 'Jeans déchirés', 'Autres jeans'),
        Pantalons: L('Chinos', 'Pantalons cargo', 'Joggings', 'Pantalons de costume', 'Autres pantalons'),
        Shorts: L('Shorts', 'Bermudas', 'Shorts de sport', 'Autres shorts'),
        Costumes: L('Costumes', 'Vestes de costume', 'Pantalons de costume'),
        'Maillots de bain': L('Shorts de bain', 'Slips de bain', 'Autres maillots'),
        'Sous-vêtements et pyjamas': L('Boxers', 'Slips', 'Pyjamas', 'Chaussettes', 'Autres'),
        'Tenues de sport': L('Hauts de sport', 'Shorts de sport', 'Joggings de sport', 'Vestes de sport', 'Maillots de football', 'Autres tenues de sport'),
        'Autres vêtements': null
      },
      Chaussures: L('Baskets', 'Bottes', 'Bottines', 'Chaussures de ville', 'Mocassins', 'Sandales', 'Tongs et claquettes', 'Chaussures de sport', 'Chaussons', 'Autres chaussures'),
      Sacs: L('Sacs à dos', 'Sacoches et sacs bandoulière', 'Sacs banane', 'Sacs de voyage et de sport', 'Porte-documents', 'Autres sacs'),
      Accessoires: L('Ceintures', 'Cravates et nœuds papillon', 'Écharpes', 'Chapeaux et casquettes', 'Bonnets', 'Gants', 'Lunettes de soleil', 'Montres', 'Bijoux', 'Portefeuilles', 'Autres accessoires')
    },

    Enfants: {
      Filles: {
        'Vêtements': L('Robes', 'Manteaux et vestes', 'Pulls et sweats', 'Hauts et t-shirts', 'Pantalons et jeans', 'Jupes', 'Shorts', 'Pyjamas', 'Tenues de sport', 'Maillots de bain', 'Combinaisons et ensembles', 'Autres vêtements'),
        Chaussures: L('Baskets', 'Bottes', 'Sandales', 'Ballerines', 'Chaussons', 'Autres chaussures'),
        Accessoires: L('Sacs', 'Bonnets et casquettes', 'Écharpes et gants', 'Bijoux', 'Accessoires pour cheveux', 'Autres accessoires')
      },
      'Garçons': {
        'Vêtements': L('Manteaux et vestes', 'Pulls et sweats', 'Hauts et t-shirts', 'Pantalons et jeans', 'Shorts', 'Pyjamas', 'Tenues de sport', 'Maillots de bain', 'Combinaisons et ensembles', 'Autres vêtements'),
        Chaussures: L('Baskets', 'Bottes', 'Sandales', 'Chaussons', 'Autres chaussures'),
        Accessoires: L('Sacs', 'Bonnets et casquettes', 'Écharpes et gants', 'Autres accessoires')
      },
      'Bébé': {
        'Vêtements': L('Bodies', 'Pyjamas et grenouillères', 'Ensembles', 'Robes', 'Pantalons', 'Hauts', 'Manteaux et combinaisons', 'Autres vêtements'),
        Chaussures: L('Chaussons', 'Premiers pas', 'Baskets', 'Autres chaussures'),
        Accessoires: L('Bonnets et chapeaux', 'Bavoirs', 'Gigoteuses', 'Autres accessoires')
      }
    }
  };

  const BRANDS = (
    // Mode grand public
    'Zara|H&M|Mango|Shein|Primark|Kiabi|Bershka|Pull&Bear|Stradivarius|Uniqlo|Asos|Boohoo|Pretty Little Thing|Missguided|Forever 21|Gap|Old Navy|American Eagle|Hollister|Abercrombie & Fitch|Pimkie|Camaïeu|Promod|Etam|Jennyfer|Cache Cache|Bonobo|Celio|Jules|Brice|Burton|Only|Vero Moda|Jack & Jones|Selected|Vila|Pieces|Monki|Weekday|Cos|& Other Stories|Massimo Dutti|Oysho|Lefties|Tezenis|Calzedonia|Intimissimi|Women\'secret|Undiz|Sézane|Cotélac|Naf Naf|Morgan|Mim|La Redoute|Damart|Armand Thiery|Grain de Malice|Tex|In Extenso|Orsay|Tally Weijl|New Look|River Island|Topshop|Next|Marks & Spencer|Reserved|Cropp|House|Sinsay|Terranova|Springfield|' +
    // Sport
    'Nike|Adidas|Puma|Reebok|New Balance|Converse|Vans|Fila|Kappa|Ellesse|Champion|Under Armour|Asics|Salomon|Hoka|Brooks|Saucony|Mizuno|Umbro|Lotto|Diadora|Le Coq Sportif|Lululemon|Gymshark|Decathlon|Kalenji|Quechua|Domyos|Kipsta|Wedze|Tribord|Jordan|Yeezy|On Running|Oakley|The North Face|Patagonia|Columbia|Salewa|Mammut|Millet|Berghaus|Helly Hansen|Napapijri|Canada Goose|Moncler|Eastpak|Kipling|Herschel|Fjällräven|Quiksilver|Billabong|Roxy|Rip Curl|O\'Neill|Volcom|Element|Hurley|Supreme|Stüssy|Carhartt|Dickies|Obey|Thrasher|' +
    // Marques de jeans et casual
    'Levi\'s|Lee|Wrangler|Diesel|G-Star Raw|Pepe Jeans|Replay|Tommy Hilfiger|Tommy Jeans|Calvin Klein|Lacoste|Ralph Lauren|Polo Ralph Lauren|Guess|Superdry|Esprit|Benetton|United Colors of Benetton|Desigual|Jott|Cecil|Street One|Tom Tailor|S.Oliver|Gerry Weber|Marc O\'Polo|Scotch & Soda|Pepe|Kaporal|Teddy Smith|Jack Wills|Fred Perry|Barbour|Gant|Hackett|Brooks Brothers|Dockers|Timberland|Cars Jeans|Armor Lux|Saint James|Petit Bateau|Aigle|Bensimon|Éden Park|Faguo|Ben Sherman|Lyle & Scott|Pull-in|Harmont & Blaine|Zadig & Voltaire|Sandro|Maje|The Kooples|Claudie Pierlot|Ba&sh|Comptoir des Cotonniers|Princesse tam.tam|American Vintage|Isabel Marant|APC|Maison Kitsuné|Sessun|Hartford|Bellerose|Vanessa Bruno|Paul Smith|' +
    // Luxe
    'Gucci|Louis Vuitton|Chanel|Dior|Prada|Burberry|Balenciaga|Saint Laurent|Yves Saint Laurent|Hermès|Fendi|Versace|Valentino|Givenchy|Celine|Loewe|Bottega Veneta|Miu Miu|Balmain|Kenzo|Stone Island|CP Company|Off-White|Armani|Emporio Armani|Armani Exchange|Giorgio Armani|Hugo Boss|Boss|Dolce & Gabbana|Michael Kors|Marc Jacobs|Kate Spade|Coach|Longchamp|Furla|Lancel|Tory Burch|Vivienne Westwood|Alexander McQueen|Moschino|Max Mara|Maison Margiela|Acne Studios|Ami Paris|Jacquemus|Lanvin|Chloé|Tod\'s|Church\'s|Salvatore Ferragamo|Jimmy Choo|Christian Louboutin|Manolo Blahnik|' +
    // Chaussures
    'Dr. Martens|Clarks|UGG|Birkenstock|Crocs|Skechers|Geox|Sebago|Veja|Tamaris|Minelli|André|San Marina|Eram|Kickers|Palladium|Camper|Pataugas|Bocage|Stéphane Kélian|Mephisto|Havaianas|Ipanema|Melissa|Steve Madden|Aldo|Call It Spring|Buffalo|Lowa|Meindl|Scarpa|La Sportiva|Merrell|Keen|Teva|Hunter|Le Chameau|Bama|Rieker|Gabor|Ara|Remonte|Josef Seibel|Bugatti|' +
    // Enfants
    'Okaïdi|Obaïbi|Vertbaudet|Sergent Major|Jacadi|Catimini|Tape à l\'œil|Orchestra|Du Pareil au Même|DPAM|Z Generation|Name It|Mayoral|Bout\'Chou|Absorba|Noukie\'s|Cyrillus|Bonpoint|Moulin Roty|Mini Boden|Boden|Disney|' +
    // Sacs, accessoires et autres
    'Pandora|Swarovski|Fossil|Casio|Swatch|Daniel Wellington|Ray-Ban|Polaroid|Maui Jim|Tissot|Seiko|Citizen|Parfois|Claire\'s|Accessorize|Lola Rose|Agatha|Histoire d\'Or|Bijou Brigitte|' +
    'Sans marque|Autre'
  ).split('|').map((b) => b.trim()).filter(Boolean);

  const COLORS = ['Noir', 'Blanc', 'Gris', 'Beige', 'Crème', 'Marron', 'Rose', 'Rouge', 'Bordeaux', 'Orange', 'Corail', 'Abricot', 'Jaune', 'Moutarde', 'Vert', 'Kaki', 'Menthe', 'Turquoise', 'Bleu', 'Bleu clair', 'Bleu marine', 'Violet', 'Argenté', 'Doré', 'Multicolore', 'Transparent'];

  const CONDITIONS = ['Neuf avec étiquette', 'Neuf sans étiquette', 'Très bon état', 'Bon état', 'Satisfaisant'];

  const MATERIALS = ['Coton', 'Polyester', 'Laine', 'Cachemire', 'Lin', 'Soie', 'Viscose', 'Denim', 'Cuir', 'Cuir synthétique', 'Daim', 'Nylon', 'Acrylique', 'Élasthanne', 'Velours', 'Polaire', 'Mélange de matières', 'Autre'];

  // ----- Tailles -----
  const range = (from, to, step = 1) => {
    const out = [];
    for (let v = from; v <= to + 1e-9; v += step) out.push(String(Math.round(v * 10) / 10));
    return out;
  };
  const LETTERS = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '4XL', '5XL'];
  const SIZES = {
    femmeVetements: [...LETTERS, ...range(32, 54, 2), 'Taille unique'],
    hommeVetements: [...LETTERS, ...range(38, 60, 2), 'Taille unique'],
    pantalonFemme: [...LETTERS, ...range(32, 54, 2), ...range(24, 36).map((n) => 'W' + n), 'Taille unique'],
    pantalonHomme: [...LETTERS, ...range(38, 60, 2), ...range(28, 42).map((n) => 'W' + n), 'Taille unique'],
    chaussuresFemme: range(35, 43, 0.5),
    chaussuresHomme: range(38, 48, 0.5),
    chaussuresEnfant: range(16, 40),
    enfantVetements: ['Naissance (50 cm)', '1 mois (56 cm)', '3 mois (62 cm)', '6 mois (68 cm)', '9 mois (74 cm)', '12 mois (80 cm)', '18 mois (86 cm)', '2 ans (92 cm)', '3 ans (98 cm)', '4 ans (104 cm)', '5 ans (110 cm)', '6 ans (116 cm)', '7 ans (122 cm)', '8 ans (128 cm)', '9 ans (134 cm)', '10 ans (140 cm)', '11 ans (146 cm)', '12 ans (152 cm)', '13 ans (158 cm)', '14 ans (164 cm)', '15 ans (170 cm)', '16 ans (176 cm)'],
    accessoires: ['Taille unique', 'XS', 'S', 'M', 'L', 'XL']
  };

  // Quelle liste de tailles pour cette catégorie ? (path = ['Femmes', 'Vêtements', 'Jeans', ...])
  function sizesFor(path) {
    const [rayon, section, type] = path;
    if (!rayon) return [];
    const isPants = /jeans|pantalon/i.test(String(type)) || /pantalons et jeans/i.test(String(path[2]));
    if (rayon === 'Enfants') {
      // Enfants > Filles/Garçons/Bébé > Vêtements/Chaussures/Accessoires
      const kind = path[2];
      if (!kind) return [];
      if (kind === 'Chaussures') return SIZES.chaussuresEnfant;
      if (kind === 'Accessoires') return SIZES.accessoires;
      return SIZES.enfantVetements;
    }
    if (!section) return [];
    if (section === 'Chaussures') return rayon === 'Femmes' ? SIZES.chaussuresFemme : SIZES.chaussuresHomme;
    if (section === 'Vêtements') {
      if (rayon === 'Femmes') return isPants ? SIZES.pantalonFemme : SIZES.femmeVetements;
      return isPants ? SIZES.pantalonHomme : SIZES.hommeVetements;
    }
    return SIZES.accessoires; // sacs et accessoires
  }

  // ----- Utilitaires sur l'arbre de catégories -----
  // Retourne toutes les catégories "finales" sous forme de chemins (listes de noms)
  function leafPaths(node = CATEGORIES, prefix = []) {
    const out = [];
    for (const [name, child] of Object.entries(node)) {
      const path = [...prefix, name];
      if (child) out.push(...leafPaths(child, path));
      else out.push(path);
    }
    return out;
  }

  const norm = (s) => String(s).trim().toLowerCase();
  const matchIn = (list, value) => list.find((item) => norm(item) === norm(value)) || null;

  const api = { CATEGORIES, BRANDS, COLORS, CONDITIONS, MATERIALS, SIZES, sizesFor, leafPaths, matchIn };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.VINTED = api;
})(typeof window !== 'undefined' ? window : globalThis);
