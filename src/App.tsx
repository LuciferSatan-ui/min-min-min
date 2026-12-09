import { useCallback, useEffect, useState } from "react";
import { type Theme } from "./types";
import ThemeToggle from "./components/ThemeToggle";
import BottomNav from "./components/BottomNav";
import NotifyButton from "./components/NotifyButton";
import RequestsPage from "./pages/RequestsPage";
import ShoppingPage from "./pages/ShoppingPage";
import SetupForm from "./components/SetupForm";

type Page = "requests" | "shopping";

const THEME_KEY = "minminmin:theme";
const PAIR_CODE_KEY = "minminmin:pairCode";
const USER_ID_KEY = "minminmin:userId";

function loadTheme(): Theme {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "plum" || saved === "sky" || saved === "forest") {
    return saved;
  }
  return "plum";
}

export default function App() {
  const [theme, setThemeState] = useState<Theme>(loadTheme);
  const [page, setPage] = useState<Page>("requests");
  const [notifyStatus, setNotifyStatus] = useState("");
  const configured =
    !!localStorage.getItem(PAIR_CODE_KEY) && !!localStorage.getItem(USER_ID_KEY);

  useEffect(() => {
    document.body.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  if (!configured) {
    return (
      <div className="app">
<div className="topline" style={{ marginTop: 12 }}>

          <div className="logo">
            <span className="logo-icon">♡</span>
            <span>тільки для нас</span>
          </div>
          <ThemeToggle theme={theme} onChange={setThemeState} />
        </div>
        <header>
          <h1>Наш маленький куточок 🔒</h1>
          <p className="subtitle">Налаштуйте приватний доступ для пари.</p>
        </header>
        <SetupForm onComplete={() => window.location.reload()} />
        <p className="footnote">
          Кольорові кружечки вгорі перемикають дизайн.
        </p>
      </div>
    );
  }

  return (
    <div className="app">
      <div className="topline">
        <div className="logo">
          <span className="logo-icon">♡</span>
          <span>тільки для нас</span>
        </div>
        <ThemeToggle theme={theme} onChange={setThemeState} />
      </div>
      <header>
        <h1>Наш маленький куточок 🌙</h1>
        <p className="subtitle">
          Тут можна попросити щось миле або додати покупку.
        </p>
      </header>
      {page === "requests" ? (
        <>
          <RequestsPage />
          {notifyStatus && <p className="status">{notifyStatus}</p>}
          <div className="card" style={{ marginTop: 10 }}>
            <NotifyButton onStatus={setNotifyStatus} />
          </div>
        </>
      ) : (
        <ShoppingPage />
      )}
      <BottomNav page={page} onSelect={setPage} />
      <p className="footnote">
        Кольорові кружечки вгорі перемикають дизайн.
      </p>
    </div>
  );
}
