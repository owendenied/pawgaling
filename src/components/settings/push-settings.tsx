"use client";

import { Bell, BellRing, Share, Smartphone } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { useLambing } from "@/components/lambing/look-context";
import { RowItem, Tile } from "@/components/lambing/rows";
import { Button } from "@/components/ui/button";
import { Row } from "@/components/ui/row";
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
 * test button once they're on. Email is the default channel and push the
 * extra, but until email sending is verified (`emailReady` false) push
 * is the only way reminders arrive, so the copy never promises email.
 * On an iPhone browser tab it explains Add to Home Screen instead, since
 * Apple only allows push there.
 */
export function PushSettings({
  saving,
  emailReady,
}: {
  saving: boolean;
  emailReady: boolean;
}) {
  const [state, setState] = useState<State>("checking");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const lambing = useLambing() !== null;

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
    setMessage(
      emailReady
        ? "Push is off for this browser. Email still comes."
        : "Push is off for this browser, so reminders won't reach it.",
    );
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

  const icon = lambing ? <Bell /> : <Smartphone />;
  // Every state is a row in the Reminders group, so the group keeps its
  // shape whatever this browser can do.
  const note = (caption: ReactNode) =>
    lambing ? (
      <RowItem
        as="div"
        tile={<Tile>{icon}</Tile>}
        title="Push notifications"
        detail={caption}
      />
    ) : (
      <Row
        icon={icon}
        tone="sky"
        label="Push notifications"
        caption={caption}
      />
    );

  if (state === "home-screen") {
    return note(
      <span className="flex gap-2">
        <Share aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>
          <span className="font-extrabold">On iPhone,</span> add Pawgaling to
          your Home Screen first: tap Share, then Add to Home Screen. Open it
          from there to turn on push notifications.
        </span>
      </span>,
    );
  }
  if (state === "unavailable") {
    // This copy of the app has no VAPID key, so no browser can subscribe.
    return note(
      emailReady
        ? "Push notifications aren't set up in this copy of Pawgaling yet. Email still works."
        : "Push notifications aren't set up in this copy of Pawgaling yet. Check Records for what's due.",
    );
  }
  if (state === "unsupported") {
    return note(
      emailReady
        ? "Push notifications aren't available in this browser. Email still works."
        : "Push notifications aren't available in this browser. Check Records for what's due.",
    );
  }
  if (state === "blocked") {
    return note(
      "Notifications are blocked for Pawgaling. Allow them in this browser's site settings, then come back to turn push on.",
    );
  }

  // While it checks, the row is already the switch most browsers end on,
  // with the same line: the row keeps its height, so the account card
  // below doesn't move under a tap once the check finishes.
  const checking = state === "checking";
  const testButton = (
    <Button
      variant="secondary"
      size="sm"
      disabled={busy}
      aria-label="Send a test notification"
      onClick={() => void test()}
    >
      Send a test
    </Button>
  );
  return (
    <>
      <SwitchRow
        icon={icon}
        tone="sky"
        label="Push notifications"
        busy={checking}
        description={
          // What just happened replaces the usual line, and is announced.
          <span aria-live="polite">
            {message ??
              (saving
                ? emailReady
                  ? "Reminders on this device too, as well as email."
                  : "Reminders as notifications on this device."
                : "Create an account to get reminders.")}
          </span>
        }
        checked={state === "on"}
        onChange={(on) => void change(on)}
        disabled={!saving || busy || checking}
      />
      {state === "on" &&
        (lambing ? (
          <RowItem
            as="div"
            tile={
              <Tile>
                <BellRing />
              </Tile>
            }
            title="Test it"
            detail="Check a reminder reaches this device."
            end={testButton}
          />
        ) : (
          <Row
            icon={<BellRing />}
            tone="cloud"
            label="Test it"
            caption="Check a reminder reaches this device."
            trailing={testButton}
          />
        ))}
    </>
  );
}
