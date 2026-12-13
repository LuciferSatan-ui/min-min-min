export type Theme = "plum" | "sky" | "forest";
export type RequestKind = "food" | "coffee" | "tea" | "hug";

export interface RequestEvent {
  id: string;
  kind: RequestKind;
  author: "me" | "her";
  authorName?: string;
  createdAt: string;
  pushStatus?: "sent" | "not_configured" | "no_subscription" | "failed" | "local";
}

export interface ShoppingItem {
  id: string;
  name: string;
  done: boolean;
  author: "me" | "her";
  authorName?: string;
  createdAt: string;
  updatedAt: string;
}

export type MenuItem = ShoppingItem;

export type MeOrHer = "me" | "her";

export interface PushSubscription {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}
