import { sendWebPush } from "../../utils/push.js";

export async function onRequestPost(context) {
  const { userId } = context.data;
  const { endpoint, p256dh, auth } = await context.request.json();
  if (!endpoint || !p256dh || !auth) {
    return new Response(JSON.stringify({ error: "endpoint/p256dh/auth обов'язкові" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  const id = crypto.randomUUID();
  await context.env.DB
    .prepare(
      `INSERT INTO push_subscriptions (id, user_id, endpoint, p256dh, auth)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth`,
    )
    .bind(id, userId, endpoint, p256dh, auth)
    .run();
  return Response.json({ ok: true });
}
