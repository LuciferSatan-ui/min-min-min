import { useCallback } from "react";

type Page = "requests" | "shopping";

const NAV: { key: Page; label: string; icon: string }[] = [
  { key: "requests", label: "Для нас", icon: "🌙" },
  { key: "shopping", label: "Покупки", icon: "🛒" },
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
        <a
          key={item.key}
          className={`nav-item ${page === item.key ? "active" : ""}`}
          onClick={() => handleSelect(item.key)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleSelect(item.key);
            }
          }}
        >
          <span className="nav-icon" aria-hidden="true">
            {item.icon}
          </span>
          <span>{item.label}</span>
        </a>
      ))}
    </nav>
  );
}
