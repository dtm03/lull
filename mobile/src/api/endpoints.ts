import { DEMO_MODE } from '../config';
import * as demo from './demo/api';
import * as live from './live';

const api = DEMO_MODE ? demo : live;

export const authApi = api.authApi;
export const tripsApi = api.tripsApi;
export const profileApi = api.profileApi;
export const bookingsApi = api.bookingsApi;
export const importsApi = api.importsApi;
export const placesApi = api.placesApi;