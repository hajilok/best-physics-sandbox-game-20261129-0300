// Shared tuning for Tinkerfall: world size, gravity, materials, colours.
// One job: every magic number the physics, parts and renderer agree on lives here.
export const WORLD = { w: 1280, h: 720, groundY: 620, gravity: 1500, dt: 1 / 60, iterations: 8 };

export const MATERIALS = {
  wood:   { color: '#b07a3e', dark: '#7d5426', light: '#d9a55e', breakStrain: 0.22, cost: 1, label: 'Beam' },
  steel:  { color: '#7e8ca3', dark: '#4c586e', light: '#aab6c8', breakStrain: 0.10, cost: 3, label: 'Steel' },
  rope:   { color: '#c9b183', dark: '#8f7c4e', light: '#e8d5a4', breakStrain: 0.80, cost: 1, label: 'Rope' },
  stone:  { color: '#8d8578', dark: '#5f584d', light: '#b3aa99', breakStrain: 0.06, cost: 2, label: 'Block' },
  wheel:  { color: '#3d3a35', dark: '#221f1c', light: '#6b655c', breakStrain: 0.30, cost: 2, label: 'Wheel' },
  balloon:{ color: '#e2543e', dark: '#a83226', light: '#ff8a70', breakStrain: 0.60, cost: 2, label: 'Balloon' },
  ball:   { color: '#3e7de2', dark: '#24509e', light: '#7aa8f0', breakStrain: 0.30, cost: 1, label: 'Ball' },
};

export const TOOLS = [
  { id: 'beam',    label: 'Beam',    key: '1', hint: 'drag: wood beam' },
  { id: 'steel',   label: 'Steel',   key: '2', hint: 'drag: stiff steel' },
  { id: 'rope',    label: 'Rope',    key: '3', hint: 'drag: rope (tension only)' },
  { id: 'block',   label: 'Block',   key: '4', hint: 'click: stone block' },
  { id: 'wheel',   label: 'Wheel',   key: '5', hint: 'click: rolling wheel' },
  { id: 'balloon', label: 'Balloon', key: '6', hint: 'click near part: lift' },
  { id: 'ball',    label: 'Ball',    key: '7', hint: 'click: heavy ball' },
  { id: 'erase',   label: 'Erase',   key: '8', hint: 'click: remove part' },
];

export const LEVELS = [
  { id: 'bridge', name: '1 · Bridge the Gap', goal: 'Bridge the gap so the cart reaches the far cliff.' },
  { id: 'tower',  name: '2 · Tower Quake',    goal: 'Build a tower 300px tall that survives the quake.' },
  { id: 'ferry',  name: '3 · Sky Ferry',      goal: 'Fly a balloon craft to the flag on the far cliff.' },
  { id: 'free',   name: 'Free Play',          goal: 'Build anything. Break it. Build it better.' },
];
