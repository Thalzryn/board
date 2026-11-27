const params = new URLSearchParams(location.search);
const postId = params.get("id");
const postDetail = document.querySelector("#post-detail");
const replyList = document.querySelector("#reply-list");
const replyForm = document.querySelector("#reply-form");
const replyContent = document.querySelector("#reply-content");
const replyMessage = document.querySelector("#reply-message");

function showError(container, message) {
    container.replaceChildren();
    const p = document.createElement("p");
    p.className = "empty-state";
    p.textContent = message;
    container.append(p);
}

async function loadPost() {
    if (!postId || !/^\d+$/.test(postId)) {
        showError(postDetail, "帖子不存在。");
        replyForm.hidden = true;
        return;
    }

    try {
        const data = await Board.api(`/api/posts/${postId}`);
        const post = data.post;
        postDetail.replaceChildren();

        const content = document.createElement("p");
        content.className = "post-content";
        content.textContent = post.content;

        postDetail.append(
            content,
            Board.makeMeta([
                `#${post.id}`,
                `匿名 ${post.anonymousId}`,
                Board.formatDate(post.createdAt),
            ])
        );
        document.title = `帖子 #${post.id} · Thalzryn Board`;
    } catch (error) {
        showError(postDetail, error.message);
        replyForm.hidden = true;
    }
}

async function loadReplies() {
    try {
        const data = await Board.api(`/api/posts/${postId}/replies`);
        replyList.replaceChildren();
        document.querySelector("#reply-total").textContent = `${data.replies.length} 条`;

        if (data.replies.length === 0) {
            const empty = document.createElement("p");
            empty.className = "empty-state";
            empty.textContent = "还没有回复。";
            replyList.append(empty);
            return;
        }

        for (const reply of data.replies) {
            const item = document.createElement("article");
            item.className = "reply-item";

            const content = document.createElement("p");
            content.className = "post-content";
            content.textContent = reply.content;

            item.append(content, Board.makeMeta([
                `匿名 ${reply.anonymousId}`,
                Board.formatDate(reply.createdAt),
            ]));
            replyList.append(item);
        }
    } catch (error) {
        showError(replyList, error.message);
    }
}

replyForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const content = replyContent.value.trim();
    if (!content) return;

    const button = replyForm.querySelector("button");
    button.disabled = true;
    Board.setMessage(replyMessage, "正在发送……");

    try {
        await Board.api(`/api/posts/${postId}/replies`, {
            method: "POST",
            body: JSON.stringify({ content }),
        });
        replyContent.value = "";
        Board.setMessage(replyMessage, "回复成功。");
        await loadReplies();
    } catch (error) {
        Board.setMessage(replyMessage, error.message);
    } finally {
        button.disabled = false;
    }
});

loadPost();
if (postId && /^\d+$/.test(postId)) loadReplies();
