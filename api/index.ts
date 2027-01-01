// Vercel entry: loads the deploy settings first, then the backend as is.
import '../deploy/runtime';
import { app } from '../backend/src/app';
import { createHandler } from '../deploy/handler';

export default createHandler(app);
