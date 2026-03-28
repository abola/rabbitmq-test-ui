import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ConnectionState {
  connected: boolean;
  rabbitmqVersion: string;
  clusterName: string;
  setConnected: (connected: boolean) => void;
  setClusterInfo: (version: string, clusterName: string) => void;
}

export const useConnectionStore = create<ConnectionState>()(
  persist(
    (set) => ({
      connected: false,
      rabbitmqVersion: '',
      clusterName: '',
      setConnected: (connected) => set({ connected }),
      setClusterInfo: (rabbitmqVersion, clusterName) => set({ rabbitmqVersion, clusterName }),
    }),
    { name: 'rabbitmq-connection' }
  )
);
