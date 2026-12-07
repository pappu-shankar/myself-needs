"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Radio } from "@/components/ui/checkbox";
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";

const OPTIONS = [
  { value: "light", label: "Light", icon: SunIcon },
  { value: "dark", label: "Dark", icon: MoonIcon },
  { value: "system", label: "System", icon: MonitorIcon },
] as const;

const subscribe = () => () => {};

/** Light, dark or follow the device. The choice stays in this browser. */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  // The server cannot know the stored choice, so nothing is marked until mounted.
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  return (
    <fieldset className="inline-flex gap-0.5 rounded-lg bg-muted p-0.5">
      <legend className="sr-only">Theme</legend>
      {OPTIONS.map(({ value, label, icon: Icon }) => (
        <label
          key={value}
          title={label}
          className="flex cursor-pointer items-center justify-center rounded-md px-2.5 py-1.5 text-muted-foreground has-checked:bg-background has-checked:text-foreground has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-ring pointer-coarse:py-3"
        >
          <Radio
            name="theme"
            value={value}
            checked={mounted && theme === value}
            onChange={() => setTheme(value)}
            className="sr-only!"
          />
          <Icon aria-hidden="true" className="size-4" />
          <span className="sr-only">{label}</span>
        </label>
      ))}
    </fieldset>
  );
}
