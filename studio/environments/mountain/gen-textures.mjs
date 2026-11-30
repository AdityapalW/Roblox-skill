// Generates any missing Mountain texture files into ./materials/ (build.mjs does this too).
import {ensureTextures} from '../outdoor-kit.mjs';
import {specs} from './textures.mjs';
await ensureTextures(new URL('./materials/', import.meta.url), specs);
