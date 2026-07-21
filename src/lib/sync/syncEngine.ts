import * as Y from "yjs";
import { IndexeddbPersistence } from "y-indexeddb";

export interface SyncStatus {
  isOnline: boolean;
  isSyncing: boolean;
  pendingUpdatesCount: number;
  lastSyncedAt: Date | null;
  error: string | null;
}

export class LocalFirstSyncEngine {
  public yDoc: Y.Doc;
  public provider: IndexeddbPersistence;
  public documentId: string;
  private syncIntervalId: NodeJS.Timeout | null = null;
  private pendingOutbox: Uint8Array[] = [];
  private onStatusChangeCallbacks: ((status: SyncStatus) => void)[] = [];

  public status: SyncStatus = {
    isOnline: typeof navigator !== "undefined" ? navigator.onLine : true,
    isSyncing: false,
    pendingUpdatesCount: 0,
    lastSyncedAt: null,
    error: null,
  };

  constructor(documentId: string) {
    this.documentId = documentId;
    this.yDoc = new Y.Doc();

    // 1. Initialize IndexedDB local-first persistence
    this.provider = new IndexeddbPersistence(`doc-cache-${documentId}`, this.yDoc);

    // 2. Listen to local document updates
    this.yDoc.on("update", (update: Uint8Array, origin: any) => {
      // Ignore updates coming from server sync or provider load
      if (origin !== "server-sync" && origin !== this.provider) {
        this.pendingOutbox.push(update);
        this.status.pendingUpdatesCount = this.pendingOutbox.length;
        this.notifyStatusChange();

        // Attempt background sync if online
        if (this.status.isOnline) {
          this.triggerSync();
        }
      }
    });

    // 3. Listen to network status changes
    if (typeof window !== "undefined") {
      window.addEventListener("online", this.handleNetworkChange);
      window.addEventListener("offline", this.handleNetworkChange);
    }
  }

  public init() {
    // Start periodic background sync heartbeat (every 10 seconds)
    this.syncIntervalId = setInterval(() => {
      if (this.status.isOnline) {
        this.triggerSync();
      }
    }, 10000);

    // Initial sync attempt once local provider is synced from IndexedDB
    this.provider.once("synced", () => {
      if (this.status.isOnline) {
        this.triggerSync();
      }
    });
  }

  private handleNetworkChange = () => {
    const isOnline = navigator.onLine;
    this.status.isOnline = isOnline;
    this.notifyStatusChange();

    if (isOnline) {
      this.triggerSync();
    }
  };

  public subscribeStatus(callback: (status: SyncStatus) => void) {
    this.onStatusChangeCallbacks.push(callback);
    callback(this.status);
    return () => {
      this.onStatusChangeCallbacks = this.onStatusChangeCallbacks.filter(
        (cb) => cb !== callback
      );
    };
  }

  private notifyStatusChange() {
    this.onStatusChangeCallbacks.forEach((cb) => cb({ ...this.status }));
  }

  public async triggerSync() {
    if (this.status.isSyncing) return;

    this.status.isSyncing = true;
    this.status.error = null;
    this.notifyStatusChange();

    try {
      // Encode local state vector
      const stateVector = Y.encodeStateVector(this.yDoc);
      const stateVectorB64 = Buffer.from(stateVector).toString("base64");

      // Extract pending outbox updates
      const updatesToPush = [...this.pendingOutbox];
      const updatesB64 = updatesToPush.map((u) => Buffer.from(u).toString("base64"));

      const response = await fetch(`/api/documents/${this.documentId}/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stateVector: stateVectorB64,
          updates: updatesB64,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Sync failed with status ${response.status}`);
      }

      const data = await response.json();

      // Apply server missing updates to local Y.Doc
      if (data.missingUpdatesB64 && Array.isArray(data.missingUpdatesB64)) {
        data.missingUpdatesB64.forEach((b64Str: string) => {
          const updateUint8 = Buffer.from(b64Str, "base64");
          Y.applyUpdate(this.yDoc, updateUint8, "server-sync");
        });
      }

      // Remove successfully pushed updates from pending outbox
      this.pendingOutbox = this.pendingOutbox.slice(updatesToPush.length);
      this.status.pendingUpdatesCount = this.pendingOutbox.length;
      this.status.lastSyncedAt = new Date();
    } catch (err: any) {
      console.warn("Offline sync attempt:", err.message);
      this.status.error = err.message;
    } finally {
      this.status.isSyncing = false;
      this.notifyStatusChange();
    }
  }

  public destroy() {
    if (this.syncIntervalId) clearInterval(this.syncIntervalId);
    if (typeof window !== "undefined") {
      window.removeEventListener("online", this.handleNetworkChange);
      window.removeEventListener("offline", this.handleNetworkChange);
    }
    this.provider.destroy();
    this.yDoc.destroy();
  }
}
