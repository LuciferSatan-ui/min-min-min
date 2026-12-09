import { useState } from "react";
import { LS_KEYS } from "../services/api";

export default function SetupForm({ onComplete }: { onComplete: () => void }) {
  const [pairCode, setPairCode] = useState("");
  const [userName, setUserName] = useState("");
  const [role, setRole] = useState<"me" | "her">("me");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!pairCode.trim() || !userName.trim()) {
      setStatus("Заповніть обидва поля.");
      return;
    }
    setBusy(true);
    try {
localStorage.setItem(LS_KEYS.pairCode, pairCode.trim());
      localStorage.setItem(LS_KEYS.userId, role === "me" ? "user1" : "user2");
      localStorage.setItem(LS_KEYS.userName, userName.trim());
      try {
        await fetch(`${import.meta.env.VITE_API_URL || ""}/api/profile`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-pair-code": pairCode.trim(), "x-user-id": role === "me" ? "user1" : "user2" },
          body: JSON.stringify({ name: userName.trim() }),
        });
      } catch {}
      onComplete();

    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card" style={{ maxWidth: 360, margin: "0 auto", textAlign: "center" }}>
      <h2>Приватний доступ 🔒</h2>
      <p className="subtitle">Уведіть код пари та свої дані.</p>
      <form
        onSubmit={handleSubmit}
        style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "stretch", marginTop: 12 }}
      >
        <input
          autoCapitalize="characters"
          spellCheck={false}
          value={pairCode}
          onChange={(e) => setPairCode(e.target.value)}
          placeholder="Код пари (запрошення)"
        />
        <input value={userName} onChange={(e) => setUserName(e.target.value)} placeholder="Ваше ім'я" />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as "me" | "her")}
          style={{
            padding: "11px 14px",
            borderRadius: 14,
            border: `1px solid var(--border)`,
            background: "var(--page)",
            color: "var(--text)",
            font: "inherit",
          }}
        >
          <option value="me">Я</option>
          <option value="her">Вона</option>
        </select>
        {status && <p className="status" style={{ textAlign: "left" }}>{status}</p>}
        <button className="add-button" type="submit" disabled={busy}>
          {busy ? "Збереження…" : "Зберегти і увійти"}
        </button>
      </form>
      <p className="footnote" style={{ marginTop: 10 }}>
        Код пари задайте однаковий для вас і вашої дівчини.
      </p>
    </section>
  );
}
