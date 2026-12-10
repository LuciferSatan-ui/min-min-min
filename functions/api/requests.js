import { sendWebPush } from "../utils/push.js";

export async function onRequestGet(context) {
  const { pairId } = context.data;
  const { results } = await context.env.DB
    .prepare(
      `SELECT re.id, re.kind, re.author_id, re.created_at, u.name AS author_name
       FROM request_events re
       JOIN users u ON u.id = re.author_id
       WHERE re.pair_id = ?
       ORDER BY re.created_at DESC`,
    )
    .bind(pairId)
    .all();
  return Response.json(results);
}

export async function onRequestPost(context) {
  const { pairId, userId } = context.data;
  const { kind } = await context.request.json();
  if (!kind) {
    return new Response(JSON.stringify({ error: "kind обов'язковий" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  await context.env.DB
    .prepare(
      "INSERT INTO request_events (id, pair_id, kind, author_id, created_at) VALUES (?, ?, ?, ?, ?)",
    )
    .bind(id, pairId, kind, userId, createdAt)
    .run();

  const pushStatus = await sendPushToPartner(context.env, pairId, userId, kind);

  return Response.json(
    { id, kind, author_id: userId, created_at: createdAt, push_status: pushStatus },
    { status: 201 },
  );
}

async function sendPushToPartner(env, pairId, authorId, kind) {
  const vapidPrivate = env.VAPID_PRIVATE_KEY;
  const vapidPublic = env.VAPID_PUBLIC_KEY;
  if (!vapidPrivate || !vapidPublic) {
    console.error("push not configured: VAPID_PRIVATE_KEY or VAPID_PUBLIC_KEY is missing");
    return "not_configured";
  }

  const author = await env.DB
    .prepare("SELECT name FROM users WHERE id = ?")
    .bind(authorId)
    .first();
  const authorName = author?.name || "Партнер";
  const members = await env.DB
    .prepare("SELECT user_id FROM pair_members WHERE pair_id = ? AND user_id != ?")
    .bind(pairId, authorId)
    .all();

  const texts = {
    food: `${authorName} хоче чогось смачненького 🍲`,
    coffee: `${authorName} хоче кави ☕`,
    tea: `${authorName} хоче чаю 🍵`,
    hug: `${authorName} хоче обіймашок 🤗`,
  };

  let subscriptionCount = 0;
  let sentCount = 0;
  for (const m of members.results || []) {
    const subs = await env.DB
      .prepare("SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = ?")
      .bind(m.user_id)
      .all();
    for (const s of subs.results || []) {
      subscriptionCount += 1;
      try {
        await sendWebPush(env, {
          endpoint: s.endpoint,
          p256dh: s.p256dh,
          auth: s.auth,
        }, {
          title: "Наш маленький куточок",
          body: texts[kind] || "У вас нове повідомлення",
          tag: `request-${kind}`,
        });
        sentCount += 1;
      } catch (err) {
        console.error("push send failed", err);
        if (err && (err.status === 410 || err.status === 404)) {
          await env.DB
            .prepare("DELETE FROM push_subscriptions WHERE endpoint = ?")
            .bind(s.endpoint)
            .run();
        }
      }
    }
  }
  if (sentCount > 0) return "sent";
  return subscriptionCount === 0 ? "no_subscription" : "failed";
}
