/** Game-wide constants shared by client and server. Keep numbers here, never inline. */
export const TILE_SIZE = 16;
export const PLAYER_SPEED_PX_S = 64; // 4 tiles per second
export const CYCLE_SPEED_MULTIPLIER = 1.6;
export const PLAYER_HITBOX = { w: 10, h: 8 } as const; // feet box, centered on the position
export const ROOM_CAP = 30;
export const POS_SEND_HZ = 5;
export const STATE_HZ = 5;
export const SPEED_TOLERANCE = 1.25;
