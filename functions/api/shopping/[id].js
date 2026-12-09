export async function onRequestPatch(context) {
  const { pairId, userId } = context.data;
  const id = context.params.id;
  const { name, done } = await context.request.json();
  const updates = [];
  const values = [];
  if (typeof name === "string") {
    updates.push("name = ?");
    values.push(name.trim());
  }
  if (typeof done === "boolean") {
    updates.push("done = ?");
    values.push(done ? 1 : 0);
  }
  if (updates.length === 0) {
    return new Response(JSON.stringify({ error: "Нічого для оновлення" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  updates.push("updated_at = ?");
  values.push(new Date().toISOString());
  values.push(id, pairId);
  await context.env.DB
    .prepare(`UPDATE shopping_items SET ${updates.join(", ")} WHERE id = ? AND pair_id = ?`)
    .bind(...values)
    .run();
  return Response.json({ ok: true });
}

export async function onRequestDelete(context) {
  const { pairId } = context.data;
  const id = context.params.id;
  await context.env.DB
    .prepare("DELETE FROM shopping_items WHERE id = ? AND pair_id = ?")
    .bind(id, pairId)
    .run();
  return new Response(null, { status: 204 });
}
