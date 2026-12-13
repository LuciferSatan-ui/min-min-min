import { useCallback, useEffect, useState, type FormEvent } from "react";
import { type ShoppingItem } from "../types";

export interface ItemCollection {
  getItems: () => Promise<ShoppingItem[]>;
  addItem: (name: string) => Promise<ShoppingItem>;
  updateItem: (
    id: string,
    patch: Partial<ShoppingItem>,
  ) => Promise<ShoppingItem | null>;
  deleteItem: (id: string) => Promise<boolean>;
}

interface ItemListPageProps {
  title: string;
  description: string;
  placeholder: string;
  emptyMessage: string;
  collection: ItemCollection;
}

export default function ItemListPage({
  title,
  description,
  placeholder,
  emptyMessage,
  collection,
}: ItemListPageProps) {
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [name, setName] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setItems(await collection.getItems());
  }, [collection]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      const trimmed = name.trim();
      if (!trimmed) return;
      setBusy(true);
      try {
        const item = await collection.addItem(trimmed);
        setItems((previous) => [...previous, item]);
        setName("");
        setStatus("Додано ✅");
      } catch {
        setStatus("Помилка додавання.");
      } finally {
        setBusy(false);
      }
    },
    [collection, name],
  );

  const handleToggle = useCallback(async (item: ShoppingItem) => {
    await collection.updateItem(item.id, { done: !item.done });
    setItems((previous) =>
      previous.map((current) =>
        current.id === item.id ? { ...current, done: !item.done } : current,
      ),
    );
  }, [collection]);

  const handleRename = useCallback(async (item: ShoppingItem) => {
    const updated = prompt("Зміни назву:", item.name);
    if (updated && updated.trim()) {
      await collection.updateItem(item.id, { name: updated.trim() });
      setItems((previous) =>
        previous.map((current) =>
          current.id === item.id
            ? { ...current, name: updated.trim() }
            : current,
        ),
      );
    }
  }, [collection]);

  const handleDelete = useCallback(async (item: ShoppingItem) => {
    await collection.deleteItem(item.id);
    setItems((previous) =>
      previous.filter((current) => current.id !== item.id),
    );
  }, [collection]);

  return (
    <section className="card">
      <div className="card-heading">
        <h2>{title}</h2>
        <span className="tiny-label">{description}</span>
      </div>
      <form className="add-row" onSubmit={handleSubmit}>
        <input
          id="item-input"
          type="text"
          placeholder={placeholder}
          value={name}
          onChange={(event) => setName(event.target.value)}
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
          <li className="empty-message">{emptyMessage}</li>
        ) : (
          items.map((item) => (
            <li key={item.id} className="shopping-item">
              <div className="item-name">
                <span
                  role="button"
                  tabIndex={0}
                  onClick={() => handleRename(item)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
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
                  {item.authorName ?? (item.author === "her" ? "дівчина" : "ви")}{" "}
                  ·{" "}
                  {new Date(item.updatedAt).toLocaleString("uk-UA", {
                    day: "2-digit",
                    month: "2-digit",
                  })}
                </span>
              </div>
              <label
                className="done-label"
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
                  checked={item.done}
                  onChange={() => handleToggle(item)}
                  aria-label={`Позначити виконаним: ${item.name}`}
                />
                {item.done ? "Виконано" : "Активне"}
              </label>
              <div className="item-actions">
                <button
                  className="item-action"
                  type="button"
                  onClick={() => handleRename(item)}
                  aria-label={`Змінити ${item.name}`}
                >
                  Змінити
                </button>
                <button
                  className="item-action"
                  type="button"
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
