/**
 * Order events, so integrations (WhatsApp messages) can react after a
 * change is saved. Listeners run after the store has committed.
 */
import type { OrderStatus, WaEvent } from "./types";

type Listener = (event: WaEvent, orderId: string) => void;
const listeners = new Set<Listener>();

export function onOrderEvent(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitOrderEvent(event: WaEvent, orderId: string) {
  // Run after the current change has been saved and the screen updated.
  setTimeout(() => listeners.forEach((l) => l(event, orderId)), 0);
}

const STATUS_EVENT: Partial<Record<OrderStatus, WaEvent>> = {
  CONFIRMED: "ORDER_CONFIRMED",
  SHIPPED: "ORDER_SHIPPED",
  OUT_FOR_DELIVERY: "OUT_FOR_DELIVERY",
  DELIVERED: "ORDER_DELIVERED",
  CANCELLED: "ORDER_CANCELLED",
};

export function emitStatusEvent(status: OrderStatus, orderId: string) {
  const event = STATUS_EVENT[status];
  if (event) emitOrderEvent(event, orderId);
}
