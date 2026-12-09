import { useCallback, useState } from "react";

const VAPID_PUBLIC_KEY =
  import.meta.env.VITE_VAPID_PUBLIC_KEY ||
  "BDalphDetgQyR6x5S2x7Gg3D8z5N4m2K9pL1qW3eR6tY8uI0oP2aS4dF6gH8jK0lM2nB4pQ6rT8vX0z2";

interface NotifyButtonProps {
  onStatus: (msg: string) => void;
}

export default function NotifyButton({ onStatus }: NotifyButtonProps) {
  const [busy, setBusy] = useState(false);
  const [supported, setSupported] = useState<boolean | null>(null);

  const urlBase64ToUint8Array = useCallback((base64String: string) => {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const raw = window.atob(base64);
    const output = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; ++i) output[i] = raw.charCodeAt(i);
    return output;
  }, []);

  const enable = useCallback(async () => {
    if (!("PushManager" in window)) {
      setSupported(false);
      onStatus("Цей браузер не підтримує push-сповіщення.");
      return;
    }
    setSupported(true);
    setBusy(true);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
      const sub: PushSubscription = {
        endpoint: subscription.endpoint,
        keys: {
          p256dh: btoa(
            String.fromCharCode(...new Uint8Array(subscription.getKey("p256dh")!)),
          ),
          auth: btoa(
            String.fromCharCode(...new Uint8Array(subscription.getKey("auth")!)),
          ),
        },
      };
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { api } = await import("../services/api");
      await api.subscribePush({
        endpoint: sub.endpoint,
        p256dh: sub.keys.p256dh,
        auth: sub.keys.auth,
      });

      onStatus("Сповіщення увімкнено ✅");
    } catch (err) {
      console.error(err);
      onStatus("Не вдалося увімкнути сповіщення.");
    } finally {
      setBusy(false);
    }
  }, [onStatus, urlBase64ToUint8Array]);

  if (supported === false) {
    return (
      <p className="empty-message">
        Push-сповіщення не підтримуються у цьому браузері.
      </p>
    );
  }

  return (
    <button
      className="add-button"
      onClick={enable}
      disabled={busy}
      aria-busy={busy}
    >
      {busy ? "Увімкнення…" : "Увімкнути сповіщення"}
    </button>
  );
}
