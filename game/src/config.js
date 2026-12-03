// Switchback Grand Prix — shared constants.
//
// One place for every number the game tunes by: the canvas size, the
// fixed step, the four cars and how they differ, and the feel constants
// (acceleration, braking, drift, boost) that the physics and the AI read.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const STEP = 1 / 60;

// How far the camera sees: the view is CANVAS_W / CAMERA_ZOOM world units wide.
export const CAMERA_ZOOM = 1.45;

// Road half-width in world units. Cars are ~34 units long.
export const ROAD_HALF = 58;

// The four cars. Same grid, different character: top speed, acceleration,
// grip (how much speed a corner costs) and drift (how fast boost charges).
// Names and colours are original; the body shapes differ per car in the renderer.
export const CARS = [
  { name: 'Comet', color: '#e63b2e', dark: '#8f1d14', topSpeed: 430, accel: 300, grip: 1.0, drift: 1.0 },
  { name: 'Falcon', color: '#2e7fe6', dark: '#174a8f', topSpeed: 462, accel: 268, grip: 0.94, drift: 0.9 },
  { name: 'Badger', color: '#f2a007', dark: '#8f5f00', topSpeed: 408, accel: 318, grip: 1.08, drift: 1.1 },
  { name: 'Wasp', color: '#37b24d', dark: '#1d6b2e', topSpeed: 418, accel: 342, grip: 1.02, drift: 1.25 },
];

// The eight-car grid: the player takes one car, the other seven are AI
// drivers with a name, a car and a skill (1.0 is a perfect line).
export const DRIVERS = [
  { name: 'You', car: 0, skill: 1.0, human: true },
  { name: 'Mara', car: 1, skill: 0.985 },
  { name: 'Ivo', car: 2, skill: 0.97 },
  { name: 'Sena', car: 3, skill: 0.96 },
  { name: 'Rook', car: 0, skill: 0.945 },
  { name: 'Pip', car: 1, skill: 0.93 },
  { name: 'Dara', car: 2, skill: 0.915 },
  { name: 'Kip', car: 3, skill: 0.9 },
];

export const LAPS = 3;
export const GRID_CARS = 8;

// Feel constants. Speeds are world units per second; a lap is ~9,000 units,
// so a 400 u/s car laps in ~25 s with corners.
export const BRAKE = 620;
export const REVERSE_MAX = 90;
export const STEER_RATE = 2.6;
export const DRIFT_STEER = 4.1;
export const DRIFT_CHARGE = 0.55;
export const BOOST_TIME = 1.6;
export const BOOST_ACCEL = 340;
export const OFFTRACK_DRAG = 0.42;
export const GRIP_CURVE = 90000;

// The race the screenshots stage, and the one the title screen shows.
export const DEFAULT_TRACK = 0;
export const BEST_KEY = 'switchback-best';
