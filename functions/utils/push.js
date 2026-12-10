function b64enc(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64dec(str) {
  str = str.replace(/-/g, "+").replace(/_/g, "/");
  str += "=".repeat((4 - (str.length % 4)) % 4);
  return Uint8Array.from(atob(str), (c) => c.charCodeAt(0));
}

async function hmac(keyBytes, data) {
  const key = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, data));
}

async function hkdfExpand(prk, info, length) {
  const output = new Uint8Array(length);
  let previous = new Uint8Array(0);
  let offset = 0;
  for (let counter = 1; offset < length; counter += 1) {
    previous = await hmac(prk, new Uint8Array([...previous, ...info, counter]));
    const take = Math.min(previous.length, length - offset);
    output.set(previous.subarray(0, take), offset);
    offset += take;
  }
  return output;
}

async function vapidJwt(privateKeyRaw, publicKeyRaw, audience, subject) {
  const header = b64enc(new TextEncoder().encode(JSON.stringify({ alg: "ES256", typ: "JWT" })));
  const now = Math.floor(Date.now() / 1000);
  const claims = { aud: audience, exp: now + 12 * 3600, iat: now };
  if (subject) claims.sub = subject;
  const payload = b64enc(new TextEncoder().encode(JSON.stringify(claims)));
  const key = await crypto.subtle.importKey(
    "jwk",
    {
      kty: "EC",
      crv: "P-256",
      x: b64enc(publicKeyRaw.subarray(1, 33)),
      y: b64enc(publicKeyRaw.subarray(33, 65)),
      d: b64enc(privateKeyRaw),
      ext: true,
      key_ops: ["sign"],
    },
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    new TextEncoder().encode(`${header}.${payload}`),
  );
  return `${header}.${payload}.${b64enc(new Uint8Array(signature))}`;
}

export async function getVapidPublicKey(env) {
  const privateKeyRaw = b64dec(env.VAPID_PRIVATE_KEY || "");
  const publicKeyRaw = b64dec(env.VAPID_PUBLIC_KEY || "");
  if (privateKeyRaw.length !== 32 || publicKeyRaw.length !== 65 || publicKeyRaw[0] !== 4) {
    throw new Error("VAPID keys must be a P-256 key pair");
  }

  const jwt = await vapidJwt(
    privateKeyRaw,
    publicKeyRaw,
    "https://vapid-validation.invalid",
    env.VAPID_SUBJECT,
  );
  const [header, payload, encodedSignature] = jwt.split(".");
  const verificationKey = await crypto.subtle.importKey(
    "raw",
    publicKeyRaw,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["verify"],
  );
  const matches = await crypto.subtle.verify(
    { name: "ECDSA", hash: "SHA-256" },
    verificationKey,
    b64dec(encodedSignature),
    new TextEncoder().encode(`${header}.${payload}`),
  );
  if (!matches) throw new Error("VAPID public and private keys do not match");
  return b64enc(publicKeyRaw);
}

async function encryptPayload(plaintext, subscription) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const receiverPublicKey = b64dec(subscription.p256dh);
  const authSecret = b64dec(subscription.auth);
  const ephemeral = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"],
  );
  const receiverKey = await crypto.subtle.importKey(
    "raw",
    receiverPublicKey,
    { name: "ECDH", namedCurve: "P-256" },
    true,
    [],
  );
  const sharedSecret = new Uint8Array(await crypto.subtle.deriveBits(
    { name: "ECDH", public: receiverKey },
    ephemeral.privateKey,
    256,
  ));
  const senderPublicKey = new Uint8Array(await crypto.subtle.exportKey("raw", ephemeral.publicKey));

  const authPrk = await hmac(authSecret, sharedSecret);
  const keyInfo = new TextEncoder().encode("WebPush: info\0");
  const inputKeyMaterial = await hkdfExpand(
    authPrk,
    new Uint8Array([...keyInfo, ...receiverPublicKey, ...senderPublicKey]),
    32,
  );
  const prk = await hmac(salt, inputKeyMaterial);
  const contentKey = await hkdfExpand(
    prk,
    new TextEncoder().encode("Content-Encoding: aes128gcm\0"),
    16,
  );
  const nonce = await hkdfExpand(
    prk,
    new TextEncoder().encode("Content-Encoding: nonce\0"),
    12,
  );

  const aesKey = await crypto.subtle.importKey(
    "raw",
    contentKey,
    { name: "AES-GCM" },
    false,
    ["encrypt"],
  );
  const paddedPayload = new Uint8Array([...new TextEncoder().encode(plaintext), 2]);
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: nonce },
    aesKey,
    paddedPayload,
  ));

  const recordSize = new Uint8Array([0, 0, 16, 0]);
  return new Uint8Array([
    ...salt,
    ...recordSize,
    senderPublicKey.length,
    ...senderPublicKey,
    ...ciphertext,
  ]);
}

export async function sendWebPush(env, subscription, { title, body, tag } = {}) {
  const publicKey = await getVapidPublicKey(env);
  const vapidPrivateRaw = b64dec(env.VAPID_PRIVATE_KEY);
  const vapidPublicRaw = b64dec(publicKey);
  const audience = new URL(subscription.endpoint).origin;
  const jwt = await vapidJwt(
    vapidPrivateRaw,
    vapidPublicRaw,
    audience,
    env.VAPID_SUBJECT,
  );
  const payload = JSON.stringify({ title, body, tag, url: "/" });
  const encryptedBody = await encryptPayload(payload, subscription);
  const resp = await fetch(subscription.endpoint, {
    method: "POST",
    body: encryptedBody,
    headers: {
      Authorization: `vapid t=${jwt}, k=${b64enc(vapidPublicRaw)}`,
      "Content-Encoding": "aes128gcm",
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
