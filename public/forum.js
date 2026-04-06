// Data
let posts = [
  {
    id: 1,
    author: "Aisha M.",
    content: "Has anyone experienced irregular periods after starting a new contraceptive? Feeling a bit overwhelmed 💕",
    timestamp: "2 hours ago",
    likes: 24,
    likedByCurrentUser: false,
    replies: [
      { 
        id: 101, 
        author: "Fatima K.", 
        content: "Yes, it happened to me too. It settled after 2 months. You're not alone!", 
        timestamp: "1 hour ago" 
      }
    ]
  },
  {
    id: 2,
    author: "Zainab O.",
    content: "Just wanted to say thank you to this community. Reading your stories made me feel so much less alone.",
    timestamp: "Yesterday",
    likes: 18,
    likedByCurrentUser: true,
    replies: []
  }
];

function savePosts() {
  localStorage.setItem('modernForumPosts', JSON.stringify(posts));
}

function loadPosts() {
  const saved = localStorage.getItem('modernForumPosts');
  if (saved) posts = JSON.parse(saved);
}

function renderPosts() {
  const container = document.getElementById('forumPosts');
  container.innerHTML = '';

  posts.forEach(post => {
    const postEl = document.createElement('div');
    postEl.className = 'post';
    postEl.innerHTML = `
      <div class="post-header">
        <div class="post-author">${post.author}</div>
        <div class="post-timestamp">${post.timestamp}</div>
      </div>
      <div class="post-content">${post.content}</div>
      
      <div class="post-actions">
        <button class="action-btn like-btn ${post.likedByCurrentUser ? 'liked' : ''}" data-id="${post.id}">
          ❤️ <span class="like-count">${post.likes}</span>
        </button>
        <button class="action-btn reply-btn" data-id="${post.id}">💬 Reply</button>
      </div>

      <div class="replies" id="replies-${post.id}"></div>
    `;

    const repliesContainer = postEl.querySelector(`#replies-${post.id}`);

    post.replies.forEach(reply => {
      const isOwnReply = reply.author === "You (Rosebella)";
      
      const replyEl = document.createElement('div');
      replyEl.className = 'reply';
      replyEl.innerHTML = `
        <div class="reply-header">
          <strong>${reply.author}</strong>
          <span>${reply.timestamp}</span>
        </div>
        <div class="reply-content">${reply.content}</div>
        ${isOwnReply ? `<button class="delete-reply-btn" data-reply-id="${reply.id}" data-post-id="${post.id}">Delete</button>` : ''}
      `;
      repliesContainer.appendChild(replyEl);
    });

    container.appendChild(postEl);
  });

  // Like / Unlike
  document.querySelectorAll('.like-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const id = parseInt(this.dataset.id);
      const post = posts.find(p => p.id === id);
      if (!post) return;

      if (post.likedByCurrentUser) {
        post.likes--;
        post.likedByCurrentUser = false;
      } else {
        post.likes++;
        post.likedByCurrentUser = true;
      }

      renderPosts();
      savePosts();
    });
  });

  // Reply
  document.querySelectorAll('.reply-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const id = parseInt(this.dataset.id);
      const post = posts.find(p => p.id === id);
      if (!post) return;

      const repliesContainer = document.getElementById(`replies-${id}`);
      if (repliesContainer.querySelector('.temp-reply')) return;

      const replyForm = document.createElement('div');
      replyForm.className = 'reply temp-reply';
      replyForm.style.marginTop = '15px';
      replyForm.innerHTML = `
        <textarea placeholder="Write your supportive reply..." rows="2" style="width:100%; border-radius:12px; padding:12px; border:1px solid #f8bbd0;"></textarea>
        <button class="btn-post" style="margin-top:8px; padding:10px 24px; font-size:0.95rem;">Send Reply</button>
      `;

      const textarea = replyForm.querySelector('textarea');
      const sendBtn = replyForm.querySelector('button');

      sendBtn.addEventListener('click', () => {
        const content = textarea.value.trim();
        if (!content) return;

        post.replies.push({
          id: Date.now(),
          author: "You (Rosebella)",
          content: content,
          timestamp: "Just now"
        });

        renderPosts();
        savePosts();
      });

      repliesContainer.appendChild(replyForm);
      textarea.focus();
    });
  });

  // Delete Reply
  document.querySelectorAll('.delete-reply-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      if (!confirm("Are you sure you want to delete this reply?")) return;

      const replyId = parseInt(this.dataset.replyId);
      const postId = parseInt(this.dataset.postId);

      const post = posts.find(p => p.id === postId);
      if (post) {
        post.replies = post.replies.filter(reply => reply.id !== replyId);
        renderPosts();
        savePosts();
      }
    });
  });
}

// Add new post
function addNewPost() {
  const textarea = document.getElementById('postContent');
  const content = textarea.value.trim();

  if (!content) {
    alert("Please write something before posting 💕");
    return;
  }

  posts.unshift({
    id: Date.now(),
    author: "You (Rosebella)",
    content: content,
    timestamp: "Just now",
    likes: 0,
    likedByCurrentUser: false,
    replies: []
  });

  renderPosts();
  savePosts();
  textarea.value = '';
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  loadPosts();
  renderPosts();

  document.getElementById('postBtn').addEventListener('click', addNewPost);

  document.getElementById('postContent').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      addNewPost();
    }
  });
});
