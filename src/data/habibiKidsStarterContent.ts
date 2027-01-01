import {
  KidsGameItem,
  KidsArabicLessonItem,
  KidsQuranItem,
  KidsSalahStepItem,
  KidsNasheedItem,
  KidsVideoItem,
  HabibiKidsService,
} from '../services/habibiKidsService.ts';

import { HABIBI_KIDS_40_GAMES } from './habibiKidsGamesPack.ts';
import {
  HABIBI_KIDS_DEFAULT_ARABIC,
  HABIBI_KIDS_DEFAULT_QURAN,
  HABIBI_KIDS_DEFAULT_SALAH,
} from './habibiKidsLearningDefaults.ts';

/**
 * Starter content pack loaded ONLY when an Administrator explicitly clicks
 * "Load Starter Library" in the Habibi Kids Admin Portal.
 * Games, Arabic, Quran, and Salah are already built-in defaults using
 * deterministic IDs, so syncing here makes them editable in Firestore
 * without creating duplicates.
 */

export const STARTER_KIDS_GAMES: Array<Omit<KidsGameItem, 'createdAt' | 'updatedAt'>> =
  HABIBI_KIDS_40_GAMES;

export const STARTER_ARABIC_LESSONS: Array<Omit<KidsArabicLessonItem, 'createdAt' | 'updatedAt'>> =
  HABIBI_KIDS_DEFAULT_ARABIC;

export const STARTER_QURAN_ITEMS: Array<Omit<KidsQuranItem, 'createdAt' | 'updatedAt'>> =
  HABIBI_KIDS_DEFAULT_QURAN;

export const STARTER_SALAH_STEPS: Array<Omit<KidsSalahStepItem, 'createdAt' | 'updatedAt'>> =
  HABIBI_KIDS_DEFAULT_SALAH;

export const STARTER_NASHEEDS: Array<Omit<KidsNasheedItem, 'id' | 'createdAt' | 'updatedAt'>> = [
  {
    title: 'Surah Al-Fatihah (Kids Listening)',
    artist: 'Mishary Rashid Alafasy',
    category: 'quran_recitation',
    playlist: 'Short Surahs Audio',
    duration: '0:46',
    ageRange: '4–12',
    audioUrl: 'https://server8.mp3quran.net/afs/001.mp3',
    description: 'Peaceful recitation of the Opening Surah for daily listening and gentle memorisation.',
    likes: 0,
    likesCount: 0,
    likedBy: [],
    order: 1,
    isPublished: true,
  },
  {
    title: 'Surah Al-Kawthar (Bedtime Recitation)',
    artist: 'Mishary Rashid Alafasy',
    category: 'bedtime_story',
    playlist: 'Peaceful Bedtime',
    duration: '0:20',
    ageRange: '4–10',
    audioUrl: 'https://server8.mp3quran.net/afs/108.mp3',
    description: 'Short calming Quran recitation perfect for children winding down before sleep.',
    likes: 0,
    likesCount: 0,
    likedBy: [],
    order: 2,
    isPublished: true,
  },
  {
    title: 'Surah Al-Asr (Daily Reminder Audio)',
    artist: 'Mishary Rashid Alafasy',
    category: 'islamic_audio',
    playlist: 'Good Manners',
    duration: '0:24',
    ageRange: '4–12',
    audioUrl: 'https://server8.mp3quran.net/afs/103.mp3',
    description: 'Reminds kids about faith, doing good deeds, truth, and patience.',
    likes: 0,
    likesCount: 0,
    likedBy: [],
    order: 3,
    isPublished: true,
  },
];

export const STARTER_KIDS_VIDEOS: Array<Omit<KidsVideoItem, 'id' | 'createdAt' | 'updatedAt'>> = [
  {
    title: 'Learn How to Make Wudu for Kids',
    description: 'A gentle, step-by-step illustrated lesson teaching children how to make Wudu cleanly and carefully.',
    speaker: 'Habibi Kids Library',
    category: 'Wudu & Salah',
    videoUrl: 'https://www.youtube.com/watch?v=y2z6P0vN2c8',
    duration: '4:30',
    ageRange: '4–10',
    likes: 0,
    likesCount: 0,
    likedBy: [],
    commentsCount: 0,
    views: 0,
    featured: true,
    order: 1,
    isPublished: true,
  },
];

export async function loadStarterHabibiKidsLibrary(adminUid?: string): Promise<number> {
  let count = 0;
  for (const g of STARTER_KIDS_GAMES) {
    await HabibiKidsService.saveGame({ ...g }, adminUid);
    count += 1;
  }
  for (const a of STARTER_ARABIC_LESSONS) {
    await HabibiKidsService.saveArabicLesson({ ...a });
    count += 1;
  }
  for (const q of STARTER_QURAN_ITEMS) {
    await HabibiKidsService.saveQuranItem({ ...q });
    count += 1;
  }
  for (const s of STARTER_SALAH_STEPS) {
    await HabibiKidsService.saveSalahStep({ ...s });
    count += 1;
  }
  for (const n of STARTER_NASHEEDS) {
    await HabibiKidsService.saveNasheed({ ...n });
    count += 1;
  }
  for (const v of STARTER_KIDS_VIDEOS) {
    await HabibiKidsService.saveVideo({ ...v });
    count += 1;
  }
  return count;
}
