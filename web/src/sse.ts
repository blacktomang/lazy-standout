import type { ActivityEvent } from "@resumemate/shared";

type Listener<T> = (payload: T) => void;

let eventSource: EventSource | null = null;
const activityListeners = new Set<Listener<ActivityEvent>>();
const dataChangedListeners = new Set<Listener<{ at: number }>>();

export function connectSse(): () => void {
  if (eventSource) {
    return disconnectSse;
  }

  eventSource = new EventSource("/api/events");

  eventSource.addEventListener("activity", (event) => {
    const payload = JSON.parse((event as MessageEvent).data) as ActivityEvent;
    activityListeners.forEach((listener) => listener(payload));
  });

  eventSource.addEventListener("data-changed", (event) => {
    const payload = JSON.parse((event as MessageEvent).data) as { at: number };
    dataChangedListeners.forEach((listener) => listener(payload));
  });

  return disconnectSse;
}

export function disconnectSse(): void {
  eventSource?.close();
  eventSource = null;
}

export function onActivity(listener: Listener<ActivityEvent>): () => void {
  activityListeners.add(listener);
  return () => activityListeners.delete(listener);
}

export function onDataChanged(listener: Listener<{ at: number }>): () => void {
  dataChangedListeners.add(listener);
  return () => dataChangedListeners.delete(listener);
}
