export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);

  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, x-pair-code, x-user-id",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  };

  if (request.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (url.pathname.startsWith("/api/")) {
    const pairCode = request.headers.get("x-pair-code");
    const userId = request.headers.get("x-user-id");

    if (!pairCode || !userId) {
      return new Response(
        JSON.stringify({ error: "Необхідний приватний доступ (код пари і користувач)" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    const pair = await env.DB
      .prepare("SELECT id FROM pairs WHERE code = ? LIMIT 1")
      .bind(pairCode)
      .first();

    if (!pair) {
      return new Response(
        JSON.stringify({ error: "Невідомий код пари" }),
        { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    const member = await env.DB
      .prepare("SELECT 1 FROM pair_members WHERE pair_id = ? AND user_id = ? LIMIT 1")
      .bind(pair.id, userId)
      .first();

    if (!member) {
      return new Response(
        JSON.stringify({ error: "Ви не належите до цієї пари" }),
        { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    context.data = { pairId: pair.id, userId };
  }

  const response = await next();
  for (const [key, value] of Object.entries(corsHeaders)) {
    response.headers.set(key, value);
  }
  return response;
}
