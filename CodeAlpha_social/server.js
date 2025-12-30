const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory data store
let users = [
    { id: 1, name: "John Doe", email: "john@example.com", password: "password", bio: "Web Developer", followers: [] },
    { id: 2, name: "Jane Smith", email: "jane@example.com", password: "password", bio: "Designer", followers: [] },
    { id: 3, name: "Elon Musk", email: "elon@example.com", password: "password", bio: "Tech Entrepreneur", followers: [] },
    { id: 4, name: "Bill Gates", email: "bill@example.com", password: "password", bio: "Philanthropist", followers: [] }
];
let posts = [
    { id: 1, userId: 1, content: "Hello world! This is my first post.", likes: 0, comments: [], imageUrl: null, timestamp: new Date().toISOString() },
    { id: 2, userId: 2, content: "Designing a new UI today. #design", likes: 2, comments: [], imageUrl: null, timestamp: new Date().toISOString() }
];
let comments = [];

// --- Routes ---

// Register
app.post('/api/register', (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
        return res.status(400).json({ success: false, message: "All fields are required" });
    }
    const existingUser = users.find(u => u.email === email);
    if (existingUser) {
        return res.status(400).json({ success: false, message: "Email already in use" });
    }

    const newUser = {
        id: users.length + 1,
        name,
        email,
        password,
        bio: "New Member",
        avatarUrl: null,
        followers: []
    };
    users.push(newUser);
    res.json({ success: true, user: { id: newUser.id, name: newUser.name, email: newUser.email, bio: newUser.bio } });
});

// Login
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    const user = users.find(u => u.email === email && u.password === password);
    if (user) {
        res.json({ success: true, user: { id: user.id, name: user.name, email: user.email, bio: user.bio } });
    } else {
        res.status(401).json({ success: false, message: "Invalid credentials" });
    }
});

// Get all posts (with user info)
app.get('/api/posts', (req, res) => {
    const postsWithUser = posts.map(post => {
        const user = users.find(u => u.id === post.userId);
        return { ...post, userName: user ? user.name : "Unknown" };
    });
    res.json(postsWithUser); // Returns posts sorted by creation order (mock)
});

// Create Post
app.post('/api/posts', (req, res) => {
    const { userId, content, imageUrl } = req.body;
    if (!userId || !content) return res.status(400).json({ error: "Missing fields" });

    const newPost = {
        id: posts.length + 1,
        userId: userId,
        content: content,
        imageUrl: imageUrl || null,
        likes: 0,
        comments: [],
        timestamp: new Date().toISOString()
    };
    posts.unshift(newPost); // Add to beginning
    res.json({ success: true, post: newPost });
});

// Like Post
app.post('/api/posts/:id/like', (req, res) => {
    const postId = parseInt(req.params.id);
    const post = posts.find(p => p.id === postId);
    if (post) {
        post.likes += 1;
        res.json({ success: true, likes: post.likes });
    } else {
        res.status(404).json({ error: "Post not found" });
    }
});

// Comment on Post
app.post('/api/posts/:id/comment', (req, res) => {
    const postId = parseInt(req.params.id);
    const { userId, text } = req.body;
    const post = posts.find(p => p.id === postId);

    if (post) {
        const user = users.find(u => u.id === userId);
        const newComment = {
            id: comments.length + 1,
            postId,
            userId,
            userName: user ? user.name : "Unknown",
            text
        };
        comments.push(newComment);
        post.comments.push(newComment); // Add to post's comment list reference if needed, or just filter
        res.json({ success: true, comment: newComment });
    } else {
        res.status(404).json({ error: "Post not found" });
    }
});

// Update User Profile
app.put('/api/users/:id', (req, res) => {
    const userId = parseInt(req.params.id);
    const { name, bio, avatarUrl } = req.body;

    const user = users.find(u => u.id === userId);
    if (user) {
        if (name) user.name = name;
        if (bio) user.bio = bio;
        if (avatarUrl) user.avatarUrl = avatarUrl;

        res.json({ success: true, user: { id: user.id, name: user.name, email: user.email, bio: user.bio, avatarUrl: user.avatarUrl } });
    } else {
        res.status(404).json({ error: "User not found" });
    }
});

// Delete Post
app.delete('/api/posts/:id', (req, res) => {
    const postId = parseInt(req.params.id);
    const postIndex = posts.findIndex(p => p.id === postId);

    if (postIndex !== -1) {
        posts.splice(postIndex, 1);
        res.json({ success: true });
    } else {
        res.status(404).json({ error: "Post not found" });
    }
});

// Follow User
app.post('/api/users/:id/follow', (req, res) => {
    const targetUserId = parseInt(req.params.id);
    const { currentUserId } = req.body;

    const targetUser = users.find(u => u.id === targetUserId);
    const currentUser = users.find(u => u.id === currentUserId);

    if (targetUser && currentUser) {
        if (!targetUser.followers.includes(currentUserId)) {
            targetUser.followers.push(currentUserId);
            res.json({ success: true, following: true, count: targetUser.followers.length });
        } else {
            targetUser.followers = targetUser.followers.filter(id => id !== currentUserId);
            res.json({ success: true, following: false, count: targetUser.followers.length });
        }
    } else {
        res.status(404).json({ error: "User not found" });
    }
});

// User Profile
app.get('/api/users/:id', (req, res) => {
    const userId = parseInt(req.params.id);
    const user = users.find(u => u.id === userId);
    if (user) {
        const userPosts = posts.filter(p => p.userId === userId);
        res.json({ user, posts: userPosts });
    } else {
        res.status(404).json({ error: "User not found" });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
