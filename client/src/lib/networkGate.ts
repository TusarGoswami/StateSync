/**
 * Central Network Gate.
 * Every REST request and WebSocket sync path checks this gate so "Go Offline"
 * behaves like a real network outage across the entire client.
 */
class NetworkGate {
  private offline = false;
  private latencyMs = 0;
  private listeners = new Set<(offline: boolean) => void>();

  isOffline(): boolean {
    return this.offline || (typeof navigator !== 'undefined' && !navigator.onLine);
  }

  getSimulatedOffline(): boolean {
    return this.offline;
  }

  setSimulatedOffline(offline: boolean): void {
    this.offline = offline;
    this.listeners.forEach((fn) => fn(offline));
  }

  setLatency(ms: number): void {
    this.latencyMs = ms;
  }

  getLatency(): number {
    return this.latencyMs;
  }

  subscribe(fn: (offline: boolean) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  async guardFetch(): Promise<void> {
    if (this.isOffline()) {
      throw new Error('Network Gate: Offline');
    }
    if (this.latencyMs > 0) {
      await new Promise((r) => setTimeout(r, this.latencyMs));
    }
  }
}

export const networkGate = new NetworkGate();
