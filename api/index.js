import mod from './_bundle.cjs';

const handler = mod && typeof mod === 'object' && 'default' in mod ? mod.default : mod;

export default handler;
