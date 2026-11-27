const list = document.querySelector("#post-list");
const form = document.querySelector("#post-form");
const textarea = document.querySelector("#post-content");
const formMessage = document.querySelector("#form-message");
const prevButton = document.querySelector("#prev-page");
const nextButton = document.querySelector("#next-page");
let currentPage = 1;
let totalPages = 1;

async function loadIdentity() {
    try {
        const data = await Board.api("/api/identity");
        document.querySelector("#identity").textContent = `匿名 ${data.anonymousId}`;
    } catch {
        document.querySelector("#identity").textContent = "匿名身份暂不可用";
    }
}

async function loadPosts(page) {
    list.replaceChildren();
    const loading = document.createElement("p");
    loading.className = "muted";
    loading.textContent = "正在加载……";
    list.append(loading);

    try {
        const data = await Board.api(`/api/posts?page=${page}`);
        currentPage = data.page;
        totalPages = data.totalPages;
        document.querySelector("#post-total").textContent = `${data.total} 帖`;
        document.querySelector("#page-indicator").textContent = `第 ${currentPage} / ${totalPages} 页`;
        prevButton.disabled = currentPage <= 1;
        nextButton.disabled = currentPage >= totalPages;

        list.replaceChildren();
        if (data.posts.length === 0) {
            const empty = document.createElement("p");
            empty.className = "empty-state";
            empty.textContent = "这里还没有帖子。写下第一条吧。";
            list.append(empty);
            return;
        }
        for (const post of data.posts) list.append(Board.makePostCard(post));
    } catch (error) {
        list.replaceChildren();
        const message = document.createElement("p");
        message.className = "empty-state";
        message.textContent = error.message;
        list.append(message);
    }
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const content = textarea.value.trim();
    if (!content) return;

    const button = form.querySelector("button");
    button.disabled = true;
    Board.setMessage(formMessage, "正在发布……");

    try {
        await Board.api("/api/posts", {
            method: "POST",
            body: JSON.stringify({ content }),
        });
        textarea.value = "";
        Board.setMessage(formMessage, "发布成功。");
        await loadPosts(1);
    } catch (error) {
        Board.setMessage(formMessage, error.message);
    } finally {
        button.disabled = false;
    }
});

prevButton.addEventListener("click", () => loadPosts(currentPage - 1));
nextButton.addEventListener("click", () => loadPosts(currentPage + 1));

loadIdentity();
loadPosts(1);
