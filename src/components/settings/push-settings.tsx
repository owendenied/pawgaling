"use client";

import { Share } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  needsHomeScreen,
  vapidKeyBytes,
} from "@/lib/notifications/browser-push";
import {
  removePushSubscription,
  savePushSubscription,
  sendTestPush,
  type BrowserSubscription,
} from "@/lib/notifications/push-actions";

import { SwitchRow } from "./preference-switches";

type State =
  | "checking"
  | "unavailable"
  | "home-screen"
  | "unsupported"
  | "blocked"
  | "off"
  | "on";

const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

async function detect(): Promise<State> {
  if (!VAPID_KEY) return "unavailable";
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  if (
    needsHomeScreen(navigator.userAgent, navigator.maxTouchPoints, standalone)
  ) {
    return "home-screen";
  }
  if (
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !("Notification" in window)
  ) {
    return "unsupported";
  }
  if (Notification.permission === "denied") return "blocked";
  return (await currentSubscription()) ? "on" : "off";
}

/**
 * Turns reminder push notifications on or off for this browser, with a
 * test button once they're on. Email always works; this is the extra. On
 * an iPhone browser tab it explains Add to Home Screen instead, since
 * Apple only allows push there.
 */
export function PushSettings({ saving }: { saving: boolean }) {
  const [state, setState] = useState<State>("checking");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Browser APIs only exist after hydration, so the first render waits.
  useEffect(() => {
    void detect().then(setState);
  }, []);

  async function turnOn() {
    const registration = await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
      updateViaCache: "none",
    });
    await navigator.serviceWorker.ready;
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setState(permission === "denied" ? "blocked" : "off");
      return;
    }
    const subscription =
      (await registration.pushManager.getSubscription()) ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: vapidKeyBytes(VAPID_KEY ?? ""),
      }));
    const saved = await savePushSubscription(
      subscription.toJSON() as BrowserSubscription,
    );
    if (!saved) {
      await subscription.unsubscribe();
      setMessage(
        "We couldn't turn push on. Check your connection and try again.",
      );
      return;
    }
    setState("on");
    setMessage("Push is on for this browser.");
  }

  async function turnOff() {
    const subscription = await currentSubscription();
    if (subscription) {
      await removePushSubscription(subscription.endpoint);
      await subscription.unsubscribe();
    }
    setState("off");
    setMessage("Push is off for this browser. Email still comes.");
  }

  async function change(on: boolean) {
    setBusy(true);
    setMessage(null);
    try {
      await (on ? turnOn() : turnOff());
    } catch (error) {
      console.error(error);
      setMessage("This browser couldn't change push notifications.");
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    const subscription = await currentSubscription();
    const result = subscription
      ? await sendTestPush(subscription.endpoint)
      : "gone";
    setBusy(false);
    if (result === "gone") setState("off");
    setMessage(
      result === "sent"
        ? "Sent. It should show up in a moment."
        : result === "gone"
          ? "This browser forgot its push setting. Turn push on again."
          : "We couldn't send it. Try again in a moment.",
    );
  }

  if (state === "checking") {
    return <p className="text-muted-foreground">Checking this browser…</p>;
  }
  if (state === "home-screen") {
    return (
      <p className="flex gap-3 rounded-2xl bg-secondary p-4">
        <Share aria-hidden className="mt-1 size-5 shrink-0" />
        <span>
          <span className="font-extrabold">On iPhone,</span> add Pawgaling to
          your Home Screen first: tap Share, then Add to Home Screen. Open it
          from there to turn on push notifications.
        </span>
      </p>
    );
  }
  if (state === "unavailable") {
    // This copy of the app has no VAPID key, so no browser can subscribe.
    return (
      <p className="text-muted-foreground">
        Push notifications aren&apos;t set up in this copy of Pawgaling yet.
        Email still works.
      </p>
    );
  }
  if (state === "unsupported") {
    return (
      <p className="text-muted-foreground">
        Push notifications aren&apos;t available in this browser. Email still
        works.
      </p>
    );
  }
  if (state === "blocked") {
    return (
      <p className="text-muted-foreground">
        Notifications are blocked for Pawgaling. Allow them in this
        browser&apos;s site settings, then come back to turn push on.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <SwitchRow
        label="Push notifications"
        description={
          saving
            ? "Reminders on this device too, as well as email."
            : "Create an account to get reminders."
        }
        checked={state === "on"}
        onChange={(on) => void change(on)}
        disabled={!saving || busy}
      />
      {state === "on" && (
        <Button
          variant="secondary"
          size="sm"
          className="self-start"
          disabled={busy}
          onClick={() => void test()}
        >
          Send a test notification
        </Button>
      )}
      <p aria-live="polite" className="min-h-6 text-muted-foreground">
        {message}
      </p>
    </div>
  );
}
