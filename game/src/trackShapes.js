// Switchback Grand Prix — the three tracks.
//
// Each track is a closed loop of control points (world units, y down) run
// through the Catmull-Rom model, plus the scenery that dresses it: trees,
// tyre stacks and grandstands placed by distance along the loop, and the
// palette the renderer paints it with. The shapes are the point of the
// game: no ovals. Switchback Park has a hairpin and an S; Harbor Loop is
// a kinked triangle by the water; Ember Ridge is a twisty climb with a
// fast sweeper. Names, shapes and colours are original.

export const TRACKS = [
  {
    name: 'Switchback Park',
    roadHalf: 58,
    grass: '#7fae4e',
    grassDark: '#6d9c40',
    asphalt: '#3a3f4a',
    edge: '#e8e6da',
    curbA: '#d8402e',
    curbB: '#f2efe4',
    points: [
      [1000, 2000], [1600, 2050], [2300, 2000], [2900, 1900],
      [3200, 1650], [3300, 1180], [3080, 860], [2720, 700],
      [2280, 860], [1920, 600], [1380, 640], [1020, 920],
      [700, 1150], [1000, 1350], [700, 1600], [750, 1900],
    ],
    scenery: [
      { kind: 'grandstand', s: 0.06, side: -1, w: 420 },
      { kind: 'grandstand', s: 0.56, side: 1, w: 360 },
      { kind: 'trees', s: 0.2, side: 1, n: 9 },
      { kind: 'trees', s: 0.42, side: -1, n: 7 },
      { kind: 'trees', s: 0.78, side: 1, n: 8 },
      { kind: 'tyres', s: 0.3, side: 1 },
      { kind: 'tyres', s: 0.68, side: -1 },
      { kind: 'tyres', s: 0.9, side: 1 },
    ],
  },
  {
    name: 'Harbor Loop',
    roadHalf: 58,
    grass: '#69a86b',
    grassDark: '#578f5a',
    asphalt: '#39404d',
    edge: '#e8e6da',
    curbA: '#d8402e',
    curbB: '#f2efe4',
    points: [
      [760, 1860], [1150, 2030], [1500, 2050], [2400, 1980], [3050, 1650],
      [3250, 1150], [2950, 750], [2300, 520], [1600, 560],
      [1150, 900], [900, 1300], [620, 1600],
    ],
    scenery: [
      { kind: 'grandstand', s: 0.1, side: 1, w: 380 },
      { kind: 'grandstand', s: 0.62, side: -1, w: 340 },
      { kind: 'trees', s: 0.3, side: -1, n: 8 },
      { kind: 'trees', s: 0.5, side: 1, n: 6 },
      { kind: 'trees', s: 0.85, side: -1, n: 9 },
      { kind: 'tyres', s: 0.45, side: 1 },
      { kind: 'tyres', s: 0.75, side: -1 },
    ],
  },
  {
    name: 'Ember Ridge',
    roadHalf: 56,
    grass: '#8a9a4b',
    grassDark: '#77873e',
    asphalt: '#3c3a44',
    edge: '#e8e6da',
    curbA: '#e07b12',
    curbB: '#f2efe4',
    points: [
      [650, 1750], [1150, 2080], [1900, 2000], [2600, 2080],
      [3100, 1750], [3250, 1250], [3000, 800], [2400, 580],
      [1800, 700], [1350, 1000], [950, 900], [650, 1250],
    ],
    scenery: [
      { kind: 'grandstand', s: 0.05, side: -1, w: 400 },
      { kind: 'grandstand', s: 0.5, side: 1, w: 360 },
      { kind: 'trees', s: 0.25, side: 1, n: 10 },
      { kind: 'trees', s: 0.65, side: -1, n: 8 },
      { kind: 'trees', s: 0.88, side: 1, n: 7 },
      { kind: 'tyres', s: 0.35, side: -1 },
      { kind: 'tyres', s: 0.58, side: 1 },
      { kind: 'tyres', s: 0.82, side: -1 },
    ],
  },
];
