import { getIdentity, withIdentityCookie } from "../_lib/auth.js";
import { json } from "../_lib/http.js";

export async function onRequestGet({ request, env }) {
    try {
        const identity = await getIdentity(request, env);
        return withIdentityCookie(
            json({ anonymousId: identity.user.public_id }),
            identity
        );
    } catch {
        return json({ error: "暂时无法创建匿名身份，请稍后再试。" }, 500);
    }
}
