import { useEffect } from "react";
import { playSound, type SoundName } from "@/lib/sound";

/**
 * One listener gives every pressable a quiet tap. An element can ask for
 * another sound with `data-sound`, or for none with `data-sound="none"`.
 */
export function TapSounds() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = (event.target as Element | null)?.closest?.<HTMLElement>(
        "[data-sound], .press, .chip, .segmented > button",
      );
      if (!target || target.closest(".website-page") || target.matches(":disabled")) return;
      const name = target.dataset["sound"] ?? "tap";
      if (name !== "none") playSound(name as SoundName);
    };
    // Capture, so the sound starts before the click does any work.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
