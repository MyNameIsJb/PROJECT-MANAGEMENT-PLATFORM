import { beforeEach, describe, expect, it } from "vitest";
import { usePresenceStore } from "./presenceStore";

const alice = { _id: "u1", name: "Alice", email: "alice@test.com" };
const bob = { _id: "u2", name: "Bob", email: "bob@test.com" };

beforeEach(() => {
  usePresenceStore.getState().reset();
});

describe("presenceStore", () => {
  it("starts empty", () => {
    const state = usePresenceStore.getState();
    expect(state.projectId).toBeNull();
    expect(state.users).toEqual([]);
  });

  it("stores who is online for a project", () => {
    usePresenceStore.getState().applyRemotePresence("p1", [alice, bob]);

    const state = usePresenceStore.getState();
    expect(state.projectId).toBe("p1");
    expect(state.users).toEqual([alice, bob]);
  });

  it("replaces the previous project's presence", () => {
    usePresenceStore.getState().applyRemotePresence("p1", [alice, bob]);
    usePresenceStore.getState().applyRemotePresence("p2", [bob]);

    const state = usePresenceStore.getState();
    expect(state.projectId).toBe("p2");
    expect(state.users).toEqual([bob]);
  });

  it("reset clears everything", () => {
    usePresenceStore.getState().applyRemotePresence("p1", [alice]);
    usePresenceStore.getState().reset();

    const state = usePresenceStore.getState();
    expect(state.projectId).toBeNull();
    expect(state.users).toEqual([]);
  });
});
