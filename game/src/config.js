// APEX CIRCUIT — constants: world, palette, physics, track and car specs.

export const W = 1280;
export const H = 720;
export const LAPS = 3;
export const TRACK_WIDTH = 68;

export const COLORS = {
  grass: '#2b5b36',
  grassAlt: '#2f613c',
  roadEdge: '#161a20',
  asphalt: '#454b54',
  dash: 'rgba(240, 244, 250, 0.55)',
  checkerA: '#0d0f12',
  checkerB: '#f2f5f9',
  text: '#f2f5f9',
  dim: '#9aa4b2',
  accent: '#ffd166',
  danger: '#ff5d5d',
  nitro: '#4fe3ff',
  panel: 'rgba(8, 11, 16, 0.72)',
  panelEdge: 'rgba(255, 255, 255, 0.10)',
};

export const PHYSICS = {
  maxSpeed: 460,      // px/s — displayed as ~340 km/h
  nitroSpeed: 570,    // px/s — displayed as ~421 km/h
  accel: 255,
  brake: 470,
  reverseMax: 140,
  steerRate: 2.9,     // rad/s at the most effective speed
  gripRoad: 9,
  gripGrass: 3.2,
  coastDrag: 0.9,
  offDrag: 2.0,
  offTrackSpeed: 0.38,
  nitroDrain: 0.30,
  nitroRefill: 0.09,
  kmhScale: 340 / 460,
};

// Closed centerline, clockwise on screen. Waypoint 0 is the start/finish line.
// Bottom straight -> rounded right sweeper -> tight top-right hairpin ->
// chicane -> long top sweep -> rounded left return.
export const WAYPOINTS = [
  [500, 622], [610, 622], [720, 622], [830, 618], [925, 608],
  [1005, 582], [1068, 535], [1103, 468], [1112, 395],
  [1108, 325], [1086, 266], [1038, 234], [988, 243], [966, 286], [972, 326],
  [948, 352], [898, 352],
  [846, 354], [792, 330], [740, 356], [688, 330], [636, 354],
  [560, 350], [480, 347], [400, 340],
  [330, 343], [270, 357], [235, 392], [225, 442], [226, 500], [236, 556],
  [258, 595], [300, 615], [360, 620], [430, 622],
];

export const PLAYER_SPEC = {
  name: 'YOU',
  color: '#e63946',
  stripe: true,
  shape: 0,
  isPlayer: true,
};

export const AI_SPECS = [
  { name: 'AZURE', color: '#3d7bff', shape: 1, speedFactor: 0.940, skill: 0.98, lane: -14 },
  { name: 'SUNBEAM', color: '#f4c430', shape: 2, speedFactor: 0.970, skill: 1.00, lane: 14 },
  { name: 'EMERALD', color: '#2ecc71', shape: 3, speedFactor: 0.915, skill: 0.94, lane: 0 },
];
