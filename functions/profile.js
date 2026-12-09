export async function onRequestPost(context) {
  const pairCode = context.request.headers.get("x-pair-code");
  const userId = context.request.headers.get("x-user-id");
  const { name } = await context.request.json();

  if (!pairCode || !userId) {
    return Response.json({ error: "Необхідний код пари і користувач" }, { status: 400 });
  }
  if (!name || !String(name).trim()) {
    return Response.json({ error: "name required" }, { status: 400 });
  }

  await context.env.DB
    .prepare("INSERT INTO users (id, name, role) VALUES (?, ?, 'member') ON CONFLICT(id) DO UPDATE SET name = excluded.name")
    .bind(userId, String(name).trim())
    .run();

  let pair = await context.env.DB
    .prepare("SELECT id FROM pairs WHERE code = ? LIMIT 1")
    .bind(pairCode.trim())
    .first();

  if (!pair) {
    const pairId = crypto.randomUUID();
    await context.env.DB
      .prepare("INSERT INTO pairs (id, code) VALUES (?, ?)")
      .bind(pairId, pairCode.trim())
      .run();
    pair = { id: pairId };
  }

  await context.env.DB
    .prepare("INSERT OR IGNORE INTO pair_members (pair_id, user_id, role) VALUES (?, ?, 'member')")
    .bind(pair.id, userId)
    .run();

  return Response.json({ ok: true });
}
