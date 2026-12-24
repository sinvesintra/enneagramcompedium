import 'dotenv/config';
import { createApp } from '../src/server/createApp.js';
import { assertOrLogServerEnv } from '../src/server/env.js';

assertOrLogServerEnv({ throwOnDevError: false });

const app = createApp();

export default app;
