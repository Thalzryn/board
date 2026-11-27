window.Board = (() => {
    async function api(path, options = {}) {
        const response = await fetch(path, {
            credentials: "same-origin",
            headers: {
                ...(options.body ? { "Content-Type": "application/json" } : {}),
                ...options.headers,
            },
            ...options,
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || `请求失败（${response.status}）`);
        return data;
    }

    function formatDate(value) {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return value;
        return new Intl.DateTimeFormat("zh-CN", {
            year: "numeric", month: "2-digit", day: "2-digit",
            hour: "2-digit", minute: "2-digit",
        }).format(date);
    }

    function makeMeta(items) {
        const meta = document.createElement("div");
        meta.className = "post-meta";
        for (const value of items) {
            const span = document.createElement("span");
            span.textContent = value;
            meta.append(span);
        }
        return meta;
    }

    function makePostCard(post) {
        const article = document.createElement("article");
        article.className = "post-card";

        const link = document.createElement("a");
        link.href = `/post.html?id=${encodeURIComponent(post.id)}`;
        link.setAttribute("aria-label", `打开帖子 ${post.id}`);

        const content = document.createElement("p");
        content.className = "post-content";
        content.textContent = post.content;

        link.append(content);
        article.append(link, makeMeta([
            `#${post.id}`,
            `匿名 ${post.anonymousId}`,
            formatDate(post.createdAt),
            `${post.replyCount} 条回复`,
        ]));
        return article;
    }

    function setMessage(element, message) {
        element.textContent = message || "";
    }

    return { api, formatDate, makeMeta, makePostCard, setMessage };
})();
