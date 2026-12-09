export async function onRequestPost(context) {
  const { userId } = context.data;
  let body;
  try {
    body = JSON.parse(await context.request.text());
  } catch {
    return Response.json({ error: "Невірний JSON" }, { status: 400 });
  }
  const { endpoint, p256dh, auth } = body;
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
