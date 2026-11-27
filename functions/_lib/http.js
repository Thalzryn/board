export function json(data, status = 200, extraHeaders = {}) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            ...extraHeaders,
        },
    });
}

export function error(message, status = 400) {
    return json({ error: message }, status);
}

export async function readJson(request) {
    try {
        return await request.json();
    } catch {
        return null;
    }
}

export function validId(value) {
    return /^\d+$/.test(String(value)) && Number(value) > 0;
}
