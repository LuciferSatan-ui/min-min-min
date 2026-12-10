import { getVapidPublicKey } from "../../utils/push.js";

export async function onRequestGet(context) {
  try {
    return Response.json({ publicKey: await getVapidPublicKey(context.env) });
  } catch (err) {
    console.error("push configuration invalid", err);
    return Response.json({ error: "Push is not configured correctly" }, { status: 503 });
  }
}
