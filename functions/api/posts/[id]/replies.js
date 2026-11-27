import { getIdentity, withIdentityCookie } from "../../../_lib/auth.js";
import { error, json, readJson, validId } from "../../../_lib/http.js";

export async function onRequestGet({ params, env }) {
    const id = params.id;
    if (!validId(id)) return error("帖子不存在。", 404);

    const post = await env.DB.prepare(
        "SELECT id FROM posts WHERE id = ?"
    ).bind(Number(id)).first();

    if (!post) return error("帖子不存在。", 404);

    const result = await env.DB.prepare(`
        SELECT
            replies.id,
            replies.content,
            replies.created_at AS createdAt,
            anonymous_users.public_id AS anonymousId
        FROM replies
        JOIN anonymous_users ON anonymous_users.id = replies.user_id
        WHERE replies.post_id = ?
        ORDER BY replies.created_at ASC, replies.id ASC
        LIMIT 500
    `).bind(Number(id)).all();

    return json({ replies: result.results });
}

export async function onRequestPost({ request, params, env }) {
    const id = params.id;
    if (!validId(id)) return error("帖子不存在。", 404);

    const identity = await getIdentity(request, env);
    const post = await env.DB.prepare(
        "SELECT id FROM posts WHERE id = ?"
    ).bind(Number(id)).first();

    if (!post) return withIdentityCookie(error("帖子不存在。", 404), identity);

    const body = await readJson(request);
    const content = typeof body?.content === "string" ? body.content.trim() : "";

    if (!content) return withIdentityCookie(error("回复内容不能为空。"), identity);
    if (content.length > 3000) return withIdentityCookie(error("回复不能超过 3000 个字符。"), identity);

    const recent = await env.DB.prepare(`
        SELECT created_at FROM replies
        WHERE user_id = ?
        ORDER BY id DESC LIMIT 1
    `).bind(identity.user.id).first();

    if (recent && Date.now() - Date.parse(recent.created_at) < 5000) {
        return withIdentityCookie(error("回复太频繁，请稍等几秒。", 429), identity);
    }

    const result = await env.DB.prepare(
        "INSERT INTO replies (post_id, user_id, content) VALUES (?, ?, ?)"
    ).bind(Number(id), identity.user.id, content).run();

    return withIdentityCookie(
        json({ id: result.meta.last_row_id }, 201),
        identity
    );
}
