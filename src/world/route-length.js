export const summit = 3500;
export const quiet = summit - 200;
export const pass = 350;

// Longitudinal scale of the bike computer. Physics and checkpoints use scene units.
export const metres = (units) => units * 0.4;
export const kmh = (velocity) => Math.round(metres(velocity) * 3.6);
export const remaining = (d) => Math.max(0, Math.ceil(metres(summit - d)));
