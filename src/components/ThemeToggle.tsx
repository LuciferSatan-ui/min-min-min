import { useCallback } from "react";

type Theme = "plum" | "sky" | "forest";

const THEMES: { key: Theme; label: string }[] = [
  { key: "plum", label: "Сливовий дизайн" },
  { key: "sky", label: "Дизайн нічне небо" },
  { key: "forest", label: "Лісовий дизайн" },
];

interface ThemeToggleProps {
  theme: Theme;
  onChange: (theme: Theme) => void;
}

export default function ThemeToggle({ theme, onChange }: ThemeToggleProps) {
  const handleChange = useCallback(
    (next: Theme) => {
      if (next !== theme) onChange(next);
    },
    [theme, onChange],
  );

  return (
    <div className="theme-picker" aria-label="Вибрати кольорову тему">
      {THEMES.map((item) => (
        <button
          key={item.key}
          className={`theme-button theme-${item.key}`}
          aria-label={item.label}
          aria-pressed={theme === item.key}
          onClick={() => handleChange(item.key)}
        />
      ))}
    </div>
  );
}
