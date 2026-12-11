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
