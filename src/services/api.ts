import {
  type MenuItem,
  type RequestEvent,
  type ShoppingItem,
  type RequestKind,
} from "../types";

const API_BASE = import.meta.env.VITE_API_URL || "";
const LS_KEYS = {
  requests: "minminmin:requests",
  items: "minminmin:items",
  menuItems: "minminmin:menuItems",
  theme: "minminmin:theme",
  meName: "minminmin:meName",
  herName: "minminmin:herName",
  pairCode: "minminmin:pairCode",
  userId: "minminmin:userId",
  userName: "minminmin:userName",
};

interface RequestApiRecord {
  id: string;
  kind: RequestKind;
  author_id: string;
  author_name?: string;
  created_at: string;
  push_status?: RequestEvent["pushStatus"];
}

interface ShoppingApiRecord {
  id: string;
  name: string;
  done: boolean | number;
  author_id: string;
  author_name?: string;
  created_at: string;
  updated_at: string;
}

function normalizeShoppingItem(item: ShoppingApiRecord): ShoppingItem {
  return {
    id: item.id,
    name: item.name,
    done: item.done === true || item.done === 1,
    author: item.author_id === "user2" ? "her" : "me",
    authorName: item.author_name,
    createdAt: item.created_at,
    updatedAt: item.updated_at,
  };
}

function nowIso() {
  return new Date().toISOString();
}
function uid() {
  return `${nowIso()}-${Math.random().toString(36).slice(2)}`;
}

function authHeaders() {
  const h: Record<string, string> = {};
  const pairCode = localStorage.getItem(LS_KEYS.pairCode);
  const userId = localStorage.getItem(LS_KEYS.userId);
  if (pairCode) h["x-pair-code"] = pairCode;
  if (userId) h["x-user-id"] = userId;
  return h;
}

async function request(path: string, opts: RequestInit = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...authHeaders(),
    ...(opts.headers as Record<string, string>),
  };
  const res = await fetch(`${API_BASE}${path}`, { ...opts, headers });
  if (!res.ok) throw new Error(`API ${res.status}`);
  return res.json();
}

export const api = {
  async getRequests(): Promise<RequestEvent[]> {
    try {
      const data: RequestApiRecord[] = await request("/api/requests");
      return (data || []).map((e) => ({
        id: e.id,
        kind: e.kind,
        author: e.author_id === "user2" ? "her" : "me",
        authorName: e.author_name,
        createdAt: e.created_at,
        pushStatus: e.push_status,
      }));
    } catch {
      return JSON.parse(localStorage.getItem(LS_KEYS.requests) || "[]");
    }
  },
  async addRequest(kind: RequestKind): Promise<RequestEvent> {
    const event: RequestEvent = {
      id: uid(),
      kind,
      author: "her",
      createdAt: nowIso(),
    };
    try {
      const data: RequestApiRecord = await request("/api/requests", {
        method: "POST",
        body: JSON.stringify({ kind }),
      });
      return {
        id: data.id,
        kind: data.kind,
        author: data.author_id === "user2" ? "her" : "me",
        authorName: data.author_name,
        createdAt: data.created_at,
        pushStatus: data.push_status,
      };
    } catch (err) {
      if (!import.meta.env.DEV) throw err;
      const list = (await this.getRequests()) || [];
      list.push(event);
      localStorage.setItem(LS_KEYS.requests, JSON.stringify(list));
      return { ...event, pushStatus: "local" };
    }
  },
  async getItems(): Promise<ShoppingItem[]> {
    try {
      const data: ShoppingApiRecord[] = await request("/api/shopping");
      return (data || []).map(normalizeShoppingItem);
    } catch {
      return JSON.parse(localStorage.getItem(LS_KEYS.items) || "[]");
    }
  },
  async addItem(name: string): Promise<ShoppingItem> {
    const item: ShoppingItem = {
      id: uid(),
      name,
      done: false,
      author: "me",
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    try {
      const data: ShoppingApiRecord = await request("/api/shopping", {
        method: "POST",
        body: JSON.stringify({ name }),
      });
      return normalizeShoppingItem(data);
    } catch {
      const list = (await this.getItems()) || [];
      list.push(item);
      localStorage.setItem(LS_KEYS.items, JSON.stringify(list));
      return item;
    }
  },
  async updateItem(id: string, patch: Partial<ShoppingItem>): Promise<ShoppingItem | null> {
    try {
      return await request(`/api/shopping/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
    } catch {
      const list = (await this.getItems()) || [];
      const idx = list.findIndex((i) => i.id === id);
      if (idx === -1) return null;
      list[idx] = { ...list[idx], ...patch, updatedAt: nowIso() };
      localStorage.setItem(LS_KEYS.items, JSON.stringify(list));
      return list[idx];
    }
  },
  async deleteItem(id: string): Promise<boolean> {
    try {
      await request(`/api/shopping/${id}`, { method: "DELETE" });
      return true;
    } catch {
      const list = (await this.getItems()) || [];
      const next = list.filter((i) => i.id !== id);
      localStorage.setItem(LS_KEYS.items, JSON.stringify(next));
      return true;
    }
  },
  async getMenuItems(): Promise<MenuItem[]> {
    try {
      const data: ShoppingApiRecord[] = await request("/api/menu");
      return (data || []).map(normalizeShoppingItem);
    } catch {
      return JSON.parse(localStorage.getItem(LS_KEYS.menuItems) || "[]");
    }
  },
  async addMenuItem(name: string): Promise<MenuItem> {
    const userId = localStorage.getItem(LS_KEYS.userId);
    const item: MenuItem = {
      id: uid(),
      name,
      done: false,
      author: userId === "user2" ? "her" : "me",
      authorName: localStorage.getItem(LS_KEYS.userName) || undefined,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    try {
      const data: ShoppingApiRecord = await request("/api/menu", {
        method: "POST",
        body: JSON.stringify({ name }),
      });
      return normalizeShoppingItem(data);
    } catch {
      const list = (await this.getMenuItems()) || [];
      list.push(item);
      localStorage.setItem(LS_KEYS.menuItems, JSON.stringify(list));
      return item;
    }
  },
  async updateMenuItem(id: string, patch: Partial<MenuItem>): Promise<MenuItem | null> {
    try {
      return await request(`/api/menu/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
    } catch {
      const list = (await this.getMenuItems()) || [];
      const idx = list.findIndex((i) => i.id === id);
      if (idx === -1) return null;
      list[idx] = { ...list[idx], ...patch, updatedAt: nowIso() };
      localStorage.setItem(LS_KEYS.menuItems, JSON.stringify(list));
      return list[idx];
    }
  },
  async deleteMenuItem(id: string): Promise<boolean> {
    try {
      await request(`/api/menu/${id}`, { method: "DELETE" });
      return true;
    } catch {
      const list = (await this.getMenuItems()) || [];
      const next = list.filter((i) => i.id !== id);
      localStorage.setItem(LS_KEYS.menuItems, JSON.stringify(next));
      return true;
    }
  },
  async subscribePush(sub: { endpoint: string; p256dh: string; auth: string }): Promise<void> {
    await request("/api/push/subscribe", {
      method: "POST",
      body: JSON.stringify(sub),
    });
  },
  async getPushPublicKey(): Promise<string> {
    try {
      const data: { publicKey: string } = await request("/api/push/key");
      if (!data.publicKey) throw new Error("Push public key is missing");
      return data.publicKey;
    } catch (err) {
      if (err instanceof Error && err.message === "API 503") {
        throw new Error("VAPID-ключі на сервері відсутні або не збігаються");
      }
      throw err;
    }
  },
};

export { LS_KEYS, nowIso, uid };
