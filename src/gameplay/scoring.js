// Replay and storage keep raw points. Only the final standing includes time.
export const speedBonus = (cs) => Math.max(0, 15000 - cs) * 6;
export const total = ({ score, cs }) => score + speedBonus(cs);
