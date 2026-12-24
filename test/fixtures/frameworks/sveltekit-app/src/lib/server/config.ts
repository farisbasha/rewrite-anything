import { env as e } from '$env/dynamic/private';

export const secret = e.SESSION_SECRET;
export const mode = process.env.APP_MODE;
