import { HADITH_DATABASE } from '../data/hadiths.ts';
import { ALL_ADHKAR_CATEGORIES } from '../data/adhkarData.ts';
import { ALL_NAMES_OF_ALLAH } from '../data/namesOfAllahData.ts';

export type ResponseLengthMode = 'short' | 'long';

export function isOfflineNetworkError(err: any): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  if (!err) return false;
  const name = String(err?.name || '');
  const msg = String(err?.message || err || '').toLowerCase();
  return (
    name === 'AbortError' ||
    name === 'TypeError' ||
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed') ||
    msg.includes('err_internet_disconnected') ||
    msg.includes('err_network_changed') ||
    msg.includes('timed out')
  );
}

export function isEndpointUnavailableResponse(res: Response): boolean {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('text/html')) return true;
  return res.status === 404 || res.status === 405 || res.status === 502 || res.status === 504;
}

interface IslamicTopicGuide {
  id: string;
  title: string;
  keywords: string[];
  shortAnswer: string;
  verse?: {
    arabic: string;
    translation: string;
    reference: string;
  };
  hadith?: {
    arabic?: string;
    text: string;
    reference: string;
  };
  steps: string[];
  dua?: {
    arabic: string;
    transliteration: string;
    meaning: string;
  };
  scholarlyNote?: string;
}

const ISLAMIC_TOPIC_GUIDES: IslamicTopicGuide[] = [
  {
    id: 'salah',
    title: 'Salah, Khushu & Wudu',
    keywords: ['salah', 'prayer', 'pray', 'namaz', 'khushu', 'wudu', 'ablution', 'fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'tahajjud', 'witr', 'jumuah', 'friday', 'rakat', 'rakah', 'sujood', 'ruku', 'missed prayer', 'qada'],
    shortAnswer:
      'Salah is the direct pillar connecting your heart to Allah five times a day. Begin with calm Wudu, slow down your recitation with meaning, and linger in Sujood because you are closest to Allah while prostrating (Sahih Muslim 482).',
    verse: {
      arabic: 'وَأَقِمِ الصَّلَاةَ لِذِكْرِي',
      translation: 'And establish prayer for My remembrance.',
      reference: 'Surah Ta-Ha 20:14'
    },
    hadith: {
      arabic: 'أَقْرَبُ مَا يَكُونُ الْعَبْدُ مِنْ رَبِّهِ وَهُوَ سَاجِدٌ فَأَكْثِرُوا الدُّعَاءَ',
      text: 'The closest a servant comes to their Lord is during prostration (Sujood), so increase your supplication therein.',
      reference: 'Sahih Muslim (482)'
    },
    steps: [
      'Perform Wudu slowly as an act of spiritual renewal, knowing sins fall away with the water.',
      'Pause 10 seconds before Takbiratul Ihram to remind yourself that you are standing before Al-Malik (The King).',
      'Vary short Surahs you understand, and pause calmly between Ruku, standing, and both Sujoods (Tuma’ninah).',
      'Pray two quiet Rakahs of Tahajjud in the last third of the night or Sunnah Rawatib whenever you seek deeper closeness.'
    ],
    dua: {
      arabic: 'رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِن ذُرِّيَّتِي ۚ رَبَّنَا وَتَقَبَّلْ دُعَاءِ',
      transliteration: 'Rabbij-‘alnī muqīmaṣ-ṣalāti wa min dhurriyyatī, Rabbanā wa taqabbal du‘ā’.',
      meaning: 'My Lord, make me an establisher of prayer, and from my descendants. Our Lord, accept my supplication. (Surah Ibrahim 14:40)'
    },
    scholarlyNote:
      'Minor hand placements and whether Ameen is whispered or spoken aloud reflect authentic differences across the four Sunni Madhabs—focus first on presence of heart and valid pillars.'
  },
  {
    id: 'quran',
    title: 'Quran, Memorization (Hifz) & Tajweed',
    keywords: ['quran', 'kuran', 'surah', 'ayah', 'hifz', 'memorize', 'memorise', 'tajweed', 'recite', 'recitation', 'mushaf', 'fatihah', 'kursi', 'kahf', 'mulk', 'yasin', 'baqarah', 'tafsir'],
    shortAnswer:
      'The most beloved Quran routine to Allah is one done consistently, even if small. Memorize 3–5 ayahs after Fajr, listen repeatedly to a clear Qari for Tajweed accuracy, and recite them inside your daily Sunnah prayers to lock them in.',
    verse: {
      arabic: 'وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ',
      translation: 'And We have certainly made the Quran easy for remembrance, so is there any who will remember?',
      reference: 'Surah Al-Qamar 54:17'
    },
    hadith: {
      arabic: 'مَنْ قَرَأَ حَرْفًا مِنْ كِتَابِ اللَّهِ فَلَهُ بِهِ حَسَنَةٌ وَالْحَسَنَةُ بِعَشْرِ أَمْثَالِهَا',
      text: 'Whoever recites a single letter from the Book of Allah receives a good deed, and each good deed is multiplied tenfold.',
      reference: 'Jami` at-Tirmidhi (2910)'
    },
    steps: [
      'Protect a fixed 15-minute window daily (ideally right after Fajr) with one consistent Uthmani Mushaf.',
      'Listen to the verse 5 times from a steady Murattal reciter (e.g., Husary or Alafasy) before repeating aloud.',
      'Connect each memorized verse to the next by repeating the ending of Ayah 1 into the start of Ayah 2.',
      'Review yesterday’s lines and old juz portions (Muraja’ah) before adding new verses.'
    ],
    dua: {
      arabic: 'اللَّهُمَّ ارْحَمْنِي بِالْقُرْآنِ وَاجْعَلْهُ لِي إِمَامًا وَنُورًا وَهُدًى وَرَحْمَةً',
      transliteration: 'Allāhumma-rḥamnī bil-Qur’ān, waj-‘alhu lī imāman wa nūran wa hudan wa raḥmah.',
      meaning: 'O Allah, have mercy upon me through the Quran and make it my leader, light, guidance, and mercy.'
    }
  },
  {
    id: 'patience_anxiety',
    title: 'Patience (Sabr), Anxiety & Comfort in Hardship',
    keywords: ['anxiety', 'anxious', 'sad', 'stress', 'stressed', 'depressed', 'hardship', 'worry', 'worried', 'fear', 'overwhelmed', 'sabr', 'patience', 'pain', 'grief', 'lonely', 'crying', 'test', 'trial', 'ease'],
    shortAnswer:
      'With every hardship Allah promises twofold ease (Surah Ash-Sharh 94:5-6). Pour your worry into Dua, keep up Istighfar, and rest assured that Allah does not burden a soul beyond what it can bear (2:286).',
    verse: {
      arabic: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
      translation: 'Unquestionably, by the remembrance of Allah hearts find tranquility.',
      reference: 'Surah Ar-Ra‘d 13:28'
    },
    hadith: {
      arabic: 'عَجَبًا لِأَمْرِ الْمُؤْمِنِ إِنَّ أَمْرَهُ كُلَّهُ خَيْرٌ',
      text: 'How wonderful is the affair of the believer, for all of their affairs are good: if blessed they show gratitude, and if tested they show patience—and both are good for them.',
      reference: 'Sahih Muslim (2999)'
    },
    steps: [
      'Recite "Hasbunallahu wa ni‘mal-Wakīl" calmly while exhaling tension.',
      'Recite the Prophet’s dua for anxiety (Allāhumma innī a‘ūdhu bika minal-hammi wal-ḥazan) morning and evening.',
      'Take one small practical action you can control today, then consciously hand the outcome to Allah (Tawakkul).',
      'Stay gentle with yourself and reach out to trusted loved ones or care professionals when overwhelmed.'
    ],
    dua: {
      arabic: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَأَعُوذُ بِكَ مِنَ الْعَجْزِ وَالْكَسَلِ',
      transliteration: 'Allāhumma innī a‘ūdhu bika minal-hammi wal-ḥazan, wa a‘ūdhu bika minal-‘ajzi wal-kasal.',
      meaning: 'O Allah, I seek refuge in You from anxiety and sorrow, and I seek refuge in You from weakness and laziness. (Sahih Bukhari 6369)'
    }
  },
  {
    id: 'tawbah_istighfar',
    title: 'Repentance (Tawbah), Forgiveness & Istighfar',
    keywords: ['tawbah', 'repent', 'repentance', 'sin', 'sins', 'forgive', 'forgiveness', 'istighfar', 'astaghfirullah', 'guilt', 'shame', 'mercy', 'rahmah', 'mistake'],
    shortAnswer:
      'Never despair of Allah’s mercy—He forgives all sins when a servant turns back sincerely (Surah Az-Zumar 39:53). Feel sincere regret, stop the wrong, intend never to return, and ask Allah to replace your faults with light.',
    verse: {
      arabic: 'قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا',
      translation: 'Say, "O My servants who have transgressed against themselves, do not despair of the mercy of Allah. Indeed, Allah forgives all sins."',
      reference: 'Surah Az-Zumar 39:53'
    },
    hadith: {
      arabic: 'التَّائِبُ مِنَ الذَّنْبِ كَمَنْ لَا ذَنْبَ لَهُ',
      text: 'The one who sincerely repents from sin is like one who never sinned at all.',
      reference: 'Sunan Ibn Majah (4250)'
    },
    steps: [
      'Perform two Rakahs of Salat al-Tawbah immediately after slipping.',
      'Follow any slip with an immediate good deed—giving a little Sadaqah, saying Istighfar, or kindness to someone—as good deeds erase bad ones (11:114).',
      'If a wrong involved another person’s rights or property, gently apologize or return their right if safe and possible.',
      'Recite Sayyidul Istighfar morning and evening with certainty.'
    ],
    dua: {
      arabic: 'رَبَّنَا ظَلَمْنَا أَنفُسَنَا وَإِن لَّمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ',
      transliteration: 'Rabbanā ẓalamnā anfusanā wa in lam taghfir lanā wa tarḥamnā lanakūnanna minal-khāsirīn.',
      meaning: 'Our Lord, we have wronged ourselves, and if You do not forgive us and have mercy upon us, we will surely be among the losers. (Surah Al-A‘raf 7:23)'
    }
  },
  {
    id: 'rizq_charity',
    title: 'Halal Provision (Rizq), Zakat & Charity (Sadaqah)',
    keywords: ['rizq', 'wealth', 'money', 'job', 'work', 'business', 'halal', 'haram', 'zakat', 'sadaqah', 'charity', 'debt', 'provision', 'barakah', 'success'],
    shortAnswer:
      'True Barakah comes from lawful (Halal) earnings, gratitude, maintaining family ties, and quiet charity. Allah promises that wealth never decreases through Sadaqah (Sahih Muslim 2588), and Taqwa opens unexpected doors of provision (65:2-3).',
    verse: {
      arabic: 'وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا ۝ وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ',
      translation: 'And whoever fears Allah—He will make for him a way out, and will provide for him from where he does not expect.',
      reference: 'Surah At-Talaq 65:2-3'
    },
    hadith: {
      arabic: 'مَا نَقَصَتْ صَدَقَةٌ مِنْ مَالٍ',
      text: 'Charity does not in any way decrease wealth.',
      reference: 'Sahih Muslim (2588)'
    },
    steps: [
      'Pray Fajr on time and begin work early, as the Prophet ﷺ asked Allah to bless the early mornings of his Ummah.',
      'Keep every contract and income strictly Halal—even small integrity invites lasting Barakah.',
      'Give a consistent daily or weekly Sadaqah (even a small amount, smile, or helping word) and fulfill obligatory Zakat once savings pass Nisab for one lunar year.',
      'Maintain regular Istighfar, as Surah Nuh (71:10-12) ties seeking forgiveness directly to abundant provision.'
    ],
    dua: {
      arabic: 'اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ، وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ',
      transliteration: 'Allāhumma-kfinī bi-ḥalālika ‘an ḥarāmik, wa aghninī bi-faḍlika ‘amman siwāk.',
      meaning: 'O Allah, suffice me with what You have made lawful against what You have forbidden, and enrich me by Your bounty from needing anyone besides You. (Jami` at-Tirmidhi 3563)'
    }
  },
  {
    id: 'ramadan_fasting',
    title: 'Fasting (Sawm), Ramadan & Laylatul Qadr',
    keywords: ['ramadan', 'ramazan', 'fast', 'fasting', 'sawm', 'suhoor', 'sehri', 'iftar', 'laylatul qadr', 'eid', 'shawwal', 'arafah', 'ashura', 'monday', 'thursday'],
    shortAnswer:
      'Fasting trains the soul in Taqwa (God-consciousness) and self-restraint (2:183). Eat a blessed Suhoor, break your fast promptly at Maghrib with dates or water, guard your tongue, and make heartfelt Dua right before Iftar.',
    verse: {
      arabic: 'يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ كَمَا كُتِبَ عَلَى الَّذِينَ مِن قَبْلِكُمْ لَعَلَّكُمْ تَتَّقُونَ',
      translation: 'O you who believe, fasting is prescribed for you as it was prescribed for those before you, that you may attain Taqwa.',
      reference: 'Surah Al-Baqarah 2:183'
    },
    hadith: {
      arabic: 'مَنْ صَامَ رَمَضَانَ إِيمَانًا وَاحْتِسَابًا غُفِرَ لَهُ مَا تَقَدَّمَ مِنْ ذَنْبِهِ',
      text: 'Whoever fasts Ramadan out of sincere faith and hoping for reward from Allah will have their past sins forgiven.',
      reference: 'Sahih Bukhari (38)'
    },
    steps: [
      'Form a sincere intention (Niyyah) before Fajr for obligatory fasts.',
      'Do not skip Suhoor—even a sip of water carries blessing.',
      'Beyond Ramadan, enjoy optional Sunnah fasts on Mondays and Thursdays, the White Days (13th, 14th, 15th of the Hijri month), and the Day of Arafah.'
    ],
    dua: {
      arabic: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
      transliteration: 'Allāhumma innaka ‘Afuwwun tuḥibbul-‘afwa fa‘fu ‘annī.',
      meaning: 'O Allah, You are Most Pardoning and You love to pardon, so pardon me. (Jami` at-Tirmidhi 3513)'
    }
  },
  {
    id: 'family_character',
    title: 'Parents, Family, Marriage & Prophetic Character (Akhlaq)',
    keywords: ['parent', 'parents', 'mother', 'father', 'mom', 'dad', 'family', 'marriage', 'wife', 'husband', 'spouse', 'children', 'kids', 'anger', 'kindness', 'manners', 'akhlaq', 'friend', 'neighbor', 'brother', 'sister'],
    shortAnswer:
      'The Prophet ﷺ taught that the best among believers are those with the best character and greatest kindness toward their families (Tirmidhi 3895). Speak softly to parents, forgive quickly, and control anger with Wudu or changing posture.',
    verse: {
      arabic: 'وَقَضَىٰ رَبُّكَ أَلَّا تَعْبُدُوا إِلَّا إِيَّاهُ وَبِالْوَالِدَيْنِ إِحْسَانًا',
      translation: 'And your Lord has decreed that you worship none but Him, and that you be dutiful and kind to parents.',
      reference: 'Surah Al-Isra 17:23'
    },
    hadith: {
      arabic: 'خَيْرُكُمْ خَيْرُكُمْ لِأَهْلِهِ وَأَنَا خَيْرُكُمْ لِأَهْلِي',
      text: 'The best of you are those who are best to their families, and I am the best among you to my family.',
      reference: 'Jami` at-Tirmidhi (3895)'
    },
    steps: [
      'Lower your voice and guard against even an exasperated "Uff" when parents are tired or repetitive (17:23).',
      'When anger rises, seek refuge in Allah from Shaytan, pause silently, sit or lie down, and rinse with cool water.',
      'Show active appreciation (Shukr) inside your home—thank people for small daily acts and surprise loved ones with kind gifts.'
    ],
    dua: {
      arabic: 'رَّبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
      transliteration: 'Rabbir-ḥamhumā kamā rabbayānī ṣaghīrā.',
      meaning: 'My Lord, have mercy upon both of them as they brought me up when I was small. (Surah Al-Isra 17:24)'
    }
  },
  {
    id: 'dua_dhikr',
    title: 'Daily Duas, Morning/Evening Adhkar & Tasbih',
    keywords: ['dua', 'duas', 'supplication', 'dhikr', 'zikr', 'adhkar', 'azkar', 'tasbih', 'subhanallah', 'alhamdulillah', 'allahu akbar', 'salawat', 'durood', 'morning', 'evening', 'sleep', 'nightmare'],
    shortAnswer:
      'Consistent morning and evening Adhkar plus Salawat upon Prophet Muhammad ﷺ act as a daily shield of peace for the heart. Praise Allah first, send Salawat, ask earnestly for both Dunya and Akhirah, and repeat key phrases in sets of 33 or 100.',
    verse: {
      arabic: 'وَقَالَ رَبُّكُمُ ادْعُونِي أَسْتَجِبْ لَكُمْ',
      translation: 'And your Lord says, "Call upon Me; I will respond to you."',
      reference: 'Surah Ghafir 40:60'
    },
    hadith: {
      arabic: 'كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ ثَقِيلَتَانِ فِي الْمِيزَانِ حَبِيبَتَانِ إِلَى الرَّحْمَنِ: سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
      text: 'Two words are light on the tongue, heavy on the Scale, and beloved to the Most Merciful: SubhanAllahi wa bihamdihi, SubhanAllahil-Adheem.',
      reference: 'Sahih Bukhari (6406)'
    },
    steps: [
      'Recite Ayat al-Kursi and the 3 Quls after every obligatory prayer and before sleep.',
      'Begin every Dua by praising Allah (Alhamdulillah) and sending peace and blessings upon the Prophet ﷺ (Salawat).',
      'Use Habibi Sanctuary’s Tasbih counter to keep track of 33x SubhanAllah, 33x Alhamdulillah, 34x Allahu Akbar after Salah.'
    ],
    dua: {
      arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
      transliteration: 'Rabbanā ātinā fid-dunyā ḥasanatan wa fil-ākhirati ḥasanatan wa qinā ‘adhāban-nār.',
      meaning: 'Our Lord, grant us good in this world and good in the Hereafter, and protect us from the punishment of the Fire. (Surah Al-Baqarah 2:201)'
    }
  },
  {
    id: 'pillars_iman',
    title: 'Five Pillars of Islam, Iman & Allah’s Names',
    keywords: ['islam', 'muslim', 'iman', 'faith', 'shahadah', 'pillars', 'tawheed', 'allah', 'prophet', 'muhammad', 'seerah', 'sunnah', 'hajj', 'umrah', 'aqeedah', 'names of allah', 'asma'],
    shortAnswer:
      'Islam rests on five pillars—Shahadah, Salah, Zakat, fasting Ramadan, and Hajj if able—while Iman anchors the heart in belief in Allah, His angels, books, messengers, the Last Day, and divine decree (Qadr). Knowing Allah’s 99 Names deepens love and trust in Him.',
    verse: {
      arabic: 'لَيْسَ الْبِرَّ أَن تُوَلُّوا وُجُوهَكُمْ قِبَلَ الْمَشْرِقِ وَالْمَغْرِبِ وَلَٰكِنَّ الْبِرَّ مَنْ آمَنَ بِاللَّهِ وَالْيَوْمِ الْآخِرِ',
      translation: 'Righteousness is not merely turning your faces toward east or west, but true righteousness is in one who believes in Allah, the Last Day, the angels, the Book, and the prophets.',
      reference: 'Surah Al-Baqarah 2:177'
    },
    hadith: {
      arabic: 'بُنِيَ الْإِسْلَامُ عَلَى خَمْسٍ',
      text: 'Islam is built upon five pillars: testifying there is no deity worthy of worship except Allah and Muhammad is His Messenger, establishing prayer, giving Zakat, Hajj to the House, and fasting Ramadan.',
      reference: 'Sahih Bukhari (8)'
    },
    steps: [
      'Renew your Shahadah with full love and sincerity in your morning prayers.',
      'Study one Name of Allah per day (for example Ar-Rahman, Al-Wadud, Al-Latif, Al-Mujib) and call upon Him using that Name in Dua.',
      'Read small daily chapters of the Seerah (life of Prophet Muhammad ﷺ) to turn love into lived Sunnah.'
    ],
    dua: {
      arabic: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ',
      transliteration: 'Yā Muqallibal-qulūb, thabbit qalbī ‘alā dīnik.',
      meaning: 'O Turner of hearts, keep my heart steadfast upon Your religion. (Jami` at-Tirmidhi 2140)'
    }
  },
  {
    id: 'marriage_relationships',
    title: 'Marriage, Relationships & Healthy Communication',
    keywords: [
      'relationship', 'relationships', 'spouse', 'wife', 'husband', 'partner', 'nikah',
      'marriage conflict', 'arguing', 'argument', 'fight', 'fighting', 'trust', 'jealous',
      'betrayal', 'cheated', 'unheard', 'ignored', 'misunderstood', 'in-laws', 'inlaws',
      'choosing a spouse', 'finding a spouse', 'love', 'romance', 'respect', 'communication'
    ],
    shortAnswer:
      'Strong relationships are built on mercy (Rahmah), tranquility (Sakinah), active listening, and gentle speech—never winning an argument. Pause when emotions run hot, use "I feel" statements instead of blame, assume the best (Husn al-Zann), and pray two quiet moments of Dua for each other.',
    verse: {
      arabic: 'وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً',
      translation: 'And of His signs is that He created for you from yourselves mates that you may find tranquility in them; and He placed between you affection and mercy.',
      reference: 'Surah Ar-Rum 30:21'
    },
    hadith: {
      arabic: 'خَيْرُكُمْ خَيْرُكُمْ لِأَهْلِهِ وَأَنَا خَيْرُكُمْ لِأَهْلِي',
      text: 'The best of you are those who are best to their families, and I am the best of you to my family.',
      reference: 'Jami` at-Tirmidhi (3895)'
    },
    steps: [
      'Take a 20-minute cooling-off pause when tempers rise, agreeing to return and talk calmly rather than walking away silently.',
      'Listen to understand before replying—repeat back what you heard ("So what hurt you most was…") so the other person feels genuinely seen.',
      'Replace criticism ("You never…") with clear, kind requests ("I feel overwhelmed when…, could we try…?").',
      'If choosing a spouse, prioritize steady Deen, kindness under stress, honesty, and emotional maturity—then pray Salat al-Istikhara.',
      'If trust has been broken or safety feels compromised, seek wise family mediation, a licensed Muslim counselor, and protect your dignity.'
    ],
    dua: {
      arabic: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
      transliteration: 'Rabbanā hab lanā min azwājinā wa dhurriyyātinā qurrata a‘yunin waj-‘alnā lil-muttaqīna imāmā.',
      meaning: 'Our Lord, grant us from among our spouses and offspring comfort to our eyes and make us an example for the righteous. (Surah Al-Furqan 25:74)'
    },
    scholarlyNote:
      'Kindness and patience never require tolerating ongoing abuse or harm—in Islam, protecting your safety and seeking trusted help is wise and encouraged.'
  },
  {
    id: 'heartbreak_divorce',
    title: 'Heartbreak, Divorce & Healing to Move On',
    keywords: [
      'heartbreak', 'heartbroken', 'breakup', 'broke up', 'divorce', 'divorced', 'separation',
      'moving on', 'move on', 'ex', 'rejected', 'rejection', 'unrequited', 'lost love',
      'let go', 'letting go', 'miss him', 'miss her', 'cheating', 'betrayed'
    ],
    shortAnswer:
      'Heartbreak aches because your heart sincerely cared, and healing takes gentle time—not rushing. Grieve honestly before Allah, stop checking old messages or profiles, lean on caring people, and trust that what Allah removes makes room for something healthier and calmer.',
    verse: {
      arabic: 'وَعَسَىٰ أَن تَكْرَهُوا شَيْئًا وَهُوَ خَيْرٌ لَّكُمْ ۖ وَعَسَىٰ أَن تُحِبُّوا شَيْئًا وَهُوَ شَرٌّ لَّكُمْ',
      translation: 'Perhaps you dislike a thing and it is good for you; and perhaps you love a thing and it is bad for you. And Allah knows, while you know not.',
      reference: 'Surah Al-Baqarah 2:216'
    },
    hadith: {
      arabic: 'اللَّهُمَّ أْجُرْنِي فِي مُصِيبَتِي وَأَخْلِفْ لِي خَيْرًا مِنْهَا',
      text: 'Whoever says when struck by calamity: "O Allah, reward me in my affliction and replace it for me with something better," Allah will replace it with something better.',
      reference: 'Sahih Muslim (918)'
    },
    steps: [
      'Give yourself permission to feel sad without blaming yourself for every outcome—say "Qaddarallahu wa ma sha’a fa’al" (Allah decreed and did as He willed).',
      'Create clean emotional space: mute/archive old chats and photos for 30 days so wounds can actually close instead of reopening daily.',
      'Rebuild one small daily anchor for *you*: a morning walk, Quran audio, journaling, a meal with family, or learning a new skill.',
      'Remember that Allah never wastes sincere love or integrity—He heals what people break and can send better than what left.'
    ],
    dua: {
      arabic: 'اللَّهُمَّ أْجُرْنِي فِي مُصِيبَتِي وَأَخْلِفْ لِي خَيْرًا مِنْهَا',
      transliteration: 'Allāhumma-’jurnī fī muṣībatī wa akhlif lī khayran minhā.',
      meaning: 'O Allah, reward me in my hardship and replace it with something better for me. (Sahih Muslim 918)'
    }
  },
  {
    id: 'loneliness_friendship',
    title: 'Loneliness, Friendship & Feeling Left Out',
    keywords: [
      'lonely', 'loneliness', 'alone', 'isolated', 'no friends', 'friends', 'friendship',
      'left out', 'excluded', 'fake friends', 'betrayed by friend', 'homesick', 'nobody cares',
      'empty', 'company', 'social anxiety', 'belonging'
    ],
    shortAnswer:
      'Loneliness hurts deeply, especially when it feels like nobody notices—yet you are never truly unseen: Allah is closer to you than your jugular vein (50:16). Start by offering one small, low-pressure hello to a masjid circle, family member, or kind friend, and invest in spaces where hearts remember Allah.',
    verse: {
      arabic: 'وَنَحْنُ أَقْرَبُ إِلَيْهِ مِنْ حَبْلِ الْوَرِيدِ',
      translation: 'And We are closer to him than his jugular vein.',
      reference: 'Surah Qaf 50:16'
    },
    hadith: {
      arabic: 'الْمَرْءُ عَلَى دِينِ خَلِيلِهِ فَلْيَنْظُرْ أَحَدُكُمْ مَنْ يُخَالِلُ',
      text: 'A person follows the way of their close friend, so let each of you look carefully at whom they befriend.',
      reference: 'Sunan Abi Dawud (4833)'
    },
    steps: [
      'Talk honestly to Allah in quiet Sujood or late evening—unfiltered, in your own words, like speaking to the One who knows your heart completely.',
      'Send one warm message today to someone you miss or join a weekly community activity (Quran circle, volunteering, fitness group, or study group).',
      'Quality beats quantity: even one sincere, kind friend who reminds you of goodness is worth ten shallow friendships.',
      'Be gently active in Habibi Sanctuary’s community spaces—NoorTalk or Habibi Chat—whenever you want wholesome Muslim company.'
    ],
    dua: {
      arabic: 'رَبِّ لَا تَذَرْنِي فَرْدًا وَأَنتَ خَيْرُ الْوَارِثِينَ',
      transliteration: 'Rabbi lā tadharnī fardan wa Anta khayrul-wārithīn.',
      meaning: 'My Lord, do not leave me alone, and You are the best of inheritors. (Surah Al-Anbiya 21:89)'
    }
  },
  {
    id: 'boundaries_toxic',
    title: 'Toxic People, Healthy Boundaries & Conflict Resolution',
    keywords: [
      'toxic', 'boundary', 'boundaries', 'manipulative', 'manipulation', 'narcissist',
      'gaslight', 'disrespect', 'disrespected', 'bully', 'bullying', 'gossip', 'backbiting',
      'drama', 'conflict', 'cut off', 'distance', 'people pleasing', 'saying no'
    ],
    shortAnswer:
      'Setting calm, firm boundaries is not harshness—it protects your heart so you can stay kind without resentment. Keep your tone dignified, limit access to people who repeatedly drain or disrespect you, and avoid mirroring gossip or cruelty.',
    verse: {
      arabic: 'وَإِذَا خَاطَبَهُمُ الْجَاهِلُونَ قَالُوا سَلَامًا',
      translation: 'And when the ignorant address them harshly, they say words of peace.',
      reference: 'Surah Al-Furqan 25:63'
    },
    hadith: {
      arabic: 'لَا ضَرَرَ وَلَا ضِرَارَ',
      text: 'There should be neither harming nor reciprocating harm.',
      reference: 'Sunan Ibn Majah (2340)'
    },
    steps: [
      'Use brief, calm boundaries without over-explaining: "I love speaking with you, but I’m not comfortable discussing that," or "I need a quiet evening today."',
      'Don’t take the bait during heated arguments—step back, lower your voice, and protect your peace.',
      'Step down exposure thoughtfully: you can maintain polite Salam and basic courtesy while choosing not to share personal vulnerabilities with unsafe people.',
      'Never feel guilty for protecting your mental health, faith, and time—they are trusts (Amanah) from Allah.'
    ],
    dua: {
      arabic: 'رَبَّنَا افْتَحْ بَيْنَنَا وَبَيْنَ قَوْمِنَا بِالْحَقِّ وَأَنتَ خَيْرُ الْفَاتِحِينَ',
      transliteration: 'Rabbanā-ftaḥ baynanā wa bayna qawminā bil-ḥaqqi wa Anta khayrul-fātiḥīn.',
      meaning: 'Our Lord, decide between us and our people in truth, and You are the best of those who give decision. (Surah Al-A‘raf 7:89)'
    }
  },
  {
    id: 'burnout_work_study',
    title: 'Burnout, Overwhelm, Work & Study Stress',
    keywords: [
      'burnout', 'burned out', 'burnt out', 'overwhelmed', 'exhausted', 'work stress',
      'study', 'studying', 'exam', 'exams', 'school', 'college', 'university', 'homework',
      'deadline', 'career', 'job stress', 'boss', 'tired', 'no energy', 'drained'
    ],
    shortAnswer:
      'When everything feels urgent, rest and simplification are your reset button. Taking care of your body is an Amanah—sleep properly, shrink today’s list to just 3 realistic priorities, work in focused 25-minute blocks, and ask Allah to put Barakah into your time.',
    verse: {
      arabic: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
      translation: 'Allah does not charge a soul except with that within its capacity.',
      reference: 'Surah Al-Baqarah 2:286'
    },
    hadith: {
      arabic: 'إِنَّ لِنَفْسِكَ عَلَيْكَ حَقًّا، وَلِرَبِّكَ عَلَيْكَ حَقًّا',
      text: 'Indeed, your own self has a right over you, and your Lord has a right over you—so give each their due right.',
      reference: 'Sahih Bukhari (1968)'
    },
    steps: [
      'Brain-dump everything spinning in your head onto paper, then circle only the ONE most important task for the next hour.',
      'Try the 25/5 rhythm: say *Bismillah*, focus 25 minutes with your phone in another room, then take a 5-minute stretch/water break.',
      'Use early mornings (right after Fajr) for your hardest thinking or studying—your mind is clearest and the Prophet ﷺ prayed for Barakah in early hours.',
      'Protect sleep, hydration, and light movement; pushing through severe exhaustion usually lowers focus and invites despair.'
    ],
    dua: {
      arabic: 'رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي',
      transliteration: 'Rabbi-shraḥ lī ṣadrī wa yassir lī amrī.',
      meaning: 'My Lord, expand my chest for me and ease my task for me. (Surah Ta-Ha 20:25-26)'
    }
  },
  {
    id: 'financial_hardship',
    title: 'Financial Hardship, Debt & Unemployment',
    keywords: [
      'broke', 'debt', 'loans', 'rent', 'bills', 'unemployed', 'no job', 'fired', 'laid off',
      'job search', 'interview', 'poor', 'financial', 'struggling with money', 'can not afford',
      'cannot afford', 'salary', 'business failing', 'loss of money'
    ],
    shortAnswer:
      'Financial pressure can make your chest feel tight, yet your Rizq is already written and protected by Ar-Razzaq. Pair practical steps—tracking every expense, communicating honestly with creditors, and applying steadily—with consistent Istighfar and the Prophetic dua for freedom from debt.',
    verse: {
      arabic: 'وَمَا مِن دَابَّةٍ فِي الْأَرْضِ إِلَّا عَلَى اللَّهِ رِزْقُهَا',
      translation: 'And there is no creature on earth but that upon Allah is its provision.',
      reference: 'Surah Hud 11:6'
    },
    hadith: {
      arabic: 'اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ',
      text: 'The Prophet ﷺ taught a man burdened by debt to say: "O Allah, suffice me with what You have made lawful against what You have forbidden, and enrich me by Your bounty from needing anyone besides You."',
      reference: 'Jami` at-Tirmidhi (3563)'
    },
    steps: [
      'Stabilize the basics first: list essential needs (food, housing, utilities), pause non-essential spending, and talk proactively to landlords/creditors about payment plans.',
      'Commit to small daily job/income outreach (even 2–3 tailored applications or skill-building hours per day) rather than waiting for motivation.',
      'Keep every penny strictly Halal and avoid interest-based traps when looking for relief; ask trusted community members for referrals or short-term interest-free support (Qard Hasan).',
      'Recite Istighfar daily and give even a tiny Sadaqah—Surah Nuh (71:10-12) connects forgiveness directly with opening doors of provision.'
    ],
    dua: {
      arabic: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْمَأْثَمِ وَالْمَغْرَمِ',
      transliteration: 'Allāhumma innī a‘ūdhu bika minal-ma’thami wal-maghram.',
      meaning: 'O Allah, I seek refuge in You from sin and from heavy debt. (Sahih Bukhari 832)'
    }
  },
  {
    id: 'grief_loss',
    title: 'Grief, Loss & Bereavement',
    keywords: [
      'died', 'death', 'passed away', 'funeral', 'lost my mom', 'lost my dad', 'lost my mother',
      'lost my father', 'lost a loved one', 'bereavement', 'mourning', 'miss my', 'grieving',
      'janazah', 'grave', 'losing someone'
    ],
    shortAnswer:
      'I am deeply sorry for your loss. *Inna lillahi wa inna ilayhi raji’un.* Tears are mercy, not weakness—even Prophet Muhammad ﷺ wept when losing loved ones. Let grief come in waves, care for your basic needs, and honor their memory with Sadaqah Jariyah and Dua.',
    verse: {
      arabic: 'الَّذِينَ إِذَا أَصَابَتْهُم مُّصِيبَةٌ قَالُوا إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ',
      translation: 'Who, when disaster strikes them, say: "Indeed we belong to Allah, and indeed to Him we will return."',
      reference: 'Surah Al-Baqarah 2:156'
    },
    hadith: {
      arabic: 'إِنَّ الْعَيْنَ تَدْمَعُ وَالْقَلْبَ يَحْزَنُ وَلَا نَقُولُ إِلَّا مَا يَرْضَى رَبُّنَا',
      text: 'The eyes shed tears and the heart grieves, yet we say only what pleases our Lord.',
      reference: 'Sahih Bukhari (1303)'
    },
    steps: [
      'Do not rush grief or force positivity—it is healthy to cry, rest, and lean on trusted relatives or friends.',
      'Send ongoing benefit (Sadaqah Jariyah) in your loved one’s name: feeding someone, planting a tree, sharing useful Islamic knowledge, or donating clean water.',
      'Make gentle daily Dua asking Allah to widen their grave, illuminate it with light, and reunite you in Jannatul Firdaus.',
      'Focus on one small thing at a time: eat, hydrate, pray when able, and step outside for fresh air.'
    ],
    dua: {
      arabic: 'اللَّهُمَّ اغْفِرْ لَهُ وَارْحَمْهُ وَعَافِهِ وَاعْفُ عَنْهُ وَأَكْرِمْ نُزُلَهُ',
      transliteration: 'Allāhumma-ghfir lahu warḥamhu wa ‘āfihi wa‘fu ‘anhu wa akrim nuzulah.',
      meaning: 'O Allah, forgive them, have mercy on them, grant them peace, pardon them, and honor their dwelling. (Sahih Muslim 963)'
    }
  },
  {
    id: 'anger_control',
    title: 'Managing Anger & Emotional Regulation',
    keywords: [
      'angry', 'anger', 'mad', 'rage', 'furious', 'temper', 'yelled', 'snapped', 'frustrated',
      'irritated', 'annoyed', 'losing my cool', 'calm down', 'patience with people'
    ],
    shortAnswer:
      'True strength is holding yourself steady when anger spikes (Bukhari 6114). Pause for 10 seconds before responding, say *A’udhu billahi minash-shaytanir-rajim*, change posture (sit if standing), and rinse your face or make Wudu with cool water.',
    verse: {
      arabic: 'وَالْكَاظِمِينَ الْغَيْظَ وَالْعَافِينَ عَنِ النَّاسِ ۗ وَاللَّهُ يُحِبُّ الْمُحْسِنِينَ',
      translation: 'Those who restrain anger and who pardon the people—and Allah loves the doers of good.',
      reference: 'Surah Ali ‘Imran 3:134'
    },
    hadith: {
      arabic: 'لَيْسَ الشَّدِيدُ بِالصُّرَعَةِ، إِنَّمَا الشَّدِيدُ الَّذِي يَمْلِكُ نَفْسَهُ عِنْدَ الْغَضَبِ',
      text: 'The strong person is not the one who wrestles others down, but the one who controls themselves in a moment of anger.',
      reference: 'Sahih Bukhari (6114)'
    },
    steps: [
      'Spot early body cues (tight jaw, warm face, fast heartbeat) and stay silent for 10 slow breaths before speaking.',
      'Step into another room or sit down—moving out of the charged space cools adrenaline quickly.',
      'Make Wudu with cool water; anger is like a spark that calm water softens.',
      'When calm, address the real issue behind the anger (hurt, exhaustion, feeling disrespected) with steady words—and apologize promptly if you snapped.'
    ],
    dua: {
      arabic: 'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ',
      transliteration: 'A‘ūdhu billāhi minash-shayṭānir-rajīm.',
      meaning: 'I seek refuge in Allah from Shaytan, the accursed.'
    }
  },
  {
    id: 'envy_comparison',
    title: 'Overcoming Envy (Hasad), Jealousy & Social Comparison',
    keywords: [
      'jealous', 'envy', 'hasad', 'comparison', 'comparing myself', 'social media',
      'everyone is ahead', 'behind in life', 'resentment', 'insecure', 'bitter', 'evil eye'
    ],
    shortAnswer:
      'Comparison steals gratitude because it pits your hidden struggles against someone else’s highlight reel. When you see a blessing someone else has, say *"Allahumma barik lahu"* (O Allah, bless them), step back from triggering feeds, and write three quiet blessings already in your own hands.',
    verse: {
      arabic: 'وَلَا تَتَمَنَّوْا مَا فَضَّلَ اللَّهُ بِهِ بَعْضَكُمْ عَلَىٰ بَعْضٍ',
      translation: 'And do not wish for that by which Allah has made some of you exceed others.',
      reference: 'Surah An-Nisa 4:32'
    },
    hadith: {
      arabic: 'انْظُرُوا إِلَى مَنْ أَسْفَلَ مِنْكُمْ وَلَا تَنْظُرُوا إِلَى مَنْ هُوَ فَوْقَكُمْ',
      text: 'Look to those who have less than you in worldly things, and do not look only to those above you—that helps you not belittle Allah’s favors upon you.',
      reference: 'Sahih Muslim (2963)'
    },
    steps: [
      'Whenever envy sparks, immediately pray *"Allahumma barik"* for that person—sincerely blessing others cleanses your own chest.',
      'Mute or take a 7-day break from accounts that quietly leave you feeling inadequate or behind.',
      'Measure progress only against who *you* were 6 months ago, trusting that Allah’s timeline for everyone is custom-made.',
      'Name 3 specific blessings tonight (*Alhamdulillah* for health, roof, faith, small kindnesses) to retrain your eyes.'
    ],
    dua: {
      arabic: 'رَبَّنَا لَا تَجْعَلْ فِي قُلُوبِنَا غِلًّا لِّلَّذِينَ آمَنُوا',
      transliteration: 'Rabbanā lā taj‘al fī qulūbinā ghillan lilladhīna āmanū.',
      meaning: 'Our Lord, do not place in our hearts any resentment toward those who have believed. (Surah Al-Hashr 59:10)'
    }
  },
  {
    id: 'habits_addiction_recovery',
    title: 'Breaking Bad Habits, Temptation & Relapse Recovery',
    keywords: [
      'addiction', 'addicted', 'relapse', 'bad habit', 'cant stop', 'cannot stop', 'temptation',
      'lust', 'porn', 'smoking', 'vaping', 'gambling', 'scrolling', 'phone addiction',
      'dopamine', 'recovery', 'urge', 'craving', 'struggling with sin', 'keep slipping'
    ],
    shortAnswer:
      'Relapse does not erase your sincerity—Shaytan wants shame to keep you away from Allah, while Allah invites you right back every single time. Focus on redesigning your triggers (environment, late-night phone use, idle isolation) and take recovery one clean day at a time.',
    verse: {
      arabic: 'إِنَّ الْحَسَنَاتِ يُذْهِبْنَ السَّيِّئَاتِ',
      translation: 'Indeed, good deeds do away with misdeeds.',
      reference: 'Surah Hud 11:114'
    },
    hadith: {
      arabic: 'كُلُّ ابْنِ آدَمَ خَطَّاءٌ وَخَيْرُ الْخَطَّائِينَ التَّوَّابُونَ',
      text: 'Every child of Adam makes mistakes, and the best of those who make mistakes are those who continually turn back in repentance.',
      reference: 'Jami` at-Tirmidhi (2499)'
    },
    steps: [
      'Break the shame spiral immediately: make Wudu, pray 2 Rakahs of Tawbah, and restart the clock—never say "I already messed up so I might as well keep going."',
      'Remove easy access to triggers: charge your phone outside the bedroom, install content/time blockers, and change where you sit when bored.',
      'Use the 10-minute urge wave: when a craving hits, drink cold water, walk outside, do 15 pushups, or say *SubhanAllah* 33 times until the peak passes.',
      'Replace the habit instead of leaving a void—pair idle evening hours with real company, exercise, learning, or Quran audio. If an addiction feels overwhelming, reach out to a trusted counselor or recovery group.'
    ],
    dua: {
      arabic: 'اللَّهُمَّ طَهِّرْ قَلْبِي وَحَصِّنْ فَرْجِي وَاغْفِرْ ذَنْبِي',
      transliteration: 'Allāhumma ṭahhir qalbī wa ḥaṣṣin farjī waghfir dhanbī.',
      meaning: 'O Allah, purify my heart, guard my chastity, and forgive my sin.'
    }
  },
  {
    id: 'procrastination_discipline',
    title: 'Procrastination, Motivation & Building Discipline',
    keywords: [
      'procrastinate', 'procrastinating', 'procrastination', 'lazy', 'laziness', 'unmotivated',
      'no motivation', 'discipline', 'focus', 'distracted', 'consistency', 'consistent',
      'getting started', 'putting things off', 'stuck in life', 'direction', 'purpose'
    ],
    shortAnswer:
      'Waiting to feel motivated keeps you stuck—start tiny and momentum follows action. Choose the smallest 2-minute step, say *Bismillah*, anchor new habits to your 5 daily prayers, and celebrate small steady wins.',
    verse: {
      arabic: 'فَإِذَا عَزَمْتَ فَتَوَكَّلْ عَلَى اللَّهِ',
      translation: 'And when you have decided, then rely upon Allah.',
      reference: 'Surah Ali ‘Imran 3:159'
    },
    hadith: {
      arabic: 'أَحَبُّ الْأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ',
      text: 'The most beloved deeds to Allah are those that are most consistent, even if they are small.',
      reference: 'Sahih Bukhari (6464)'
    },
    steps: [
      'Use the 2-Minute Rule: commit to just 2 minutes (open the document, read 1 ayah, lace up your shoes). Starting removes most resistance.',
      'Habit-stack around Salah: e.g., read 2 pages of Quran after Fajr, tidy 5 minutes after Asr, stretch or journal after Isha.',
      'Cut friction: put your phone in another room for 30 minutes and keep only one task visible in front of you.',
      'Progress beats perfection—even a 20% effort day keeps your chain alive.'
    ],
    dua: {
      arabic: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْعَجْزِ وَالْكَسَلِ',
      transliteration: 'Allāhumma innī a‘ūdhu bika minal-‘ajzi wal-kasal.',
      meaning: 'O Allah, I seek refuge in You from helplessness and laziness. (Sahih Bukhari 6369)'
    }
  },
  {
    id: 'self_doubt_confidence',
    title: 'Self-Doubt, Feeling Not Enough & Building Quiet Confidence',
    keywords: [
      'self doubt', 'imposter', 'not good enough', 'worthless', 'failure', 'failed', 'hate myself',
      'low confidence', 'insecure', 'self esteem', 'ashamed', 'overthinking', 'overthink',
      'regret', 'past mistakes', 'disappointed in myself'
    ],
    shortAnswer:
      'Your worth is not determined by grades, likes, or your worst mistake—Allah honored every human soul with dignity (17:70) and never shuts the door of mercy. Speak to yourself like a dear friend, separate one mistake from your whole identity, and take one brave small step today.',
    verse: {
      arabic: 'وَلَقَدْ كَرَّمْنَا بَنِي آدَمَ',
      translation: 'And We have certainly honored the children of Adam.',
      reference: 'Surah Al-Isra 17:70'
    },
    hadith: {
      arabic: 'إِنَّ اللَّهَ لَا يَنْظُرُ إِلَى صُوَرِكُمْ وَأَمْوَالِكُمْ، وَلَكِنْ يَنْظُرُ إِلَى قُلُوبِكُمْ وَأَعْمَالِكُمْ',
      text: 'Allah does not look at your appearances or wealth, but He looks at your hearts and your deeds.',
      reference: 'Sahih Muslim (2564)'
    },
    steps: [
      'Catch harsh inner labels ("I’m a failure") and rephrase accurately ("That attempt didn’t work, so I’m learning and trying again").',
      'Stop replaying what cannot be changed—take the lesson, ask Allah’s forgiveness if needed, and invest your energy in today.',
      'Keep a quiet "Done List" of 3 small things you handled well today so your brain sees real evidence of growth.',
      'Pair humility with trust in Allah: you don’t need to be perfect to move forward.'
    ],
    dua: {
      arabic: 'اللَّهُمَّ آتِ نَفْسِي تَقْوَاهَا وَزَكِّهَا أَنتَ خَيْرُ مَن زَكَّاهَا',
      transliteration: 'Allāhumma āti nafsī taqwāhā wa zakkihā Anta khayru man zakkāhā.',
      meaning: 'O Allah, grant my soul its righteousness and purify it; You are the best to purify it. (Sahih Muslim 2722)'
    }
  },
  {
    id: 'spiritual_numbness',
    title: 'Feeling Spiritually Numb, Weak Iman or Distant from Allah',
    keywords: [
      'numb', 'distant from allah', 'weak iman', 'low iman', 'hard heart', 'faith feels weak',
      'dry heart', 'stopped praying', 'hard to pray', 'spiritually empty', 'losing faith',
      'disconnected from god', 'missed prayers', 'coming back to islam', 'coming back to allah'
    ],
    shortAnswer:
      'Feeling distant actually proves your heart still cares—a dead heart wouldn’t miss Allah at all. Iman naturally rises and dips; return gently with tiny, sincere anchors (one honest prayer, 3 minutes of Quran audio, quiet Istighfar) rather than trying to fix everything overnight.',
    verse: {
      arabic: 'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ',
      translation: 'And when My servants ask you concerning Me—indeed I am near. I respond to the invocation of the supplicant when he calls upon Me.',
      reference: 'Surah Al-Baqarah 2:186'
    },
    hadith: {
      arabic: 'إِنَّ الْإِيمَانَ لَيَخْلَقُ فِي جَوْفِ أَحَدِكُمْ كَمَا يَخْلَقُ الثَّوْبُ، فَاسْأَلُوا اللَّهَ أَنْ يُجَدِّدَ الْإِيمَانَ فِي قُلُوبِكُمْ',
      text: 'Faith wears out in the heart just as a garment wears out, so ask Allah to renew faith in your hearts.',
      reference: 'Al-Mustadrak (al-Hakim, sahih)'
    },
    steps: [
      'Start where you are—if five prayers feel heavy, begin by praying *one* prayer on time with slow focus and build steadily.',
      'Listen to soft recitation of a short Surah you love (Ar-Rahman, Ad-Duha, Ash-Sharh, or Al-Mulk) while resting or walking.',
      'Spend 2 minutes speaking to Allah honestly: "Ya Allah, my heart feels tired, please soften it and pull me close to You."',
      'Help someone quietly—a kind message, feeding a bird, or small charity often unlocks a numb heart faster than guilt.'
    ],
    dua: {
      arabic: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ',
      transliteration: 'Yā Muqallibal-qulūb, thabbit qalbī ‘alā dīnik.',
      meaning: 'O Turner of hearts, keep my heart firm upon Your religion. (Jami` at-Tirmidhi 2140)'
    }
  },
  {
    id: 'casual_life_sleep',
    title: 'Everyday Rest, Sleep & Gentle Life Reset',
    keywords: [
      'sleep', 'insomnia', 'cant sleep', 'cannot sleep', 'awake', 'nightmare', 'bad dream',
      'morning', 'weekend', 'bored', 'nothing to do', 'food', 'coffee', 'tea', 'weather',
      'walk', 'self care', 'relax', 'unwind', 'rough day', 'bad day', 'long day', 'vent'
    ],
    shortAnswer:
      'Life doesn’t have to be heavy every minute—taking care of your body, sipping something warm, stepping outside, and slowing down before sleep are all beautiful acts of renewal. Give yourself grace today and pick one small peaceful thing to do right now.',
    verse: {
      arabic: 'وَجَعَلْنَا نَوْمَكُمْ سُبَاتًا',
      translation: 'And We made your sleep a means for rest.',
      reference: 'Surah An-Naba 78:9'
    },
    steps: [
      'For sleepless nights: dim your screen, lie on your right side, recite Ayat al-Kursi and the 3 Quls, and count calm breaths with *SubhanAllah*.',
      'For a rough day: wash your face with cool water, grab tea or water, step outside for 5 minutes, and drop non-essential errands until tomorrow.',
      'For boredom: listen to a calming Surah, try 1 ayah in **Aliyah Memorise**, explore **Kids & Learn** stories, or message someone you appreciate.',
      'Remember you can always vent to me here—no judgment, just calm listening and practical steps.'
    ],
    dua: {
      arabic: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
      transliteration: 'Bismika Allāhumma amūtu wa aḥyā.',
      meaning: 'In Your name, O Allah, I die and I live.'
    }
  }
];

function extractLastUserQuery(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';
  return trimmed;
}

function normalizeOfflineQuery(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\bi'm\b/g, 'i am')
    .replace(/\bcan't\b/g, 'cannot')
    .replace(/\bdon't\b/g, 'do not')
    .replace(/\bdidn't\b/g, 'did not')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/\bisn't\b/g, 'is not')
    .replace(/\baren't\b/g, 'are not')
    .replace(/\bit's\b/g, 'it is')
    .replace(/\bi've\b/g, 'i have')
    .replace(/\bi'll\b/g, 'i will')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreMatch(queryLower: string, words: string[], haystack: string): number {
  let score = 0;
  for (const w of words) {
    if (w.length < 3) continue;
    if (haystack.includes(w)) score += w.length >= 6 ? 3 : 2;
  }
  if (queryLower.length > 5 && haystack.includes(queryLower)) score += 6;
  return score;
}

export function generateOfflineIslamicResponse(
  rawQuery: string,
  responseLength: ResponseLengthMode = 'short'
): string {
  const query = extractLastUserQuery(rawQuery);
  const qLower = normalizeOfflineQuery(query);
  const words = qLower.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);

  // Warm casual greetings & check-ins
  const isPureGreeting =
    /^(assalamu\s*alaikum|salam|salaam|as-salamu|hello|hi+|hey+|marhaba|good\s*(morning|afternoon|evening|night)|how are you|whats up|what is up)[!.\s]*$/i.test(
      qLower
    );

  if (isPureGreeting) {
    if (responseLength === 'short') {
      return `Wa alaikum assalam! Alhamdulillah, I'm right here with you. How is your heart and your day going? Ask me anything about life, relationships, stress, faith, Dua, or Quran — I'm listening.`;
    }
    return `### Wa Alaikum Assalam wa Rahmatullahi wa Barakatuh\n\nI'm **Aliyah**, your Habibi Sanctuary companion — right here on your device even when you're offline or on a weak connection.\n\n**We can talk about anything:**\n- **Everyday life & casual chats:** rough days, sleepless nights, boredom, work or study stress.\n- **Relationships & heart matters:** marriage communication, boundaries, heartbreak, loneliness, family.\n- **Challenges & practical solutions:** anxiety, anger, envy, procrastination, debt, bad habits, self-doubt, or spiritual numbness.\n- **Authentic Islamic guidance:** Quran, Salah, Hifz, Hadith, and Duas for every season.\n\nWhat is on your mind today?`;
  }

  // 1. Check Names of Allah match
  const matchedName = ALL_NAMES_OF_ALLAH.find(n => {
    const t = n.transliteration.toLowerCase();
    const e = n.english.toLowerCase();
    return (
      qLower.includes(t) ||
      qLower.includes(t.replace(/^al-|^ar-|^as-|^ash-|^an-|^at-|^az-/, '')) ||
      words.some(w => w.length >= 4 && e.includes(w))
    );
  });

  // 2. Score Topic Guides (including casual talk, relationships, struggles & solutions)
  let bestTopic: IslamicTopicGuide | null = null;
  let bestTopicScore = 0;
  for (const guide of ISLAMIC_TOPIC_GUIDES) {
    let score = 0;
    for (const kw of guide.keywords) {
      const kwNorm = normalizeOfflineQuery(kw);
      if (kwNorm.includes(' ')) {
        if (qLower.includes(kwNorm)) score += 9;
      } else {
        const re = new RegExp(`\\b${kwNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (re.test(qLower)) {
          score += kwNorm.length >= 6 ? 6 : 5;
        } else if (kwNorm.length >= 5 && qLower.includes(kwNorm)) {
          score += 3;
        }
      }
    }
    score += Math.min(6, scoreMatch(qLower, words, `${guide.title} ${guide.shortAnswer}`.toLowerCase()));
    if (score > bestTopicScore) {
      bestTopicScore = score;
      bestTopic = guide;
    }
  }

  // 3. Search bundled Hadith collection
  let bestHadith = HADITH_DATABASE[0];
  let bestHadithScore = 0;
  for (const h of HADITH_DATABASE) {
    const s = scoreMatch(qLower, words, `${h.topic} ${h.english} ${h.collection}`.toLowerCase());
    if (s > bestHadithScore) {
      bestHadithScore = s;
      bestHadith = h;
    }
  }

  // 4. Search bundled Adhkar collection
  let bestDhikr: { category: string; arabic: string; transliteration?: string; english: string; benefit: string } | null = null;
  let bestDhikrScore = 0;
  for (const cat of ALL_ADHKAR_CATEGORIES) {
    for (const item of cat.items) {
      const s = scoreMatch(qLower, words, `${cat.category} ${item.english} ${item.benefit}`.toLowerCase());
      if (s > bestDhikrScore) {
        bestDhikrScore = s;
        bestDhikr = {
          category: cat.category,
          arabic: item.arabic,
          transliteration: item.transliteration,
          english: item.english,
          benefit: item.benefit
        };
      }
    }
  }

  // Prefer topic guide if strong match
  if (bestTopic && bestTopicScore >= 4) {
    if (responseLength === 'short') {
      const topSteps = bestTopic.steps.slice(0, 2).map((s) => `- ${s}`).join('\n');
      const refLine = bestTopic.verse
        ? `\n\n> *"${bestTopic.verse.translation}"* — **${bestTopic.verse.reference}**`
        : bestTopic.hadith
          ? `\n\n> *"${bestTopic.hadith.text}"* — **${bestTopic.hadith.reference}**`
          : '';
      return `${bestTopic.shortAnswer}\n\n**Practical steps:**\n${topSteps}${refLine}`;
    }

    const parts: string[] = [];
    parts.push(`### ${bestTopic.title}\n\n${bestTopic.shortAnswer}`);

    if (bestTopic.steps.length > 0) {
      parts.push(
        `#### Practical Solutions & Steps\n${bestTopic.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`
      );
    }

    if (bestTopic.verse) {
      parts.push(
        `#### Quranic Guidance (${bestTopic.verse.reference})\n${bestTopic.verse.arabic}\n\n*"${bestTopic.verse.translation}"*`
      );
    }

    if (bestTopic.hadith) {
      parts.push(
        `#### Prophetic Wisdom (${bestTopic.hadith.reference})\n${bestTopic.hadith.arabic ? `${bestTopic.hadith.arabic}\n\n` : ''}*"${bestTopic.hadith.text}"*`
      );
    }

    if (bestTopic.dua) {
      parts.push(
        `#### A Dua for Your Heart\n${bestTopic.dua.arabic}\n\n*${bestTopic.dua.transliteration}*\n\n**Meaning:** ${bestTopic.dua.meaning}`
      );
    }

    if (bestTopic.scholarlyNote) {
      parts.push(`> **Gentle Note:** ${bestTopic.scholarlyNote}`);
    }

    parts.push(`*Shared from Aliyah's built-in offline companion library.*`);
    return parts.join('\n\n');
  }

  // Name of Allah match
  if (matchedName && (qLower.includes('name') || qLower.includes('allah') || qLower.includes('al-') || qLower.includes('ar-'))) {
    if (responseLength === 'short') {
      return `**${matchedName.transliteration} (${matchedName.arabic}) — ${matchedName.english}:** ${matchedName.meaning} Call upon Allah by this Name in your Dua today.`;
    }
    return `### ${matchedName.transliteration} — ${matchedName.english}\n\n**Arabic:** ${matchedName.arabic}\n\n**Meaning:** ${matchedName.meaning}\n\n#### Reflecting on This Name\n- Remember **${matchedName.transliteration}** when making personal Dua—Allah tells us in Surah Al-A'raf (7:180): *"To Allah belong the Best Names, so invoke Him by them."*\n- Try reflecting on how seeing Allah as **${matchedName.english}** softens worry and strengthens hope.\n\n*Shared from Aliyah's built-in offline companion library.*`;
  }

  // Adhkar or Hadith strong match
  if (bestDhikr && bestDhikrScore >= bestHadithScore && bestDhikrScore >= 3) {
    if (responseLength === 'short') {
      return `From **${bestDhikr.category}**: *"${bestDhikr.english}"* ${bestDhikr.benefit}`;
    }
    return `### Authentic Dhikr — ${bestDhikr.category}\n\n${bestDhikr.arabic}\n\n${bestDhikr.transliteration ? `*${bestDhikr.transliteration}*\n\n` : ''}**Meaning:** "${bestDhikr.english}"\n\n**Spiritual Benefit:** ${bestDhikr.benefit}\n\n*Shared from Aliyah's built-in offline companion library.*`;
  }

  if (bestHadithScore >= 3) {
    if (responseLength === 'short') {
      return `In **${bestHadith.topic}** (${bestHadith.collection}), the Prophet ﷺ said: *"${bestHadith.english}"*`;
    }
    return `### Prophetic Guidance on ${bestHadith.topic}\n\n${bestHadith.arabic}\n\n*"${bestHadith.english}"*\n\n**Source:** ${bestHadith.collection} (Narrated by ${bestHadith.narrator})\n\n#### Applying This Today\n- Reflect on how this teaching shapes your intention (Niyyah), words, and kindness to those around you today.\n\n*Shared from Aliyah's built-in offline companion library.*`;
  }

  // Warm empathetic fallback for any casual chat or personal challenge while offline
  const shortSnippet = query.slice(0, 70);
  if (responseLength === 'short') {
    return `I'm listening to what you shared about **"${shortSnippet}"**. Right now I'm replying from my built-in library while live search is unavailable: take one calm breath, break what you're facing into one small doable step today, and trust Allah with the outcome (*"With hardship comes ease"* — Quran 94:6). Tell me a bit more—is it about stress, a relationship, work, or faith?`;
  }

  return `### I Hear You — Let's Take This One Step at a Time\n\nI couldn't reach live search right now, so I'm answering from my built-in companion library regarding **"${shortSnippet}"**.\n\n#### A Calm 3-Step Reset for Any Challenge\n1. **Pause & Name What Matters Most:** Separate what is in your control *today* from what isn't. Shrink the problem down to one kind, practical next move.\n2. **Anchor Your Heart:** *"Verily, with hardship comes ease."* (Surah Ash-Sharh 94:6). Take two slow breaths and whisper *Hasbunallahu wa ni'mal Wakeel*.\n3. **Ask for Wise Guidance:**\n   اللَّهُمَّ خِرْ لِي وَاخْتَرْ لِي\n   *"Allāhumma khir lī wakhtar lī"* — O Allah, choose and decree what is best for me.\n\nFeel free to share a word like **marriage**, **heartbreak**, **anxiety**, **loneliness**, **boundaries**, **debt**, **burnout**, **habits**, or **motivation**, and I'll give you tailored step-by-step advice right away.`;
}
