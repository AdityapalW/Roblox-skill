// Generates any missing Beach texture files into ./materials/ (run by build.mjs too).
import {ensureTextures} from '../outdoor-kit.mjs';
import {specs} from './textures.mjs';
await ensureTextures(new URL('./materials/', import.meta.url), specs);
