// Silent recitation feedback engine (reading chimes/pings intentionally removed)
class TarteelAudioSynthesizer {
  warmUp() {
    // Intentionally silent — no audio context warm-up or ping chimes while reciting
  }

  playTone(_type: 'correct' | 'mistake' | 'advance' | 'detected' | 'complete') {
    // Intentionally silent — all recitation reading sounds disabled
  }
}

export const tarteelAudio = new TarteelAudioSynthesizer();

export interface ReciterProfile {
  id: string;
  name: string;
  arabicName: string;
  cdnId: string;
  cdnBitrate: number;
  everyAyahFolder: string;
  style: string;
  premium?: boolean;
}

export const RECITER_PROFILES: ReciterProfile[] = [
  { id: 'alafasy', name: 'Mishary Rashid Alafasy', arabicName: 'مشاري راشد العفاسي', cdnId: 'ar.alafasy', cdnBitrate: 128, everyAyahFolder: 'Alafasy_128kbps', style: 'Murattal' },
  { id: 'husary', name: 'Mahmoud Khalil Al-Husary', arabicName: 'محمود خليل الحصري', cdnId: 'ar.husary', cdnBitrate: 128, everyAyahFolder: 'Husary_128kbps', style: 'Master Tajweed' },
  { id: 'abdulbasit', name: 'Abdul Basit (Murattal)', arabicName: 'عبد الباسط عبد الصمد', cdnId: 'ar.abdulbasitmurattal', cdnBitrate: 192, everyAyahFolder: 'Abdul_Basit_Murattal_192kbps', style: 'Soulful Murattal' },
  { id: 'minshawi', name: 'Mohamed Siddiq Al-Minshawi', arabicName: 'محمد صديق المنشاوي', cdnId: 'ar.minshawi', cdnBitrate: 128, everyAyahFolder: 'Minshawy_Murattal_128kbps', style: 'Majestic & Deep' },
  { id: 'sudais', name: 'Abdur-Rahman As-Sudais', arabicName: 'عبد الرحمن السديس', cdnId: 'ar.abdurrahmaansudais', cdnBitrate: 192, everyAyahFolder: 'Abdurrahmaan_As-Sudais_192kbps', style: 'Haramain Pace', premium: true },
  { id: 'muaiqly', name: 'Maher Al-Muaiqly', arabicName: 'ماهر المعيقلي', cdnId: 'ar.mahermuaiqly', cdnBitrate: 128, everyAyahFolder: 'MaherAlMuaiqly128kbps', style: 'Serene & Clear', premium: true }
];

export function getReciterProfileAudioUrls(
  qariId: string,
  surahNumber: number,
  ayahInSurah: number,
  globalAyahNumber: number
): string[] {
  const profile = RECITER_PROFILES.find(r => r.id === qariId) || RECITER_PROFILES[0];
  const sPad = String(surahNumber).padStart(3, '0');
  const aPad = String(ayahInSurah).padStart(3, '0');
  const urls: string[] = [];

  if (profile.everyAyahFolder) {
    urls.push(`https://everyayah.com/data/${profile.everyAyahFolder}/${sPad}${aPad}.mp3`);
  }
  if (profile.cdnId && globalAyahNumber > 0) {
    urls.push(`https://cdn.islamic.network/quran/audio/${profile.cdnBitrate || 128}/${profile.cdnId}/${globalAyahNumber}.mp3`);
  }
  return Array.from(new Set(urls));
}
