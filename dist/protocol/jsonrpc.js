export function makeJsonRpcResult(id, result) {
    return { jsonrpc: "2.0", id, result };
}
export function makeJsonRpcError(id, code, message, data) {
    return {
        jsonrpc: "2.0",
        id,
        error: data !== undefined ? { code, message, data } : { code, message },
    };
}
