// Декоры корпуса — из конструктора кухни (konstruktor/data/decors.json), те же текстуры и поправки цвета.
// tex — набор карт assets/tex/<tex>_diff|_rough|_nor_gl.webp (Poly Haven, CC0 — assets/LICENSES.txt); без tex — однотонный.
export const DECORS = [
  { id: 'corpus_white', name: 'Белый', color: '#e9e7e2', rough: 0.55 },
  { id: 'corpus_grey', name: 'Серый', color: '#b7b4ae', rough: 0.55 },
  { id: 'corpus_anth', name: 'Антрацит', color: '#45474a', rough: 0.55 },
  { id: 'cashmere', name: 'Кашемир', color: '#d7cec2', rough: 0.55 },
  { id: 'oak_white', avg: '#d8ccbb', name: 'Дуб белёный', tex: 'white_oak_veneer', size: 1.2, sat: 0.6, bright: 1.3, tint: '#f4efe8', rough: 0.8, cc: 0.12 },
  { id: 'oak_natural', avg: '#b39a7b', name: 'Дуб натуральный', tex: 'oak_veneer_01', size: 1.25, sat: 0.55, tint: '#e6ded3', rough: 0.82, cc: 0.12 },
  { id: 'oak_grey', avg: '#8f877c', name: 'Дуб серый', tex: 'grey_oak_veneer_01', size: 1.2, sat: 0.9, tint: '#ffffff', rough: 0.8, cc: 0.1 },
  { id: 'walnut', avg: '#6e5646', name: 'Орех дымчатый', tex: 'american_walnut_veneer', size: 1.2, sat: 0.85, tint: '#ffffff', rough: 0.75, cc: 0.15 }
];
export const decorById = id => DECORS.find(d => d.id === id) || DECORS[5];
