// Everywhere the pets can go. The room comes first; every other place is bought in the shop (data/items.js, same id).
// out: what the pets run to when they leave. always: what is there from the start.
// front: how far back pets wander, so the things behind them can be tapped. edge: the furthest back they can walk.
export const PLACES = [
  { id: 'room', name: 'Home', icon: 'home', out: 'door', front: 615, edge: 612, line: 'inside', always: ['window', 'rug', 'lamp', 'plant', 'water'] },
  { id: 'garden', name: 'Garden', icon: 'garden', out: 'home', front: 695, edge: 612, line: 'outside', always: ['home', 'tree', 'plot0', 'plot1', 'plot2'] },
  { id: 'pond', name: 'Pond', icon: 'pond', out: 'path', front: 698, edge: 650, line: 'toPond', always: ['path', 'lake', 'duck', 'frog', 'reeds0', 'reeds1', 'reeds2', 'reeds3'] },
  { id: 'farm', name: 'Farm', icon: 'farm', out: 'path', front: 690, edge: 630, line: 'toFarm', always: ['path', 'coop', 'nest0', 'nest1', 'nest2', 'sheep', 'cow'] },
  { id: 'forest', name: 'Magic Forest', icon: 'forest', out: 'path', front: 690, edge: 630, line: 'toForest', always: ['path', 'oak', 'shroom0', 'shroom1', 'shroom2', 'shroom3', 'shroom4'] },
];
export const placeOf = (id) => PLACES.find((p) => p.id === id);
export const isPlace = (id) => PLACES.some((p) => p.id === id);

// The seasons change by themselves with the month (or a grown-up picks one). Each brings one thing to the garden.
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const SEASON_THING = { spring: 'puddle', summer: 'sprinkler', autumn: 'leaves', winter: 'snowman' };
export const seasonOf = (choice, month) => (SEASONS.includes(choice) ? choice : SEASONS[Math.floor(((month + 10) % 12) / 3)]);
