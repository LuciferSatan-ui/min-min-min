export async function onRequestPost(context) {
  const { userId, pairId } = context.data;
  const { name } = await context.request.json();
  if (!name) return new Response(JSON.stringify({ error: "name required" }), { status: 400, headers: { "Content-Type": "application/json" } });
  await context.env.DB.prepare("INSERT INTO users (id, name, role) VALUES (?, ?, 'member') ON CONFLICT(id) DO UPDATE SET name = excluded.name").bind(userId, name).run();
  if (pairId) {
    await context.env.DB.prepare("INSERT OR IGNORE INTO pair_members (pair_id, user_id, role) VALUES (?, ?, 'member')").bind(pairId, userId).run();
  }
  return Response.json({ ok: true });
}
