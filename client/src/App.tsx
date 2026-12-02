import { useEffect, useState } from 'react';
import { useAuthStore } from './store/authStore';
import { useDashboardStore } from './store/dashboardStore';
import { useSyncStore, type PeerPresence } from './store/syncStore';
import { usePendingActionsStore } from './store/pendingActionsStore';
import { DashboardYjsSession } from './lib/yjsClient';
import { apiRequest } from './lib/api';
import { idbSet } from './lib/idb';
import { LandingPage } from './components/LandingPage';
import { AuthScreen } from './components/AuthScreen';
import { DashboardDesigner } from './components/DashboardDesigner';
import { ToastContainer } from './components/ToastContainer';
import type { User } from './types';

export function App() {
  const { hydrated, token, user, deviceId, deviceName, hydrate, login } = useAuthStore();
  const { activeDashboard, fetchDashboards, setYjsSession, applyRemoteYjsPatch } =
    useDashboardStore();
  const {
    simulatedOffline,
    theme,
    toggleTheme,
    setStatus,
    incrementPending,
    resetPending,
    setPeerDevices,
    pushToast,
  } = useSyncStore();
  const [showAuth, setShowAuth] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const handoffCode = params.get('handoff');

    if (handoffCode) {
      (async () => {
        try {
          const res = await apiRequest<{
            token: string;
            user: User;
            device: { deviceId: string; name: string };
            sourceDeviceName: string;
            snapshot: Record<string, unknown>;
          }>('/api/handoff/claim', {
            method: 'POST',
            body: JSON.stringify({ code: handoffCode, deviceName: 'Handoff Device' }),
          });
          await idbSet('token', res.token);
          await idbSet('user', res.user);
          await idbSet('deviceId', res.device.deviceId);
          await idbSet('deviceName', res.device.name);
          await idbSet('sessionSnapshot', {
            snapshot: res.snapshot,
            version: 1,
            lamportClock: 1,
          });
          window.history.replaceState({}, '', window.location.pathname);
          await hydrate();
          pushToast(`Resumed via QR handoff from ${res.sourceDeviceName}`, 'success');
        } catch {
          await hydrate();
          pushToast('QR handoff link expired or invalid', 'error');
        }
      })();
    } else {
      void hydrate();
    }
  }, [hydrate, pushToast]);

  useEffect(() => {
    if (token) {
      void fetchDashboards(token);
    }
  }, [token, fetchDashboards]);

  useEffect(() => {
    const onOnline = () => {
      setStatus('syncing');
      pushToast('Network restored — syncing changes', 'info');
    };
    const onOffline = () => {
      setStatus('offline');
      pushToast('You are offline — edits saved locally in IndexedDB', 'warning');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [setStatus, pushToast]);

  const activeDashboardId = activeDashboard?.id;

  useEffect(() => {
    if (!activeDashboardId || !token) return;

    const session = new DashboardYjsSession(
      activeDashboardId,
      'default',
      {
        onRemoteState: (patch) => applyRemoteYjsPatch(patch),
        onStatusChange: (status) => setStatus(status),
        onLocalOfflineMutation: () => incrementPending(),
        onSynced: (hadPending) => {
          resetPending();
          if (hadPending) {
            pushToast('Reconnected & merged offline edits via CRDT', 'success');
          }
          void usePendingActionsStore.getState().flushQueue(token, 'default').then((count) => {
            if (count > 0) {
              pushToast(`Executed ${count} queued pending action(s) idempotently`, 'success');
            }
          });
        },
        onAwarenessChange: (states) => {
          const peers: PeerPresence[] = [];
          states.forEach((st) => {
            const dev = st.device as PeerPresence | undefined;
            if (dev && dev.deviceId !== deviceId) {
              peers.push(dev);
            }
          });
          setPeerDevices(peers);
        },
      },
      simulatedOffline
    );

    session.setAwarenessField('device', {
      deviceId,
      deviceName,
      color: '#22d3ee',
      selectedWidgetId: null,
    });

    setYjsSession(session);
    return () => {
      setYjsSession(null);
      session.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDashboardId, token]);

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-sm">
        Initializing StateSync...
      </div>
    );
  }

  return (
    <>
      {!token || !user ? (
        showAuth ? (
          <AuthScreen />
        ) : (
          <LandingPage
            onGetStarted={() => setShowAuth(true)}
            onQuickDemo={() => {
              void login('demo@statesync.dev', 'demo1234', deviceName).catch(() =>
                setShowAuth(true)
              );
            }}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
        )
      ) : (
        <DashboardDesigner />
      )}
      <ToastContainer />
    </>
  );
}

export default App;
