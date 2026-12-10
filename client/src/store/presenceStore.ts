import { create } from "zustand";
import type { ProjectMember } from "../types";

interface PresenceState {
  projectId: string | null;
  users: ProjectMember[];
  applyRemotePresence: (projectId: string, users: ProjectMember[]) => void;
  reset: () => void;
}

export const usePresenceStore = create<PresenceState>((set) => ({
  projectId: null,
  users: [],

  applyRemotePresence: (projectId, users) => set({ projectId, users }),

  reset: () => set({ projectId: null, users: [] }),
}));
