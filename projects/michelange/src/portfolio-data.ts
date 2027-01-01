export type Artifact = {
  page: number
  title: string
  src: string
}

export type Stop = {
  id: string
  name: string
  kind: string
  position: [number, number, number]
  landmark: string
  pages: Artifact[]
  description: string
  detail: string
  story: string[]
  accent: string
}

const book = 'https://dokiasi15-lgtm.github.io/portfolio-michelange/assets/'
const page = (number: number, title: string): Artifact => ({
  page: number,
  title,
  src: `${book}page-${String(number).padStart(2, '0')}.jpg`,
})

export const stops: Stop[] = [
  {
    id: 'map', name: 'Carte des projets', kind: 'Accueil du parcours · pages 02 & 07',
    position: [-4.3, 0, -4.8], landmark: 'ProjectMap', accent: '#d7b77e',
    pages: [page(2, 'Contenus'), page(7, 'Projets sélectionnés')],
    description: 'Une table d’orientation rassemble les projets et les étapes du portfolio. Choisissez un lieu sur la maquette pour passer de la vue de la ville à son dossier.',
    detail: 'Plan de visite · entrée de la ville.',
    story: ['Parcours', 'Projets', 'Lieux à explorer'],
  },
  {
    id: 'academy', name: 'Parcours & formation', kind: 'Le campus · pages 03–06, 38–41',
    position: [-3.1, 0, -0.5], landmark: 'School', accent: '#d8a86e',
    pages: [page(3, 'À propos'), page(4, 'Engagements & initiatives'), page(5, 'Formation & maîtrise logicielle'), page(6, 'Expériences professionnelles'), page(38, 'Collaboration'), page(39, 'École maternelle, primaire & secondaire'), page(40, 'Projet scolaire · perspectives'), page(41, 'Projet scolaire · images du projet')],
    description: 'Le bâtiment-école devient le fil conducteur de son parcours : des premières formations à la maîtrise des outils, des expériences professionnelles aux collaborations.',
    detail: 'Une visite en quatre étapes, construite à partir du portfolio.',
    story: ['Origines & engagements', 'Formation & maîtrise logicielle', 'Expériences professionnelles', 'Collaboration & projet scolaire'],
  },
  {
    id: 'hospital', name: 'Hôpital général de référence', kind: 'Projet 01 · pages 08–13',
    position: [-15.8, 0, -4.94], landmark: 'MusicRoom', accent: '#88a8a2',
    pages: [page(8, 'Présentation du projet'), page(9, 'Documents techniques'), page(10, 'Perspectives'), page(11, 'Vue aérienne'), page(12, 'Plans & coupes'), page(13, 'Croquis')],
    description: 'Entrez dans la maquette, puis faites apparaître le dossier par couches : implantation, organisation des volumes, plans, coupes, perspectives et croquis.',
    detail: 'Dossier architectural · pages originales consultables dans la maquette.',
    story: ['Implantation & usages', 'Lecture des plans et des coupes', 'Volumes et parcours', 'Croquis et intentions'],
  },
  {
    id: 'nova', name: 'NOVA.KIN', kind: 'Projet 02 · pages 14–20',
    position: [-15.55, 0, -0.39], landmark: 'ModernVilla', accent: '#d3996d',
    pages: [page(14, 'Projet de fin de cycle'), page(15, 'Processus conceptuel'), page(16, 'Documents techniques'), page(17, 'Perspective'), page(18, 'Développement'), page(19, 'Croquis'), page(20, 'Présentation')],
    description: 'Un centre d’innovation ancré dans les savoirs congolais. Explorez le passage du Lukasa et de la croisée des chemins vers le plan, les volumes et les espaces de rencontre.',
    detail: 'Projet de fin de cycle · ISAU · Kinshasa.',
    story: ['Référence au Lukasa', 'Croisée des chemins', 'Concept & organisation', 'Développement architectural'],
  },
  {
    id: 'limete', name: 'Galerie marchande · Limete', kind: 'Projet 03 · pages 21–28',
    position: [-9.57, 0, 5.41], landmark: 'Diner', accent: '#d8a86e',
    pages: [page(21, 'Projet · Limete, 7e Rue'), page(22, 'Plans & élévations'), page(23, 'Site existant'), page(24, 'Perspective'), page(25, 'Documents techniques'), page(26, 'Vue aérienne'), page(27, 'Espaces intérieurs'), page(28, 'Croquis')],
    description: 'La zone commerciale se lit comme une petite rue : partez du site existant, suivez les entrées et les espaces intérieurs, puis ouvrez plans, élévations et vues aériennes.',
    detail: 'Projet architectural · Limete, Kinshasa.',
    story: ['Le site de la 7e Rue', 'Parcours & accès', 'Plans et élévations', 'Espaces intérieurs'],
  },
  {
    id: 'water', name: 'Maison de l’Eau', kind: 'Projet 04 · pages 29–37',
    position: [-15.72, 0, 3.22], landmark: 'BackyardPool', accent: '#81b8b0',
    pages: [page(29, 'Projet · Maison de l’Eau'), page(30, 'Paysage & parcours'), page(31, 'Plans'), page(32, 'Perspective'), page(33, 'Plan paysager'), page(34, 'Développement'), page(35, 'Perspectives'), page(36, 'Ambiances'), page(37, 'Esquisses')],
    description: 'Une promenade paysagère au bord de l’eau. Le parcours relie les plans et le paysage aux perspectives, aux ambiances et aux esquisses du dossier.',
    detail: 'Paysage & architecture · Rivière Djili.',
    story: ['Le paysage comme point de départ', 'Parcours vers l’eau', 'Plan paysager & plans', 'Ambiances et esquisses'],
  },
  {
    id: 'vuluka', name: 'Mémorial VULUKA', kind: 'Concours · pages 42–44',
    position: [-4.8, 0, 4.5], landmark: 'MemoryGarden', accent: '#c9a16e',
    pages: [page(42, 'Concours'), page(43, 'Mémorial Vuluka · esquisses'), page(44, 'Mémorial Vuluka · concept')],
    description: 'Une halte plus silencieuse dans la ville. Les esquisses et le concept sont présentés comme une progression autour de la mémoire et du recueillement.',
    detail: 'Concours FONAREV · projet lauréat.',
    story: ['Le concours', 'Esquisses', 'Concept du mémorial'],
  },
  {
    id: 'gaze', name: 'Regard architectural', kind: 'Photographie · pages 45–50',
    position: [-13.9, 0, -0.85], landmark: 'PictureFrames', accent: '#aebdb0',
    pages: [page(45, 'Regard architectural'), page(46, 'Photographie · introduction'), page(47, 'Photographie architecturale'), page(48, 'Photographie architecturale'), page(49, 'Photographie architecturale'), page(50, 'Photographie architecturale')],
    description: 'Une galerie à parcourir à hauteur de regard : cadrages, matières, lumière et détails construisent une lecture personnelle de l’architecture.',
    detail: 'Photographie architecturale · sélection du portfolio.',
    story: ['Observer la lumière', 'Lire les matières', 'Cadrer les espaces', 'Série photographique'],
  },
  {
    id: 'beyond', name: 'Au-delà des projets', kind: 'Conclusion · pages 51–52',
    position: [-4.5, 0, 2.5], landmark: 'Horizon', accent: '#d9b47a',
    pages: [page(51, 'Au-delà des projets'), page(52, 'Texte · au-delà des projets')],
    description: 'Un belvédère pour prendre du recul : les idées, les apprentissages et les prochaines directions du portfolio se rejoignent ici.',
    detail: 'Conclusion du portfolio · pages 51–52.',
    story: ['Ce que les projets transmettent', 'Ce qui reste à imaginer'],
  },
  {
    id: 'tiktok', name: 'Studio TikTok', kind: 'Création de contenu · espace central',
    position: [-10.27, 0, -0.78], landmark: 'Stage', accent: '#e95d45',
    pages: [],
    description: 'La scène centrale est exclusivement dédiée à son activité TikTok : tournage, prise de parole et partage de la culture architecturale.',
    detail: 'Espace de création · réseaux et médias du portfolio.',
    story: ['Préparer le tournage', 'Partager l’architecture', 'Rencontrer sa communauté'],
  },
  {
    id: 'contact', name: 'Contact & réseaux', kind: 'Dernière halte · page 53',
    position: [-2.2, 0, 5.7], landmark: 'ContactGate', accent: '#dfc18d',
    pages: [page(53, 'Merci')],
    description: 'La visite se termine sur une place ouverte pour préparer un échange autour d’un projet, d’une collaboration ou de la culture architecturale.',
    detail: 'Kinshasa · coordonnées à ajouter.',
    story: ['Projets', 'Collaborations', 'Réseaux'],
  },
]

export const palette = {
  ground: '#84947b',
  asphalt: '#48534d',
  path: '#d7c6a7',
  clay: '#bd684f',
  sage: '#65785f',
  water: '#72aaa7',
  brass: '#d4a567',
}
