import { UserStory } from '../types.ts';
import { getStoryCreatedMs } from './storyExpiry.ts';

export interface StoryGroup {
  key: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  userRole?: string;
  ringStyle?: string;
  /** Stories belonging to this single user, sorted chronologically (oldest -> newest). */
  stories: UserStory[];
  /** Seen status aligned 1:1 with `stories` array index. */
  seenFlags: boolean[];
  /** True if at least one story in this group has not been viewed yet. */
  hasUnseen: boolean;
  /** Index inside `stories` to open first (first unseen, or 0 if all seen). */
  firstUnseenIndex: number;
  /** Latest createdAt timestamp across this user's stories (for ordering groups). */
  latestCreatedMs: number;
  /** Combined views count across this user's active stories. */
  totalViews: number;
}

export function getStoryGroupKey(story: UserStory): string {
  const uid = String(story.userId || '').trim();
  if (uid) return uid;
  const name = String(story.userName || '').trim().toLowerCase();
  if (name) return `name:${name}`;
  return `story:${story.id}`;
}

export function groupStoriesByUser(
  stories: UserStory[],
  seenStoryIds: Set<string>,
  currentUserId?: string
): StoryGroup[] {
  const map = new Map<string, UserStory[]>();

  for (const story of stories) {
    if (!story) continue;
    const key = getStoryGroupKey(story);
    const list = map.get(key);
    if (list) {
      list.push(story);
    } else {
      map.set(key, [story]);
    }
  }

  const nowMs = Date.now();
  const groups: StoryGroup[] = [];

  for (const [key, list] of map.entries()) {
    // Sort chronologically (oldest -> newest) inside each person's ring
    const sorted = [...list].sort((a, b) => {
      const ta = getStoryCreatedMs(a.createdAt) || nowMs;
      const tb = getStoryCreatedMs(b.createdAt) || nowMs;
      return ta - tb;
    });

    const latest = sorted[sorted.length - 1];
    const seenFlags = sorted.map((s) => seenStoryIds.has(s.id));
    const firstUnseen = seenFlags.findIndex((seen) => !seen);
    const hasUnseen = firstUnseen !== -1;

    // Pick freshest non-empty avatar/role metadata from newest story backwards
    let userAvatar: string | undefined;
    let userRole: string | undefined;
    let userName = latest.userName || 'Spiritual Soul';
    let ringStyle = latest.ringStyle;
    for (let i = sorted.length - 1; i >= 0; i--) {
      const s = sorted[i];
      if (!userAvatar && s.userAvatar) userAvatar = s.userAvatar;
      if (!userRole && s.userRole) userRole = s.userRole;
      if (!userName && s.userName) userName = s.userName;
      if (!ringStyle && s.ringStyle) ringStyle = s.ringStyle;
    }

    const totalViews = sorted.reduce((sum, s) => sum + Number(s.viewsCount || 0), 0);
    const latestCreatedMs = getStoryCreatedMs(latest.createdAt) || nowMs;

    groups.push({
      key,
      userId: latest.userId || '',
      userName,
      userAvatar,
      userRole,
      ringStyle,
      stories: sorted,
      seenFlags,
      hasUnseen,
      firstUnseenIndex: hasUnseen ? firstUnseen : 0,
      latestCreatedMs,
      totalViews,
    });
  }

  // Sort: current user first (if present), then groups with unseen stories (newest first), then fully-seen (newest first)
  groups.sort((a, b) => {
    const aIsSelf = Boolean(currentUserId && a.userId && a.userId === currentUserId);
    const bIsSelf = Boolean(currentUserId && b.userId && b.userId === currentUserId);
    if (aIsSelf !== bIsSelf) return aIsSelf ? -1 : 1;
    if (a.hasUnseen !== b.hasUnseen) return a.hasUnseen ? -1 : 1;
    return b.latestCreatedMs - a.latestCreatedMs;
  });

  return groups;
}
