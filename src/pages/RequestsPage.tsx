import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";
import { type RequestEvent, type RequestKind } from "../types";



const KINDS: { key: RequestKind; label: string; emoji: string }[] = [
  { key: "food", label: "Кушать", emoji: "🍲" },
  { key: "coffee", label: "Кофе", emoji: "☕" },
  { key: "tea", label: "Чай", emoji: "🍵" },
  { key: "hug", label: "Обіймашки", emoji: "🤗" },

];
export default function RequestsPage() {
  const [events, setEvents] = useState<RequestEvent[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setEvents(await api.getRequests());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handlePress = useCallback(
    async (kind: RequestKind) => {
      setBusy(true);
      try {
        const ev = await api.addRequest(kind);
        setEvents((prev) => [ev, ...prev]);
        const pushMessages = {
          sent: "Запит надіслано, сервер прийняв push ✅",
          not_configured: "Запит збережено, але push не налаштовано на сервері.",
          no_subscription: "Запит збережено, але партнер не увімкнув сповіщення на цьому пристрої.",
          failed: "Запит збережено, але серверу не вдалося надіслати push.",
          local: "Запит збережено лише на цьому пристрої; локальний режим не надсилає push.",
        } as const;
        setStatus(
          ev.pushStatus
            ? pushMessages[ev.pushStatus]
            : "Запит надіслано ✅",
        );
      } catch (err) {
        console.error("request submission failed", err);
        setStatus("Не вдалося надіслати запит на сервер.");
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  return (
    <section className="card">
      <div className="card-heading">
        <h2>Чого хочеться?</h2>
        <span className="tiny-label">обери кнопку</span>
      </div>
      <div className="request-grid">
        {KINDS.map((k) => (
          <button
            key={k.key}
            className="request-button"
            onClick={() => handlePress(k.key)}
            disabled={busy}
          >
            <span className="emoji" aria-hidden="true">
              {k.emoji}
            </span>
            <span>{k.label}</span>
          </button>
        ))}
      </div>
      {status && <p className="status">{status}</p>}
      <div className="card-heading" style={{ marginTop: 14 }}>
        <h2>Історія запитів</h2>
        <span className="tiny-label">збережено на сервері</span>
      </div>
      <ul className="shopping-list">
        {events.length === 0 ? (
          <li className="empty-message">Ще немає запитів.</li>
        ) : (
          events.slice(0, 4).map((ev) => {

            const kind = KINDS.find((k) => k.key === ev.kind);
            return (
              <li key={ev.id} className="shopping-item">
                <span className="item-name">
                  <span className="emoji" style={{ marginRight: 8 }}>
                    {kind?.emoji ?? ""}
                  </span>
                  {kind?.label ?? ev.kind}
                </span>
                <span className="item-meta">
                  {ev.authorName ?? (ev.author === "her" ? "дівчина" : "ви")} ·

                  {new Date(ev.createdAt).toLocaleString("uk-UA", {
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </li>
            );
          })
        )}
      </ul>
    </section>
  );
}
