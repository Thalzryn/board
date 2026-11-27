import { json } from "./http.js";

const COOKIE_NAME = "board_session";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

function bytesToHex(bytes) {
    return [...new Uint8Array(bytes)]
        .map((value) => value.toString(16).padStart(2, "0"))
        .join("");
}

async function sha256(value) {
    const data = new TextEncoder().encode(value);
    return bytesToHex(await crypto.subtle.digest("SHA-256", data));
}

function randomHex(byteLength) {
    const bytes = new Uint8Array(byteLength);
    crypto.getRandomValues(bytes);
    return bytesToHex(bytes);
}

function getCookie(request, name) {
    const cookie = request.headers.get("Cookie") || "";
    const item = cookie.split(";").map((part) => part.trim())
        .find((part) => part.startsWith(`${name}=`));
    return item ? item.slice(name.length + 1) : null;
}

export async function getIdentity(request, env) {
    const token = getCookie(request, COOKIE_NAME);

    if (token && /^[a-f0-9]{64}$/.test(token)) {
        const tokenHash = await sha256(token);
        const existing = await env.DB.prepare(
            "SELECT id, public_id FROM anonymous_users WHERE token_hash = ?"
        ).bind(tokenHash).first();

        if (existing) {
            return { user: existing, cookie: null };
        }
    }

    // 短公开 ID 只用于显示；真正的身份凭证是 256 bit 随机 token。
    for (let attempt = 0; attempt < 5; attempt++) {
        const newToken = randomHex(32);
        const publicId = randomHex(3);
        const tokenHash = await sha256(newToken);

        try {
            const result = await env.DB.prepare(
                "INSERT INTO anonymous_users (public_id, token_hash) VALUES (?, ?)"
            ).bind(publicId, tokenHash).run();

            return {
                user: { id: result.meta.last_row_id, public_id: publicId },
                cookie: `${COOKIE_NAME}=${newToken}; Max-Age=${COOKIE_MAX_AGE}; Path=/; HttpOnly; Secure; SameSite=Lax`,
            };
        } catch (err) {
            // 极低概率的 public_id 冲突时重新生成。
            if (attempt === 4) throw err;
        }
    }

    throw new Error("Could not create anonymous identity");
}

export async function requireIdentity(request, env) {
    const identity = await getIdentity(request, env);
    return identity;
}

export function withIdentityCookie(response, identity) {
    if (!identity.cookie) return response;
    const headers = new Headers(response.headers);
    headers.append("Set-Cookie", identity.cookie);
    return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
    });
}

export { json };
