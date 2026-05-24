"use client";

import { useEffect, useState } from "react";

export default function ToastHost() {
  const [message, setMessage] = useState("");

  useEffect(() => {
    const handler = (event: Event) => {
      setMessage((event as CustomEvent<string>).detail);
      window.setTimeout(() => setMessage(""), 2600);
    };
    window.addEventListener("leadradar-toast", handler);
    return () => window.removeEventListener("leadradar-toast", handler);
  }, []);

  if (!message) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 rounded-md border border-emerald-500/30 bg-gray-900 px-4 py-3 text-sm text-gray-100 shadow-glow">
      {message}
    </div>
  );
}
