// Better Auth tablolarının SQL'ini üretir: node araclar/semayaz.mjs
import { DatabaseSync } from 'node:sqlite';
import { getMigrations } from 'better-auth/db/migration';
import { kimlikAyar } from '../sunucu/kimlik.js';
const o = kimlikAyar({ BETTER_AUTH_SECRET: 'x'.repeat(40), DB: new DatabaseSync(':memory:') }, 'https://ornek.test');
const { compileMigrations } = await getMigrations(o);
console.log(await compileMigrations());
