// Giriş sistemi (Better Auth). Dışarıya kayıt kapalıdır; hesapları yalnızca yönetici açar.
import { betterAuth } from 'better-auth';
import { twoFactor } from 'better-auth/plugins/two-factor';

const enc = new TextEncoder();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
// Workers'ta WebCrypto PBKDF2 en çok 100.000 tekrara izin verir.
const TEKRAR = 100000;

async function pbkdf2(sifre, tuz, tekrar) {
  const k = await crypto.subtle.importKey('raw', enc.encode(sifre), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: tuz, iterations: tekrar }, k, 256));
}
export async function sifreOzeti(sifre) {
  const tuz = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${TEKRAR}$${b64(tuz)}$${b64(await pbkdf2(sifre, tuz, TEKRAR))}`;
}
export async function sifreDogrula({ hash, password }) {
  const [ad, t, tuz, oz] = String(hash).split('$');
  if (ad !== 'pbkdf2') return false;
  const a = unb64(oz), b = await pbkdf2(password, unb64(tuz), Number(t));
  if (a.length !== b.length) return false;
  let fark = 0;
  for (let i = 0; i < a.length; i++) fark |= a[i] ^ b[i];
  return fark === 0;
}

export function kimlikAyar(env, kok) {
  return {
    appName: 'Pusula',
    baseURL: kok,
    basePath: '/api/auth',
    secret: env.BETTER_AUTH_SECRET,
    database: env.DB,
    trustedOrigins: [kok],
    telemetry: { enabled: false },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      password: { hash: sifreOzeti, verify: sifreDogrula },
    },
    user: {
      changeEmail: { enabled: false },
      deleteUser: { enabled: false },
      additionalFields: {
        // input:false → kullanıcı bu alanları kendisi değiştiremez
        danismanId: { type: 'string', required: false, input: false },
        sahip: { type: 'boolean', required: false, defaultValue: false, input: false },
        sifreDegismeli: { type: 'boolean', required: false, defaultValue: false, input: false },
      },
    },
    session: { expiresIn: 60 * 60 * 24 * 14, updateAge: 60 * 60 * 24 },
    // İsteyen kişi Hesabım'dan açar. Telefonunu kaybedenin adımını yönetici (şifre sıfırlayarak), kurucununkini kurtarma kodu kapatır.
    plugins: [twoFactor({ issuer: 'Pusula', trustDeviceMaxAge: 60 * 60 * 24 * 30 })],
    rateLimit: {
      enabled: true,
      storage: 'database',
      window: 60,
      max: 60,
      customRules: { '/sign-in/email': { window: 60, max: 6 }, '/change-password': { window: 60, max: 6 }, '/two-factor/*': { window: 60, max: 8 }, '/get-session': false },
    },
    advanced: {
      useSecureCookies: kok.startsWith('https://'),
      ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] },
    },
  };
}
export const kimlik = (env, kok) => betterAuth(kimlikAyar(env, kok));
