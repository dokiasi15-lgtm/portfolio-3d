export type Stop = { id: string; name: string; kind: string; position: [number, number, number]; height: number; image?: string; description: string; detail?: string }

export const stops: Stop[] = [
  { id: 'hospital', name: 'Hôpital Général de Référence', kind: 'Équipement de santé · Master 1', position: [-7, 0, -3], height: 2.25, description: 'Un hôpital pensé avec le relief. Les circulations, les accès et les jardins composent une architecture de soin attentive aux usages.', detail: 'Projet académique · ISAU' },
  { id: 'nova', name: 'NOVA.KIN', kind: 'Innovation · Projet de fin de cycle', position: [-2, 0, -7], height: 3.15, description: 'Un centre dédié à l’innovation technologique congolaise, imaginé comme un lieu où apprendre, expérimenter et faire grandir les idées.', detail: 'Projet de fin de cycle · ISAU' },
  { id: 'limete', name: 'Galerie marchande de Limete', kind: 'Commerce · Kinshasa', position: [4, 0, -5], height: 1.85, description: 'Une place commerciale à la 7ᵉ Rue de Limete, conçue comme un espace de rencontre au cœur des activités du quartier.', detail: 'Projet architectural · Limete, Kinshasa' },
  { id: 'water', name: 'Maison de l’Eau', kind: 'Paysage · Rivière Djili', position: [7, 0, 1], height: 2.35, description: 'Un lieu de reconnexion à la rivière Djili : un parcours entre paysage, découverte et vie quotidienne.', detail: 'Projet architectural · Kinshasa' },
  { id: 'vuluka', name: 'Mémorial VULUKA', kind: 'Mémoire · Concours FONAREV', position: [2, 0, 5], height: 2.65, description: 'Un lieu de mémoire et de recueillement. La proposition VULUKA a été retenue comme projet lauréat du concours FONAREV.', detail: '1er prix · Concours FONAREV, 2025' },
  { id: 'about', name: 'À propos', kind: 'Architecte · Kinshasa', position: [-7, 0, 5], height: 1.7, description: 'Étudiant en Master d’architecture à l’ISAU, Michelange explore les liens entre espaces, expériences humaines et histoires des territoires.', detail: 'Cofondateur et coordinateur du Club Mak-Archi' },
  { id: 'contact', name: 'Rencontrons-nous', kind: 'Contact', position: [7, 0, 7], height: 1.55, description: 'Pour échanger autour d’un projet, d’une collaboration ou de la culture architecturale.', detail: 'Kinshasa · République démocratique du Congo' },
]

export const palette = { ground: '#e9e5da', clay: '#a9654d', sage: '#78816f', water: '#8faeb1', brass: '#bf9865' }
