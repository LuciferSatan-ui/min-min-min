import { useCallback } from "react";

type Page = "requests" | "shopping" | "menu";

const NAV: { key: Page; label: string; icon: string }[] = [
  { key: "requests", label: "Для нас", icon: "🌙" },
  { key: "shopping", label: "Покупки", icon: "🛒" },
  { key: "menu", label: "Меню", icon: "🍽️" },
];

interface BottomNavProps {
  page: Page;
  onSelect: (page: Page) => void;
}

export default function BottomNav({ page, onSelect }: BottomNavProps) {
  const handleSelect = useCallback(
    (p: Page) => {
      if (p !== page) onSelect(p);
    },
    [page, onSelect],
  );

  return (
    <nav className="bottom-nav" aria-label="Нижня навігація">
      {NAV.map((item) => (
        <button
          key={item.key}
          type="button"
          className={`nav-item ${page === item.key ? "active" : ""}`}
          onClick={() => handleSelect(item.key)}
          aria-current={page === item.key ? "page" : undefined}
        >
          <span className="nav-icon" aria-hidden="true">
            {item.icon}
          </span>
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
