export const SIM_NX = 384;
export const SIM_NY = 216;
export const SIM_N = SIM_NX * SIM_NY;
export const SIM_CELLS = (SIM_NX - 1) * (SIM_NY - 1);
export const SIM_EDGES = 329_380;

export const DOMAIN_WIDTH = 16 / 9;
export const DOMAIN_HEIGHT = 1;
export const DOMAIN_ASPECT = DOMAIN_WIDTH / DOMAIN_HEIGHT;

export const LATTICE_DX = DOMAIN_WIDTH / (SIM_NX - 1);
export const LATTICE_DY = DOMAIN_HEIGHT / (SIM_NY - 1);
export const LATTICE_DIAGONAL = Math.hypot(LATTICE_DX, LATTICE_DY);

export const FIXED_DT = 1 / 120;
export const FRINGE_SCALE = 0.03;
export const MAX_SUBSTEPS = 4;

export const MAX_PROJECTS = 24;
export const MAX_INCLUSIONS = 24;

export const SDF_ATLAS_SIZE = 2048;
export const SDF_CELL_SIZE = 112;
export const SDF_GRID = 18;
export const SDF_SLOTS = SDF_GRID * SDF_GRID;
export const SDF_EM = 88;
export const SDF_PAD = 12;
export const SDF_SPREAD = 10;

export const CLEAR_R = 5 / 255;
export const CLEAR_G = 6 / 255;
export const CLEAR_B = 8 / 255;
export const CLEAR_A = 1;
