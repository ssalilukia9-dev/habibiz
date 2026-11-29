import { apiFetch } from './api.ts';
import { auth } from './firebase.ts';

export interface RestUser {
  uid: string;
  email: string;
  displayName: string;
  hasanat: number;
  streak: number;
  createdAt?: string;
  bio?: string;
  bookmarks?: any[];
}

class RestDbClient {
  private static instance: RestDbClient;

  static getInstance() {
    if (!RestDbClient.instance) {
      RestDbClient.instance = new RestDbClient();
    }
    return RestDbClient.instance;
  }

  getToken(): string | null {
    return localStorage.getItem('custom-session-token');
  }

  private async getAuthHeaders(): Promise<Record<string, string>> {
    const restToken = this.getToken();
    if (restToken) {
      return { Authorization: `Bearer ${restToken}` };
    }
    try {
      const fbToken = await auth.currentUser?.getIdToken();
      if (fbToken) {
        return { Authorization: `Bearer ${fbToken}` };
      }
    } catch {}
    return {};
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  getUser(): RestUser | null {
    const raw = localStorage.getItem('custom-user-info');
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  async register(email: string, pass: string, displayName: string): Promise<RestUser> {
    const res = await apiFetch('/api/db/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pass, displayName })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to register account.');
    }

    localStorage.setItem('custom-session-token', data.token);
    localStorage.setItem('custom-user-info', JSON.stringify(data.user));
    localStorage.setItem('saved-auth-email', data.user.email);
    localStorage.setItem('local-session-active', 'true');

    return data.user;
  }

  async login(email: string, pass: string): Promise<RestUser> {
    const res = await apiFetch('/api/db/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pass })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to login.');
    }

    localStorage.setItem('custom-session-token', data.token);
    localStorage.setItem('custom-user-info', JSON.stringify(data.user));
    localStorage.setItem('saved-auth-email', data.user.email);
    localStorage.setItem('local-session-active', 'true');

    return data.user;
  }

  logout() {
    localStorage.removeItem('custom-session-token');
    localStorage.removeItem('custom-user-info');
    localStorage.removeItem('local-session-active');
  }

  async getProfile(): Promise<RestUser> {
    const token = this.getToken();
    if (!token) throw new Error('Not logged in');

    const res = await apiFetch('/api/db/user/profile', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to fetch custom profile');
    }

    localStorage.setItem('custom-user-info', JSON.stringify(data.user));
    return data.user;
  }

  async sync(hasanat: number, streak: number, bookmarks: any[], bio?: string, displayName?: string): Promise<boolean> {
    const token = this.getToken();
    if (!token) return false;

    try {
      const res = await apiFetch('/api/db/user/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ hasanat, streak, bookmarks, bio, displayName })
      });

      const data = await res.json();
      return res.ok && data.success;
    } catch (e) {
      console.warn("REST profile synchronization failed. Will retry on next update.", e);
      return false;
    }
  }

  // Social Feed Endpoints
  async addPost(content: string, category: string, image?: string | null, poll?: any, privacy: 'public' | 'friends' = 'public', bgStyle: string = 'default', caption?: string, customUser?: string, customUserId?: string): Promise<any> {
    const token = this.getToken();
    const storedUser = localStorage.getItem('salam_user_profile');
    const parsedUser = storedUser ? JSON.parse(storedUser) : null;
    const user = customUser || parsedUser?.displayName || 'Spiritual Soul';
    const userId = customUserId || parsedUser?.uid || localStorage.getItem('guest_user_id') || `guest-${Date.now()}`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await apiFetch('/api/db/feed/posts', {
      method: 'POST',
      headers,
      body: JSON.stringify({ content, category, image, poll, privacy, bgStyle, caption, user, userId })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to publish post');
    }
    return data;
  }

  async getPosts(): Promise<any[]> {
    const res = await apiFetch('/api/db/feed/posts', {
      method: 'GET'
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to fetch posts');
    }
    return data;
  }

  async votePost(postId: string, type: 'support' | 'reconsider', customUserId?: string): Promise<boolean> {
    const token = this.getToken();
    const storedUser = localStorage.getItem('salam_user_profile');
    const parsedUser = storedUser ? JSON.parse(storedUser) : null;
    const userId = customUserId || parsedUser?.uid || localStorage.getItem('guest_user_id') || `guest-voter`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await apiFetch('/api/db/feed/vote', {
      method: 'POST',
      headers,
      body: JSON.stringify({ postId, type, userId })
    });

    const data = await res.json();
    return res.ok && data.success;
  }

  async commentPost(postId: string, text: string, replyToCommentId?: string, replyToUser?: string, parentCommentId?: string, imageUrl?: string, imageCaption?: string, customUser?: string, customUserId?: string, customRole?: string): Promise<any> {
    const token = this.getToken();
    const storedUser = localStorage.getItem('salam_user_profile');
    const parsedUser = storedUser ? JSON.parse(storedUser) : null;
    const user = customUser || parsedUser?.displayName || 'Spiritual Seeker';
    const userId = customUserId || parsedUser?.uid || localStorage.getItem('guest_user_id') || `guest-${Date.now()}`;
    const userRole = customRole || parsedUser?.role || 'member';

    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await apiFetch(`/api/db/feed/posts/${postId}/comments`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ text, replyToCommentId, replyToUser, parentCommentId, imageUrl, imageCaption, user, userId, userRole })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to submit comment');
    }
    return data.comment;
  }

  async deletePost(postId: string): Promise<boolean> {
    const headers = await this.getAuthHeaders();
    const res = await apiFetch(`/api/db/feed/posts/${postId}`, {
      method: 'DELETE',
      headers
    });
    const data = await res.json();
    return res.ok && data.success;
  }

  async deleteComment(postId: string, commentId: string): Promise<boolean> {
    const headers = await this.getAuthHeaders();
    const res = await apiFetch(`/api/db/feed/posts/${postId}/comments/${commentId}`, {
      method: 'DELETE',
      headers
    });
    const data = await res.json();
    return res.ok && data.success;
  }

  async reactToComment(postId: string, commentId: string, reactionType: 'ameen' | 'heart' | 'like' = 'ameen', customUserId?: string): Promise<any> {
    const token = this.getToken();
    const storedUser = localStorage.getItem('salam_user_profile');
    const parsedUser = storedUser ? JSON.parse(storedUser) : null;
    const userId = customUserId || parsedUser?.uid || localStorage.getItem('guest_user_id') || `guest-reactor`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await apiFetch(`/api/db/feed/posts/${postId}/comments/${commentId}/react`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ reactionType, userId })
    });
    const data = await res.json();
    return res.ok && data.success;
  }

  // Spiritual Stories & Moments
  async getStories(): Promise<any[]> {
    const res = await apiFetch('/api/db/feed/stories', {
      method: 'GET'
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to fetch stories');
    }
    return data;
  }

  async addStory(storyData: {
    id?: string;
    mediaUrl: string;
    caption: string;
    ringStyle?: string;
    category?: string;
    ayahRef?: string;
    user?: string;
    userId?: string;
    userRole?: string;
    userAvatar?: string;
  }): Promise<any> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await apiFetch('/api/db/feed/stories', {
      method: 'POST',
      headers,
      body: JSON.stringify(storyData)
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to publish story');
    }
    return data;
  }

  async deleteStory(storyId: string): Promise<boolean> {
    const headers = await this.getAuthHeaders();
    const res = await apiFetch(`/api/db/feed/stories/${storyId}`, {
      method: 'DELETE',
      headers
    });
    const data = await res.json();
    return res.ok && data.success;
  }

  async likeStory(storyId: string, customUserId?: string): Promise<any> {
    const token = this.getToken();
    const res = await apiFetch(`/api/db/feed/stories/${storyId}/like`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ userId: customUserId })
    });
    const data = await res.json();
    return data;
  }

  async recordStoryView(storyId: string, viewerId?: string): Promise<any> {
    const token = this.getToken();
    const res = await apiFetch(`/api/db/feed/stories/${storyId}/view`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ viewerId })
    });
    return res.json().catch(() => ({ success: true }));
  }

  async getStoryComments(storyId: string): Promise<any[]> {
    const res = await apiFetch(`/api/db/feed/stories/${storyId}/comments`, {
      method: 'GET'
    });
    if (!res.ok) return [];
    const data = await res.json().catch(() => []);
    return Array.isArray(data) ? data : [];
  }

  async addStoryComment(storyId: string, payload: {
    id?: string;
    text: string;
    userId?: string;
    userName?: string;
    userAvatar?: string;
    userRole?: string;
  }): Promise<any> {
    const token = this.getToken();
    const res = await apiFetch(`/api/db/feed/stories/${storyId}/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      body: JSON.stringify(payload)
    });
    return res.json().catch(() => ({ success: false }));
  }

  async recordPostView(postId: string): Promise<void> {
    const token = this.getToken();
    await apiFetch(`/api/db/feed/posts/${postId}/view`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    }).catch(() => {});
  }

  // Chat Endpoints
  async getRooms(): Promise<any[]> {
    const res = await apiFetch('/api/db/chat/rooms', {
      method: 'GET'
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to fetch chat rooms');
    }
    return data;
  }

  async createRoom(title: string): Promise<any> {
    const token = this.getToken();
    if (!token) throw new Error('Not logged in');

    const res = await apiFetch('/api/db/chat/rooms', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ title })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to create room');
    }
    return data;
  }

  async getRoomMessages(roomId: string): Promise<any[]> {
    const res = await apiFetch(`/api/db/chat/rooms/${roomId}/messages`, {
      method: 'GET'
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to fetch room messages');
    }
    return data;
  }

  async sendRoomMessage(roomId: string, text: string, type: string = 'text'): Promise<any> {
    const token = this.getToken();
    if (!token) throw new Error('Not logged in');

    const res = await apiFetch(`/api/db/chat/rooms/${roomId}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ text, type })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to send message');
    }
    return data;
  }
}

export const restDbClient = RestDbClient.getInstance();
