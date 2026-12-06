import { type JsonRpcRequest, type JsonRpcResponse, type McpToolCallResult, type McpToolDescriptor } from "./protocol/jsonrpc.js";
export declare const MCP_PROTOCOL_VERSION = "2024-11-05";
export declare const SCAERGUS_MCP_TOOLS: ReadonlyArray<McpToolDescriptor>;
export interface ScaergusMcpServerOptions {
    apiBaseUrl?: string;
    fetchImpl?: typeof fetch;
}
export declare class ScaergusMcpServer {
    private readonly apiBaseUrl;
    private readonly fetchImpl;
    constructor(options?: ScaergusMcpServerOptions);
    handleRequest(req: JsonRpcRequest): Promise<JsonRpcResponse | null>;
    invokeTool(name: string, args: Record<string, unknown>): Promise<McpToolCallResult>;
}
