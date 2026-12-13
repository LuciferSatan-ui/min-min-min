export async function onRequestGet(context) {
  const { pairId } = context.data;
  const { results } = await context.env.DB
    .prepare(
      `SELECT shopping_items.id, shopping_items.name, shopping_items.done,
              shopping_items.author_id, users.name AS author_name,
              shopping_items.created_at, shopping_items.updated_at
       FROM shopping_items
       LEFT JOIN users ON users.id = shopping_items.author_id
       WHERE shopping_items.pair_id = ?
       ORDER BY shopping_items.created_at DESC`,
    )
    .bind(pairId)
    .all();
  return Response.json(results);
}

export async function onRequestPost(context) {
  const { pairId, userId } = context.data;
  const { name } = await context.request.json();
  if (!name || !String(name).trim()) {
    return new Response(JSON.stringify({ error: "name обов'язковий" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await context.env.DB
    .prepare(
      "INSERT INTO shopping_items (id, pair_id, name, done, author_id, created_at, updated_at) VALUES (?, ?, ?, 0, ?, ?, ?)",
    )
    .bind(id, pairId, String(name).trim(), userId, now, now)
    .run();
  const author = await context.env.DB
    .prepare("SELECT name FROM users WHERE id = ?")
    .bind(userId)
    .first();
  return Response.json({ id, name: String(name).trim(), done: false, author_id: userId, author_name: author?.name, created_at: now, updated_at: now }, { status: 201 });
}
