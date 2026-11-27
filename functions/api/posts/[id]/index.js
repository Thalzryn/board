import { error, json, validId } from "../../../_lib/http.js";

export async function onRequestGet({ params, env }) {
    const id = params.id;
    if (!validId(id)) return error("帖子不存在。", 404);

    const post = await env.DB.prepare(`
        SELECT
            posts.id,
            posts.content,
            posts.created_at AS createdAt,
            anonymous_users.public_id AS anonymousId,
            (SELECT COUNT(*) FROM replies WHERE replies.post_id = posts.id) AS replyCount
        FROM posts
        JOIN anonymous_users ON anonymous_users.id = posts.user_id
        WHERE posts.id = ?
    `).bind(Number(id)).first();

    if (!post) return error("帖子不存在。", 404);
    return json({ post });
}
