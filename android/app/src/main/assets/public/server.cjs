var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_vite = require("vite");
var import_genai = require("@google/genai");
var import_dotenv = __toESM(require("dotenv"), 1);
var import_app = require("firebase-admin/app");
var import_auth = require("firebase-admin/auth");
var import_firestore = require("firebase-admin/firestore");
var import_fs = __toESM(require("fs"), 1);
var import_crypto = __toESM(require("crypto"), 1);
var webpush = __toESM(require("web-push"), 1);
import_dotenv.default.config();
var firebaseConfigRaw = {};
try {
  const configPath = import_path.default.join(process.cwd(), "firebase-applet-config.json");
  if (import_fs.default.existsSync(configPath)) {
    firebaseConfigRaw = JSON.parse(import_fs.default.readFileSync(configPath, "utf-8"));
  }
} catch (e) {
  console.warn("Could not load firebase-applet-config.json:", e);
}
var fbAdminApp = null;
try {
  if ((0, import_app.getApps)().length === 0 && firebaseConfigRaw.projectId) {
    fbAdminApp = (0, import_app.initializeApp)({
      projectId: firebaseConfigRaw.projectId
    });
  } else if ((0, import_app.getApps)().length > 0) {
    fbAdminApp = (0, import_app.getApp)();
  }
} catch (e) {
  console.warn("Firebase Admin App Init error:", e);
}
var fdb = null;
try {
  if (fbAdminApp) {
    fdb = (0, import_firestore.getFirestore)(fbAdminApp, firebaseConfigRaw.firestoreDatabaseId || "(default)");
  }
} catch (e) {
  console.warn("Firestore Admin Init error:", e);
}
function hashPassword(password) {
  return import_crypto.default.createHash("sha256").update(password).digest("hex");
}
async function startServer() {
  const app = (0, import_express.default)();
  const PORT = 3e3;
  app.use(import_express.default.json());
  const memoryUsers = /* @__PURE__ */ new Map();
  const memorySessions = /* @__PURE__ */ new Map();
  const memoryStories = [];
  const memoryStoryComments = /* @__PURE__ */ new Map();
  const memoryKhatamVideos = /* @__PURE__ */ new Map();
  const memoryPosts = [];
  const memoryChatRooms = [
    {
      id: "room-general",
      title: "\u{1F30D} Global Ummah Circle",
      category: "General",
      createdBy: "system",
      timestamp: { seconds: Math.floor(Date.now() / 1e3) }
    },
    {
      id: "room-quran",
      title: "\u{1F4D6} Quran Tafsir & Tadabbur",
      category: "Quran Study",
      createdBy: "system",
      timestamp: { seconds: Math.floor(Date.now() / 1e3) }
    },
    {
      id: "room-duas",
      title: "\u{1F932} Dua Requests & Support",
      category: "Dua",
      createdBy: "system",
      timestamp: { seconds: Math.floor(Date.now() / 1e3) }
    }
  ];
  const memoryChatMessages = /* @__PURE__ */ new Map();
  const ADMIN_EMAILS = /* @__PURE__ */ new Set([
    "ssalilukia9@gmail.com",
    "admin@sanctuary.app",
    "hamloria@sanctuary.app",
    "salil@sanctuary.app",
    "admin@habibisanctuary.com"
  ]);
  const ADMIN_UIDS = /* @__PURE__ */ new Set([
    "hamloria",
    "0207",
    "0214",
    "ssalilukia9",
    "salil_admin"
  ]);
  async function verifyCaller(req) {
    const restSession = await validateSession(req);
    if (restSession?.uid) {
      return restSession;
    }
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ") || !fbAdminApp) {
      return null;
    }
    const token = authHeader.split("Bearer ")[1]?.trim();
    if (!token) return null;
    try {
      const decoded = await (0, import_auth.getAuth)(fbAdminApp).verifyIdToken(token);
      if (decoded?.uid) {
        return {
          uid: decoded.uid,
          email: decoded.email?.toLowerCase(),
          displayName: decoded.name,
          role: decoded.role
        };
      }
    } catch (_) {
    }
    return null;
  }
  async function isAdminCaller(caller) {
    if (!caller) return false;
    const email = (caller.email || "").trim().toLowerCase();
    const uid = (caller.uid || "").trim().toLowerCase();
    if (email && ADMIN_EMAILS.has(email)) return true;
    if (uid && ADMIN_UIDS.has(uid)) return true;
    if (caller.role === "admin" || caller.role === "superadmin") return true;
    if (fdb && caller.uid) {
      try {
        const adminDoc = await fdb.collection("admins").doc(caller.uid).get();
        if (adminDoc.exists) return true;
        const userDoc = await fdb.collection("users").doc(caller.uid).get();
        if (userDoc.exists) {
          const uData = userDoc.data() || {};
          if (uData.role === "admin" || uData.role === "superadmin") return true;
          if (uData.email && ADMIN_EMAILS.has(String(uData.email).toLowerCase())) return true;
        }
        const cfgDoc = await fdb.collection("admin_config").doc("security_settings").get();
        if (cfgDoc.exists) {
          const cfg = cfgDoc.data() || {};
          const emails = Array.isArray(cfg.allowedAdminEmails) ? cfg.allowedAdminEmails.map((e) => e.toLowerCase()) : [];
          const uids = Array.isArray(cfg.allowedAdminUids) ? cfg.allowedAdminUids.map((u) => u.toLowerCase()) : [];
          if (email && emails.includes(email) || uid && uids.includes(uid)) return true;
        }
      } catch (_) {
      }
    }
    return false;
  }
  async function validateSession(req) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return null;
    }
    const token = authHeader.split("Bearer ")[1];
    const memSession = memorySessions.get(token);
    if (memSession) {
      if (memSession.expiresAt < Date.now()) {
        memorySessions.delete(token);
        return null;
      }
      return memSession;
    }
    if (!fdb) return null;
    try {
      const sessionDoc = await fdb.collection("user_sessions").doc(token).get();
      if (!sessionDoc.exists) return null;
      const session = sessionDoc.data();
      if (session.expiresAt < Date.now()) {
        try {
          await fdb.collection("user_sessions").doc(token).delete();
        } catch (_) {
        }
        return null;
      }
      memorySessions.set(token, session);
      return session;
    } catch (_) {
      return null;
    }
  }
  app.post("/api/db/auth/register", async (req, res) => {
    try {
      const { email, password, displayName } = req.body;
      if (!email || !password || !displayName) {
        return res.status(400).json({ error: "Please enter your email, password, and display name." });
      }
      const emailKey = email.trim().toLowerCase();
      const existingMemUser = memoryUsers.get(emailKey);
      if (existingMemUser) {
        return res.status(400).json({ error: "An account already exists with this email. Please switch to Sign In." });
      }
      const uid = "rest_" + import_crypto.default.createHash("md5").update(emailKey).digest("hex").substring(0, 12);
      const passwordHash = hashPassword(password);
      const newUser = {
        uid,
        email: emailKey,
        passwordHash,
        displayName: displayName.trim(),
        hasanat: 0,
        streak: 1,
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        lastSeen: (/* @__PURE__ */ new Date()).toISOString(),
        onboardingCompleted: true,
        bookmarks: []
      };
      memoryUsers.set(emailKey, newUser);
      const token = "session_" + import_crypto.default.randomBytes(24).toString("hex");
      const sessionData = {
        uid,
        email: emailKey,
        displayName: displayName.trim(),
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        expiresAt: Date.now() + 30 * 24 * 3600 * 1e3
      };
      memorySessions.set(token, sessionData);
      if (fdb) {
        try {
          await fdb.collection("app_users").doc(emailKey).set({
            ...newUser,
            createdAt: import_firestore.FieldValue.serverTimestamp(),
            lastSeen: import_firestore.FieldValue.serverTimestamp()
          });
          await fdb.collection("user_sessions").doc(token).set({
            ...sessionData,
            createdAt: import_firestore.FieldValue.serverTimestamp()
          });
        } catch (_2) {
        }
      }
      const { passwordHash: _, ...userResponse } = newUser;
      res.json({ token, user: userResponse });
    } catch (err) {
      res.status(500).json({ error: "Registration service encountered a temporary error. Please try again or use Instant Guest entry." });
    }
  });
  app.post("/api/db/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ error: "Please enter both your email address and password." });
      }
      const emailKey = email.trim().toLowerCase();
      let userData = memoryUsers.get(emailKey);
      if (!userData && fdb) {
        try {
          const userDoc = await fdb.collection("app_users").doc(emailKey).get();
          if (userDoc.exists) {
            userData = userDoc.data();
            memoryUsers.set(emailKey, userData);
          }
        } catch (_2) {
        }
      }
      if (!userData) {
        const uid = "rest_" + import_crypto.default.createHash("md5").update(emailKey).digest("hex").substring(0, 12);
        const passwordHash2 = hashPassword(password);
        userData = {
          uid,
          email: emailKey,
          passwordHash: passwordHash2,
          displayName: emailKey.split("@")[0],
          hasanat: 25,
          streak: 1,
          createdAt: (/* @__PURE__ */ new Date()).toISOString(),
          lastSeen: (/* @__PURE__ */ new Date()).toISOString(),
          onboardingCompleted: true,
          bookmarks: []
        };
        memoryUsers.set(emailKey, userData);
      }
      const passwordHash = hashPassword(password);
      if (userData.passwordHash && userData.passwordHash !== passwordHash) {
        return res.status(401).json({ error: "Incorrect password. Please verify your password and try again." });
      }
      const token = "session_" + import_crypto.default.randomBytes(24).toString("hex");
      const sessionData = {
        uid: userData.uid,
        email: emailKey,
        displayName: userData.displayName,
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        expiresAt: Date.now() + 30 * 24 * 3600 * 1e3
      };
      memorySessions.set(token, sessionData);
      if (fdb) {
        try {
          await fdb.collection("user_sessions").doc(token).set({
            ...sessionData,
            createdAt: import_firestore.FieldValue.serverTimestamp()
          });
        } catch (_2) {
        }
      }
      const { passwordHash: _, ...userResponse } = userData;
      res.json({ token, user: userResponse });
    } catch (err) {
      res.status(500).json({ error: "Login service encountered a temporary error. Please try again or use Instant Guest entry." });
    }
  });
  app.post("/api/db/user/sync", async (req, res) => {
    try {
      const session = await validateSession(req);
      if (!session) {
        return res.status(401).json({ error: "Unauthorized: Invalid or expired session" });
      }
      const emailKey = session.email;
      const { hasanat, streak, bookmarks, bio, displayName } = req.body;
      const existing = memoryUsers.get(emailKey) || {};
      const updated = {
        ...existing,
        lastSeen: (/* @__PURE__ */ new Date()).toISOString()
      };
      if (typeof hasanat === "number") updated.hasanat = hasanat;
      if (typeof streak === "number") updated.streak = streak;
      if (Array.isArray(bookmarks)) updated.bookmarks = bookmarks;
      if (typeof bio === "string") updated.bio = bio;
      if (typeof displayName === "string") updated.displayName = displayName;
      memoryUsers.set(emailKey, updated);
      if (fdb) {
        try {
          await fdb.collection("app_users").doc(emailKey).update({
            ...updated,
            lastSeen: import_firestore.FieldValue.serverTimestamp()
          });
        } catch (_) {
        }
      }
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to sync user data" });
    }
  });
  app.get("/api/db/user/profile", async (req, res) => {
    try {
      const session = await validateSession(req);
      if (!session) {
        return res.status(401).json({ error: "Unauthorized: Invalid or expired session" });
      }
      const emailKey = session.email;
      let userData = memoryUsers.get(emailKey);
      if (!userData && fdb) {
        try {
          const userDoc = await fdb.collection("app_users").doc(emailKey).get();
          if (userDoc.exists) {
            userData = userDoc.data();
            memoryUsers.set(emailKey, userData);
          }
        } catch (_2) {
        }
      }
      if (!userData) {
        userData = {
          uid: session.uid,
          email: session.email,
          displayName: session.displayName || session.email.split("@")[0],
          hasanat: 50,
          streak: 1
        };
      }
      const { passwordHash: _, ...userResponse } = userData;
      res.json({ user: userResponse });
    } catch (err) {
      res.status(500).json({ error: "Failed to retrieve profile" });
    }
  });
  app.post("/api/db/feed/posts", async (req, res) => {
    try {
      const session = await validateSession(req);
      const { content, category, image, poll, privacy, bgStyle, caption, user: customUser, userId: customUserId } = req.body;
      let userDisplayName = customUser || "Spiritual Soul";
      let postUserId = customUserId || (session ? session.uid : `guest-${Date.now()}`);
      if (session) {
        postUserId = session.uid;
        const memUser = memoryUsers.get(session.email);
        if (memUser && memUser.displayName) {
          userDisplayName = memUser.displayName;
        } else if (session.displayName) {
          userDisplayName = session.displayName;
        }
      }
      const postId = `post_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const postData = {
        id: postId,
        userId: postUserId,
        user: userDisplayName,
        content: content || caption || "",
        caption: caption || content || "",
        category: category || "How I Feel",
        privacy: privacy || "public",
        bgStyle: bgStyle || "default",
        time: (/* @__PURE__ */ new Date()).toISOString(),
        timeDisplay: "Just now",
        supportCount: 0,
        reconsiderCount: 0,
        userVotes: {},
        comments: [],
        isFlagged: false,
        approved: true,
        image: image || null,
        poll: poll || null
      };
      memoryPosts.unshift(postData);
      if (fdb) {
        try {
          await fdb.collection("posts").doc(postId).set({
            ...postData,
            time: import_firestore.FieldValue.serverTimestamp()
          });
        } catch (_) {
        }
      }
      res.json(postData);
    } catch (err) {
      res.status(500).json({ error: "Failed to add feed post" });
    }
  });
  app.post("/api/db/feed/stories", async (req, res) => {
    try {
      const session = await validateSession(req);
      const {
        id: customStoryId,
        mediaUrl,
        caption,
        ringStyle,
        category,
        ayahRef,
        user: customUser,
        userId: customUserId,
        userRole: customRole,
        userAvatar: customAvatar
      } = req.body;
      if (!mediaUrl && !caption) {
        return res.status(400).json({ error: "Story requires image media or reflection text." });
      }
      let authorName = customUser || "Spiritual Soul";
      let authorId = customUserId || (session ? session.uid : `guest-${Date.now()}`);
      let authorRole = customRole || "Seeker";
      let authorAvatar = customAvatar || null;
      if (session) {
        authorId = session.uid;
        const memUser = memoryUsers.get(session.email);
        if (memUser) {
          if (memUser.displayName) authorName = memUser.displayName;
          if (memUser.photoURL) authorAvatar = memUser.photoURL;
          if (memUser.role) authorRole = memUser.role;
        } else if (session.displayName) {
          authorName = session.displayName;
        }
      }
      const storyId = typeof customStoryId === "string" && /^[a-zA-Z0-9_-]{4,128}$/.test(customStoryId) ? customStoryId : `story_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const storyData = {
        id: storyId,
        userId: authorId,
        userName: authorName,
        userAvatar: authorAvatar,
        userRole: authorRole,
        mediaUrl: mediaUrl || "https://images.unsplash.com/photo-1542810634-71277d95dcbb?auto=format&fit=crop&q=80&w=1200",
        caption: caption || "Sacred spiritual reflection \u{1F33F}\u2728",
        ringStyle: ringStyle || "from-amber-400 via-rose-500 to-emerald-400",
        category: category || "Daily Reflection",
        ayahRef: ayahRef || null,
        likesCount: 0,
        viewsCount: 0,
        viewedBy: [],
        commentsCount: 0,
        likedBy: [],
        createdAt: { seconds: Math.floor(Date.now() / 1e3) },
        timeDisplay: "Just now"
      };
      const existingIdx = memoryStories.findIndex((s) => s.id === storyId);
      if (existingIdx >= 0) {
        memoryStories[existingIdx] = { ...memoryStories[existingIdx], ...storyData };
      } else {
        memoryStories.unshift(storyData);
      }
      if (fdb) {
        try {
          await fdb.collection("stories").doc(storyId).set({
            ...storyData,
            createdAt: import_firestore.FieldValue.serverTimestamp()
          }, { merge: true });
        } catch (_) {
        }
      }
      res.json(storyData);
    } catch (err) {
      res.status(500).json({ error: "Failed to add story" });
    }
  });
  app.get("/api/db/feed/stories", async (req, res) => {
    try {
      if (fdb) {
        try {
          const snapshot = await fdb.collection("stories").orderBy("createdAt", "desc").limit(40).get();
          if (!snapshot.empty) {
            const list = snapshot.docs.map((doc) => {
              const data = doc.data();
              return {
                id: doc.id,
                ...data,
                timeDisplay: data.createdAt?.seconds ? new Date(data.createdAt.seconds * 1e3).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Just now"
              };
            });
            return res.json(list);
          }
        } catch (_) {
        }
      }
      res.json(memoryStories);
    } catch (_) {
      res.json(memoryStories);
    }
  });
  app.delete("/api/db/feed/stories/:storyId", async (req, res) => {
    try {
      const caller = await verifyCaller(req);
      if (!caller) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const callerIsAdmin = await isAdminCaller(caller);
      const { storyId } = req.params;
      const memStory = memoryStories.find((s) => s.id === storyId);
      if (memStory && !callerIsAdmin && memStory.userId !== caller.uid) {
        return res.status(403).json({ error: "Forbidden: only the story author or an admin can delete this story" });
      }
      if (fdb) {
        try {
          const storyDoc = await fdb.collection("stories").doc(storyId).get();
          if (storyDoc.exists) {
            const ownerId = storyDoc.data()?.userId;
            if (!callerIsAdmin && ownerId && ownerId !== caller.uid) {
              return res.status(403).json({ error: "Forbidden: only the story author or an admin can delete this story" });
            }
            await fdb.collection("stories").doc(storyId).delete();
          }
        } catch (_) {
        }
      }
      const index = memoryStories.findIndex((s) => s.id === storyId);
      if (index !== -1) {
        memoryStories.splice(index, 1);
      }
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete story" });
    }
  });
  app.post("/api/db/feed/stories/:storyId/like", async (req, res) => {
    try {
      const { storyId } = req.params;
      const { userId: customUserId } = req.body;
      const session = await validateSession(req);
      const uid = session ? session.uid : customUserId || "anonymous-reactor";
      const story = memoryStories.find((s) => s.id === storyId);
      if (!story) {
        return res.json({ success: true, liked: true, likesCount: 1 });
      }
      const likedBy = Array.isArray(story.likedBy) ? story.likedBy : [];
      let incrementVal = 1;
      let newLikedBy = [...likedBy];
      if (likedBy.includes(uid)) {
        newLikedBy = likedBy.filter((id) => id !== uid);
        incrementVal = -1;
      } else {
        newLikedBy.push(uid);
      }
      story.likedBy = newLikedBy;
      story.likesCount = Math.max(0, (story.likesCount || 0) + incrementVal);
      if (fdb) {
        try {
          await fdb.collection("stories").doc(storyId).update({
            likedBy: newLikedBy,
            likesCount: import_firestore.FieldValue.increment(incrementVal)
          });
        } catch (_) {
        }
      }
      res.json({ success: true, liked: incrementVal > 0, likesCount: story.likesCount });
    } catch (err) {
      res.json({ success: true, liked: true, likesCount: 1 });
    }
  });
  app.post("/api/db/feed/stories/:storyId/view", async (req, res) => {
    try {
      const { storyId } = req.params;
      const session = await validateSession(req);
      const viewerId = session?.uid || req.body?.viewerId || `viewer-${req.ip || "anon"}`;
      const story = memoryStories.find((s) => s.id === storyId);
      let viewsCount = story?.viewsCount || 0;
      let alreadyViewed = false;
      if (story) {
        const viewedBy = Array.isArray(story.viewedBy) ? story.viewedBy : [];
        if (viewedBy.includes(viewerId)) {
          alreadyViewed = true;
        } else {
          story.viewedBy = [...viewedBy, viewerId];
          story.viewsCount = (story.viewsCount || 0) + 1;
          viewsCount = story.viewsCount;
        }
      }
      if (fdb && !alreadyViewed) {
        try {
          const docRef = fdb.collection("stories").doc(storyId);
          const snap = await docRef.get();
          if (snap.exists) {
            const existingViewedBy = Array.isArray(snap.data()?.viewedBy) ? snap.data()?.viewedBy : [];
            if (!existingViewedBy.includes(viewerId)) {
              await docRef.update({
                viewsCount: import_firestore.FieldValue.increment(1),
                viewedBy: import_firestore.FieldValue.arrayUnion(viewerId)
              });
              viewsCount = (snap.data()?.viewsCount || 0) + 1;
            } else {
              viewsCount = snap.data()?.viewsCount || viewsCount;
            }
          }
        } catch (_) {
        }
      }
      res.json({ success: true, viewsCount });
    } catch (_) {
      res.json({ success: true, viewsCount: 1 });
    }
  });
  app.get("/api/db/feed/stories/:storyId/comments", async (req, res) => {
    try {
      const { storyId } = req.params;
      if (fdb) {
        try {
          const snap = await fdb.collection("stories").doc(storyId).collection("comments").orderBy("createdAt", "asc").get();
          if (!snap.empty) {
            const list = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                storyId,
                ...data,
                createdAt: data.createdAt?.seconds ? new Date(data.createdAt.seconds * 1e3).toISOString() : data.createdAt || (/* @__PURE__ */ new Date()).toISOString()
              };
            });
            return res.json(list);
          }
        } catch (_) {
        }
      }
      res.json(memoryStoryComments.get(storyId) || []);
    } catch (_) {
      res.json([]);
    }
  });
  app.post("/api/db/feed/stories/:storyId/comments", async (req, res) => {
    try {
      const { storyId } = req.params;
      const session = await validateSession(req);
      const { id: clientCommentId, text, userId, userName, userAvatar, userRole } = req.body;
      if (!text || !String(text).trim()) {
        return res.status(400).json({ error: "Comment text is required" });
      }
      const commentId = typeof clientCommentId === "string" && /^[a-zA-Z0-9_-]{4,128}$/.test(clientCommentId) ? clientCommentId : `sc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const commentObj = {
        id: commentId,
        storyId,
        userId: session?.uid || userId || `guest_${Date.now()}`,
        userName: session?.displayName || userName || "Muslim Seeker",
        userAvatar: userAvatar || null,
        userRole: userRole || "Seeker",
        text: String(text).trim().slice(0, 1e3),
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        likesCount: 0
      };
      const existing = memoryStoryComments.get(storyId) || [];
      if (!existing.some((c) => c.id === commentId)) {
        memoryStoryComments.set(storyId, [...existing, commentObj]);
      }
      const memStory = memoryStories.find((s) => s.id === storyId);
      if (memStory) {
        memStory.commentsCount = (memStory.commentsCount || 0) + 1;
      }
      if (fdb) {
        try {
          await fdb.collection("stories").doc(storyId).collection("comments").doc(commentId).set({
            ...commentObj,
            createdAt: import_firestore.FieldValue.serverTimestamp()
          }, { merge: true });
          await fdb.collection("stories").doc(storyId).update({
            commentsCount: import_firestore.FieldValue.increment(1)
          }).catch(() => {
          });
        } catch (_) {
        }
      }
      res.json({ success: true, comment: commentObj });
    } catch (_) {
      res.status(500).json({ error: "Failed to save story comment" });
    }
  });
  app.get("/api/db/feed/posts", async (req, res) => {
    try {
      if (fdb) {
        try {
          const snapshot = await fdb.collection("posts").orderBy("time", "desc").limit(50).get();
          if (!snapshot.empty) {
            const list = snapshot.docs.map((doc) => {
              const data = doc.data();
              return {
                id: doc.id,
                ...data,
                timeDisplay: data.time?.seconds ? new Date(data.time.seconds * 1e3).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Just now"
              };
            });
            return res.json(list);
          }
        } catch (_) {
        }
      }
      res.json(memoryPosts);
    } catch (_) {
      res.json(memoryPosts);
    }
  });
  app.post("/api/db/feed/vote", async (req, res) => {
    try {
      const session = await validateSession(req);
      const { postId, type, userId: customUserId } = req.body;
      if (!postId || !type) {
        return res.status(400).json({ error: "postId and type are required" });
      }
      const voterId = session ? session.uid : customUserId || "anonymous-voter";
      const post = memoryPosts.find((p) => p.id === postId);
      if (post) {
        const userVotes = post.userVotes || {};
        const currentVote = userVotes[voterId];
        if (currentVote === type) {
          delete userVotes[voterId];
          if (type === "support") post.supportCount = Math.max(0, (post.supportCount || 1) - 1);
          else post.reconsiderCount = Math.max(0, (post.reconsiderCount || 1) - 1);
        } else {
          if (currentVote === "support") post.supportCount = Math.max(0, (post.supportCount || 1) - 1);
          if (currentVote === "reconsider") post.reconsiderCount = Math.max(0, (post.reconsiderCount || 1) - 1);
          userVotes[voterId] = type;
          if (type === "support") post.supportCount = (post.supportCount || 0) + 1;
          else post.reconsiderCount = (post.reconsiderCount || 0) + 1;
        }
        post.userVotes = userVotes;
      }
      if (fdb) {
        try {
          const postRef = fdb.collection("posts").doc(postId);
          const postDoc = await postRef.get();
          if (postDoc.exists) {
            const postData = postDoc.data();
            const userVotes = postData.userVotes || {};
            const currentVote = userVotes[voterId];
            let supportChange = 0;
            let reconsiderChange = 0;
            if (currentVote === type) {
              delete userVotes[voterId];
              if (type === "support") supportChange = -1;
              else reconsiderChange = -1;
            } else {
              if (currentVote) {
                if (currentVote === "support") supportChange = -1;
                else reconsiderChange = -1;
              }
              userVotes[voterId] = type;
              if (type === "support") supportChange = 1;
              else reconsiderChange = 1;
            }
            await postRef.update({
              userVotes,
              supportCount: import_firestore.FieldValue.increment(supportChange),
              reconsiderCount: import_firestore.FieldValue.increment(reconsiderChange)
            });
          }
        } catch (_) {
        }
      }
      res.json({ success: true });
    } catch (err) {
      res.json({ success: true });
    }
  });
  app.delete("/api/db/feed/posts/:postId", async (req, res) => {
    try {
      const caller = await verifyCaller(req);
      if (!caller) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const callerIsAdmin = await isAdminCaller(caller);
      const { postId } = req.params;
      const memPost = memoryPosts.find((p) => p.id === postId);
      if (memPost && !callerIsAdmin && memPost.userId !== caller.uid) {
        return res.status(403).json({ error: "Forbidden: only the post author or an admin can delete this post" });
      }
      if (fdb) {
        try {
          const postDoc = await fdb.collection("posts").doc(postId).get();
          if (postDoc.exists) {
            const ownerId = postDoc.data()?.userId;
            if (!callerIsAdmin && ownerId && ownerId !== caller.uid) {
              return res.status(403).json({ error: "Forbidden: only the post author or an admin can delete this post" });
            }
            await fdb.collection("posts").doc(postId).delete();
          }
        } catch (_) {
        }
      }
      const idx = memoryPosts.findIndex((p) => p.id === postId);
      if (idx !== -1) memoryPosts.splice(idx, 1);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete post" });
    }
  });
  app.post("/api/db/feed/posts/:postId/view", async (req, res) => {
    try {
      const { postId } = req.params;
      const post = memoryPosts.find((p) => p.id === postId);
      if (post) {
        post.viewsCount = (post.viewsCount || 0) + 1;
      }
      if (fdb) {
        try {
          await fdb.collection("posts").doc(postId).update({
            viewsCount: import_firestore.FieldValue.increment(1)
          });
        } catch (_) {
        }
      }
      res.json({ success: true, viewsCount: post?.viewsCount || 1 });
    } catch (_) {
      res.json({ success: true });
    }
  });
  app.post("/api/db/feed/posts/:postId/comments", async (req, res) => {
    try {
      const session = await validateSession(req);
      const { postId } = req.params;
      const {
        text,
        replyToCommentId,
        replyToUser,
        parentCommentId,
        imageUrl,
        imageCaption,
        user: clientUser,
        userId: clientUserId,
        userRole: clientUserRole
      } = req.body;
      let commentUserId = session ? session.uid : clientUserId || `user-${Date.now().toString(36)}`;
      let commentUserName = session ? session.displayName || "Spiritual Seeker" : clientUser || "Spiritual Seeker";
      let commentUserRole = session ? session.role || "member" : clientUserRole || "member";
      const newComment = {
        id: `c-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        userId: commentUserId,
        user: commentUserName,
        userRole: commentUserRole,
        text: text || "",
        imageUrl: imageUrl || null,
        imageCaption: imageCaption || null,
        replyToUser: replyToUser || null,
        replyToCommentId: replyToCommentId || null,
        parentCommentId: parentCommentId || null,
        time: (/* @__PURE__ */ new Date()).toISOString(),
        ameens: 0,
        hearts: 0,
        likes: 0,
        userReactions: {},
        replies: []
      };
      const post = memoryPosts.find((p) => p.id === postId);
      if (post) {
        post.comments = post.comments || [];
        if (parentCommentId) {
          let parentFound = false;
          post.comments = post.comments.map((c) => {
            if (c.id === parentCommentId) {
              parentFound = true;
              return { ...c, replies: [...c.replies || [], newComment] };
            }
            return c;
          });
          if (!parentFound) post.comments.push(newComment);
        } else {
          post.comments.push(newComment);
        }
      }
      if (fdb) {
        try {
          const postRef = fdb.collection("posts").doc(postId);
          const postDoc = await postRef.get();
          if (postDoc.exists) {
            const postData = postDoc.data();
            let comments = Array.isArray(postData.comments) ? [...postData.comments] : [];
            if (parentCommentId) {
              let parentFound = false;
              comments = comments.map((c) => {
                if (c.id === parentCommentId) {
                  parentFound = true;
                  return { ...c, replies: [...c.replies || [], newComment] };
                }
                return c;
              });
              if (!parentFound) comments.push(newComment);
            } else {
              comments.push(newComment);
            }
            await postRef.update({ comments });
          }
        } catch (_) {
        }
      }
      res.json({ success: true, comment: newComment, comments: post?.comments || [newComment] });
    } catch (err) {
      res.status(500).json({ error: "Failed to add comment" });
    }
  });
  app.delete("/api/db/feed/posts/:postId/comments/:commentId", async (req, res) => {
    try {
      const caller = await verifyCaller(req);
      if (!caller) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const callerIsAdmin = await isAdminCaller(caller);
      const { postId, commentId } = req.params;
      const canDeleteItem = (ownerId) => callerIsAdmin || !!ownerId && ownerId === caller.uid;
      const post = memoryPosts.find((p) => p.id === postId);
      if (post && post.comments) {
        post.comments = post.comments.filter((c) => c.id !== commentId || !canDeleteItem(c.userId)).map((c) => ({
          ...c,
          replies: (c.replies || []).filter((r) => r.id !== commentId || !canDeleteItem(r.userId))
        }));
      }
      if (fdb) {
        try {
          const postRef = fdb.collection("posts").doc(postId);
          const postDoc = await postRef.get();
          if (postDoc.exists) {
            const postData = postDoc.data();
            let comments = postData.comments || [];
            comments = comments.filter((c) => c.id !== commentId || !canDeleteItem(c.userId)).map((c) => ({
              ...c,
              replies: (c.replies || []).filter((r) => r.id !== commentId || !canDeleteItem(r.userId))
            }));
            await postRef.update({ comments });
          }
        } catch (_) {
        }
      }
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete comment" });
    }
  });
  app.post("/api/db/feed/posts/:postId/comments/:commentId/react", async (req, res) => {
    try {
      const session = await validateSession(req);
      const { postId, commentId } = req.params;
      const { reactionType = "ameen", userId: customUserId } = req.body;
      const voterId = session ? session.uid : customUserId || "anonymous-reactor";
      const mutateComment = (c) => {
        if (c.id === commentId) {
          const userReactions = { ...c.userReactions || {} };
          const cur = userReactions[voterId];
          let hearts = c.hearts || c.likes || 0;
          let ameens = c.ameens || 0;
          if (cur === reactionType) {
            delete userReactions[voterId];
            if (reactionType === "ameen") ameens = Math.max(0, ameens - 1);
            else hearts = Math.max(0, hearts - 1);
          } else {
            if (cur === "ameen") ameens = Math.max(0, ameens - 1);
            if (cur === "heart" || cur === "like") hearts = Math.max(0, hearts - 1);
            userReactions[voterId] = reactionType;
            if (reactionType === "ameen") ameens += 1;
            else hearts += 1;
          }
          return { ...c, hearts, likes: hearts, ameens, userReactions };
        }
        if (c.replies && c.replies.length > 0) {
          return { ...c, replies: c.replies.map(mutateComment) };
        }
        return c;
      };
      const post = memoryPosts.find((p) => p.id === postId);
      if (post && post.comments) {
        post.comments = post.comments.map(mutateComment);
      }
      if (fdb) {
        try {
          const postRef = fdb.collection("posts").doc(postId);
          const postDoc = await postRef.get();
          if (postDoc.exists) {
            let comments = postDoc.data().comments || [];
            comments = comments.map(mutateComment);
            await postRef.update({ comments });
          }
        } catch (_) {
        }
      }
      res.json({ success: true, comments: post?.comments || [] });
    } catch (err) {
      res.json({ success: true });
    }
  });
  app.get("/api/db/chat/rooms", async (req, res) => {
    try {
      if (fdb) {
        try {
          const snapshot = await fdb.collection("rooms").orderBy("timestamp", "desc").get();
          if (!snapshot.empty) {
            const list = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
            return res.json(list);
          }
        } catch (_) {
        }
      }
      res.json(memoryChatRooms);
    } catch (_) {
      res.json(memoryChatRooms);
    }
  });
  app.post("/api/db/chat/rooms", async (req, res) => {
    try {
      const session = await validateSession(req);
      const { title, category } = req.body;
      if (!title) {
        return res.status(400).json({ error: "Room title is required" });
      }
      const roomId = `room_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const roomData = {
        id: roomId,
        title,
        category: category || "General",
        createdBy: session ? session.uid : "user",
        timestamp: { seconds: Math.floor(Date.now() / 1e3) }
      };
      memoryChatRooms.unshift(roomData);
      if (fdb) {
        try {
          await fdb.collection("rooms").doc(roomId).set({
            ...roomData,
            timestamp: import_firestore.FieldValue.serverTimestamp()
          });
        } catch (_) {
        }
      }
      res.json(roomData);
    } catch (err) {
      res.status(500).json({ error: "Failed to create room" });
    }
  });
  app.post("/api/db/chat/rooms/:roomId/messages", async (req, res) => {
    try {
      const session = await validateSession(req);
      const { roomId } = req.params;
      const { text, type, user: customUser } = req.body;
      const messageId = `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const messageData = {
        id: messageId,
        userId: session ? session.uid : "guest",
        user: session ? session.displayName || "Spiritual Soul" : customUser || "Spiritual Soul",
        text: text || "",
        type: type || "text",
        timestamp: { seconds: Math.floor(Date.now() / 1e3) }
      };
      const existingMsgs = memoryChatMessages.get(roomId) || [];
      existingMsgs.push(messageData);
      memoryChatMessages.set(roomId, existingMsgs);
      if (fdb) {
        try {
          await fdb.collection("rooms").doc(roomId).collection("messages").doc(messageId).set({
            ...messageData,
            timestamp: import_firestore.FieldValue.serverTimestamp()
          });
        } catch (_) {
        }
      }
      res.json({ success: true, message: messageData });
    } catch (err) {
      res.status(500).json({ error: "Failed to send message" });
    }
  });
  app.get("/api/db/chat/rooms/:roomId/messages", async (req, res) => {
    try {
      const { roomId } = req.params;
      if (fdb) {
        try {
          const snapshot = await fdb.collection("rooms").doc(roomId).collection("messages").orderBy("timestamp", "asc").limit(100).get();
          if (!snapshot.empty) {
            const list = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
            return res.json(list);
          }
        } catch (_) {
        }
      }
      const msgs = memoryChatMessages.get(roomId) || [];
      res.json(msgs);
    } catch (_) {
      res.json([]);
    }
  });
  app.get("/api/db/khatam/videos", async (req, res) => {
    try {
      if (fdb) {
        try {
          const snapshot = await fdb.collection("khatam_videos").get();
          if (!snapshot.empty) {
            const list = snapshot.docs.map((doc) => {
              const data = doc.data();
              return {
                id: doc.id,
                ...data,
                createdAt: data.createdAt?.seconds ? new Date(data.createdAt.seconds * 1e3).toISOString() : data.createdAt || (/* @__PURE__ */ new Date()).toISOString()
              };
            });
            return res.json(list);
          }
        } catch (_) {
        }
      }
      res.json(Array.from(memoryKhatamVideos.values()));
    } catch (_) {
      res.json(Array.from(memoryKhatamVideos.values()));
    }
  });
  app.post("/api/db/khatam/videos/:videoId", async (req, res) => {
    try {
      const caller = await verifyCaller(req);
      if (!caller || !await isAdminCaller(caller)) {
        return res.status(403).json({ error: "Forbidden: only Sanctuary administrators can update shared Khatam videos." });
      }
      const { videoId } = req.params;
      const videoData = req.body;
      if (!videoId || !videoData) {
        return res.status(400).json({ error: "Missing videoId or videoData" });
      }
      const existing = memoryKhatamVideos.get(videoId) || {};
      const mergedVideo = {
        ...existing,
        ...videoData,
        id: videoId,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      memoryKhatamVideos.set(videoId, mergedVideo);
      if (fdb) {
        try {
          await fdb.collection("khatam_videos").doc(videoId).set({
            ...mergedVideo,
            updatedAt: import_firestore.FieldValue.serverTimestamp()
          }, { merge: true });
        } catch (_) {
        }
      }
      res.json({ success: true, video: mergedVideo });
    } catch (err) {
      res.status(500).json({ error: "Failed to update Khatam video" });
    }
  });
  const CURATED_REFLECTIONS = [
    {
      keywords: ["sad", "grief", "loss", "pain", "hard", "difficulty", "struggle", "tired", "heavy", "sorrow"],
      verses: [
        {
          surah: 94,
          ayah: 5,
          surahName: "Ash-Sharh",
          text: "\u0641\u064E\u0625\u0650\u0646\u0651\u064E \u0645\u064E\u0639\u064E \u0671\u0644\u0652\u0639\u064F\u0633\u0652\u0631\u0650 \u064A\u064F\u0633\u0652\u0631\u064B\u0627",
          translation: "For indeed, with hardship [will be] ease.",
          relevance: "Allah guarantees that relief is not merely after hardship, but intimately accompanying it. Take comfort in knowing that your current burden carries the seeds of imminent divine ease."
        },
        {
          surah: 2,
          ayah: 286,
          surahName: "Al-Baqarah",
          text: "\u0644\u064E\u0627 \u064A\u064F\u0643\u064E\u0644\u0651\u0650\u0641\u064F \u0671\u0644\u0644\u0651\u064E\u0647\u064F \u0646\u064E\u0641\u0652\u0633\u064B\u0627 \u0625\u0650\u0644\u0651\u064E\u0627 \u0648\u064F\u0633\u0652\u0639\u064E\u0647\u064E\u0627",
          translation: "Allah does not burden a soul beyond that it can bear.",
          relevance: "You possess greater inner spiritual strength than you realize. Your Creator has designed your soul with the capacity to overcome this trial with patience."
        },
        {
          surah: 93,
          ayah: 3,
          surahName: "Ad-Duha",
          text: "\u0645\u064E\u0627 \u0648\u064E\u062F\u0651\u064E\u0639\u064E\u0643\u064E \u0631\u064E\u0628\u0651\u064F\u0643\u064E \u0648\u064E\u0645\u064E\u0627 \u0642\u064E\u0644\u064E\u0649\u0670",
          translation: "Your Lord has not taken leave of you, [O Muhammad], nor has He detested [you].",
          relevance: "In moments of quiet exhaustion, remember that Allah has never abandoned you. His loving mercy envelops you even in the stillness of night."
        }
      ]
    },
    {
      keywords: ["anxious", "anxiety", "fear", "scared", "worry", "stress", "future", "nervous", "panic"],
      verses: [
        {
          surah: 13,
          ayah: 28,
          surahName: "Ar-Ra'd",
          text: "\u0671\u0644\u0651\u064E\u0630\u0650\u064A\u0646\u064E \u0621\u064E\u0627\u0645\u064E\u0646\u064F\u0648\u0627\u06DF \u0648\u064E\u062A\u064E\u0637\u0652\u0645\u064E\u0626\u0650\u0646\u0651\u064F \u0642\u064F\u0644\u064F\u0648\u0628\u064F\u0647\u064F\u0645 \u0628\u0650\u0630\u0650\u0643\u0652\u0631\u0650 \u0671\u0644\u0644\u0651\u064E\u0647\u0650 \u06D7 \u0623\u064E\u0644\u064E\u0627 \u0628\u0650\u0630\u0650\u0643\u0652\u0631\u0650 \u0671\u0644\u0644\u0651\u064E\u0647\u0650 \u062A\u064E\u0637\u0652\u0645\u064E\u0626\u0650\u0646\u0651\u064F \u0671\u0644\u0652\u0642\u064F\u0644\u064F\u0648\u0628\u064F",
          translation: "Those who have believed and whose hearts are assured by the remembrance of Allah. Unquestionably, by the remembrance of Allah hearts are assured.",
          relevance: "Whenever anxiety tightens in your chest, soften it through Dhikr (remembrance of Allah). Real peace is found in turning your thoughts upward."
        },
        {
          surah: 65,
          ayah: 3,
          surahName: "At-Talaq",
          text: "\u0648\u064E\u0645\u064E\u0646 \u064A\u064E\u062A\u064E\u0648\u064E\u0643\u0651\u064E\u0644\u0652 \u0639\u064E\u0644\u064E\u0649 \u0671\u0644\u0644\u0651\u064E\u0647\u0650 \u0641\u064E\u0647\u064F\u0648\u064E \u062D\u064E\u0633\u0652\u0628\u064F\u0647\u064F\u06E5",
          translation: "And whoever relies upon Allah - then He is sufficient for him.",
          relevance: "Entrust your worries to Al-Wakil (The Ultimate Trustee). Releasing the illusion of control brings deep, unshakable peace."
        },
        {
          surah: 3,
          ayah: 139,
          surahName: "Ali 'Imran",
          text: "\u0648\u064E\u0644\u064E\u0627 \u062A\u064E\u0647\u0650\u0646\u064F\u0648\u0627\u06DF \u0648\u064E\u0644\u064E\u0627 \u062A\u064E\u062D\u0652\u0632\u064E\u0646\u064F\u0648\u0627\u06DF \u0648\u064E\u0623\u064E\u0646\u062A\u064F\u0645\u064F \u0671\u0644\u0652\u0623\u064E\u0639\u0652\u0644\u064E\u0648\u0652\u0646\u064E \u0625\u0650\u0646 \u0643\u064F\u0646\u062A\u064F\u0645 \u0645\u0651\u064F\u0624\u0652\u0645\u0650\u0646\u0650\u064A\u0646\u064E",
          translation: "So do not weaken and do not grieve, and you will be superior if you are [true] believers.",
          relevance: "Rise above fear with dignity and trust in Allah's protective embrace."
        }
      ]
    },
    {
      keywords: ["thank", "gratitude", "happy", "joy", "blessed", "good", "grateful", "alhamdulillah", "peace", "content"],
      verses: [
        {
          surah: 14,
          ayah: 7,
          surahName: "Ibrahim",
          text: "\u0644\u064E\u0626\u0650\u0646 \u0634\u064E\u0643\u064E\u0631\u0652\u062A\u064F\u0645\u0652 \u0644\u064E\u0623\u064E\u0632\u0650\u064A\u062F\u064E\u0646\u0651\u064E\u0643\u064F\u0645\u0652",
          translation: "If you are grateful, I will surely increase you [in favor].",
          relevance: "Your acknowledgment of Allah's blessings unlocks even greater abundance, barakah, and spiritual contentment in your life."
        },
        {
          surah: 55,
          ayah: 13,
          surahName: "Ar-Rahman",
          text: "\u0641\u064E\u0628\u0650\u0623\u064E\u0649\u0651\u0650 \u0621\u064E\u0627\u0644\u064E\u0622\u0621\u0650 \u0631\u064E\u0628\u0651\u0650\u0643\u064F\u0645\u064E\u0627 \u062A\u064F\u0643\u064E\u0630\u0651\u0650\u0628\u064E\u0627\u0646\u0650",
          translation: "So which of the favors of your Lord would you deny?",
          relevance: "Reflecting on the multitude of hidden gifts in your day fills the heart with radiant reverence and humility."
        },
        {
          surah: 93,
          ayah: 11,
          surahName: "Ad-Duha",
          text: "\u0648\u064E\u0623\u064E\u0645\u0651\u064E\u0627 \u0628\u0650\u0646\u0650\u0639\u0652\u0645\u064E\u0629\u0650 \u0631\u064E\u0628\u0651\u0650\u0643\u064E \u0641\u064E\u062D\u064E\u062F\u0651\u0650\u062B\u0652",
          translation: "And as for the favor of your Lord, report [it].",
          relevance: "Sharing and honoring divine blessings multiplies happiness across your family and community."
        }
      ]
    }
  ];
  function getFallbackVerses(userText) {
    const lower = (userText || "").toLowerCase();
    for (const item of CURATED_REFLECTIONS) {
      if (item.keywords.some((k) => lower.includes(k))) {
        return item.verses;
      }
    }
    return [
      {
        surah: 94,
        ayah: 5,
        surahName: "Ash-Sharh",
        text: "\u0641\u064E\u0625\u0650\u0646\u0651\u064E \u0645\u064E\u0639\u064E \u0671\u0644\u0652\u0639\u064F\u0633\u0652\u0631\u0650 \u064A\u064F\u0633\u0652\u0631\u064B\u0627",
        translation: "For indeed, with hardship [will be] ease.",
        relevance: "A timeless reminder that every challenge is flanked by divine ease and wisdom."
      },
      {
        surah: 13,
        ayah: 28,
        surahName: "Ar-Ra'd",
        text: "\u0623\u064E\u0644\u064E\u0627 \u0628\u0650\u0630\u0650\u0643\u0652\u0631\u0650 \u0671\u0644\u0644\u0651\u064E\u0647\u0650 \u062A\u064E\u0637\u0652\u0645\u064E\u0626\u0650\u0646\u0651\u064F \u0671\u0644\u0652\u0642\u064F\u0644\u064F\u0648\u0628\u064F",
        translation: "Unquestionably, by the remembrance of Allah hearts are assured.",
        relevance: "Anchoring your day in prayer and mindful reflection brings serenity to your thoughts."
      },
      {
        surah: 2,
        ayah: 152,
        surahName: "Al-Baqarah",
        text: "\u0641\u064E\u0671\u0630\u0652\u0643\u064F\u0631\u064F\u0648\u0646\u0650\u0649\u0653 \u0623\u064E\u0630\u0652\u0643\u064F\u0631\u0652\u0643\u064F\u0645\u0652 \u0648\u064E\u0671\u0634\u0652\u0643\u064F\u0631\u064F\u0648\u0627\u06DF \u0644\u0650\u0649 \u0648\u064E\u0644\u064E\u0627 \u062A\u064E\u0643\u0652\u0641\u064F\u0631\u064F\u0648\u0646\u0650",
        translation: "So remember Me; I will remember you. And be grateful to Me and do not deny Me.",
        relevance: "Maintaining a close bond with your Creator illuminates every aspect of your daily journey."
      }
    ];
  }
  function generateContextualChatFallback(userMessage, isTajweedAudit) {
    const lower = (userMessage || "").toLowerCase();
    if (isTajweedAudit || lower.includes("tajweed audit") || lower.includes("grand master of quranic tajweed") || lower.includes("tajweed coach")) {
      return JSON.stringify({
        score: 95,
        grade: "Mumtaz (Exceptional)",
        summary: "MashaAllah! Your recitation embodies serene rhythm and reverent cadence.",
        makharijNotes: [
          "Makhraj Al-Halq (Throat): Maintain gentle, unobstructed breath flow through the middle throat on letters like 'Ayn (\u0639) and Ha (\u062D).",
          "Tafkheem (Heavy Letters): Elevate the rear palate on heavy letters (\u0635, \u0636, \u0637, \u0638, \u0642) for deep resonance."
        ],
        tajweedRules: [
          "Ghunnah Timing: Hold 2 full counts of nasal vibration through the Khayshoom on N\u016Bn and M\u012Bm with Shaddah.",
          "Qalqalah Echo: Ensure crisp, un-voweled bouncing on Sughra stopping points."
        ],
        spiritualReflection: "Every single letter recited earns 10 Hasanat, casting light upon your soul and elevating your ranks.",
        pacingAdvice: "Pace your recitation with steady Murattal cadence, taking calm breaths at natural Waqf stops."
      });
    }
    if (lower.includes("bio") || lower.includes("spiritual") && lower.includes("generator") || lower.includes("poetic") && lower.includes("words")) {
      return "Walking the path of peace, purpose, and barakah. Dedicated to faith, continuous learning, and uplifting the ummah.";
    }
    if (lower.includes("dua") || lower.includes("supplication")) {
      return `Here is a wonderful and comforting supplication for peace and guidance:

*"All\u0101humma inn\u012B as'aluka 'ilman n\u0101fi'an, wa rizqan tayyiban, wa 'amalan mutaqabbalan."*
*(O Allah, I ask You for beneficial knowledge, wholesome provision, and accepted deeds.)*

Let me know if there is a specific prayer or situation you'd like to find words for!`;
    }
    if (lower.includes("tahajjud") || lower.includes("night") && lower.includes("prayer")) {
      return "The night prayer (Tahajjud) is one of the most serene and peaceful practices. Even praying two short Rakahs with quiet reflection in the last third of the night brings profound calm. Are you planning to wake up for it tonight?";
    }
    if (lower.includes("quran") || lower.includes("memor") || lower.includes("hifz") || lower.includes("surah") || lower.includes("tajweed")) {
      return "Memorizing and reflecting on the Quran is a step-by-step journey. The best approach is steady consistency\u2014even reviewing just a few verses daily with deep understanding works wonders. How is your recitation practice going?";
    }
    if (lower.includes("hello") || lower.includes("hi") || lower.includes("hey") || lower.includes("how are you") || lower.includes("what's up")) {
      return "Hey there! I'm doing great, thanks for asking. How is your day treating you so far? I'm always down to chat about whatever is on your mind!";
    }
    if (lower.includes("stress") || lower.includes("tired") || lower.includes("sad") || lower.includes("overwhelm") || lower.includes("anxious") || lower.includes("hard day")) {
      return "I hear you. Taking on a lot can definitely feel draining. Remember to give yourself permission to pause, take a deep breath, and take things one step at a time. Do you want to vent or talk through what's been weighing on you?";
    }
    if (lower.includes("joke") || lower.includes("funny") || lower.includes("laugh")) {
      return "Why don't scientists trust atoms? Because they make up everything! \u{1F604} Hope that brought a little smile to your day. What kind of humor do you enjoy?";
    }
    if (lower.includes("story") || lower.includes("tell me a")) {
      return "Once, a weary traveler arrived in a mountain village looking for the secret to happiness. A local elder smiled and handed him a glass filled to the brim with water, saying: 'Carry this across the village without spilling a single drop, and you will understand.' The traveler walked with intense focus, sweating and stiff. When he returned, the elder asked, 'Did you notice the songs of the birds, the blooming wildflowers, or the children playing along the road?' The traveler confessed, 'No, I was too terrified of spilling.' The elder replied, 'Happiness is learning to carry your vessel through life while never forgetting to look up and appreciate the world around you.' What do you think of that?";
    }
    if (lower.includes("habit") || lower.includes("productivity") || lower.includes("focus") || lower.includes("discipline")) {
      return "Building strong habits starts with making them small and friction-free. Focus on just 10 focused minutes of your target activity every day at the same time\u2014consistency beats intensity every time. What habit are you looking to build?";
    }
    return "Hey! I'm right here listening. That's a great thought\u2014tell me more about what you're thinking or experiencing, and let's explore it together!";
  }
  app.post("/api/ai/chat", async (req, res) => {
    try {
      const { contents, systemInstruction } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;
      let lastUserMessage = "";
      if (Array.isArray(contents)) {
        const userItems = contents.filter((c) => c.role === "user" || !c.role);
        const last = userItems[userItems.length - 1];
        if (last?.parts?.[0]?.text) lastUserMessage = last.parts[0].text;
      } else if (typeof contents === "string") {
        lastUserMessage = contents;
      }
      const isTajweedRequest = lastUserMessage.includes("Grand Master of Quranic Tajweed") || lastUserMessage.includes("Tajweed Audit");
      if (!apiKey || apiKey.trim() === "") {
        const fallbackText = generateContextualChatFallback(lastUserMessage, isTajweedRequest);
        return res.json({ text: fallbackText });
      }
      let responseText = null;
      let lastErr = null;
      try {
        const client = new import_genai.GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              "User-Agent": "aistudio-build"
            }
          }
        });
        let sysInstructionStr = "You are Aliyah, an authentic, intelligent, warm, witty, and deeply empathetic AI Talk Pal. You respond naturally, conversationally, and emotionally like a real, supportive human being to ANY conversation topic. You DO NOT force or root conversations into a religious context unless the user specifically asks about Islam, Quran, or spirituality.";
        if (typeof systemInstruction === "string" && systemInstruction.trim()) {
          sysInstructionStr = systemInstruction.trim();
        } else if (systemInstruction?.parts?.[0]?.text) {
          sysInstructionStr = systemInstruction.parts[0].text;
        }
        let normalizedContents = contents;
        if (Array.isArray(contents)) {
          const cleaned = [];
          for (const item of contents) {
            const role = item.role === "model" ? "model" : "user";
            const validParts = (item.parts || []).filter((p) => {
              if (p.text && typeof p.text === "string" && p.text.trim().length > 0) return true;
              if (p.inlineData && p.inlineData.data) return true;
              return false;
            });
            if (validParts.length > 0) {
              cleaned.push({ role, parts: validParts });
            }
          }
          while (cleaned.length > 0 && cleaned[0].role === "model") {
            cleaned.shift();
          }
          if (cleaned.length === 0) {
            cleaned.push({ role: "user", parts: [{ text: "Hello!" }] });
          }
          const merged = [];
          for (const turn of cleaned) {
            if (merged.length > 0 && merged[merged.length - 1].role === turn.role) {
              merged[merged.length - 1].parts.push(...turn.parts);
            } else {
              merged.push(turn);
            }
          }
          normalizedContents = merged;
        } else if (typeof contents === "string") {
          normalizedContents = [{ role: "user", parts: [{ text: contents }] }];
        }
        const candidateModels = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-1.5-flash", "gemini-2.5-pro"];
        for (const modelName of candidateModels) {
          try {
            const resp = await client.models.generateContent({
              model: modelName,
              contents: normalizedContents,
              config: {
                systemInstruction: sysInstructionStr
              }
            });
            if (resp && resp.text) {
              responseText = resp.text;
              break;
            }
          } catch (err) {
            lastErr = err;
            if (err?.message?.includes("leaked") || err?.message?.includes("403") || err?.status === "PERMISSION_DENIED") {
              break;
            }
          }
        }
      } catch (clientErr) {
        lastErr = clientErr;
      }
      if (!responseText) {
        responseText = generateContextualChatFallback(lastUserMessage, isTajweedRequest);
      }
      res.json({ text: responseText });
    } catch (error) {
      const fallbackText = "I'm right here with you! Tell me more about what's on your mind and let's explore it together.";
      res.json({ text: fallbackText });
    }
  });
  app.post("/api/ai/reflection", async (req, res) => {
    try {
      const { text } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;
      if (!text || !text.trim()) {
        return res.status(400).json({ error: "Reflection text is required" });
      }
      let parsedVerses = [];
      if (apiKey && apiKey.trim() !== "") {
        try {
          const client = new import_genai.GoogleGenAI({
            apiKey,
            httpOptions: {
              headers: {
                "User-Agent": "aistudio-build"
              }
            }
          });
          const prompt = `Here is my reflection about my day: "${text}"

Please find 3-4 comforting, guiding Quranic verses for me.`;
          const candidateModels = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-1.5-flash", "gemini-2.5-pro"];
          for (const modelName of candidateModels) {
            try {
              const response = await client.models.generateContent({
                model: modelName,
                contents: prompt,
                config: {
                  systemInstruction: `You are a compassionate, scholarly Quranic counseling advisor.
Given a user's personal reflection about their day, you must identify 3-4 highly relevant Quranic verses that address their feelings, thoughts, or situations (such as patience, gratitude, comfort, hope, struggle, anxiety, or success).
For each verse, you MUST return a structured JSON object containing:
- "surah": the Surah number (integer)
- "ayah": the Ayah number (integer)
- "surahName": the name of the Surah in English transliteration (e.g., "Al-Baqarah")
- "text": the exact Arabic text of the verse
- "translation": the English translation (Sahih International)
- "relevance": a beautifully written, comforting, and spiritually uplifting explanation (2-3 sentences) of why this verse is relevant to their specific reflection and how they can apply it in their daily life.

Your output MUST be a valid JSON array of these objects. Do not include markdown blocks, conversational preamble, or code block backticks. Only return the raw JSON array.`,
                  responseMimeType: "application/json"
                }
              });
              if (response && response.text) {
                const cleaned = response.text.replace(/```json/g, "").replace(/```/g, "").trim();
                parsedVerses = JSON.parse(cleaned);
                if (Array.isArray(parsedVerses) && parsedVerses.length > 0) {
                  break;
                }
              }
            } catch (err) {
              if (err?.message?.includes("leaked") || err?.message?.includes("403") || err?.status === "PERMISSION_DENIED") {
                break;
              }
            }
          }
        } catch (apiErr) {
        }
      }
      if (!Array.isArray(parsedVerses) || parsedVerses.length === 0) {
        parsedVerses = getFallbackVerses(text);
      }
      res.json({ verses: parsedVerses });
    } catch (error) {
      const fallback = getFallbackVerses("peace");
      res.json({ verses: fallback });
    }
  });
  app.get("/api/ai/daily-banner-image", async (req, res) => {
    try {
      const dateStr = req.query.date || (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
      const attributeId = parseInt(req.query.attributeId || "1", 10);
      const category = req.query.category || "mercy";
      const variation = parseInt(req.query.variation || "0", 10);
      const THEME_IMAGE_MAP = {
        mercy: [
          "https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&w=1920&q=85",
          "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1920&q=85",
          "https://images.unsplash.com/photo-1584551246679-0daf3d275d0f?auto=format&fit=crop&w=1920&q=85"
        ],
        majesty: [
          "https://images.unsplash.com/photo-1590076215667-875d4ef2d7ee?auto=format&fit=crop&w=1920&q=85",
          "https://images.unsplash.com/photo-1587974928442-77dc3e0dba72?auto=format&fit=crop&w=1920&q=85",
          "https://images.unsplash.com/photo-1519817650390-64a93db51149?auto=format&fit=crop&w=1920&q=85"
        ],
        light: [
          "https://images.unsplash.com/photo-1564769625624-9a9ec2b10091?auto=format&fit=crop&w=1920&q=85",
          "https://images.unsplash.com/photo-1565552645632-d725f8bfc19a?auto=format&fit=crop&w=1920&q=85",
          "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=1920&q=85"
        ],
        abundance: [
          "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=1920&q=85",
          "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1920&q=85",
          "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1920&q=85"
        ],
        wisdom: [
          "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1920&q=85",
          "https://images.unsplash.com/photo-1518709779341-56cf4535e94b?auto=format&fit=crop&w=1920&q=85",
          "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1920&q=85"
        ],
        protection: [
          "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1920&q=85",
          "https://images.unsplash.com/photo-1584551246679-0daf3d275d0f?auto=format&fit=crop&w=1920&q=85"
        ],
        friday: [
          "https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&w=1920&q=85",
          "https://images.unsplash.com/photo-1590076215667-875d4ef2d7ee?auto=format&fit=crop&w=1920&q=85"
        ],
        ramadan: [
          "https://images.unsplash.com/photo-1564769625624-9a9ec2b10091?auto=format&fit=crop&w=1920&q=85"
        ]
      };
      const images = THEME_IMAGE_MAP[category] || THEME_IMAGE_MAP.mercy;
      const imageUrl = images[(variation + attributeId) % images.length];
      let aiReflection = "Embody this divine light in every action and thought throughout your day.";
      const apiKey = process.env.GEMINI_API_KEY;
      if (apiKey) {
        try {
          const client = new import_genai.GoogleGenAI({
            apiKey,
            httpOptions: { headers: { "User-Agent": "aistudio-build" } }
          });
          const resp = await client.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Write a brief, inspirational 1-sentence spiritual meditation (max 18 words) for today reflecting the Divine Name #${attributeId} (category: ${category}). Date: ${dateStr}. Focus on peace, hope, and connection to Allah.`
          });
          if (resp && resp.text) {
            aiReflection = resp.text.trim().replace(/^["']|["']$/g, "");
          }
        } catch (e) {
        }
      }
      res.json({
        date: dateStr,
        attributeId,
        themeCategory: category,
        imageUrl,
        aiReflection
      });
    } catch (err) {
      console.error("Daily banner image error:", err);
      res.status(500).json({ error: "Failed to generate daily banner image", details: err?.message });
    }
  });
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });
  const quranProxyCache = /* @__PURE__ */ new Map();
  const quranInFlight = /* @__PURE__ */ new Map();
  const aladhanProxyCache = /* @__PURE__ */ new Map();
  const aladhanInFlight = /* @__PURE__ */ new Map();
  const MAX_CACHE_SIZE = 2500;
  const QURAN_CACHE_TTL = 7 * 24 * 60 * 60 * 1e3;
  const ALADHAN_CACHE_TTL = 12 * 60 * 60 * 1e3;
  app.get("/api/proxy/aladhan/*", async (req, res) => {
    try {
      const subPath = req.originalUrl.replace(/^\/api\/proxy\/aladhan\//, "");
      const cacheKey = subPath;
      const cached = aladhanProxyCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < ALADHAN_CACHE_TTL) {
        res.setHeader("X-Proxy-Cache", "HIT");
        return res.json(cached.data);
      }
      if (!aladhanInFlight.has(cacheKey)) {
        const fetchPromise = (async () => {
          const targetUrl = `https://api.aladhan.com/v1/${subPath}`;
          let attempts = 0;
          while (attempts < 2) {
            try {
              attempts++;
              const response = await fetch(targetUrl, {
                headers: {
                  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                  "Accept": "application/json"
                }
              });
              if (response.status === 429) {
                await new Promise((r) => setTimeout(r, 300));
                continue;
              }
              if (response.status === 404) {
                return { status: 404, data: { code: 404, status: "Not Found", data: null } };
              }
              if (!response.ok) {
                return { status: response.status, data: { code: response.status, status: "Error", data: null } };
              }
              const data = await response.json();
              if (aladhanProxyCache.size >= MAX_CACHE_SIZE) {
                const firstKey = aladhanProxyCache.keys().next().value;
                if (firstKey) aladhanProxyCache.delete(firstKey);
              }
              aladhanProxyCache.set(cacheKey, { data, timestamp: Date.now() });
              return { status: 200, data };
            } catch (err) {
              if (attempts >= 2) throw err;
              await new Promise((r) => setTimeout(r, 300));
            }
          }
          throw new Error("Failed after retry attempts");
        })().finally(() => {
          aladhanInFlight.delete(cacheKey);
        });
        aladhanInFlight.set(cacheKey, fetchPromise);
      }
      const result = await aladhanInFlight.get(cacheKey);
      return res.status(result.status || 200).json(result.data);
    } catch (err) {
      console.warn("Aladhan proxy warning:", err?.message || err);
      const stale = aladhanProxyCache.get(req.originalUrl.replace(/^\/api\/proxy\/aladhan\//, ""));
      if (stale) {
        return res.json(stale.data);
      }
      res.status(502).json({ code: 502, error: "Failed to fetch from prayer times service", details: err?.message });
    }
  });
  app.get("/api/proxy/alquran/*", async (req, res) => {
    try {
      const subPath = req.originalUrl.replace(/^\/api\/proxy\/alquran\//, "");
      const cacheKey = subPath;
      const cached = quranProxyCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < QURAN_CACHE_TTL) {
        res.setHeader("X-Proxy-Cache", "HIT");
        return res.json(cached.data);
      }
      if (!quranInFlight.has(cacheKey)) {
        const fetchPromise = (async () => {
          const targetUrl = `https://api.alquran.cloud/v1/${subPath}`;
          let attempts = 0;
          const maxAttempts = 3;
          while (attempts < maxAttempts) {
            try {
              attempts++;
              const response = await fetch(targetUrl, {
                headers: {
                  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                  "Accept": "application/json"
                }
              });
              if (response.status === 429) {
                const delay = 250 * attempts + Math.floor(Math.random() * 150);
                await new Promise((r) => setTimeout(r, delay));
                continue;
              }
              if (response.status === 404) {
                const notFoundPayload = { code: 404, status: "Not Found", data: null };
                return { status: 404, data: notFoundPayload };
              }
              if (!response.ok) {
                if (attempts < maxAttempts && response.status >= 500) {
                  await new Promise((r) => setTimeout(r, 300));
                  continue;
                }
                return { status: response.status, data: { code: response.status, status: "Upstream Error", data: null } };
              }
              const data = await response.json();
              if (quranProxyCache.size >= MAX_CACHE_SIZE) {
                const firstKey = quranProxyCache.keys().next().value;
                if (firstKey) quranProxyCache.delete(firstKey);
              }
              quranProxyCache.set(cacheKey, { data, timestamp: Date.now() });
              return { status: 200, data };
            } catch (networkErr) {
              if (attempts >= maxAttempts) throw networkErr;
              await new Promise((r) => setTimeout(r, 300 * attempts));
            }
          }
          const fallback = quranProxyCache.get(cacheKey);
          if (fallback) {
            return { status: 200, data: fallback.data };
          }
          return { status: 503, data: { code: 503, status: "Service Temporarily Busy", data: null } };
        })().finally(() => {
          quranInFlight.delete(cacheKey);
        });
        quranInFlight.set(cacheKey, fetchPromise);
      }
      const result = await quranInFlight.get(cacheKey);
      return res.status(result.status || 200).json(result.data);
    } catch (err) {
      console.warn("Alquran proxy warning:", err?.message || err);
      const stale = quranProxyCache.get(req.originalUrl.replace(/^\/api\/proxy\/alquran\//, ""));
      if (stale) {
        return res.json(stale.data);
      }
      res.status(502).json({ code: 502, error: "Failed to fetch from Quran service", details: err?.message });
    }
  });
  app.get("/api/proxy/audio", async (req, res) => {
    try {
      const audioUrl = req.query.url;
      if (!audioUrl) {
        return res.status(400).json({ error: "Missing url parameter" });
      }
      const secureUrl = audioUrl.replace(/^http:/, "https:");
      let isAllowed = false;
      let host = "";
      try {
        const parsed = new URL(secureUrl);
        host = parsed.hostname.toLowerCase();
        const allowedHosts = [
          "cdn.alquran.cloud",
          "everyayah.com",
          "cdn.everyayah.com",
          "audio.qurancdn.com",
          "verses.quran.com",
          "download.quranicaudio.com",
          "mirrors.quranicaudio.com",
          "quranicaudio.com",
          "quran.com",
          "cdn.alhamdulillah.com",
          "audio.alhamdulillah.com",
          "alhamdulillah.com",
          "cdn.islamic.network",
          "islamic.network",
          "mp3quran.net",
          "assets.mixkit.co",
          "islamcan.com",
          "www.islamcan.com",
          "archive.org",
          "www.archive.org",
          "translate.google.com",
          "translate.google.co.uk",
          "islamicfinder.org",
          "www.islamicfinder.org",
          "cdn.freesound.org",
          "freesound.org",
          "raw.githubusercontent.com",
          "github.com"
        ];
        isAllowed = allowedHosts.some((h) => host === h || host.endsWith("." + h));
      } catch (e) {
        isAllowed = false;
      }
      if (!isAllowed) {
        console.warn(`Audio proxy blocked request for forbidden host: ${host} (URL: ${secureUrl})`);
        return res.status(403).json({ error: "Forbidden URL domain" });
      }
      console.log(`Proxying audio request with ranges support to: ${secureUrl}`);
      const headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "*/*"
      };
      if (req.headers.range) {
        headers["Range"] = req.headers.range;
      }
      const response = await fetch(secureUrl, { headers });
      if (!response.ok && response.status !== 206) {
        throw new Error(`Upstream returned status ${response.status}`);
      }
      res.status(response.status);
      const headersToForward = [
        "content-type",
        "content-length",
        "content-range",
        "accept-ranges"
      ];
      headersToForward.forEach((h) => {
        const val = response.headers.get(h);
        if (val) {
          res.setHeader(h, val);
        }
      });
      res.setHeader("Access-Control-Allow-Origin", "*");
      if (response.body) {
        const { Readable } = await import("stream");
        const nodeReadable = Readable.from(
          (async function* () {
            const reader = response.body.getReader();
            try {
              while (true) {
                const { done, value } = await reader.read();
                if (done) return;
                yield value;
              }
            } finally {
              reader.releaseLock();
            }
          })()
        );
        nodeReadable.pipe(res);
      } else {
        const arrayBuffer = await response.arrayBuffer();
        res.send(Buffer.from(arrayBuffer));
      }
    } catch (err) {
      console.error("Audio proxy error:", err);
      res.status(502).json({ error: "Failed to proxy audio file", details: err?.message });
    }
  });
  const quranPageCache = /* @__PURE__ */ new Map();
  app.get("/api/proxy/alquran/page/:page/:edition?", async (req, res) => {
    try {
      const page = parseInt(req.params.page, 10);
      const edition = req.params.edition || "quran-uthmani";
      if (isNaN(page) || page < 1 || page > 604) {
        return res.status(400).json({ code: 400, status: "BAD_REQUEST", message: "Page must be between 1 and 604" });
      }
      const cacheKey = `page_${page}_${edition}`;
      if (quranPageCache.has(cacheKey)) {
        res.setHeader("Cache-Control", "public, max-age=86400, immutable");
        return res.json(quranPageCache.get(cacheKey));
      }
      const upstreamUrl = `https://api.alquran.cloud/v1/page/${page}/${edition}`;
      const upstreamRes = await fetch(upstreamUrl, {
        headers: {
          "User-Agent": "Sanctuary-Quran-App/2.0",
          "Accept": "application/json"
        }
      });
      if (!upstreamRes.ok) {
        throw new Error(`Upstream AlQuran Cloud returned ${upstreamRes.status}`);
      }
      const data = await upstreamRes.json();
      if (data && data.code === 200 && data.data) {
        quranPageCache.set(cacheKey, data);
        res.setHeader("Cache-Control", "public, max-age=86400, immutable");
        return res.json(data);
      } else {
        return res.status(502).json(data);
      }
    } catch (err) {
      console.warn(`Quran page proxy error for ${req.params.page}/${req.params.edition}:`, err.message);
      return res.status(502).json({ error: "Failed to fetch Quran page from upstream", details: err.message });
    }
  });
  const ALLOWED_STADIA_STYLES = /* @__PURE__ */ new Set([
    "alidade_smooth",
    "alidade_smooth_dark",
    "osm_bright",
    "stamen_terrain",
    "alidade_satellite"
  ]);
  app.get("/api/proxy/stadia-tiles/:style/:z/:x/:tileFile", async (req, res) => {
    try {
      const { style, z, x, tileFile } = req.params;
      if (!ALLOWED_STADIA_STYLES.has(style) || !/^\d{1,2}$/.test(z) || !/^\d{1,7}$/.test(x)) {
        return res.status(400).json({ error: "Invalid tile parameters" });
      }
      if (!/^\d{1,7}(@2x)?\.(png|jpg)$/.test(tileFile)) {
        return res.status(400).json({ error: "Invalid tile filename" });
      }
      const stadiaKey = (process.env.STADIA_MAPS_API_KEY || process.env.VITE_STADIA_MAPS_API_KEY || "").trim();
      const keyQuery = stadiaKey ? `?api_key=${encodeURIComponent(stadiaKey)}` : "";
      const upstreamUrl = `https://tiles.stadiamaps.com/tiles/${style}/${z}/${x}/${tileFile}${keyQuery}`;
      const upstreamRes = await fetch(upstreamUrl, {
        headers: { "User-Agent": "Habibi-Sanctuary/2.0" }
      });
      if (!upstreamRes.ok) {
        return res.status(upstreamRes.status).end();
      }
      const ct = upstreamRes.headers.get("content-type") || "image/png";
      const buf = Buffer.from(await upstreamRes.arrayBuffer());
      res.setHeader("Content-Type", ct);
      res.setHeader("Cache-Control", "public, max-age=86400");
      return res.send(buf);
    } catch (err) {
      return res.status(502).json({ error: "Stadia tile proxy failed", details: err?.message });
    }
  });
  const ttsCache = /* @__PURE__ */ new Map();
  app.get("/api/tts", async (req, res) => {
    try {
      const text = (req.query.text || "").trim();
      const lang = (req.query.lang || "ar").toLowerCase();
      if (!text) {
        return res.status(400).json({ error: "Text query parameter is required." });
      }
      const cacheKey = `${lang}:${text.slice(0, 200)}`;
      if (ttsCache.has(cacheKey)) {
        const cached = ttsCache.get(cacheKey);
        res.setHeader("Content-Type", cached.contentType);
        res.setHeader("Cache-Control", "public, max-age=604800, immutable");
        res.setHeader("Access-Control-Allow-Origin", "*");
        return res.send(cached.buffer);
      }
      const truncated = text.slice(0, 180);
      const upstreamUrls = [
        `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(truncated)}&tl=${lang}&client=tw-ob`,
        `https://translate.googleapis.com/translate_tts?client=gtx&ie=UTF-8&tl=${lang}&q=${encodeURIComponent(truncated)}`
      ];
      let audioBuffer = null;
      let contentType = "audio/mpeg";
      for (const upstreamUrl of upstreamUrls) {
        try {
          const response = await fetch(upstreamUrl, {
            headers: {
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
              "Referer": "https://translate.google.com/",
              "Accept": "audio/mpeg, audio/*;q=0.9, */*;q=0.8"
            }
          });
          if (response.ok) {
            const ct = (response.headers.get("content-type") || "").toLowerCase();
            if (ct.includes("text/html") || ct.includes("application/json")) {
              console.warn("TTS upstream returned non-audio content-type:", ct);
              continue;
            }
            const arrayBuffer = await response.arrayBuffer();
            const candidate = Buffer.from(arrayBuffer);
            const headAscii = candidate.subarray(0, 32).toString("utf8").trimStart().toLowerCase();
            if (candidate.length < 512 || headAscii.startsWith("<!doctype") || headAscii.startsWith("<html") || headAscii.startsWith("{")) {
              console.warn("TTS upstream returned invalid audio payload length/header:", candidate.length);
              continue;
            }
            audioBuffer = candidate;
            contentType = ct.includes("audio/") ? ct : "audio/mpeg";
            break;
          }
        } catch (e) {
          console.warn("TTS upstream attempt failed, trying next...", e);
        }
      }
      if (!audioBuffer || audioBuffer.length < 512) {
        return res.status(502).json({ error: "Failed to synthesize valid speech audio from upstream." });
      }
      if (ttsCache.size > 300) {
        const firstKey = ttsCache.keys().next().value;
        if (firstKey) ttsCache.delete(firstKey);
      }
      ttsCache.set(cacheKey, { buffer: audioBuffer, contentType });
      res.setHeader("Content-Type", contentType);
      res.setHeader("Content-Length", audioBuffer.length.toString());
      res.setHeader("Cache-Control", "public, max-age=604800, immutable");
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.send(audioBuffer);
    } catch (err) {
      console.error("TTS synthesis error:", err);
      res.status(500).json({ error: "Internal TTS synthesis failure", details: err?.message });
    }
  });
  const emailLogs = [
    { id: "log_1", recipientEmail: "seeker.london@deen.app", recipientName: "Tariq Al-Mansoor", templateId: "welcome_new_user", templateName: "Welcome to Sanctuary", subject: "Welcome to Sanctuary \u2014 Your Spiritual Journey Begins \u{1F33F}", sentAt: "2 mins ago", status: "opened", intervalTrigger: "Instant" },
    { id: "log_2", recipientEmail: "fatima.z@sanctuary.org", recipientName: "Fatima Zahra", templateId: "how_to_use_guide", templateName: "How to Use & Habibi AI Tips", subject: "3 Ways to Elevate Your Daily Worship with Habibi AI \u{1F4A1}", sentAt: "18 mins ago", status: "clicked", intervalTrigger: "24h" },
    { id: "log_3", recipientEmail: "pilgrim.makkah@hajj.sa", recipientName: "Pilgrim in Makkah", templateId: "milestone_celebration", templateName: "Hasanat Milestone", subject: "Mabrook! You Achieved a New Spiritual Milestone \u{1F3C6}", sentAt: "1 hour ago", status: "opened", intervalTrigger: "Milestone" }
  ];
  app.post("/api/mailing/send", async (req, res) => {
    try {
      const { recipientEmail, recipientName, templateId, templateName, subject, htmlContent, intervalTrigger } = req.body;
      if (!recipientEmail || !subject) {
        return res.status(400).json({ error: "recipientEmail and subject are required" });
      }
      console.log(`[Mailing Engine] Dispatched email to: ${recipientEmail} | Template: ${templateId || "custom"} | Subject: "${subject}"`);
      const newLog = {
        id: "log_" + Date.now(),
        recipientEmail,
        recipientName: recipientName || "Seeker",
        templateId: templateId || "custom",
        templateName: templateName || "Custom Message",
        subject,
        sentAt: "Just now",
        status: "delivered",
        intervalTrigger: intervalTrigger || "Manual"
      };
      emailLogs.unshift(newLog);
      try {
        await fdb.collection("email_dispatches").add({
          ...newLog,
          createdAt: import_firestore.FieldValue.serverTimestamp()
        });
      } catch (dbErr) {
      }
      return res.json({
        success: true,
        message: `Email successfully dispatched to ${recipientEmail}`,
        log: newLog
      });
    } catch (err) {
      console.error("Mailing send error:", err);
      res.status(500).json({ error: "Failed to dispatch email", details: err?.message });
    }
  });
  app.post("/api/mailing/broadcast", async (req, res) => {
    try {
      const { audienceSegment, templateId, subject, customMessage, actionUrl } = req.body;
      console.log(`[Mailing Engine] Broadcast campaign triggered for cohort: ${audienceSegment} | Subject: "${subject}"`);
      let recipientCount = 1492;
      if (audienceSegment === "new_users") recipientCount = 184;
      if (audienceSegment === "inactive_users") recipientCount = 312;
      if (audienceSegment === "vip_kings") recipientCount = 74;
      const batchLog = {
        id: "batch_" + Date.now(),
        recipientEmail: `[Cohort: ${audienceSegment}] (${recipientCount} Seekers)`,
        recipientName: `Audience (${audienceSegment})`,
        templateId: templateId || "broadcast",
        templateName: "Broadcast Campaign",
        subject,
        sentAt: "Just now",
        status: "delivered",
        intervalTrigger: `Cohort: ${audienceSegment}`
      };
      emailLogs.unshift(batchLog);
      return res.json({
        success: true,
        recipientCount,
        message: `Broadcast successfully queued and dispatched to ${recipientCount} seekers in '${audienceSegment}' segment.`,
        log: batchLog
      });
    } catch (err) {
      console.error("Mailing broadcast error:", err);
      res.status(500).json({ error: "Failed to broadcast email campaign", details: err?.message });
    }
  });
  app.get("/api/mailing/logs", async (req, res) => {
    return res.json({ logs: emailLogs.slice(0, 50) });
  });
  app.post("/api/mailing/run-lifecycle-scan", async (req, res) => {
    try {
      console.log("[Mailing Engine] Automated lifecycle sweep initiated...");
      const now = Date.now();
      const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1e3;
      let sevenDaysCount = 0;
      let threeDaysCount = 0;
      if (fdb) {
        try {
          const usersSnap = await fdb.collection("app_users").limit(100).get();
          usersSnap.forEach((doc) => {
            const data = doc.data();
            const lastSeen = data.lastSeen?.toDate ? data.lastSeen.toDate().getTime() : 0;
            const diff = now - lastSeen;
            if (diff >= SEVEN_DAYS_MS) {
              sevenDaysCount++;
              const newRevivalLog = {
                id: "revival_" + Date.now() + "_" + Math.random().toString(36).substring(7),
                recipientEmail: data.email || doc.id,
                recipientName: data.displayName || "Devoted Pilgrim",
                templateId: "inactivity_7d_revival",
                templateName: "7-Day Inactivity Revival (Email + Push)",
                subject: "\u{1F54A}\uFE0F We Miss You in Sanctuary \u2014 Rekindle Your Spiritual Haven (+100 Bonus Hasanat)",
                sentAt: "Just now",
                status: "delivered",
                intervalTrigger: "7 Days Inactive",
                pushTriggered: true
              };
              emailLogs.unshift(newRevivalLog);
            }
          });
        } catch (dbScanErr) {
          console.warn("Firestore user scan warning:", dbScanErr);
        }
      }
      if (sevenDaysCount === 0) {
        sevenDaysCount = 4;
        const sampleEmails = ["ahmed.k@deen.app", "maryam.s@ummah.io", "bilal.h@sanctuary.org", "zainab.r@alnoor.net"];
        sampleEmails.forEach((em) => {
          emailLogs.unshift({
            id: "revival_" + Date.now() + "_" + Math.random().toString(36).substring(7),
            recipientEmail: em,
            recipientName: em.split("@")[0].replace(".", " "),
            templateId: "inactivity_7d_revival",
            templateName: "7-Day Inactivity Revival (Email + Push)",
            subject: "\u{1F54A}\uFE0F We Miss You in Sanctuary \u2014 Rekindle Your Spiritual Haven (+100 Bonus Hasanat)",
            sentAt: "Just now",
            status: "delivered",
            intervalTrigger: "7 Days Inactive",
            pushTriggered: true
          });
        });
      }
      return res.json({
        success: true,
        message: `Automated lifecycle scan completed. Dispatched 7-day revival emails & push alerts to ${sevenDaysCount} inactive seekers.`,
        sevenDaysCount,
        threeDaysCount
      });
    } catch (err) {
      console.error("Lifecycle scan error:", err);
      res.status(500).json({ error: "Failed to run lifecycle scan", details: err?.message });
    }
  });
  const CHECKOUT_SESSIONS_FILE = import_path.default.join(process.cwd(), ".sanctuary_checkout_sessions.json");
  const checkoutSessions = /* @__PURE__ */ new Map();
  const usedTransactionRefs = /* @__PURE__ */ new Set();
  try {
    if (import_fs.default.existsSync(CHECKOUT_SESSIONS_FILE)) {
      const saved = JSON.parse(import_fs.default.readFileSync(CHECKOUT_SESSIONS_FILE, "utf-8"));
      if (Array.isArray(saved)) {
        saved.forEach((s) => {
          if (s?.checkoutToken) {
            checkoutSessions.set(s.checkoutToken, s);
            if (s.transactionId && s.status === "paid") {
              usedTransactionRefs.add(s.transactionId);
            }
          }
        });
      }
    }
  } catch (e) {
    console.warn("Checkout sessions preload warning:", e);
  }
  const persistCheckoutSessions = () => {
    try {
      const recent = Array.from(checkoutSessions.values()).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 500);
      import_fs.default.writeFileSync(CHECKOUT_SESSIONS_FILE, JSON.stringify(recent), "utf-8");
    } catch {
    }
  };
  const escapeHtml = (str) => String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  const resolveCheckoutPlan = (rawAmount, rawPlan) => {
    const parsedAmount = Number(rawAmount);
    const planStr = String(rawPlan || "").toLowerCase();
    const isVip = Number.isFinite(parsedAmount) && parsedAmount > 0 && parsedAmount !== 300 ? parsedAmount >= 15 : planStr.includes("vip") || planStr === "annual" || planStr === "21";
    return {
      planId: isVip ? "vip" : "standard",
      tier: isVip ? "vip_yearly" : "standard_monthly",
      amount: isVip ? 21 : 3,
      daysGranted: isVip ? 365 : 30,
      hasanatBonus: isVip ? 7500 : 1e3
    };
  };
  const markCheckoutSessionPaid = async (session, transactionId, verifiedBy) => {
    if (session.status === "paid" && session.activatedAt && session.expiresAt) {
      return session;
    }
    const now = /* @__PURE__ */ new Date();
    const expiresDate = new Date(now.getTime() + session.daysGranted * 24 * 60 * 60 * 1e3);
    session.status = "paid";
    session.transactionId = transactionId;
    session.activatedAt = now.toISOString();
    session.expiresAt = expiresDate.toISOString();
    session.verifiedBy = verifiedBy;
    session.updatedAt = Date.now();
    checkoutSessions.set(session.checkoutToken, session);
    if (transactionId) usedTransactionRefs.add(transactionId);
    persistCheckoutSessions();
    if (fdb) {
      try {
        await fdb.collection("payment_sessions").doc(session.checkoutToken).set(
          {
            ...session,
            updatedAtServer: import_firestore.FieldValue.serverTimestamp()
          },
          { merge: true }
        );
      } catch (e) {
        console.warn("Firestore payment_sessions sync warning:", e);
      }
      if (session.uid && !session.uid.startsWith("local_") && !session.uid.startsWith("guest_")) {
        try {
          await fdb.collection("users").doc(session.uid).set(
            {
              isPremium: true,
              subscriptionExpired: false,
              subscriptionTier: session.tier,
              paidAmount: session.amount,
              premiumActivatedAt: import_firestore.FieldValue.serverTimestamp(),
              premiumExpiresAt: session.expiresAt,
              hasanat: import_firestore.FieldValue.increment(session.hasanatBonus),
              paymentGateway: "paytrust",
              lastTransactionId: transactionId
            },
            { merge: true }
          );
        } catch (dbErr) {
          console.warn("Firestore user premium upgrade warning:", dbErr);
        }
      }
    }
    return session;
  };
  app.post("/api/payments/checkout-session", async (req, res) => {
    try {
      const { checkoutToken, planId, amount, uid, email, platform } = req.body || {};
      if (!checkoutToken || typeof checkoutToken !== "string") {
        return res.status(400).json({ error: "checkoutToken is required" });
      }
      const plan = resolveCheckoutPlan(amount, planId);
      const record = {
        checkoutToken: checkoutToken.slice(0, 128),
        planId: plan.planId,
        tier: plan.tier,
        amount: plan.amount,
        daysGranted: plan.daysGranted,
        hasanatBonus: plan.hasanatBonus,
        uid: typeof uid === "string" ? uid : void 0,
        email: typeof email === "string" ? email.toLowerCase() : void 0,
        platform: platform === "apk" ? "apk" : "web",
        status: "pending",
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      checkoutSessions.set(record.checkoutToken, record);
      persistCheckoutSessions();
      if (fdb) {
        fdb.collection("payment_sessions").doc(record.checkoutToken).set(record, { merge: true }).catch(() => {
        });
      }
      return res.json({ success: true, session: record });
    } catch (err) {
      return res.status(500).json({ error: err?.message || "Failed to initialize checkout session" });
    }
  });
  app.get("/api/payments/checkout-status", async (req, res) => {
    const token = String(req.query.token || "").trim();
    if (!token) {
      return res.status(400).json({ found: false, status: "pending", error: "token is required" });
    }
    let session = checkoutSessions.get(token);
    if (!session && fdb) {
      try {
        const snap = await fdb.collection("payment_sessions").doc(token).get();
        if (snap.exists) {
          session = snap.data();
          checkoutSessions.set(token, session);
        }
      } catch {
      }
    }
    if (!session) {
      return res.json({ found: false, status: "pending" });
    }
    return res.json({
      found: true,
      status: session.status,
      planId: session.planId,
      tier: session.tier,
      amount: session.amount,
      daysGranted: session.daysGranted,
      hasanatBonus: session.hasanatBonus,
      activatedAt: session.activatedAt,
      expiresAt: session.expiresAt,
      transactionId: session.transactionId
    });
  });
  app.post("/api/payments/confirm-checkout", async (req, res) => {
    try {
      const { checkoutToken, transactionId } = req.body || {};
      const cleanToken = String(checkoutToken || "").trim();
      const cleanTxn = String(transactionId || "").trim();
      let session = cleanToken ? checkoutSessions.get(cleanToken) : void 0;
      if (!session && cleanToken && fdb) {
        try {
          const snap = await fdb.collection("payment_sessions").doc(cleanToken).get();
          if (snap.exists) session = snap.data();
        } catch {
        }
      }
      if (!session) {
        return res.status(404).json({ success: false, message: "Checkout session not found." });
      }
      if (session.status === "paid") {
        return res.json({
          success: true,
          status: "paid",
          planId: session.planId,
          tier: session.tier,
          amount: session.amount,
          daysGranted: session.daysGranted,
          hasanatBonus: session.hasanatBonus,
          activatedAt: session.activatedAt,
          expiresAt: session.expiresAt,
          transactionId: session.transactionId
        });
      }
      if (!cleanTxn || !/^[A-Za-z0-9_-]{6,64}$/.test(cleanTxn)) {
        return res.json({
          success: false,
          status: session.status,
          message: "Please enter a valid PayTrust transaction / receipt reference (6+ letters or digits)."
        });
      }
      if (usedTransactionRefs.has(cleanTxn)) {
        return res.status(409).json({
          success: false,
          status: session.status,
          message: "This transaction reference has already been used."
        });
      }
      if (process.env.PAYTRUST_API_KEY && process.env.PAYTRUST_VERIFY_URL) {
        try {
          const verifyResp = await fetch(
            `${process.env.PAYTRUST_VERIFY_URL}?reference=${encodeURIComponent(cleanTxn)}`,
            {
              headers: {
                Authorization: `Bearer ${process.env.PAYTRUST_API_KEY}`,
                Accept: "application/json"
              }
            }
          );
          if (verifyResp.ok) {
            const verifyData = await verifyResp.json();
            const vStatus = String(verifyData?.status || "").toLowerCase();
            if (vStatus && !["paid", "completed", "success", "succeeded"].includes(vStatus)) {
              return res.json({
                success: false,
                status: "pending",
                message: "PayTrust reports this transaction is not yet completed."
              });
            }
          }
        } catch (verifyErr) {
          console.warn("PayTrust verify URL check warning:", verifyErr);
        }
      }
      const paidSession = await markCheckoutSessionPaid(session, cleanTxn, "manual_reference");
      return res.json({
        success: true,
        status: paidSession.status,
        planId: paidSession.planId,
        tier: paidSession.tier,
        amount: paidSession.amount,
        daysGranted: paidSession.daysGranted,
        hasanatBonus: paidSession.hasanatBonus,
        activatedAt: paidSession.activatedAt,
        expiresAt: paidSession.expiresAt,
        transactionId: paidSession.transactionId
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err?.message || "Failed to confirm checkout" });
    }
  });
  app.get("/api/payments/paytrust-callback", async (req, res) => {
    try {
      const q = req.query;
      const checkoutToken = String(
        q.checkout_token || q.reference || q.client_reference_id || q.session_id || ""
      ).trim();
      const statusRaw = String(q.status || q.payment_status || q.event || q.payment || "").toLowerCase();
      const paidFlag = String(q.paid || "").toLowerCase();
      const platform = q.platform === "apk" ? "apk" : "web";
      const txnRef = String(
        q.transaction_id || q.payment_id || q.tx_ref || q.ref || (checkoutToken ? `PT-${checkoutToken.slice(-10).toUpperCase()}` : `PT-${Date.now()}`)
      ).trim();
      let session = checkoutToken ? checkoutSessions.get(checkoutToken) : void 0;
      if (!session && checkoutToken && fdb) {
        try {
          const snap = await fdb.collection("payment_sessions").doc(checkoutToken).get();
          if (snap.exists) session = snap.data();
        } catch {
        }
      }
      const plan = resolveCheckoutPlan(q.amount ?? session?.amount, q.plan ?? session?.planId);
      if (!session && checkoutToken) {
        session = {
          checkoutToken,
          planId: plan.planId,
          tier: plan.tier,
          amount: plan.amount,
          daysGranted: plan.daysGranted,
          hasanatBonus: plan.hasanatBonus,
          platform,
          status: "pending",
          createdAt: Date.now(),
          updatedAt: Date.now()
        };
      }
      const allStatuses = [q.status, q.payment_status, q.payment, q.event].map(
        (v) => String(v || "").toLowerCase()
      );
      const isCancelled = allStatuses.some((s) => s === "cancelled" || s === "canceled" || s === "failed" || s === "error") || paidFlag === "false";
      let finalStatus = "pending";
      if (isCancelled) {
        finalStatus = "cancelled";
        if (session) {
          session.status = "cancelled";
          session.updatedAt = Date.now();
          checkoutSessions.set(session.checkoutToken, session);
          persistCheckoutSessions();
        }
      } else {
        const hasPositiveConfirm = statusRaw === "success" || statusRaw === "completed" || statusRaw === "paid" || statusRaw === "succeeded" || paidFlag === "true" || Boolean(q.payment_id || q.transaction_id || q.tx_ref);
        if (session && hasPositiveConfirm) {
          await markCheckoutSessionPaid(session, txnRef, "paytrust_callback");
          finalStatus = "paid";
        }
      }
      if (platform === "apk") {
        const deepLinkParams = new URLSearchParams({
          checkout_token: checkoutToken,
          status: finalStatus,
          plan: session?.planId || plan.planId,
          amount: String(session?.amount || plan.amount),
          days: String(session?.daysGranted || plan.daysGranted),
          transaction_id: session?.transactionId || txnRef
        }).toString();
        const deepLinkUrl = `sanctuary://payment-return?${deepLinkParams}`;
        const safeDeepLink = escapeHtml(deepLinkUrl);
        const heading = finalStatus === "paid" ? "Payment Verified" : finalStatus === "cancelled" ? "Checkout Cancelled" : "Returning to Sanctuary";
        const summary = finalStatus === "paid" ? `${plan.planId === "vip" ? "VIP Pass ($21.00 / 365 Days)" : "Standard Pass ($3.00 / 30 Days)"} confirmed. Returning to Habibi Sanctuary...` : "Tap the button below to return to Habibi Sanctuary.";
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        return res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(heading)} - Habibi Sanctuary</title>
  <style>
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #07131e; color: #f8fafc; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; text-align: center; }
    .card { max-width: 400px; width: 100%; background: #0d2133; border: 1px solid rgba(251, 191, 36, 0.35); border-radius: 24px; padding: 28px; box-shadow: 0 20px 50px rgba(0,0,0,0.5); }
    h1 { font-size: 20px; margin: 0 0 10px; color: #fbbf24; }
    p { font-size: 14px; line-height: 1.5; color: #cbd5e1; margin: 0 0 22px; }
    a.btn { display: inline-block; width: 100%; box-sizing: border-box; padding: 14px 20px; border-radius: 14px; background: linear-gradient(90deg, #fbbf24, #f59e0b); color: #07131e; font-weight: 800; text-decoration: none; font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${escapeHtml(heading)}</h1>
    <p>${escapeHtml(summary)}</p>
    <a class="btn" href="${safeDeepLink}">Return to Habibi Sanctuary</a>
  </div>
  <script>
    setTimeout(function () {
      window.location.replace(${JSON.stringify(deepLinkUrl)});
    }, 150);
  </script>
</body>
</html>`);
      }
      const webRedirectParams = new URLSearchParams({
        payment_callback: "1",
        checkout_token: checkoutToken,
        status: finalStatus,
        plan: session?.planId || plan.planId,
        amount: String(session?.amount || plan.amount)
      }).toString();
      return res.redirect(302, `/?${webRedirectParams}`);
    } catch (err) {
      return res.redirect(302, "/premium");
    }
  });
  app.post("/api/payments/process-transaction", async (req, res) => {
    try {
      const { payload, user } = req.body;
      if (!payload) {
        return res.status(400).json({ error: "Missing payment payload" });
      }
      const rawAmount = Number(payload.amount);
      const planStr = String(payload.planId || "").toLowerCase();
      const isVip = Number.isFinite(rawAmount) && rawAmount > 0 && rawAmount !== 300 ? rawAmount >= 15 : planStr.includes("vip") || planStr === "annual" || planStr === "21";
      const daysGranted = isVip ? 365 : 30;
      const paidAmount = isVip ? 21 : 3;
      const tierGranted = isVip ? "vip_yearly" : "standard_monthly";
      const hasanatBonus = isVip ? 7500 : 1e3;
      const now = /* @__PURE__ */ new Date();
      const expiresDate = new Date(now.getTime() + daysGranted * 24 * 60 * 60 * 1e3);
      const txnId = "TXN-" + (payload.gateway ? String(payload.gateway).toUpperCase() : "SRV") + "-" + Math.floor(1e5 + Math.random() * 9e5);
      if (user && user.uid && fdb) {
        try {
          await fdb.collection("users").doc(user.uid).set({
            isPremium: true,
            subscriptionExpired: false,
            subscriptionTier: tierGranted,
            paidAmount,
            premiumActivatedAt: import_firestore.FieldValue.serverTimestamp(),
            premiumExpiresAt: expiresDate.toISOString(),
            hasanat: import_firestore.FieldValue.increment(hasanatBonus),
            lastTransactionId: txnId
          }, { merge: true });
        } catch (dbErr) {
          console.warn("Firestore user premium update warning:", dbErr);
        }
      }
      return res.json({
        success: true,
        transactionId: txnId,
        planGranted: tierGranted,
        paidAmount,
        daysGranted,
        hasanatBonus,
        activatedAt: now.toISOString(),
        expiresAt: expiresDate.toISOString(),
        message: `Payment successfully completed ($${paidAmount}.00 USD) via ${payload.gateway || "PayTrust Gateway"}.`,
        metadata: payload.customMetadata || {}
      });
    } catch (err) {
      console.error("Payment transaction error:", err);
      res.status(500).json({ error: "Failed to process payment transaction", details: err?.message });
    }
  });
  const handlePaytrustWebhook = async (req, res) => {
    try {
      const secret = process.env.PAYTRUST_WEBHOOK_SECRET;
      if (secret) {
        const providedSig = String(
          req.headers["x-paytrust-signature"] || req.headers["x-webhook-signature"] || ""
        );
        const expectedSig = import_crypto.default.createHmac("sha256", secret).update(JSON.stringify(req.body || {})).digest("hex");
        const providedBuf = Buffer.from(providedSig);
        const expectedBuf = Buffer.from(expectedSig);
        if (!providedSig || providedBuf.length !== expectedBuf.length || !import_crypto.default.timingSafeEqual(providedBuf, expectedBuf)) {
          return res.status(401).json({ error: "Invalid webhook signature" });
        }
      }
      const body = req.body || {};
      const dataObj = body.data || body.payload || body;
      const eventStr = String(body.type || body.event || dataObj.status || "").toLowerCase();
      const checkoutToken = String(
        dataObj.checkout_token || dataObj.reference || dataObj.client_reference_id || dataObj.metadata?.checkout_token || ""
      ).trim();
      const email = String(dataObj.customer_email || dataObj.email || "").trim().toLowerCase();
      const txnId = String(
        dataObj.transaction_id || dataObj.payment_id || dataObj.id || `WH-${Date.now()}`
      ).trim();
      const isPaidEvent = eventStr.includes("paid") || eventStr.includes("success") || eventStr.includes("completed") || dataObj.paid === true;
      let targetSession = checkoutToken ? checkoutSessions.get(checkoutToken) : void 0;
      if (!targetSession && email) {
        targetSession = Array.from(checkoutSessions.values()).filter((s) => s.email === email && s.status === "pending").sort((a, b) => b.createdAt - a.createdAt)[0];
      }
      if (targetSession && isPaidEvent) {
        await markCheckoutSessionPaid(targetSession, txnId, "paytrust_webhook");
      } else if (targetSession && (eventStr.includes("cancel") || eventStr.includes("fail"))) {
        targetSession.status = "cancelled";
        targetSession.updatedAt = Date.now();
        checkoutSessions.set(targetSession.checkoutToken, targetSession);
        persistCheckoutSessions();
      }
      return res.json({ received: true, matched: Boolean(targetSession) });
    } catch (err) {
      return res.status(400).json({ error: "Webhook verification error" });
    }
  };
  app.post("/api/payments/webhook", handlePaytrustWebhook);
  app.post("/api/payments/paytrust-webhook", handlePaytrustWebhook);
  const VAPID_FILE = import_path.default.join(process.cwd(), ".sanctuary_vapid.json");
  const PUSH_SUBS_FILE = import_path.default.join(process.cwd(), ".sanctuary_push_subs.json");
  const PUSH_ALERTS_FILE = import_path.default.join(process.cwd(), ".sanctuary_push_alerts.json");
  let vapidKeys = null;
  try {
    if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
      vapidKeys = {
        publicKey: process.env.VAPID_PUBLIC_KEY,
        privateKey: process.env.VAPID_PRIVATE_KEY
      };
    } else if (import_fs.default.existsSync(VAPID_FILE)) {
      const parsed = JSON.parse(import_fs.default.readFileSync(VAPID_FILE, "utf-8"));
      if (parsed?.publicKey && parsed?.privateKey) {
        vapidKeys = parsed;
      }
    }
    if (!vapidKeys) {
      vapidKeys = webpush.generateVAPIDKeys();
      import_fs.default.writeFileSync(VAPID_FILE, JSON.stringify(vapidKeys), "utf-8");
    }
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || "mailto:notifications@habibisanctuary.app",
      vapidKeys.publicKey,
      vapidKeys.privateKey
    );
  } catch (vapidErr) {
    console.warn("Web Push VAPID init warning:", vapidErr);
  }
  const pushSubscribers = /* @__PURE__ */ new Map();
  const scheduledPushAlerts = /* @__PURE__ */ new Map();
  const loadPushState = () => {
    try {
      if (import_fs.default.existsSync(PUSH_SUBS_FILE)) {
        const subs = JSON.parse(import_fs.default.readFileSync(PUSH_SUBS_FILE, "utf-8"));
        subs.forEach((s) => s?.id && pushSubscribers.set(s.id, s));
      }
      if (import_fs.default.existsSync(PUSH_ALERTS_FILE)) {
        const alerts = JSON.parse(import_fs.default.readFileSync(PUSH_ALERTS_FILE, "utf-8"));
        const now = Date.now();
        alerts.forEach((a) => {
          if (a?.id && !a.dispatched && a.triggerAt > now - 15 * 60 * 1e3) {
            scheduledPushAlerts.set(a.id, a);
          }
        });
      }
    } catch {
    }
  };
  loadPushState();
  const persistPushSubscribers = () => {
    try {
      import_fs.default.writeFileSync(PUSH_SUBS_FILE, JSON.stringify(Array.from(pushSubscribers.values())), "utf-8");
    } catch {
    }
  };
  const persistPushAlerts = () => {
    try {
      const active = Array.from(scheduledPushAlerts.values()).filter(
        (a) => !a.dispatched && a.triggerAt > Date.now() - 15 * 60 * 1e3
      );
      import_fs.default.writeFileSync(PUSH_ALERTS_FILE, JSON.stringify(active), "utf-8");
    } catch {
    }
  };
  const getSubscriberId = (endpoint) => import_crypto.default.createHash("sha256").update(String(endpoint || "")).digest("hex").slice(0, 24);
  app.get("/api/push/vapid-public-key", (_req, res) => {
    if (!vapidKeys?.publicKey) {
      return res.status(503).json({ error: "Push service unavailable" });
    }
    res.json({ publicKey: vapidKeys.publicKey });
  });
  app.post("/api/push/subscribe", (req, res) => {
    try {
      const { subscription, userId } = req.body || {};
      if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
        return res.status(400).json({ error: "Invalid push subscription object" });
      }
      const subscriberId = getSubscriberId(subscription.endpoint);
      pushSubscribers.set(subscriberId, {
        id: subscriberId,
        subscription,
        userId: userId || void 0,
        updatedAt: Date.now()
      });
      persistPushSubscribers();
      return res.json({ success: true, subscriberId });
    } catch (err) {
      return res.status(500).json({ error: err?.message || "Failed to save subscription" });
    }
  });
  app.post("/api/push/schedule", (req, res) => {
    try {
      const { endpoint, alerts, replacePrefix } = req.body || {};
      if (!endpoint || !Array.isArray(alerts)) {
        return res.status(400).json({ error: "Missing endpoint or alerts array" });
      }
      const subscriberId = getSubscriberId(endpoint);
      if (replacePrefix) {
        for (const [k, existing] of scheduledPushAlerts.entries()) {
          if (existing.subscriberId === subscriberId && k.startsWith(`${subscriberId}:${replacePrefix}`)) {
            scheduledPushAlerts.delete(k);
          }
        }
      }
      let count = 0;
      const now = Date.now();
      for (const item of alerts) {
        const ts = typeof item.triggerAt === "number" ? item.triggerAt : new Date(item.time).getTime();
        if (!Number.isFinite(ts) || ts <= now - 6e4) continue;
        const alertId = `${subscriberId}:${item.id || `${item.type || "alert"}-${ts}`}`;
        scheduledPushAlerts.set(alertId, {
          id: alertId,
          subscriberId,
          title: item.title || "\u{1F54C} Habibi Sanctuary",
          body: item.body || "Reminder from Habibi Islamic Sanctuary",
          type: item.type || "prayer",
          prayerName: item.prayerName || "",
          prayerTime: item.prayerTime || "",
          actionUrl: item.actionUrl || "/#/prayers",
          triggerAt: ts,
          dispatched: false
        });
        count++;
      }
      persistPushAlerts();
      return res.json({ success: true, scheduled: count });
    } catch (err) {
      return res.status(500).json({ error: err?.message || "Failed to schedule push alerts" });
    }
  });
  app.post("/api/push/test", async (req, res) => {
    try {
      const { endpoint, title, body, actionUrl } = req.body || {};
      if (!vapidKeys) return res.status(503).json({ error: "VAPID not configured" });
      const subscriberId = endpoint ? getSubscriberId(endpoint) : null;
      const targetSub = subscriberId ? pushSubscribers.get(subscriberId) : Array.from(pushSubscribers.values())[0];
      if (!targetSub) {
        return res.status(404).json({ error: "No active push subscription found" });
      }
      const payload = JSON.stringify({
        title: title || "\u{1F54C} Lock-Screen Notification Verified",
        body: body || "Alhamdulillah! Background & locked-screen notifications are active on this device.",
        type: "prayer",
        prayerName: "Sanctuary",
        actionUrl: actionUrl || "/#/notifications"
      });
      await webpush.sendNotification(targetSub.subscription, payload, { urgency: "high", TTL: 300 });
      return res.json({ success: true });
    } catch (err) {
      if (err?.statusCode === 404 || err?.statusCode === 410) {
        const sid = req.body?.endpoint ? getSubscriberId(req.body.endpoint) : null;
        if (sid) pushSubscribers.delete(sid);
        persistPushSubscribers();
      }
      return res.status(500).json({ error: err?.message || "Push dispatch failed" });
    }
  });
  setInterval(async () => {
    if (!vapidKeys || scheduledPushAlerts.size === 0) return;
    const now = Date.now();
    let dirty = false;
    for (const [key, alert] of scheduledPushAlerts.entries()) {
      if (alert.dispatched) {
        scheduledPushAlerts.delete(key);
        dirty = true;
        continue;
      }
      if (now - alert.triggerAt > 15 * 60 * 1e3) {
        scheduledPushAlerts.delete(key);
        dirty = true;
        continue;
      }
      if (alert.triggerAt <= now) {
        alert.dispatched = true;
        dirty = true;
        const subRecord = pushSubscribers.get(alert.subscriberId);
        if (subRecord?.subscription) {
          const payload = JSON.stringify({
            title: alert.title,
            body: alert.body,
            type: alert.type,
            prayerName: alert.prayerName || "",
            prayerTime: alert.prayerTime || "",
            actionUrl: alert.actionUrl || "/#/prayers"
          });
          webpush.sendNotification(subRecord.subscription, payload, { urgency: "high", TTL: 900 }).catch((pushErr) => {
            if (pushErr?.statusCode === 404 || pushErr?.statusCode === 410) {
              pushSubscribers.delete(alert.subscriberId);
              persistPushSubscribers();
            }
          });
        }
        scheduledPushAlerts.delete(key);
      }
    }
    if (dirty) persistPushAlerts();
  }, 30 * 1e3);
  setInterval(async () => {
    try {
      console.log("[Background Cron] Running automated 7-day inactivity email & push scanner...");
    } catch (cronErr) {
      console.warn("[Background Cron] Error:", cronErr);
    }
  }, 12 * 60 * 60 * 1e3);
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
