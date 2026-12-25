// Paires de mots proches. Ajoutez-en autant que vous voulez : ["mot 1", "mot 2"],
// Une bonne paire : presque tous les indices marchent pour les deux mots, et le mot
// ne se devine pas dès le premier tour. À éviter : les objets trop évidents (Chat / Chien).
const WORD_PAIRS = [
  // Émotions & caractère
  ["Jalousie", "Envie"], ["Honte", "Culpabilité"], ["Nostalgie", "Mélancolie"], ["Fierté", "Arrogance"],
  ["Stress", "Trac"], ["Ennui", "Flemme"], ["Colère", "Rancune"], ["Courage", "Inconscience"],
  ["Confiance", "Naïveté"], ["Surprise", "Déception"], ["Timidité", "Discrétion"], ["Patience", "Résignation"],
  ["Ambition", "Avidité"], ["Politesse", "Hypocrisie"], ["Charisme", "Charme"], ["Humour", "Ironie"],
  ["Peur", "Dégoût"], ["Espoir", "Illusion"], ["Curiosité", "Indiscrétion"], ["Générosité", "Pitié"],
  ["Solitude", "Liberté"], ["Paresse", "Fatigue"], ["Franchise", "Méchanceté"], ["Têtu", "Déterminé"],
  // Relations
  ["Crush", "Ex"], ["Rupture", "Dispute"], ["Premier rendez-vous", "Entretien d'embauche"], ["Fiançailles", "Mariage"],
  ["Friendzone", "Râteau"], ["Colocataire", "Voisin"], ["Meilleur ami", "Frère"], ["Belle-mère", "Patronne"],
  ["Compliment", "Drague"], ["Secret", "Mensonge"], ["Promesse", "Pari"], ["Trahison", "Infidélité"],
  ["Rumeur", "Légende urbaine"], ["Excuse", "Alibi"], ["Conseil", "Reproche"], ["Coup de foudre", "Obsession"],
  ["Saint-Valentin", "Anniversaire de couple"], ["Invité", "Squatteur"], ["Rival", "Ennemi"], ["Blague", "Moquerie"],
  // Moments gênants & vie quotidienne
  ["Malaise", "Silence"], ["Gueule de bois", "Décalage horaire"], ["Insomnie", "Cauchemar"], ["Sieste", "Grasse matinée"],
  ["Déménagement", "Travaux"], ["Panne de batterie", "Panne de réseau"], ["Embouteillage", "File d'attente"], ["Retard", "Oubli"],
  ["Ménage", "Lessive"], ["Régime", "Jeûne"], ["Lundi matin", "Rentrée"], ["Pause café", "Récréation"],
  ["Répondeur", "Message vocal"], ["Mot de passe", "Code PIN"], ["Spam", "Publicité"], ["Notification", "Alarme"],
  ["Faute de frappe", "Lapsus"], ["Déjà-vu", "Coïncidence"], ["Hoquet", "Éternuement"], ["Fou rire", "Crise de larmes"],
  ["Ronflement", "Bâillement"], ["Coup de soleil", "Bronzage"], ["Courbature", "Crampe"], ["Chatouille", "Démangeaison"],
  // Argent, travail & études
  ["Pourboire", "Pot-de-vin"], ["Salaire", "Argent de poche"], ["Loyer", "Crédit"], ["Amende", "Impôt"],
  ["Héritage", "Loto"], ["Soldes", "Contrefaçon"], ["Démission", "Licenciement"], ["Stage", "Période d'essai"],
  ["Réunion", "Exposé"], ["Grève", "Manifestation"], ["Télétravail", "Arrêt maladie"], ["Retraite", "Chômage"],
  ["Diplôme", "Médaille"], ["Antisèche", "Pompe"], ["Punition", "Vengeance"], ["Bulletin scolaire", "Casier judiciaire"],
  ["Baccalauréat", "Permis de conduire"], ["Contrat", "Serment"], ["Concurrence", "Compétition"], ["Remboursement", "Réduction"],
  // Soirées, jeux & sorties
  ["Afterwork", "Apéro"], ["Enterrement de vie de garçon", "Nouvel An"], ["Festival", "Boîte de nuit"], ["Karaoké", "Blind test"],
  ["Escape game", "Chasse au trésor"], ["Action ou vérité", "Je n'ai jamais"], ["Loup-garou", "Cluedo"], ["Casino", "Bourse"],
  ["Poker", "Bluff"], ["Paintball", "Laser game"], ["Grand huit", "Saut à l'élastique"], ["Maison hantée", "Train fantôme"],
  ["Cirque", "Parc d'attractions"], ["Tour de magie", "Arnaque"], ["Déguisement", "Uniforme"], ["Videur", "Garde du corps"],
  ["DJ", "Chef d'orchestre"], ["Stand-up", "Discours"], ["Pique-nique", "Barbecue"], ["Buffet à volonté", "Brunch"],
  // Lieux
  ["Salle d'attente", "Ascenseur"], ["Grenier", "Cave"], ["Couloir", "Tunnel"], ["Balcon", "Toit"],
  ["Phare", "Tour de contrôle"], ["Île déserte", "Oasis"], ["Frontière", "Péage"], ["Station-service", "Aire d'autoroute"],
  ["Cimetière", "Église"], ["Ruines", "Chantier"], ["Labyrinthe", "Catacombes"], ["Bunker", "Prison"],
  ["Spa", "Hammam"], ["Vestiaire", "Cabine d'essayage"], ["Laverie", "Salon de coiffure"], ["Tribunal", "Conseil de classe"],
  ["Ambassade", "Mairie"], ["Zoo", "Aquarium"], ["Brocante", "Musée"], ["Refuge", "Auberge de jeunesse"],
  ["Las Vegas", "Dubaï"], ["Venise", "Amsterdam"], ["Islande", "Norvège"], ["Bretagne", "Normandie"],
  // Personnages & métiers
  ["Espion", "Détective"], ["Voyante", "Psychologue"], ["Dentiste", "Tatoueur"], ["Influenceur", "Vendeur"],
  ["Paparazzi", "Stalker"], ["Otage", "Prisonnier"], ["Témoin", "Complice"], ["Voleur", "Hacker"],
  ["Mafieux", "Politicien"], ["Dictateur", "Gourou"], ["Clone", "Jumeau"], ["Robot", "Marionnette"],
  ["Ange gardien", "Bonne étoile"], ["Fantôme", "Ami imaginaire"], ["Super-héros", "Pompier"], ["Mercenaire", "Pirate"],
  ["Arbitre", "Juge"], ["Coach", "Professeur"], ["Doublure", "Remplaçant"], ["Cascadeur", "Acrobate"],
  ["Baby-sitter", "Grand-mère"], ["Serveur", "Steward"], ["Critique", "Jury"], ["Touriste", "Explorateur"],
  // Objets moins évidents
  ["Boussole", "GPS"], ["Loupe", "Jumelles"], ["Masque", "Cagoule"], ["Journal intime", "Autobiographie"],
  ["Testament", "Lettre d'adieu"], ["Sablier", "Chronomètre"], ["Coffre-fort", "Tirelire"], ["Talisman", "Porte-bonheur"],
  ["Trophée", "Souvenir"], ["Perruque", "Fausse moustache"], ["Menottes", "Bracelet"], ["Ticket de caisse", "Billet de train"],
  ["Boîte noire", "Caméra de surveillance"], ["Détecteur de fumée", "Détecteur de mensonges"], ["Drone", "Cerf-volant"], ["Parachute", "Airbag"],
  ["Béquilles", "Fauteuil roulant"], ["Pansement", "Scotch"], ["Aimant", "Colle"], ["Interrupteur", "Sonnette"],
  ["Épouvantail", "Mannequin"], ["Télescope", "Microscope"], ["Élastique", "Ressort"], ["Extincteur", "Bombe lacrymogène"],
  // Nourriture, version difficile
  ["Moutarde", "Wasabi"], ["Anchois", "Olive"], ["Foie gras", "Caviar"], ["Huître", "Escargot"],
  ["Chewing-gum", "Bonbon"], ["Dessert", "Goûter"], ["Restes", "Surgelés"], ["Cannelle", "Vanille"],
  ["Tisane", "Sirop pour la toux"], ["Boisson énergisante", "Café"], ["Cornichon", "Câpre"], ["Croûton", "Biscotte"],
  ["Noix de coco", "Ananas"], ["Fromage bleu", "Fromage de chèvre"], ["Risotto", "Purée"], ["Panettone", "Brioche"],
  // Nature & science
  ["Éclipse", "Aurore boréale"], ["Avalanche", "Tsunami"], ["Brouillard", "Fumée"], ["Canicule", "Sécheresse"],
  ["Volcan", "Geyser"], ["Écho", "Reflet"], ["Mirage", "Hallucination"], ["Gravité", "Magnétisme"],
  ["Étoile filante", "Feu d'artifice"], ["Trou noir", "Triangle des Bermudes"], ["Virus", "Parasite"], ["Fossile", "Momie"],
  ["Hibernation", "Coma"], ["Caméléon", "Pieuvre"], ["Hyène", "Vautour"], ["Paresseux", "Koala"],
  ["Moustique", "Sangsue"], ["Corbeau", "Chauve-souris"], ["Hérisson", "Cactus"], ["Méduse", "Ortie"],
  // Culture, écrans & idées
  ["Spoiler", "Bande-annonce"], ["Remake", "Reprise"], ["Générique", "Refrain"], ["Mème", "Emoji"],
  ["Podcast", "Livre audio"], ["Téléréalité", "Documentaire"], ["Fake news", "Théorie du complot"], ["Intelligence artificielle", "Moteur de recherche"],
  ["Horoscope", "Météo"], ["Superstition", "Religion"], ["Destin", "Hasard"], ["Karma", "Justice"],
  ["Paradis", "Utopie"], ["Fin du monde", "Panne générale"], ["Voyage dans le temps", "Réincarnation"], ["Immortalité", "Célébrité"],
  ["Conte", "Mythe"], ["Caricature", "Portrait"], ["Censure", "Secret d'État"], ["Révolution", "Coup d'État"],
  ["Matrix", "Inception"], ["Squid Game", "Hunger Games"], ["Breaking Bad", "Narcos"], ["Titanic", "Roméo et Juliette"],
  ["Sherlock Holmes", "Batman"], ["Dracula", "Frankenstein"], ["Pokémon", "Digimon"], ["Koh-Lanta", "Pékin Express"],
];
