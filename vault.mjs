// Adapted from Johnson-Nara/J-JK 039fb93 server/config.ts
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
export const ROOT_DIR = process.cwd();
export const STORAGE_DIR = path.resolve(ROOT_DIR, '.tc-private');
export const SCENES_DIR = path.resolve(STORAGE_DIR, 'scenes');
export const AUDIO_DIR = path.resolve(STORAGE_DIR, 'audio');
export const THUMBNAILS_DIR = path.resolve(STORAGE_DIR, 'thumbnails');
export const RENDERS_DIR = path.resolve(ROOT_DIR, 'renders');
export const TOKENS_DIR = path.resolve(STORAGE_DIR, 'tokens');
export const DEFAULT_CHANNEL_NAME = 'Triple Circuit';
export const DEFAULT_TARGET_HANDLE = '@Triple_Circuit';
export function ensureStorageDirs() {
    for (const dir of [STORAGE_DIR, SCENES_DIR, AUDIO_DIR, THUMBNAILS_DIR, RENDERS_DIR, TOKENS_DIR]) {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    }
}
export function safeResolve(baseDir, ...segments) {
    const normalizedBase = path.resolve(baseDir);
    const resolved = path.resolve(normalizedBase, ...segments);
    if (resolved !== normalizedBase && !resolved.startsWith(normalizedBase + path.sep)) {
        throw new Error('Invalid file path');
    }
    return resolved;
}
export function isSafeId(value) {
    return typeof value === 'string' && value.length >= 1 && value.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(value);
}
export function isSafeFilename(value) {
    return (typeof value === 'string' &&
        value.length >= 1 &&
        value.length <= 200 &&
        /^[a-zA-Z0-9._-]+$/.test(value) &&
        !value.includes('..'));
}
function getEncryptionKey() { const key = process.env.TC_TOKEN_KEY || ''; if (!/^[0-9a-f]{64}$/i.test(key))
    throw Error('Set TC_TOKEN_KEY'); return Buffer.from(key, 'hex'); }
function getSigningSecret() {
    return crypto.createHash('sha256').update(Buffer.concat([Buffer.from('hmac:'), getEncryptionKey()])).digest();
}

export function signPayload(payload, ttlSeconds) {
    const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
    const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
    const sig = crypto.createHmac('sha256', getSigningSecret()).update(body).digest('base64url');
    return `${body}.${sig}`;
}
export function verifySignedPayload(token) {
    if (!token || typeof token !== 'string')
        return null;
    const parts = token.split('.');
    if (parts.length !== 2)
        return null;
    const [body, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', getSigningSecret()).update(body).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b))
        return null;
    try {
        const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
        if (typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) {
            return null;
        }
        return parsed;
    }
    catch {
        return null;
    }
}
export function getAppBaseUrl() { return 'http://127.0.0.1:' + (process.env.PORT || 4183); }

export function encryptText(plaintext) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return {
        iv: iv.toString('base64'),
        authTag: authTag.toString('base64'),
        ciphertext: encrypted.toString('base64'),
    };
}
export function decryptText(blob) {
    try {
        const iv = Buffer.from(blob.iv, 'base64');
        const authTag = Buffer.from(blob.authTag, 'base64');
        const ciphertext = Buffer.from(blob.ciphertext, 'base64');
        const decipher = crypto.createDecipheriv('aes-256-gcm', getEncryptionKey(), iv);
        decipher.setAuthTag(authTag);
        const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
        return decrypted.toString('utf8');
    }
    catch {
        throw new Error('YouTube authorization expired after a server key change. Please click Connect YouTube Channel to reconnect.');
    }
}
// HMAC signing secret for short-lived media playback tokens & OAuth CSRF state
