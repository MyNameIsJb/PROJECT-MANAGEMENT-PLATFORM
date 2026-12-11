import http from "http";
import request from "supertest";
import { io as ioClient, type Socket } from "socket.io-client";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app";
import { initSocket } from "../socket";

const app = createApp("http://localhost:3000");

let server: http.Server;
let baseUrl: string;
let clients: Socket[] = [];

const register = async (name: string) => {
  const email = `${name.toLowerCase()}@test.com`;
  const res = await request(app)
    .post("/api/auth/register")
    .send({ name, email, password: "secret123" });
  expect(res.body.token).toBeTruthy();
  return { email, token: res.body.token as string };
};

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

const createProject = async (token: string, key = "ALP") => {
  const res = await request(app)
    .post("/api/projects")
    .set(auth(token))
    .send({ name: "Alpha", key });
  expect(res.status).toBe(201);
  return res.body.project._id as string;
};

const joinBoard = (socket: Socket, projectId: string) =>
  new Promise<{ ok: boolean }>((resolve) => {
    socket.emit("join_board", projectId, resolve);
  });

const invite = (token: string, projectId: string, email: string) =>
  request(app)
    .post(`/api/projects/${projectId}/members`)
    .set(auth(token))
    .send({ email });

const createTask = async (token: string, projectId: string, title: string) => {
  const res = await request(app)
    .post(`/api/projects/${projectId}/tasks`)
    .set(auth(token))
    .send({ title });
  expect(res.status).toBe(201);
  return res.body.task as { _id: string; key: string };
};

const waitForEvent = <T>(socket: Socket, event: string) =>
  new Promise<T>((resolve) => {
    socket.once(event, (payload: T) => resolve(payload));
  });

const waitForPresence = (socket: Socket, count: number) =>
  new Promise<{ projectId: string; users: Array<{ name: string }> }>(
    (resolve, reject) => {
      const timer = setTimeout(() => {
        socket.off("presence_updated", handler);
        reject(new Error(`Timed out waiting for ${count} online`));
      }, 5000);

      const handler = (payload: {
        projectId: string;
        users: Array<{ name: string }>;
      }) => {
        if (payload.users.length === count) {
          clearTimeout(timer);
          socket.off("presence_updated", handler);
          resolve(payload);
        }
      };

      socket.on("presence_updated", handler);
    },
  );

const connect = (token?: string): Promise<Socket> =>
  new Promise((resolve, reject) => {
    const socket = ioClient(baseUrl, {
      auth: token ? { token } : {},
      transports: ["websocket"],
      reconnection: false,
    });
    clients.push(socket);
    socket.on("connect", () => resolve(socket));
    socket.on("connect_error", (err) => reject(err));
  });

beforeAll(async () => {
  server = http.createServer(app);
  initSocket(server, "http://localhost:3000");
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("No server address");
  }
  baseUrl = `http://localhost:${address.port}`;
});

afterEach(() => {
  clients.forEach((c) => c.disconnect());
  clients = [];
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe("socket auth", () => {
  it("rejects a connection with no token", async () => {
    await expect(connect()).rejects.toThrow();
  });

  it("rejects a connection with an invalid token", async () => {
    await expect(connect("not-a-real-token")).rejects.toThrow();
  });

  it("connects with a valid token", async () => {
    const alice = await register("Alice");
    const socket = await connect(alice.token);
    expect(socket.connected).toBe(true);
  });
});

describe("join_board", () => {
  it("lets a member join their board", async () => {
    const alice = await register("Alice");
    const projectId = await createProject(alice.token);
    const socket = await connect(alice.token);

    await expect(joinBoard(socket, projectId)).resolves.toEqual({ ok: true });
  });

  it("refuses a non-member", async () => {
    const alice = await register("Alice");
    const bob = await register("Bob");
    const projectId = await createProject(alice.token);
    const socket = await connect(bob.token);

    await expect(joinBoard(socket, projectId)).resolves.toEqual({ ok: false });
  });

  it("refuses an invalid project id", async () => {
    const alice = await register("Alice");
    const socket = await connect(alice.token);

    await expect(joinBoard(socket, "not-a-real-id")).resolves.toEqual({
      ok: false,
    });
  });
});

describe("board broadcasts", () => {
  it("sends tasks_updated to other members when a task is created", async () => {
    const alice = await register("Alice");
    const bob = await register("Bob");
    const projectId = await createProject(alice.token);
    await invite(alice.token, projectId, bob.email);

    const bobSocket = await connect(bob.token);
    await joinBoard(bobSocket, projectId);

    const received = waitForEvent<{
      projectId: string;
      tasks: Array<{ title: string }>;
    }>(bobSocket, "tasks_updated");

    await createTask(alice.token, projectId, "Write socket tests");

    const payload = await received;
    expect(payload.projectId).toBe(projectId);
    expect(payload.tasks.map((t) => t.title)).toContain("Write socket tests");
  });
});

describe("presence", () => {
  it("lists the members viewing a board", async () => {
    const alice = await register("Alice");
    const bob = await register("Bob");
    const projectId = await createProject(alice.token);
    await invite(alice.token, projectId, bob.email);

    const aliceSocket = await connect(alice.token);
    await joinBoard(aliceSocket, projectId);

    const bobSocket = await connect(bob.token);
    const received = waitForPresence(bobSocket, 2);
    await joinBoard(bobSocket, projectId);

    const payload = await received;
    expect(payload.projectId).toBe(projectId);
    expect(payload.users.map((u) => u.name).sort()).toEqual(["Alice", "Bob"]);
  });

  it("removes a member from presence when they disconnect", async () => {
    const alice = await register("Alice");
    const bob = await register("Bob");
    const projectId = await createProject(alice.token);
    await invite(alice.token, projectId, bob.email);

    const aliceSocket = await connect(alice.token);
    await joinBoard(aliceSocket, projectId);

    const bobSocket = await connect(bob.token);
    const bothOnline = waitForPresence(aliceSocket, 2);
    await joinBoard(bobSocket, projectId);
    expect((await bothOnline).users).toHaveLength(2);

    const afterLeave = waitForPresence(aliceSocket, 1);
    bobSocket.disconnect();

    const payload = await afterLeave;
    expect(payload.users.map((u) => u.name)).toEqual(["Alice"]);
  });
});
