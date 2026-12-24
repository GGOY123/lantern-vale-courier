// Lantern Vale — world constants, palette, landmarks and the courier route.
// One clear job: every number and named place the rest of the game reads.

export const WORLD = {
  islandRadius: 340,        // land fades into sea past this distance from origin
  playRadius: 392,          // hard clamp so the courier never swims to nowhere
  waterLevel: 0.55,         // sea and lake surface height
  dayLengthSeconds: 600,    // one full dawn-to-dawn cycle while playing
  startTimeOfDay: 0.36,     // golden morning at spawn (0 = midnight, 0.5 = noon)
};

export const TUNING = {
  walkSpeed: 13,            // units per second on foot
  sprintSpeed: 21,
  cartSpeed: 34,            // sail-cart top speed on the route
  cartOffRouteSpeed: 22,
  acceleration: 26,
  turnRate: 3.4,            // radians per second, on foot
  cartTurnRate: 1.9,
  jumpVelocity: 11.5,
  gravity: 30,
  cameraDistance: 26,
  cameraMinDistance: 12,
  cameraMaxDistance: 58,
  cameraHeight: 10.5,
  fogNear: 150,
  fogFar: 520,
  interactRadius: 9,
  shardRadius: 4.2,
};

export const PALETTE = {
  skyTop: '#3d6fb8', skyMid: '#8fc3e8', skyHorizon: '#ffd9a0',
  sun: '#fff3c4', cloud: '#ffffff',
  seaDeep: '#256f8c', seaShallow: '#3598ad', foam: '#eafcff',
  sand: '#ecd9a3', grass: '#69b455', meadow: '#8fce62', forestFloor: '#4e9448',
  rock: '#8d8578', cliff: '#6f675c', snow: '#f4f8ff', dirtRoute: '#c9a166',
  pineDark: '#2e6b3e', pineLight: '#3f8a4c', trunk: '#7a5230',
  roofRed: '#b84a3a', roofBlue: '#3f6d9e', wallCream: '#f2e3c2', wallStone: '#cfc4ae',
  lanternGlow: '#ffcf6e', parcel: '#a9713f', sail: '#fff6e0', cartWood: '#8a5a33',
  coatTeal: '#1f7a78', coatTrim: '#ffd166', skin: '#f0c297', hatRed: '#c93b3b',
  shard: '#7ee8fa', beacon: '#ffe9a8',
};

// The five landmarks: each pulls the eye from spawn and holds one lantern to light.
export const LANDMARKS = [
  { id: 'clocktower', name: 'Clock Tower Village', x: 0,    z: 46,   lanternHeight: 34 },
  { id: 'lighthouse', name: 'Lighthouse Point',    x: 238,  z: -168, lanternHeight: 42 },
  { id: 'windmill',   name: 'Windmill Hill',       x: -196, z: -120, lanternHeight: 30 },
  { id: 'arch',       name: 'Sunken Arch Lake',    x: -128, z: 168,  lanternHeight: 22 },
  { id: 'balloon',    name: 'Balloon Dock',        x: 176,  z: 196,  lanternHeight: 26 },
];

// The dirt route: a loop through every landmark, drawn on the ground and the map.
export const ROUTE = [
  [0, 62], [64, 84], [128, 118], [176, 196], [206, 96], [238, -40], [238, -168],
  [150, -196], [40, -168], [-84, -160], [-196, -120], [-216, -20], [-188, 96],
  [-128, 168], [-64, 132], [0, 62],
];

export const SPAWN = { x: 0, z: 118, heading: Math.PI }; // south of village, facing the clock tower

// Parcel legs: pick up at one landmark, deliver to the next, route choice is yours.
export const PARCEL_LEGS = [
  { from: 'clocktower', to: 'windmill',   label: 'Deliver the windmill parcel' },
  { from: 'windmill',   to: 'lighthouse', label: 'Deliver the lighthouse parcel' },
  { from: 'lighthouse', to: 'balloon',    label: 'Deliver the balloon-dock parcel' },
];

export const SHARD_COUNT = 12;

// Star shards hide off the route: peaks, shore, forest and lake reward detours.
export const SHARD_SPOTS = [
  [40, -214], [-196, -150], [252, -140], [-150, 196], [96, -84], [-96, -60],
  [150, 40], [-240, 30], [60, 250], [-40, 250], [286, 60], [-286, -70],
];

export const CONTROLS_TEXT = [
  ['W A S D', 'move'], ['Mouse drag', 'orbit camera'], ['Wheel', 'zoom'],
  ['Shift', 'sprint'], ['Space', 'jump'], ['E', 'mount cart / interact'],
  ['M', 'big map'], ['P', 'pause'], ['R', 'back to route'],
];
