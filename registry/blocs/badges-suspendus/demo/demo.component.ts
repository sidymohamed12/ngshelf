import { Component, computed, inject } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { BadgeSuspendu, BadgesSuspendusComponent } from '../badges-suspendus.component';

const PERSONNES: readonly BadgeSuspendu[] = [
  {
    nom: 'Awa Ndiaye',
    role: 'Ingénieure web, Studio Baobab',
    sujet: 'Performance',
    etiquette: 'Atelier',
    texte:
      'Mesurer une page lente, trouver ce qui la retient, puis la rendre légère sans rien perdre.',
    precision: 'De 9 h 30 à 11 h, salle Fleuve',
    motif: [
      '.......###...',
      '......###....',
      '.....###.....',
      '....#######..',
      '.......###...',
      '......###....',
      '.....###.....',
      '....##.......',
      '...@.........',
    ],
  },
  {
    nom: 'Cheikh Sarr',
    role: 'Consultant, Regard Libre',
    sujet: 'Accessibilité',
    etiquette: 'Atelier',
    texte:
      'Parcourir un site au clavier et à la voix, puis corriger ce qui bloque, élément par élément.',
    precision: 'De 9 h 30 à 11 h, salle Île',
    motif: [
      '.............',
      '....#####....',
      '..##.....##..',
      '.#...###...#.',
      '#...##@##...#',
      '.#...###...#.',
      '..##.....##..',
      '....#####....',
      '.............',
    ],
  },
  {
    nom: 'Fatou Diallo',
    role: 'Architecte, Coopérative Kër',
    sujet: 'Systèmes de design',
    etiquette: 'Atelier',
    texte:
      'Des jetons aux composants : construire une base commune que toute l’équipe a envie d’utiliser.',
    precision: 'De 11 h 15 à 12 h 45, salle Fleuve',
    motif: [
      '#####...#####',
      '#...#...#...#',
      '#...#...#...#',
      '#####...#####',
      '.............',
      '#####....@...',
      '#...#...@@@..',
      '#...#..@@@@@.',
      '#####........',
    ],
  },
  {
    nom: 'Ibrahima Fall',
    role: 'Motion designer indépendant',
    sujet: 'Mouvement',
    etiquette: 'Atelier',
    texte:
      'Donner du poids, de l’élan et un rythme aux interfaces, sans fatiguer ceux qui les utilisent.',
    precision: 'De 11 h 15 à 12 h 45, salle Île',
    motif: [
      '.............',
      '..##.........',
      '.#..#........',
      '#....#.....@.',
      '#....#....#..',
      '......#...#..',
      '......#..#...',
      '.......##....',
      '.............',
    ],
  },
  {
    nom: 'Mariama Ba',
    role: 'Responsable qualité, Teranga Labs',
    sujet: 'Tests',
    etiquette: 'Atelier',
    texte: 'Écrire des tests qui protègent vraiment, et supprimer ceux qui ne font que ralentir.',
    precision: 'De 14 h à 15 h 30, salle Fleuve',
    motif: [
      '...........@.',
      '..........##.',
      '.........##..',
      '#.......##...',
      '##.....##....',
      '.##...##.....',
      '..##.##......',
      '...###.......',
      '....#........',
    ],
  },
  {
    nom: 'Ousmane Sow',
    role: 'Analyste, Marché Ouvert',
    sujet: 'Données',
    etiquette: 'Atelier',
    texte:
      'Choisir la bonne forme pour un chiffre, et la dessiner pour qu’on la comprenne d’un regard.',
    precision: 'De 14 h à 15 h 30, salle Île',
    motif: [
      '..........@@.',
      '..........##.',
      '......##..##.',
      '......##..##.',
      '..##..##..##.',
      '..##..##..##.',
      '..##..##..##.',
      '.............',
      '#############',
    ],
  },
  {
    nom: 'Khady Gueye',
    role: 'Graphiste, Atelier Sable',
    sujet: 'Typographie',
    etiquette: 'Atelier',
    texte:
      'Régler un texte pour l’écran : la taille, l’interligne, la mesure, et tout ce qui se sent.',
    precision: 'De 15 h 45 à 17 h, salle Fleuve',
    motif: [
      '......#......',
      '.....###.....',
      '.....#.#.....',
      '....##.##....',
      '....#...#....',
      '...#######...',
      '...#.....#...',
      '..##.....##..',
      '.####...####@',
    ],
  },
  {
    nom: 'Moussa Diop',
    role: 'Fondateur des Rencontres',
    sujet: 'Communauté',
    etiquette: 'Clôture, 17 h 15',
    texte: 'Pourquoi partager son code change un métier, et comment commencer dès demain matin.',
    precision: 'À 17 h 15, grande salle',
    motif: [
      '..###...###..',
      '.#...#.#...#.',
      '#.....#.....#',
      '#.....@.....#',
      '.#.........#.',
      '..#.......#..',
      '...#.....#...',
      '....#...#....',
      '......#......',
    ],
  },
];

/** Même ordre que les portraits de démonstration. */
const BADGES: readonly BadgeSuspendu[] = PERSONNES.map((personne, i) => ({
  ...personne,
  photo: imagesDemo('badges-suspendus')[i]?.src,
}));

/**
 * Scène de l'aperçu : une journée d'ateliers fictive. Dans une case que le visiteur n'a pas activée, la rangée
 * va et vient d'elle-même (non livré) ; activée, la page défile pour de vrai.
 */
@Component({
  selector: 'ngs-demo',
  imports: [BadgesSuspendusComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-badges-suspendus
        data-hote
        titre="Huit voix, une seule journée."
        texte="Sept ateliers en petit groupe, puis tout le monde se retrouve pour la clôture."
        evenement="Rencontres du fleuve"
        couleur="#3157ff"
        couleurTexte="#ffffff"
        [badges]="badges"
        [visuel]="visuel()"
        [cordon]="contexte.nombre('cordon', 100)"
        [balancement]="contexte.nombre('balancement', 100)"
        [pilotage]="pilotage()"
        [progression]="progression()"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly badges = BADGES;
  protected readonly contexte = inject(ApercuService);
  readonly #auto = creerProgressionAuto();
  /** Case de la planche que le visiteur n'a pas activée : boucle automatique ; activée : vrai défilement. */
  readonly #enBoucle = computed(() => this.contexte.vignette() && !this.contexte.manipulation());
  protected readonly visuel = computed(() =>
    this.contexte.choix<'motif' | 'photo'>('visuel', ['motif', 'photo'], 'motif'),
  );
  protected readonly pilotage = computed(() =>
    this.#enBoucle()
      ? ('manuel' as const)
      : this.contexte.choix<'defilement' | 'libre' | 'manuel'>(
          'pilotage',
          ['defilement', 'libre', 'manuel'],
          'defilement',
        ),
  );
  protected readonly progression = computed(() =>
    this.#enBoucle() ? this.#auto() : this.contexte.nombre('progression', 0.5),
  );
}
