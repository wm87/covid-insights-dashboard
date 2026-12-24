import { Volume2, VolumeX } from "lucide-react";

interface SoundToggleProps {
  readonly sound: {
    readonly isAvailable: boolean;
    readonly isOn: boolean;
    readonly toggle: () => void;
  };
}

/** Switches the sound of the archive on and off. */
export function SoundToggle({ sound: { isAvailable, isOn, toggle } }: SoundToggleProps) {
  if (!isAvailable) return null;
  const Icon = isOn ? Volume2 : VolumeX;
  return (
    <button
      aria-label="Ton"
      aria-pressed={isOn}
      className="icon-button"
      onClick={toggle}
      title={isOn ? "Ton ausschalten" : "Die Daten hören"}
      type="button"
    >
      <Icon aria-hidden size={20} />
    </button>
  );
}
