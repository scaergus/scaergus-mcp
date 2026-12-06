#!/usr/bin/env node
import readline from "node:readline";
import { makeJsonRpcError, type JsonRpcRequest } from "./protocol/jsonrpc.js";
import { ScaergusMcpServer } from "./server.js";

const server = new ScaergusMcpServer();

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

rl.on("line", async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;

  let req: JsonRpcRequest;
  try {
    req = JSON.parse(trimmed) as JsonRpcRequest;
  } catch {
    process.stdout.write(`${JSON.stringify(makeJsonRpcError(null, -32700, "Parse error"))}\n`);
    return;
  }

  const response = await server.handleRequest(req);
  if (response) {
    process.stdout.write(`${JSON.stringify(response)}\n`);
  }
});
