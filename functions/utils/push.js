function b64enc(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64dec(str) {
  str = str.replace(/-/g, "+").replace(/_/g, "/");
  str += "=".repeat((4 - (str.length % 4)) % 4);
  return Uint8Array.from(atob(str), (c) => c.charCodeAt(0));
}

async function vapidJwt(privateKeyRaw, audience) {
  const header = b64enc(new TextEncoder().encode(JSON.stringify({ alg: "ES256", typ: "JWT" })));
  const now = Math.floor(Date.now() / 1000);
  const payload = b64enc(new TextEncoder().encode(JSON.stringify({ aud: audience, exp: now + 12 * 3600, iat: now })));
  const key = await crypto.subtle.importKey("raw", privateKeyRaw, { name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: { name: "SHA-256" } }, key, new TextEncoder().encode(`${header}.${payload}`));
  return `${header}.${payload}.${b64enc(new Uint8Array(sig))}`;
}

async function encryptPayload(plaintext, subscription, serverPublicKeyRaw) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const receiverPublicKey = b64dec(subscription.p256dh);
  const authSecret = b64dec(subscription.auth);

  const ephemeral = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const sharedSecret = new Uint8Array(await crypto.subtle.deriveBits(
    { name: "ECDH", public: await crypto.subtle.importKey("raw", receiverPublicKey, { name: "ECDH", namedCurve: "P-256" }, true, []) },
    ephemeral.privateKey,
    256,
  ));
  const senderPublicKeyRaw = new Uint8Array(await crypto.subtle.exportKey("raw", ephemeral.publicKey));

  const ikm = new Uint8Array([...sharedSecret, ...senderPublicKeyRaw, ...receiverPublicKey]);
  const prk = new Uint8Array(await crypto.subtle.sign(
    { name: "HMAC", hash: "SHA-256" },
    await crypto.subtle.importKey("raw", authSecret, { name: "HMAC", hash: "SHA-256" }, true, ["sign"]),
    ikm,
  ));
  const prkKey = await crypto.subtle.importKey("raw", prk, { name: "HKDF", hash: "SHA-256" }, true, ["deriveKey"]);
  const zeroSalt = new Uint8Array(0);

  const enc = (s) => new TextEncoder().encode(s);
  const spLen = new Uint8Array([senderPublicKeyRaw.length >> 8, senderPublicKeyRaw.length & 0xff]);
  const rpLen = new Uint8Array([receiverPublicKey.length >> 8, receiverPublicKey.length & 0xff]);
  const makeInfo = (label) => new Uint8Array([...enc(label), 0, ...spLen, ...senderPublicKeyRaw, ...rpLen, ...receiverPublicKey]);

  const cekBits = new Uint8Array(await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt: zeroSalt, info: makeInfo("Content-Encoding: aesgcm") }, prkKey, 128));
  const nonceBits = new Uint8Array(await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt: zeroSalt, info: makeInfo("Content-Encoding: nonce") }, prkKey, 96));

  const cek = await crypto.subtle.importKey("raw", cekBits, { name: "AES-GCM" }, false, ["encrypt"]);
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonceBits }, cek, new TextEncoder().encode(plaintext)));

  return { ciphertext, salt };
}

export async function sendWebPush(env, subscription, { title, body, tag } = {}) {
  const vapidPrivateRaw = b64dec(env.VAPID_PRIVATE_KEY);
  const vapidPublicRaw = b64dec(env.VAPID_PUBLIC_KEY);
  const audience = new URL(subscription.endpoint).origin;
  const jwt = await vapidJwt(vapidPrivateRaw, audience);
  const payload = JSON.stringify({ title, body, tag, url: "/" });
  const { ciphertext, salt } = await encryptPayload(payload, subscription, vapidPublicRaw);

  const resp = await fetch(subscription.endpoint, {
    method: "POST",
    body: ciphertext,
    headers: {
      Authorization: `vapid t=${jwt}`,
      "Crypto-Key": `p256ecdsa=${b64enc(vapidPublicRaw)}`,
      Encryption: `salt=${b64enc(salt)}`,
      "Content-Encoding": "aesgcm",
      "Content-Type": "application/octet-stream",
      TTL: "86400",
      ...(tag ? { topic: tag } : {}),
    },
  });
  if (resp.status === 410 || resp.status === 404) {
    const err = new Error("push subscription gone");
    err.status = resp.status;
    throw err;
  }
  if (!resp.ok) throw new Error(`push ${resp.status}`);
}
