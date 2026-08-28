import type { Response } from "express";

type Client = { userId: number; response: Response };

const clients = new Map<number, Set<Response>>();

export function addClient(userId: number, response: Response): void {
  const set = clients.get(userId) ?? new Set<Response>();
  set.add(response);
  clients.set(userId, set);
}

export function removeClient(userId: number, response: Response): void {
  const set = clients.get(userId);
  if (!set) {
    return;
  }
  set.delete(response);
  if (set.size === 0) {
    clients.delete(userId);
  }
}

export function broadcast(userId: number, event: string, data: unknown): void {
  const set = clients.get(userId);
  if (!set) {
    return;
  }
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const response of set) {
    response.write(payload);
  }
}
