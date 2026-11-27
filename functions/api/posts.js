import { getIdentity, withIdentityCookie } from "../_lib/auth.js";
import { error, json, readJson } from "../_lib/http.js";

const PAGE_SIZE = 100;

export async function onRequestGet({ request, env }) {
    const url = new URL(request.url);
    const rawPage = Number.parseInt(url.searchParams.get("page") || "1", 10);
    const page = Number.isFinite(rawPage) ? Math.max(1, rawPage) : 1;
    const offset = (page - 1) * PAGE_SIZE;

    const [count, result] = await Promise.all([
        env.DB.prepare("SELECT COUNT(*) AS total FROM posts").first(),
        env.DB.prepare(`
            SELECT
                posts.id,
                posts.content,
                posts.created_at AS createdAt,
                anonymous_users.public_id AS anonymousId,
                (SELECT COUNT(*) FROM replies WHERE replies.post_id = posts.id) AS replyCount
            FROM posts
            JOIN anonymous_users ON anonymous_users.id = posts.user_id
            ORDER BY posts.created_at DESC, posts.id DESC
            LIMIT ? OFFSET ?
        `).bind(PAGE_SIZE, offset).all(),
    ]);

    return json({
        posts: result.results,
        page,
        pageSize: PAGE_SIZE,
        total: count.total,
        totalPages: Math.max(1, Math.ceil(count.total / PAGE_SIZE)),
    });
}

export async function onRequestPost({ request, env }) {
    const identity = await getIdentity(request, env);
    const body = await readJson(request);
    const content = typeof body?.content === "string" ? body.content.trim() : "";

    if (!content) return withIdentityCookie(error("内容不能为空。"), identity);
    if (content.length > 5000) return withIdentityCookie(error("帖子不能超过 5000 个字符。"), identity);

    const recent = await env.DB.prepare(`
        SELECT created_at FROM posts
        WHERE user_id = ?
        ORDER BY id DESC LIMIT 1
    `).bind(identity.user.id).first();

    if (recent && Date.now() - Date.parse(recent.created_at) < 30000) {
        return withIdentityCookie(error("发帖太频繁，请稍等 30 秒。", 429), identity);
    }

    const result = await env.DB.prepare(
        "INSERT INTO posts (user_id, content) VALUES (?, ?)"
    ).bind(identity.user.id, content).run();

    return withIdentityCookie(
        json({ id: result.meta.last_row_id }, 201),
        identity
    );
}
