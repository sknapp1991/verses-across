"use client";
/**
 * Settings → Notifications: the daily verse notification switch and its hour (src/lib/push.ts). Off unless turned on;
 * off again here, from the notification's own "Turn off" button, or with Private mode (which turns it off and hides it).
 */
import { useEffect, useState } from "react";
import { useSettings } from "@/lib/settings";
import { DEFAULT_HOUR, disableDailyPush, enableDailyPush, pushIsOn, pushSupport, savedHour, type PushSupport } from "@/lib/push";
import { Switch } from "./controls";

const hourLabel = (h: number) => new Date(2000, 0, 1, h).toLocaleTimeString([], { hour: "numeric" });

export function DailyPushControl() {
  const { privateMode } = useSettings();
  const [support, setSupport] = useState<PushSupport | null>(null);
  const [on, setOn] = useState(false);
  const [hour, setHour] = useState(DEFAULT_HOUR);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    let live = true;
    const s = pushSupport();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only facts, read once on mount
    setSupport(s);
    setHour(savedHour());
    if (s === "yes") pushIsOn().then((v) => live && setOn(v));
    return () => {
      live = false;
    };
  }, []);

  const run = async (want: boolean, h = hour) => {
    setBusy(true);
    setNote("");
    try {
      if (!want) {
        await disableDailyPush();
        setOn(false);
      } else if ((await enableDailyPush(h)) === "denied") {
        setOn(false);
        setNote("Notifications are blocked for this site. Allow them in your browser’s or phone’s settings, then try again.");
      } else setOn(true);
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Something went wrong, try again");
    } finally {
      setBusy(false);
    }
  };

  if (support === null) return null;
  if (privateMode) return <p className="text-sm text-muted">Off in Private mode (nothing leaves this device).</p>;
  if (support !== "yes")
    return (
      <p className="text-sm text-muted">
        {support === "ios-home"
          ? "On iPhone and iPad, add Verses Across to your home screen first (Share → Add to Home Screen), then turn this on from there."
          : "This browser can’t show notifications from websites."}
      </p>
    );

  return (
    <div className="space-y-3">
      <Switch
        checked={on}
        onChange={(v) => !busy && run(v)}
        label="Daily verse"
        hint="One notification a day: the verse of the day from the whole library (not only My scriptures). Turn it off here or from the notification itself."
      />
      {on && (
        <label className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="font-medium">Time</span>
          <select
            value={hour}
            disabled={busy}
            onChange={(e) => {
              const h = Number(e.target.value);
              setHour(h);
              run(true, h);
            }}
            className="min-h-11 rounded-lg border border-line bg-panel px-2"
          >
            {Array.from({ length: 24 }, (_, h) => (
              <option key={h} value={h}>
                {hourLabel(h)}
              </option>
            ))}
          </select>
        </label>
      )}
      {note && (
        <p role="status" className="text-xs text-muted">
          {note}
        </p>
      )}
      <p className="text-xs text-faint">
        To send it, the server keeps this device’s notification address, the hour, your time zone, the day you turned it on and the last day it was sent. Nothing about you. Turning it off deletes them (if you’re offline then, they go at the next send).
      </p>
    </div>
  );
}
