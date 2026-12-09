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
  await sendWebPush(context.env, { endpoint, p256dh, auth }, {
    title: "Наш маленький куточок",
    body: "Тестовий push-сповіщення ✅",
    tag: "test",
  });
  return Response.json({ ok: true });
}
