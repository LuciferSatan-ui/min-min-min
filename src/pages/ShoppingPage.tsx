import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import { api } from "../services/api";
import { type ShoppingItem } from "../types";


export default function ShoppingPage() {
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [name, setName] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setItems(await api.getItems());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      const trimmed = name.trim();
      if (!trimmed) return;
      setBusy(true);
      try {
        const item = await api.addItem(trimmed);
        setItems((prev) => [...prev, item]);
        setName("");
        setStatus("Додано ✅");
      } catch {
        setStatus("Помилка додавання.");
      } finally {
        setBusy(false);
      }
    },
    [name],
  );

  const handleToggle = useCallback(async (item: ShoppingItem) => {
    await api.updateItem(item.id, { done: !item.done });
    setItems((prev) =>
      prev.map((i) =>
        i.id === item.id ? { ...i, done: !i.done } : i,
      ),
    );
  }, []);

  const handleRename = useCallback(async (item: ShoppingItem) => {
    const updated = prompt("Зміни назву покупки:", item.name);
    if (updated && updated.trim()) {
      await api.updateItem(item.id, { name: updated.trim() });
      setItems((prev) =>
        prev.map((i) =>
          i.id === item.id ? { ...i, name: updated.trim() } : i,
        ),
      );
    }
  }, []);

  const handleDelete = useCallback(async (item: ShoppingItem) => {
    await api.deleteItem(item.id);
    setItems((prev) => prev.filter((i) => i.id !== item.id));
  }, []);

  return (
    <section className="card">
      <div className="card-heading">
        <h2>Список покупок 🛒</h2>
        <span className="tiny-label">наш спільний список</span>
      </div>
      <form className="add-row" onSubmit={handleSubmit}>
        <input
          id="shopping-input"
          type="text"
          placeholder="Наприклад, молоко…"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="off"
        />
        <button
          className="add-button"
          type="submit"
          disabled={busy || !name.trim()}
        >
          Додати
        </button>
      </form>
      {status && <p className="status">{status}</p>}
      <ul className="shopping-list">
        {items.length === 0 ? (
          <li className="empty-message">
            Список порожній. Додайте першу покупку 🍞
          </li>
        ) : (
          items.map((item) => (
            <li key={item.id} className="shopping-item">
              <div className="item-name">
                <span
                  role="button"
                  tabIndex={0}
                  onClick={() => handleRename(item)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleRename(item);
                    }
                  }}
                  style={{
                    cursor: "pointer",
                    textDecoration: item.done ? "line-through" : "none",
                    color: item.done ? "var(--muted)" : "var(--text)",
                  }}
                >
                  {item.name}
                </span>
                <span className="item-meta">
                  {item.author === "her" ? "дівчина" : "ви"} ·
                  {new Date(item.updatedAt).toLocaleString("uk-UA", {
                    day: "2-digit",
                    month: "2-digit",
                  })}
                </span>
              </div>
              <label
                className="done-label"
                onClick={() => handleToggle(item)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  cursor: "pointer",
                  fontSize: 12,
                  color: "var(--muted)",
                  marginLeft: 8,
                }}
              >
                <input
                  type="checkbox"
                  defaultChecked={item.done}
                  onChange={() => handleToggle(item)}
                  aria-label={`Позначити виконаним: ${item.name}`}
                />
                {item.done ? "Виконано" : "Активне"}
              </label>
              <div className="item-actions">
                <button
                  className="item-action"
                  onClick={() => handleRename(item)}
                  aria-label={`Змінити ${item.name}`}
                >
                  Змінити
                </button>
                <button
                  className="item-action"
                  onClick={() => handleDelete(item)}
                  aria-label={`Видалити ${item.name}`}
                >
                  ×
                </button>
              </div>
            </li>
          ))
        )}
      </ul>
    </section>
  );
}
