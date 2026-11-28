import { useEffect, useRef, useState } from "react";
import type { Guest } from "./guest-roster";

export function formatGuestReminder(guests: readonly Guest[], drawOpen: boolean, eventName?: string) {
  const eventLabel = eventName || "Manito Manita";
  const intro = drawOpen
    ? `Hi! The ${eventLabel} draw is open. If your name is below, please head to the site and pull a name. Thanks!`
    : `Hi! A quick reminder for ${eventLabel}. If your name is below, please add at least one gift idea to your wishlist so we can open the draw. Thanks!`;
  const heading = drawOpen ? "Still need to pull" : "Still need a wishlist";
  return [`${intro}\n\n${heading}:`, ...guests.map(({ name }) => `• ${name}`)].join("\n");
}

export function useGuestReminderCopy(message: string, feedbackDuration?: number) {
  const [result, setResult] = useState<{ message: string; copied: boolean } | null>(null);
  const fallback = useRef<HTMLTextAreaElement>(null);
  const copied = result?.message === message ? result.copied : undefined;

  useEffect(() => {
    if (result?.message !== message) return;
    if (!result.copied) {
      fallback.current?.focus();
      fallback.current?.select();
      return;
    }
    if (feedbackDuration === undefined) return;
    const timeout = window.setTimeout(() => setResult(null), feedbackDuration);
    return () => window.clearTimeout(timeout);
  }, [feedbackDuration, message, result]);

  async function copyReminder() {
    try {
      await navigator.clipboard.writeText(message);
      setResult({ message, copied: true });
    } catch {
      setResult({ message, copied: false });
    }
  }

  return { copied, copyReminder, fallback };
}
