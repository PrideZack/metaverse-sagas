// Web Push (RFC 8291 message encryption + RFC 8292 VAPID), using only the browser-standard Web Crypto API.
import { VAPID_PUBLIC_KEY, VAPID_SUBJECT } from './config.js';
import { b64, utf8 } from './util.js';

const subtle = crypto.subtle;
const concat = (...parts) => { const n = parts.reduce((a, p) => a + p.length, 0), out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };

async function hkdf(salt, ikm, info, bytes) {
  const key = await subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, bytes * 8));
}

export async function encrypt(p256dh, authSecret, plaintext) {
  const uaPublic = b64.fromUrl(p256dh), auth = b64.fromUrl(authSecret);
  const local = await subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPublic = new Uint8Array(await subtle.exportKey('raw', local.publicKey));
  const uaKey = await subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await subtle.deriveBits({ name: 'ECDH', public: uaKey }, local.privateKey, 256));
  const ikm = await hkdf(auth, shared, concat(utf8('WebPush: info\0'), uaPublic, asPublic), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, utf8('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, utf8('Content-Encoding: nonce\0'), 12);
  const key = await subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const data = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, concat(plaintext, new Uint8Array([2]))));
  const header = new Uint8Array(16 + 4 + 1 + asPublic.length);
  header.set(salt, 0); new DataView(header.buffer).setUint32(16, 4096); header[20] = asPublic.length; header.set(asPublic, 21);
  return concat(header, data);
}

let keyCache = null;
async function vapidKey(privateD) {
  if (keyCache && keyCache.d === privateD) return keyCache.key;
  const pub = b64.fromUrl(VAPID_PUBLIC_KEY);
  const jwk = { kty: 'EC', crv: 'P-256', d: privateD, x: b64.url(pub.slice(1, 33)), y: b64.url(pub.slice(33, 65)), ext: true };
  const key = await subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  keyCache = { d: privateD, key }; return key;
}
export async function vapidJwt(audience, privateD) {
  const head = b64.url(utf8(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64.url(utf8(JSON.stringify({ aud: audience, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: VAPID_SUBJECT })));
  const sig = new Uint8Array(await subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await vapidKey(privateD), utf8(head + '.' + body)));
  return head + '.' + body + '.' + b64.url(sig);
}

export async function sendPush(sub, text, privateD) {
  const body = await encrypt(sub.p256dh, sub.auth, utf8(text));
  const jwt = await vapidJwt(new URL(sub.endpoint).origin, privateD);
  return fetch(sub.endpoint, {
    method: 'POST', body,
    headers: { authorization: 'vapid t=' + jwt + ', k=' + VAPID_PUBLIC_KEY, 'content-encoding': 'aes128gcm',
               'content-type': 'application/octet-stream', ttl: '86400', urgency: 'normal' }
  });
}
