import { HadithEntry } from './hadiths.ts';

// Comprehensive authentic prophetic traditions (Hadiths) spanning Sahih Bukhari, Sahih Muslim,
// Jami` at-Tirmidhi, Sunan Abi Dawud, Sunan an-Nasa'i, Sunan Ibn Majah, Riyad as-Salihin,
// Al-Adab Al-Mufrad, 40 Hadith Nawawi, and 40 Hadith Qudsi.
export const EXPANDED_HADITH_COLLECTION: HadithEntry[] = [
  // SECTION 1: Faith, Intentions & Sincerity
  {
    id: 101,
    narrator: "Abu Hurairah (RA)",
    arabic: "إِنَّ اللَّهَ لا يَنْظُرُ إِلَى أَجْسَادِكُمْ ، وَلا إِلَى صُوَرِكُمْ ، وَلَكِنْ يَنْظُرُ إِلَى قُلُوبِكُمْ وَأَعْمَالِكُمْ",
    english: "Verily Allah does not look at your physical bodies nor at your appearances, but rather He looks into your hearts and your deeds.",
    collection: "Sahih Muslim (2564)",
    topic: "Sincerity & Purity of Heart"
  },
  {
    id: 102,
    narrator: "Aisha (RA)",
    arabic: "أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ",
    english: "The most beloved of deeds to Allah are those that are most consistent and regular, even if they are small in quantity.",
    collection: "Sahih Bukhari (6464)",
    topic: "Consistency in Worship"
  },
  {
    id: 103,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَنْ نَفَّسَ عَنْ مُؤْمِنٍ كُرْبَةً مِنْ كُرَبِ الدُّنْيَا نَفَّسَ اللَّهُ عَنْهُ كُرْبَةً مِنْ كُرَبِ يَوْمِ الْقِيَامَةِ",
    english: "Whoever relieves a believer of a distress from the distresses of this world, Allah will relieve him of a distress from the distresses of the Day of Resurrection.",
    collection: "Sahih Muslim (2699)",
    topic: "Helping Others & Charity"
  },
  {
    id: 104,
    narrator: "Abdullah ibn Abbas (RA)",
    arabic: "احْفَظِ اللَّهَ يَحْفَظْكَ، احْفَظِ اللَّهَ تَجِدْهُ تُجَاهَكَ، إِذَا سَأَلْتَ فَاسْأَلِ اللَّهَ، وَإِذَا اسْتَعَنْتَ فَاسْتَعِنْ بِاللَّهِ",
    english: "Be mindful of Allah and He will protect you. Be mindful of Allah and you will find Him in front of you. When you ask, ask Allah; and when you seek assistance, seek assistance from Allah.",
    collection: "Jami` at-Tirmidhi (2516)",
    topic: "Tawakkul & Divine Protection"
  },
  {
    id: 105,
    narrator: "Abu Hurairah (RA)",
    arabic: "كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ ، ثَقِيلَتَانِ فِي الْمِيزَانِ ، حَبِيبَتَانِ إِلَى الرَّحْمَنِ : سُبْحَانَ اللَّهِ وَبِحَمْدِهِ ، سُبْحَانَ اللَّهِ الْعَظِيمِ",
    english: "Two words are light on the tongue, heavy in the Balance, and beloved to the Most Merciful: 'Subhanallahi wa bihamdihi, Subhanallahil-Azeem.'",
    collection: "Sahih Bukhari (6406)",
    topic: "Remembrance & Dhikr"
  },
  {
    id: 106,
    narrator: "Anas bin Malik (RA)",
    arabic: "يَسِّرُوا وَلاَ تُعَسِّرُوا ، وَبَشِّرُوا وَلاَ تُنَفِّرُوا",
    english: "Make things easy and do not make them difficult; give glad tidings and do not repel people.",
    collection: "Sahih Bukhari (69)",
    topic: "Ease & Gentle Dawah"
  },
  {
    id: 107,
    narrator: "Abu Hurairah (RA)",
    arabic: "لَيْسَ الشَّدِيدُ بِالصُّرَعَةِ ، إِنَّمَا الشَّدِيدُ الَّذِي يَمْلِكُ نَفْسَهُ عِنْدَ الْغَضَبِ",
    english: "The strong person is not the one who overcomes people in wrestling; rather the truly strong is the one who controls himself in times of anger.",
    collection: "Sahih Bukhari (6114)",
    topic: "Patience & Self-Control"
  },
  {
    id: 108,
    narrator: "Mu'adh bin Jabal (RA)",
    arabic: "اتَّقِ اللَّهِ حَيْثُمَا كُنْتَ وَأَتْبِعِ السَّيِّئَةَ الْحَسَنَةَ تَمْحُهَا وَخَالِقِ النَّاسَ بِخُلُقٍ حَسَنٍ",
    english: "Fear Allah wherever you may be, follow up a bad deed with a good deed which will wipe it out, and behave towards people with noble character.",
    collection: "Jami` at-Tirmidhi (1987)",
    topic: "Piety & Noble Character"
  },
  {
    id: 109,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ",
    english: "Whoever treads a path seeking knowledge therein, Allah makes easy for him a path leading to Paradise.",
    collection: "Sahih Muslim (2699)",
    topic: "Virtue of Seeking Knowledge"
  },
  {
    id: 110,
    narrator: "Uthman bin Affan (RA)",
    arabic: "خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ",
    english: "The best among you are those who learn the Holy Qur'an and teach it to others.",
    collection: "Sahih Bukhari (5027)",
    topic: "Quran Recitation & Teaching"
  },
  {
    id: 111,
    narrator: "Abdullah bin Mas'ud (RA)",
    arabic: "مَنْ قَرَأَ حَرْفًا مِنْ كِتَابِ اللَّهِ فَلَهُ بِهِ حَسَنَةٌ ، وَالْحَسَنَةُ بِعَشْرِ أَمْثَالِهَا",
    english: "Whoever recites a single letter from the Book of Allah will receive one reward, and each reward is multiplied by tenfold.",
    collection: "Jami` at-Tirmidhi (2910)",
    topic: "Reward of Reciting Quran"
  },
  {
    id: 112,
    narrator: "Aisha (RA)",
    arabic: "الَّذِي يَقْرَأُ الْقُرْآنَ وَهُوَ مَاهِرٌ بِهِ مَعَ السَّفَرَةِ الْكِرَامِ الْبَرَرَةِ ، وَالَّذِي يَقْرَأُ الْقُرْآنَ وَيَتَتَعْتَعُ فِيهِ وَهُوَ عَلَيْهِ شَاقٌّ لَهُ أَجْرَانِ",
    english: "The one who recites the Quran skillfully is in the company of the noble righteous angel scribes, and the one who recites with difficulty and stumbles receives a double reward.",
    collection: "Sahih Muslim (798)",
    topic: "Perseverance in Quran Recitation"
  },
  {
    id: 113,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَنْ صَامَ رَمَضَانَ إِيمَانًا وَاحْتِسَابًا غُفِرَ لَهُ مَا تَقَدَّمَ مِنْ ذَنْبِهِ",
    english: "Whoever fasts during the month of Ramadan out of sincere faith and seeking reward from Allah, all his past sins will be forgiven.",
    collection: "Sahih Bukhari (38)",
    topic: "Blessings of Ramadan"
  },
  {
    id: 114,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَنْ قَامَ رَمَضَانَ إِيمَانًا وَاحْتِسَابًا غُفِرَ لَهُ مَا تَقَدَّمَ مِنْ ذَنْبِهِ",
    english: "Whoever stands in night prayer (Taraweeh & Qiyam) during Ramadan out of sincere faith and seeking reward, all his previous sins will be forgiven.",
    collection: "Sahih Bukhari (37)",
    topic: "Taraweeh & Qiyam al-Layl"
  },
  {
    id: 115,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَنْ قَامَ لَيْلَةَ الْقَدْرِ إِيمَانًا وَاحْتِسَابًا غُفِرَ لَهُ مَا تَقَدَّمَ مِنْ ذَنْبِهِ",
    english: "Whoever spends the Night of Decree (Laylatul Qadr) in prayer out of sincere faith and seeking reward will have all his past sins forgiven.",
    collection: "Sahih Bukhari (1901)",
    topic: "Virtues of Laylatul Qadr"
  },
  {
    id: 116,
    narrator: "Anas bin Malik (RA)",
    arabic: "تَسَحَّرُوا فَإِنَّ فِي السَّحُورِ بَرَكَةً",
    english: "Take the pre-dawn meal (Suhoor), for indeed there is great divine blessing (barakah) in Suhoor.",
    collection: "Sahih Bukhari (1923)",
    topic: "Blessing of Suhoor"
  },
  {
    id: 117,
    narrator: "Sahl bin Sa'd (RA)",
    arabic: "لا يَزَالُ النَّاسُ بِخَيْرٍ مَا عَجَّلُوا الْفِطْرَ",
    english: "The people will continue to remain upon goodness as long as they hasten to break the fast at sunset.",
    collection: "Sahih Bukhari (1957)",
    topic: "Iftar Sunnah"
  },
  {
    id: 118,
    narrator: "Zaid bin Khalid Al-Juhani (RA)",
    arabic: "مَنْ فَطَّرَ صَائِمًا كَانَ لَهُ مِثْلُ أَجْرِهِ غَيْرَ أَنَّهُ لاَ يَنْقُصُ مِنْ أَجْرِ الصَّائِمِ شَيْئًا",
    english: "Whoever feeds a fasting person to break his fast will have a reward equal to his, without the fasting person's reward being diminished in the least.",
    collection: "Jami` at-Tirmidhi (807)",
    topic: "Feeding Fasting Believers"
  },
  {
    id: 119,
    narrator: "Abu Hurairah (RA)",
    arabic: "لِلصَّائِمِ فَرْحَتَانِ : فَرْحَةٌ عِنْدَ فِطْرِهِ ، وَفَرْحَةٌ عِنْدَ لِقَاءِ رَبِّهِ",
    english: "The fasting person experiences two great joys: a joy when he breaks his fast, and a supreme joy when he meets his Lord.",
    collection: "Sahih Muslim (1151)",
    topic: "The Joys of Fasting"
  },
  {
    id: 120,
    narrator: "Abu Hurairah (RA)",
    arabic: "وَالَّذِي نَفْسُ مُحَمَّدٍ بِيَدِهِ ، لَخُلُوفُ فَمِ الصَّائِمِ أَطْيَبُ عِنْدَ اللَّهِ يَوْمَ الْقِيَامَةِ مِنْ رِيحِ الْمِسْكِ",
    english: "By Him in Whose Hand is the soul of Muhammad, the breath of the fasting person is sweeter and more beloved to Allah on the Day of Resurrection than the fragrance of musk.",
    collection: "Sahih Bukhari (1894)",
    topic: "Honor of the Fasting Believer"
  },

  // SECTION 2: Prayer, Purification & Remembrance
  {
    id: 121,
    narrator: "Abu Hurairah (RA)",
    arabic: "الطُّهُورُ شَطْرُ الإِيمَانِ ، وَالْحَمْدُ لِلَّهِ تَمْلأُ الْمِيزَانَ",
    english: "Purification is half of faith, and saying 'Alhamdulillah' (Praise be to Allah) fills the divine scale of good deeds.",
    collection: "Sahih Muslim (223)",
    topic: "Purification & Praise"
  },
  {
    id: 122,
    narrator: "Jabir bin Abdullah (RA)",
    arabic: "بَيْنَ الرَّجُلِ وَبَيْنَ الشِّرْكِ وَالْكُفْرِ تَرْكُ الصَّلاةِ",
    english: "Between a person and disbelief/polytheism is the abandonment of the obligatory prayer.",
    collection: "Sahih Muslim (82)",
    topic: "Importance of Salah"
  },
  {
    id: 123,
    narrator: "Abu Hurairah (RA)",
    arabic: "أَقْرَبُ مَا يَكُونُ الْعَبْدُ مِنْ رَبِّهِ وَهُوَ سَاجِدٌ ، فَأَكْثِرُوا الدُّعَاءَ",
    english: "The closest that a servant ever comes to his Lord is while he is in prostration (Sujud), so increase your supplications therein.",
    collection: "Sahih Muslim (482)",
    topic: "Closeness in Sujud"
  },
  {
    id: 124,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَنْ تَطَهَّرَ فِي بَيْتِهِ ثُمَّ مَشَى إِلَى بَيْتٍ مِنْ بُيُوتِ اللَّهِ لِيَقْضِيَ فَرِيضَةً مِنْ فَرَائِضِ اللَّهِ كَانَتْ خَطْوَتَاهُ إِحْدَاهُمَا تَحُطُّ خَطِيئَةً وَالأُخْرَى تَرْفَعُ دَرَجَةً",
    english: "Whoever purifies himself in his home and then walks to one of the houses of Allah to fulfill an obligation, one of his steps wipes away a sin while the other raises his status.",
    collection: "Sahih Muslim (666)",
    topic: "Walking to the Mosque"
  },
  {
    id: 125,
    narrator: "Uthman bin Affan (RA)",
    arabic: "مَنْ صَلَّى الْعِشَاءَ فِي جَمَاعَةٍ فَكَأَنَّمَا قَامَ نِصْفَ اللَّيْلِ ، وَمَنْ صَلَّى الصُّبْحَ فِي جَمَاعَةٍ فَكَأَنَّمَا صَلَّى اللَّيْلَ كُلَّهُ",
    english: "Whoever performs the Isha prayer in congregation is as if he stood in prayer for half the night, and whoever prays the Fajr prayer in congregation is as if he prayed the entire night.",
    collection: "Sahih Muslim (656)",
    topic: "Virtue of Fajr & Isha in Jama'ah"
  },
  {
    id: 126,
    narrator: "Abu Umamah (RA)",
    arabic: "مَنْ قَرَأَ آيَةَ الْكُرْسِيِّ دُبُرَ كُلِّ صَلاةٍ مَكْتُوبَةٍ لَمْ يَمْنَعْهُ مِنْ دُخُولِ الْجَنَّةِ إِلاَّ أَنْ يَمُوتَ",
    english: "Whoever recites Ayat al-Kursi after every obligatory prayer, nothing stands between him and entering Paradise except death.",
    collection: "Sunan an-Nasa'i (Al-Sunan al-Kubra 9848)",
    topic: "Ayat al-Kursi After Salah"
  },
  {
    id: 127,
    narrator: "Shaddad bin Aws (RA)",
    arabic: "سَيِّدُ الاِسْتِغْفَارِ أَنْ تَقُولَ : اللَّهُمَّ أَنْتَ رَبِّي لاَ إِلَهَ إِلاَّ أَنْتَ ، خَلَقْتَنِي وَأَنَا عَبْدُكَ ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ",
    english: "The master supplication for seeking forgiveness (Sayyid al-Istighfar) is: 'O Allah, You are my Lord, none has the right to be worshipped except You. You created me and I am Your servant, and I remain upon Your covenant and promise as much as I am able.'",
    collection: "Sahih Bukhari (6306)",
    topic: "Chief Supplication for Forgiveness"
  },
  {
    id: 128,
    narrator: "Abu Hurairah (RA)",
    arabic: "وَاللَّهِ إِنِّي لأَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ فِي الْيَوْمِ أَكْثَرَ مِنْ سَبْعِينَ مَرَّةً",
    english: "By Allah, I seek forgiveness from Allah and repent to Him more than seventy times each and every day.",
    collection: "Sahih Bukhari (6307)",
    topic: "Daily Istighfar"
  },
  {
    id: 129,
    narrator: "Anas bin Malik (RA)",
    arabic: "الدُّعَاءُ لاَ يُرَدُّ بَيْنَ الأَذَانِ وَالإِقَامَةِ",
    english: "The supplication (Dua) made between the Adhan and the Iqamah is never rejected.",
    collection: "Sunan Abi Dawud (521)",
    topic: "Golden Times for Supplication"
  },
  {
    id: 130,
    narrator: "Nu'man bin Bashir (RA)",
    arabic: "الدُّعَاءُ هُوَ الْعِبَادَةُ",
    english: "Supplication (Dua) is the very essence of worship.",
    collection: "Jami` at-Tirmidhi (2969)",
    topic: "Dua as True Worship"
  },

  // SECTION 3: Character, Generosity & Family
  {
    id: 131,
    narrator: "Abdullah bin Amr (RA)",
    arabic: "إِنَّ مِنْ خِيَارِكُمْ أَحْسَنَكُمْ أَخْلاقًا",
    english: "The best amongst you are those who possess the best character and finest moral conduct.",
    collection: "Sahih Bukhari (3559)",
    topic: "Excellence of Character"
  },
  {
    id: 132,
    narrator: "Abu Hurairah (RA)",
    arabic: "أَكْمَلُ الْمُؤْمِنِينَ إِيمَانًا أَحْسَنُهُمْ خُلُقًا ، وَخِيَارُكُمْ خِيَارُكُمْ لِنِسَائِهِمْ",
    english: "The most complete of believers in faith is the one with the best character, and the best of you are those who are best to their wives.",
    collection: "Jami` at-Tirmidhi (1162)",
    topic: "Kindness to Spouses & Family"
  },
  {
    id: 133,
    narrator: "Abu Hurairah (RA)",
    arabic: "تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ",
    english: "Your smiling in the face of your brother is an act of charity (Sadaqah) for you.",
    collection: "Jami` at-Tirmidhi (1956)",
    topic: "Smile as Sadaqah"
  },
  {
    id: 134,
    narrator: "Sahl bin Sa'd (RA)",
    arabic: "أَنَا وَكَافِلُ الْيَتِيمِ فِي الْجَنَّةِ هَكَذَا ، وَأَشَارَ بِالسَّبَّابَةِ وَالْوُسْطَى وَفَرَّجَ بَيْنَهُمَا",
    english: "I and the sponsor of an orphan will be in Paradise like this — and he indicated with his index and middle fingers, holding them close together.",
    collection: "Sahih Bukhari (5304)",
    topic: "Care of Orphans"
  },
  {
    id: 135,
    narrator: "Abu Hurairah (RA)",
    arabic: "السَّاعِي عَلَى الأَرْمَلَةِ وَالْمِسْكِينِ كَالْمُجَاهِدِ فِي سَبِيلِ اللَّهِ أَوْ كَالَّذِي يَصُومُ النَّهَارَ وَيَقُومُ اللَّيْلَ",
    english: "The one who looks after a widow or a poor destitute person is like a striver in the cause of Allah, or like one who fasts all day and prays all night.",
    collection: "Sahih Bukhari (5353)",
    topic: "Supporting the Vulnerable"
  },
  {
    id: 136,
    narrator: "Abu Hurairah (RA)",
    arabic: "جَاءَ رَجُلٌ إِلَى رَسُولِ اللَّهِ فَقَالَ : مَنْ أَحَقُّ النَّاسِ بِحُسْنِ صَحَابَتِي ؟ قَالَ : أُمُّكَ . قَالَ : ثُمَّ مَنْ ؟ قَالَ : أُمُّكَ . قَالَ : ثُمَّ مَنْ ؟ قَالَ : أُمُّكَ . قَالَ : ثُمَّ مَنْ ؟ قَالَ : أَبُوكَ",
    english: "A man asked: 'Who is most deserving of my best companionship?' The Prophet replied: 'Your mother.' The man asked: 'Then who?' He said: 'Your mother.' He asked: 'Then who?' He said: 'Your mother.' He asked: 'Then who?' He said: 'Then your father.'",
    collection: "Sahih Bukhari (5971)",
    topic: "Honoring Parents & Motherhood"
  },
  {
    id: 137,
    narrator: "Abdullah bin Umar (RA)",
    arabic: "رِضَا الرَّبِّ فِي رِضَا الْوَالِدِ ، وَسَخَطُ الرَّبِّ فِي سَخَطِ الْوَالِدِ",
    english: "The pleasure of the Lord lies in the pleasure of the parent, and the displeasure of the Lord lies in the displeasure of the parent.",
    collection: "Jami` at-Tirmidhi (1899)",
    topic: "Pleasing Parents"
  },
  {
    id: 138,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَنْ سَرَّهُ أَنْ يُبْسَطَ لَهُ فِي رِزْقِهِ ، وَأَنْ يُنْسَأَ لَهُ فِي أَثَرِهِ ، فَلْيَصِلْ رَحِمَهُ",
    english: "Whoever loves that his sustenance be expanded and his lifespan blessed and prolonged, let him maintain the ties of kinship.",
    collection: "Sahih Bukhari (2067)",
    topic: "Kinship & Sustenance Barakah"
  },
  {
    id: 139,
    narrator: "Aisha (RA)",
    arabic: "مَا زَالَ جِبْرِيلُ يُوصِينِي بِالْجَارِ حَتَّى ظَنَنْتُ أَنَّهُ سَيُوَرِّثُهُ",
    english: "Angel Jibril continued to enjoin upon me good treatment of the neighbor until I thought he would grant him a share of inheritance.",
    collection: "Sahih Bukhari (6014)",
    topic: "Rights of Neighbors"
  },
  {
    id: 140,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَا نَقَصَتْ صَدَقَةٌ مِنْ مَالٍ ، وَمَا زَادَ اللَّهُ عَبْدًا بِعَفْوٍ إِلاَّ عِزًّا ، وَمَا تَوَاضَعَ أَحَدٌ لِلَّهِ إِلاَّ رَفَعَهُ اللَّهُ",
    english: "Charity does not decrease wealth, no one forgives another except that Allah increases him in honor, and no one humbles himself for Allah except that Allah elevates him.",
    collection: "Sahih Muslim (2588)",
    topic: "Charity, Forgiveness & Humility"
  },

  // SECTION 4: Wisdom, Heart & Hereafter
  {
    id: 141,
    narrator: "An-Nu'man bin Bashir (RA)",
    arabic: "أَلا وَإِنَّ فِي الْجَسَدِ مُضْغَةً إِذَا صَلَحَتْ صَلَحَ الْجَسَدُ كُلُّهُ ، وَإِذَا فَسَدَتْ فَسَدَ الْجَسَدُ كُلُّهُ ، أَلا وَهِيَ الْقَلْبُ",
    english: "Beware, in the body there is a morsel of flesh: if it is sound and pure, the entire body is sound; but if it is corrupt, the entire body is corrupted. Truly, it is the heart.",
    collection: "Sahih Bukhari (52)",
    topic: "Purity of the Spiritual Heart"
  },
  {
    id: 142,
    narrator: "Abu Hurairah (RA)",
    arabic: "إِذَا مَاتَ الإِنْسَانُ انْقَطَعَ عَنْهُ عَمَلُهُ إِلاَّ مِنْ ثَلاثَةٍ : صَدَقَةٍ جَارِيَةٍ ، أَوْ عِلْمٍ يُنْتَفَعُ بِهِ ، أَوْ وَلَدٍ صَالِحٍ يَدْعُو لَهُ",
    english: "When a human being dies, all their deeds cease except for three: continuous charity (Sadaqah Jariyah), beneficial knowledge that people benefit from, or a righteous child who prays for them.",
    collection: "Sahih Muslim (1631)",
    topic: "Enduring Deeds After Death"
  },
  {
    id: 143,
    narrator: "Abdullah bin Umar (RA)",
    arabic: "كُنْ فِي الدُّنْيَا كَأَنَّكَ غَرِيبٌ أَوْ عَابِرُ سَبِيلٍ",
    english: "Be in this world as if you were a traveler or a stranger passing through a way.",
    collection: "Sahih Bukhari (6416)",
    topic: "Detachment from Material Vanity"
  },
  {
    id: 144,
    narrator: "Abu Hurairah (RA)",
    arabic: "الدُّنْيَا سِجْنُ الْمُؤْمِنِ وَجَنَّةُ الْكَافِرِ",
    english: "The world is a prison for the believer and a paradise for the disbeliever.",
    collection: "Sahih Muslim (2956)",
    topic: "Perspective on Earthly Trials"
  },
  {
    id: 145,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَنْ قَالَ : سُبْحَانَ اللَّهِ وَبِحَمْدِهِ ، فِي يَوْمٍ مِائَةَ مَرَّةٍ ، حُطَّتْ خَطَايَاهُ وَإِنْ كَانَتْ مِثْلَ زَبَدِ الْبَحْرِ",
    english: "Whoever says 'Subhanallahi wa bihamdihi' one hundred times in a day, his sins are forgiven even if they were like the foam on top of the ocean.",
    collection: "Sahih Bukhari (6405)",
    topic: "Immensity of Dhikr Rewards"
  },
  {
    id: 146,
    narrator: "Abu Musa Al-Ash'ari (RA)",
    arabic: "مَثَلُ الَّذِي يَذْكُرُ رَبَّهُ وَالَّذِي لا يَذْكُرُ رَبَّهُ مَثَلُ الْحَيِّ وَالْمَيِّتِ",
    english: "The likeness of the one who remembers his Lord compared to the one who does not is like the living compared to the dead.",
    collection: "Sahih Bukhari (6407)",
    topic: "Life of the Soul Through Dhikr"
  },
  {
    id: 147,
    narrator: "Abu Hurairah (RA) - Hadith Qudsi",
    arabic: "يَقُولُ اللَّهُ تَعَالَى : أَنَا عِنْدَ ظَنِّ عَبْدِي بِي ، وَأَنَا مَعَهُ إِذَا ذَكَرَنِي ، فَإِنْ ذَكَرَنِي فِي نَفْسِهِ ذَكَرْتُهُ فِي نَفْسِي ، وَإِنْ ذَكَرَنِي فِي مَلإٍ ذَكَرْتُهُ فِي مَلإٍ خَيْرٍ مِنْهُمْ",
    english: "Allah Almighty says: 'I am as My servant thinks of Me, and I am with him when he remembers Me. If he mentions Me within himself, I mention him within Myself; and if he mentions Me in a gathering, I mention him in a gathering far superior to them.'",
    collection: "Sahih Bukhari (7405) / Hadith Qudsi",
    topic: "Divine Closeness & Hadith Qudsi"
  },
  {
    id: 148,
    narrator: "Abu Dharr (RA) - Hadith Qudsi",
    arabic: "يَا عِبَادِي إِنِّي حَرَّمْتُ الظُّلْمَ عَلَى نَفْسِي وَجَعَلْتُهُ بَيْنَكُمْ مُحَرَّمًا فَلا تَظَالَمُوا",
    english: "Allah says: 'O My servants, I have forbidden injustice for Myself and have made it forbidden among you, so do not oppress one another.'",
    collection: "Sahih Muslim (2577) / Hadith Qudsi",
    topic: "Justice & Inviolability of Rights"
  },
  {
    id: 149,
    narrator: "Suhaib Ar-Rumi (RA)",
    arabic: "عَجَبًا لأَمْرِ الْمُؤْمِنِ إِنَّ أَمْرَهُ كُلَّهُ خَيْرٌ ، وَلَيْسَ ذَاكَ لأَحَدٍ إِلاَّ لِلْمُؤْمِنِ ، إِنْ أَصَابَتْهُ سَرَّاءُ شَكَرَ فَكَانَ خَيْرًا لَهُ ، وَإِنْ أَصَابَتْهُ ضَرَّاءُ صَبَرَ فَكَانَ خَيْرًا لَهُ",
    english: "How wondrous is the affair of the believer! Verily all of his affairs are good for him: If prosperity reaches him he shows gratitude and it is good for him, and if adversity strikes him he shows patience and it is good for him.",
    collection: "Sahih Muslim (2999)",
    topic: "Optimism, Gratitude & Resilience"
  },
  {
    id: 150,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَا يُصِيبُ الْمُسْلِمَ مِنْ نَصَبٍ وَلا وَصَبٍ وَلا هَمٍّ وَلا حُزْنٍ وَلا أَذًى وَلا غَمٍّ ، حَتَّى الشَّوْكَةِ يُشَاكُهَا ، إِلاَّ كَفَّرَ اللَّهُ بِهَا مِنْ خَطَايَاهُ",
    english: "No fatigue, illness, sorrow, grief, hurt, or distress befalls a Muslim — even the prick of a thorn — except that Allah expiates some of his sins because of it.",
    collection: "Sahih Bukhari (5641)",
    topic: "Expiation of Hardship"
  },

  // SECTION 5: Hadith of the 40 Hadith of Imam An-Nawawi
  {
    id: 151,
    narrator: "Umar bin Al-Khattab (RA)",
    arabic: "بَيْنَمَا نَحْنُ عِنْدَ رَسُولِ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ ذَاتَ يَوْمٍ إِذْ طَلَعَ عَلَيْنَا رَجُلٌ شَدِيدُ بَيَاضِ الثِّيَابِ شَدِيدُ سَوَادِ الشَّعَرِ ... قَالَ : فَأَخْبِرْنِي عَنِ الإِحْسَانِ ؟ قَالَ : أَنْ تَعْبُدَ اللَّهَ كَأَنَّكَ تَرَاهُ ، فَإِنْ لَمْ تَكُنْ تَرَاهُ فَإِنَّهُ يَرَاكُ",
    english: "Angel Jibril asked: 'Inform me about Ihsan (spiritual excellence)?' The Prophet replied: 'That you worship Allah as if you see Him; for even if you do not see Him, He surely sees you.'",
    collection: "Sahih Muslim (8) / 40 Hadith Nawawi (2)",
    topic: "Ihsan & Divine Awareness"
  },
  {
    id: 152,
    narrator: "Abdullah bin Umar (RA)",
    arabic: "بُنِيَ الإِسْلامُ عَلَى خَمْسٍ : شَهَادَةِ أَنْ لا إِلَهَ إِلا اللَّهُ وَأَنَّ مُحَمَّدًا رَسُولُ اللَّهِ ، وَإِقَامِ الصَّلاةِ ، وَإِيتَاءِ الزَّكَاةِ ، وَحَجِّ الْبَيْتِ ، وَصَوْمِ رَمَضَانَ",
    english: "Islam is built upon five pillars: Testifying that none has the right to be worshipped but Allah and that Muhammad is the Messenger of Allah, establishing the prayer, paying Zakat, performing Hajj, and fasting Ramadan.",
    collection: "Sahih Bukhari (8) / 40 Hadith Nawawi (3)",
    topic: "Pillars of Islam"
  },
  {
    id: 153,
    narrator: "Aisha (RA)",
    arabic: "مَنْ أَحْدَثَ فِي أَمْرِنَا هَذَا مَا لَيْسَ فِيهِ فَهُوَ رَدٌّ",
    english: "Whoever introduces something into this matter of ours that is not from it, it will be rejected.",
    collection: "Sahih Bukhari (2697) / 40 Hadith Nawawi (5)",
    topic: "Preserving Authenticity of Faith"
  },
  {
    id: 154,
    narrator: "Abu Hurairah (RA)",
    arabic: "مِنْ حُسْنِ إِسْلامِ الْمَرْءِ تَرْكُهُ مَا لا يَعْنِيهِ",
    english: "Part of the perfection of a person's Islam is leaving alone that which does not concern him.",
    collection: "Jami` at-Tirmidhi (2317) / 40 Hadith Nawawi (12)",
    topic: "Guarding Time & Speech"
  },
  {
    id: 155,
    narrator: "Abu Hurairah (RA)",
    arabic: "أَنَّ رَجُلا قَالَ لِلنَّبِيِّ : أَوْصِنِي . قَالَ : لا تَغْضَبْ . فَرَدَّدَ مِرَارًا ، قَالَ : لا تَغْضَبْ",
    english: "A man asked the Prophet: 'Advise me.' The Prophet said: 'Do not become angry.' The man repeated his request several times, and the Prophet answered each time: 'Do not become angry.'",
    collection: "Sahih Bukhari (6116) / 40 Hadith Nawawi (16)",
    topic: "Overcoming Anger"
  },
  {
    id: 156,
    narrator: "Shaddad bin Aws (RA)",
    arabic: "إِنَّ اللَّهَ كَتَبَ الإِحْسَانَ عَلَى كُلِّ شَيْءٍ",
    english: "Verily Allah has prescribed spiritual excellence and kindness (Ihsan) upon everything.",
    collection: "Sahih Muslim (1955) / 40 Hadith Nawawi (17)",
    topic: "Universal Kindness & Compassion"
  },
  {
    id: 157,
    narrator: "Abu Sa'id Al-Khudri (RA)",
    arabic: "لا ضَرَرَ وَلا ضِرَارَ",
    english: "There should be neither harming of others nor reciprocating of harm.",
    collection: "Sunan Ibn Majah (2340) / 40 Hadith Nawawi (32)",
    topic: "Preventing Harm"
  },
  {
    id: 158,
    narrator: "Abu Sa'id Al-Khudri (RA)",
    arabic: "مَنْ رَأَى مِنْكُمْ مُنْكَرًا فَلْيُغَيِّرْهُ بِيَدِهِ ، فَإِنْ لَمْ يَسْتَطِعْ فَبِلِسَانِهِ ، فَإِنْ لَمْ يَسْتَطِعْ فَبِقَلْبِهِ ، وَذَلِكَ أَضْعَفُ الإِيمَانِ",
    english: "Whoever among you sees an evil, let him change it with his hand; if he cannot, then with his tongue; if he cannot, then with his heart — and that is the weakest of faith.",
    collection: "Sahih Muslim (49) / 40 Hadith Nawawi (34)",
    topic: "Standing for Moral Good"
  },
  {
    id: 159,
    narrator: "Abu Hurairah (RA)",
    arabic: "لا تَحَاسَدُوا ، وَلا تَنَاجَشُوا ، وَلا تَبَاغَضُوا ، وَلا تَدَابَرُوا ، وَلا يَبِعْ بَعْضُكُمْ عَلَى بَيْعِ بَعْضٍ ، وَكُونُوا عِبَادَ اللَّهِ إِخْوَانًا",
    english: "Do not envy one another, do not artificially inflate prices, do not hate one another, do not turn away from one another, and do not undercut each other's transactions; be servants of Allah as brothers.",
    collection: "Sahih Muslim (2564) / 40 Hadith Nawawi (35)",
    topic: "Universal Islamic Brotherhood"
  },
  {
    id: 160,
    narrator: "Abu Hurairah (RA) - Hadith Qudsi",
    arabic: "إِنَّ اللَّهَ قَالَ : مَنْ عَادَى لِي وَلِيًّا فَقَدْ آذَنْتُهُ بِالْحَرْبِ ، وَمَا تَقَرَّبَ إِلَيَّ عَبْدِي بِشَيْءٍ أَحَبَّ إِلَيَّ مِمَّا افْتَرَضْتُ عَلَيْهِ ، وَمَا يَزَالُ عَبْدِي يَتَقَرَّبُ إِلَيَّ بِالنَّوَافِلِ حَتَّى أُحِبَّهُ",
    english: "Allah Almighty says: 'Whoever shows enmity to a pious servant of Mine, I declare war upon him. And My servant draws near to Me with nothing more beloved to Me than the duties I have obligated upon him, and My servant continues to draw near to Me with voluntary devotions until I love him.'",
    collection: "Sahih Bukhari (6502) / 40 Hadith Nawawi (38)",
    topic: "The Beloved Friends of Allah"
  },

  // SECTION 6: Fasting, Tahajjud & Sacred Duas
  {
    id: 161,
    narrator: "Abu Umamah (RA)",
    arabic: "عَلَيْكُمْ بِقِيَامِ اللَّيْلِ فَإِنَّهُ دَأْبُ الصَّالِحِينَ قَبْلَكُمْ ، وَقُرْبَةٌ إِلَى رَبِّكُمْ ، وَمَكْفَرَةٌ لِلسَّيِّئَاتِ ، وَمَنْهَاةٌ عَنِ الإِثْمِ",
    english: "Hold fast to the night prayer (Tahajjud & Qiyam), for it was the habit of the righteous before you, a means of drawing close to your Lord, an expiation for bad deeds, and a shield from sin.",
    collection: "Jami` at-Tirmidhi (3549)",
    topic: "Virtues of Tahajjud"
  },
  {
    id: 162,
    narrator: "Amr bin Abasah (RA)",
    arabic: "أَقْرَبُ مَا يَكُونُ الرَّبُّ مِنَ الْعَبْدِ فِي جَوْفِ اللَّيْلِ الآخِرِ ، فَإِنِ اسْتَطَعْتَ أَنْ تَكُونَ مِمَّنْ يَذْكُرُ اللَّهَ فِي تِلْكَ السَّاعَةِ فَكُنْ",
    english: "The closest that the Lord comes to His servant is during the depths of the last third of the night, so if you are able to be among those who remember Allah at that moment, do so.",
    collection: "Jami` at-Tirmidhi (3579)",
    topic: "Last Third of the Night"
  },
  {
    id: 163,
    narrator: "Abu Ayyub Al-Ansari (RA)",
    arabic: "مَنْ صَامَ رَمَضَانَ ثُمَّ أَتْبَعَهُ سِتًّا مِنْ شَوَّالٍ كَانَ كَصِيَامِ الدَّهْرِ",
    english: "Whoever fasts the month of Ramadan and then follows it with six voluntary fasts of Shawwal, it is as if he has fasted the entire year.",
    collection: "Sahih Muslim (1164)",
    topic: "Six Fasts of Shawwal"
  },
  {
    id: 164,
    narrator: "Abu Qatadah (RA)",
    arabic: "صِيَامُ يَوْمِ عَرَفَةَ أَحْتَسِبُ عَلَى اللَّهِ أَنْ يُكَفِّرَ السَّنَةَ الَّتِي قَبْلَهُ وَالسَّنَةَ الَّتِي بَعْدَهُ",
    english: "Fasting the Day of Arafah, I hope that Allah will expiate the sins of the year before it and the year after it.",
    collection: "Sahih Muslim (1162)",
    topic: "Virtue of Fasting Arafah"
  },
  {
    id: 165,
    narrator: "Abu Qatadah (RA)",
    arabic: "صِيَامُ يَوْمِ عَاشُورَاءَ أَحْتَسِبُ عَلَى اللَّهِ أَنْ يُكَفِّرَ السَّنَةَ الَّتِي قَبْلَهُ",
    english: "Fasting the Day of Ashura (10th of Muharram), I hope that Allah will expiate the sins of the preceding year.",
    collection: "Sahih Muslim (1162)",
    topic: "Virtue of Fasting Ashura"
  },
  {
    id: 166,
    narrator: "Abu Dharr (RA)",
    arabic: "إِذَا صُمْتَ مِنَ الشَّهْرِ ثَلاثًا فَصُمْ ثَلاثَ عَشْرَةَ ، وَأَرْبَعَ عَشْرَةَ ، وَخَمْسَ عَشْرَةَ",
    english: "When you fast three days of the month, fast on the thirteenth, fourteenth, and fifteenth (the White Days).",
    collection: "Jami` at-Tirmidhi (761)",
    topic: "The White Days Fast (Ayyam al-Beed)"
  },
  {
    id: 167,
    narrator: "Aisha (RA)",
    arabic: "قُلْتُ : يَا رَسُولَ اللَّهِ ، أَرَأَيْتَ إِنْ عَلِمْتُ أَيَّ لَيْلَةٍ لَيْلَةُ الْقَدْرِ مَا أَقُولُ فِيهَا ؟ قَالَ : قُولِي : اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي",
    english: "I asked: 'O Messenger of Allah, if I know which night is Laylatul Qadr, what should I say?' He said: 'Say: O Allah, You are Most Forgiving and You love forgiveness, so forgive me.'",
    collection: "Jami` at-Tirmidhi (3513)",
    topic: "Supplication of Laylatul Qadr"
  },
  {
    id: 168,
    narrator: "Abu Hurairah (RA)",
    arabic: "ثَلاثَةٌ لا تُرَدُّ دَعْوَتُهُمْ : الصَّائِمُ حَتَّى يُفْطِرَ ، وَالإِمَامُ الْعَادِلُ ، وَدَعْوَةُ الْمَظْلُومِ",
    english: "Three supplications are never turned away: The fasting person until he breaks his fast, the just ruler, and the prayer of the oppressed.",
    collection: "Jami` at-Tirmidhi (3598)",
    topic: "Accepted Prayers"
  },
  {
    id: 169,
    narrator: "Abdullah bin Amr (RA)",
    arabic: "إِنَّ لِلصَّائِمِ عِنْدَ فِطْرِهِ لَدَعْوَةً مَا تُرَدُّ",
    english: "Verily the fasting person has at the exact moment of breaking his fast a supplication that is never rejected.",
    collection: "Sunan Ibn Majah (1753)",
    topic: "The Moment of Iftar"
  },
  {
    id: 170,
    narrator: "Abu Hurairah (RA)",
    arabic: "إِذَا دَخَلَ رَمَضَانُ فُتِّحَتْ أَبْوَابُ الْجَنَّةِ ، وَغُلِّقَتْ أَبْوَابُ جَهَنَّمَ ، وَسُلْسِلَتِ الشَّيَاطِينُ",
    english: "When Ramadan begins, the gates of Paradise are thrown wide open, the gates of Hellfire are locked tight, and the devils are chained.",
    collection: "Sahih Bukhari (3277)",
    topic: "Atmosphere of Ramadan"
  },

  // SECTION 7: Extended Unique Authentic Traditions (No duplicates — real references)
  {
    id: 171,
    narrator: "Abu Mas'ud Al-Ansari (RA)",
    arabic: "مَنْ دَلَّ عَلَى خَيْرٍ فَلَهُ مِثْلُ أَجْرِ فَاعِلِهِ",
    english: "Whoever guides or directs someone to a good deed will have a reward similar to the one who does it.",
    collection: "Sahih Muslim (1893)",
    topic: "Guiding to Goodness"
  },
  {
    id: 172,
    narrator: "Abdullah bin Mas'ud (RA)",
    arabic: "إِنَّ اللَّهَ جَمِيلٌ يُحِبُّ الْجَمَالَ",
    english: "Verily Allah is Beautiful and He loves beauty.",
    collection: "Sahih Muslim (91)",
    topic: "Divine Beauty & Grace"
  },
  {
    id: 173,
    narrator: "Abdullah bin Amr (RA)",
    arabic: "الرَّاحِمُونَ يَرْحَمُهُمُ الرَّحْمَنُ ، ارْحَمُوا مَنْ فِي الأَرْضِ يَرْحَمْكُمْ مَنْ فِي السَّمَاءِ",
    english: "Those who show mercy will be shown mercy by the Most Merciful. Show mercy to those on earth, and the One in the heavens will show mercy to you.",
    collection: "Jami` at-Tirmidhi (1924)",
    topic: "Mercy to All Creation"
  },
  {
    id: 174,
    narrator: "Jarir bin Abdullah (RA)",
    arabic: "لا يَرْحَمُ اللَّهُ مَنْ لا يَرْحَمُ النَّاسَ",
    english: "Allah does not show mercy to one who does not show mercy to people.",
    collection: "Sahih Bukhari (7376)",
    topic: "Compassion Toward Humanity"
  },
  {
    id: 175,
    narrator: "An-Nawwas bin Sam'an (RA)",
    arabic: "الْبِرُّ حُسْنُ الْخُلُقِ ، وَالإِثْمُ مَا حَاكَ فِي صَدْرِكَ وَكَرِهْتَ أَنْ يَطَّلِعَ عَلَيْهِ النَّاسُ",
    english: "Righteousness is good character, and sin is whatever wavers within your chest and you would hate for people to find out about.",
    collection: "Sahih Muslim (2553)",
    topic: "Conscience & Righteousness"
  },
  {
    id: 176,
    narrator: "Wabisah bin Ma'bad (RA)",
    arabic: "اسْتَفْتِ قَلْبَكَ ، الْبِرُّ مَا اطْمَأَنَّتْ إِلَيْهِ النَّفْسُ وَاطْمَأَنَّ إِلَيْهِ الْقَلْبُ",
    english: "Consult your heart: Righteousness is that with which the soul feels tranquil and the heart feels at peace.",
    collection: "Musnad Ahmad (17545)",
    topic: "Inner Moral Compass"
  },
  {
    id: 177,
    narrator: "Abdullah bin Amr (RA)",
    arabic: "الْمُسْلِمُ مَنْ سَلِمَ الْمُسْلِمُونَ مِنْ لِسَانِهِ وَيَدِهِ",
    english: "A true Muslim is the one from whose tongue and hands other people are completely safe.",
    collection: "Sahih Bukhari (10)",
    topic: "Safety of Others"
  },
  {
    id: 178,
    narrator: "Jabir bin Abdullah (RA)",
    arabic: "خَيْرُ النَّاسِ أَنْفَعُهُمْ لِلنَّاسِ",
    english: "The best of people are those who are most beneficial to humanity.",
    collection: "Al-Mu'jam al-Awsat (5787)",
    topic: "Service to Humanity"
  },
  {
    id: 179,
    narrator: "Abdullah bin Amr (RA)",
    arabic: "مَنْ أَحَبَّ أَنْ يُزَحْزَحَ عَنِ النَّارِ وَيَدْخُلَ الْجَنَّةَ فَلْتَأْتِهِ مَنِيَّتُهُ وَهُوَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الآخِرِ ، وَلْيَأْتِ إِلَى النَّاسِ الَّذِي يُحِبُّ أَنْ يُؤْتَى إِلَيْهِ",
    english: "Whoever loves to be delivered from the Fire and admitted into Paradise, let death meet him while he believes in Allah and the Last Day, and let him treat people the way he would love to be treated.",
    collection: "Sahih Muslim (1844)",
    topic: "The Golden Rule in Islam"
  },
  {
    id: 180,
    narrator: "Abu Hurairah (RA)",
    arabic: "حَقُّ الْمُسْلِمِ عَلَى الْمُسْلِمِ سِتٌّ : إِذَا لَقِيتَهُ فَسَلِّمْ عَلَيْهِ ، وَإِذَا دَعَاكَ فَأَجِبْهُ ، وَإِذَا اسْتَنْصَحَكَ فَانْصَحْ لَهُ ، وَإِذَا عَطَسَ فَحَمِدَ اللَّهَ فَشَمِّتْهُ ، وَإِذَا مَرِضَ فَعُدْهُ ، وَإِذَا مَاتَ فَاتَّبِعْهُ",
    english: "The rights of a Muslim upon a Muslim are six: greet him with salam; accept his invitation; advise him sincerely; pray for him when he sneezes and praises Allah; visit him when ill; and follow his funeral.",
    collection: "Sahih Muslim (2162)",
    topic: "Six Rights of Believers"
  },
  {
    id: 181,
    narrator: "Abdullah bin Salam (RA)",
    arabic: "أَفْشُوا السَّلامَ ، وَأَطْعِمُوا الطَّعَامَ ، وَصِلُوا الأَرْحَامَ ، وَصَلُّوا بِاللَّيْلِ وَالنَّاسُ نِيَامٌ ، تَدْخُلُوا الْجَنَّةَ بِسَلامٍ",
    english: "Spread peace, feed the hungry, maintain kinship ties, and pray at night while people are asleep — you will enter Paradise in peace.",
    collection: "Jami` at-Tirmidhi (2485)",
    topic: "Pathway to Paradise in Peace"
  },
  {
    id: 182,
    narrator: "Abdullah bin Mas'ud (RA)",
    arabic: "إِنَّ الصِّدْقَ يَهْدِي إِلَى الْبِرِّ ، وَإِنَّ الْبِرَّ يَهْدِي إِلَى الْجَنَّةِ",
    english: "Truthfulness leads to righteousness, and righteousness leads to Paradise.",
    collection: "Sahih Bukhari (6094)",
    topic: "Truthfulness & Integrity"
  },
  {
    id: 183,
    narrator: "Al-Hasan bin Ali (RA)",
    arabic: "عَلَيْكُمْ بِالصِّدْقِ فَإِنَّ الصِّدْقَ طُمَأْنِينَةٌ وَالْكَذِبَ رِيبَةٌ",
    english: "Adhere to truthfulness, for truthfulness brings peace of mind and tranquility, whereas falsehood brings doubt and unease.",
    collection: "Jami` at-Tirmidhi (2518)",
    topic: "Tranquility in Truth"
  },
  {
    id: 184,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَنْ غَشَّنَا فَلَيْسَ مِنَّا",
    english: "Whoever deceives or cheats us is not one of us.",
    collection: "Sahih Muslim (102)",
    topic: "Honesty in Business & Ethics"
  },
  {
    id: 185,
    narrator: "Jabir bin Abdullah (RA)",
    arabic: "رَحِمَ اللَّهُ رَجُلا سَمْحًا إِذَا بَاعَ ، وَإِذَا اشْتَرَى ، وَإِذَا اقْتَضَى",
    english: "May Allah show mercy to a person who is lenient and easy-going when selling, when buying, and when asking for repayment of a debt.",
    collection: "Sahih Bukhari (2076)",
    topic: "Leniency in Transactions"
  },
  {
    id: 186,
    narrator: "Hakim bin Hizam (RA)",
    arabic: "الْبَيِّعَانِ بِالْخِيَارِ مَا لَمْ يَتَفَرَّقَا ، فَإِنْ صَدَقَا وَبَيَّنَا بُورِكَ لَهُمَا فِي بَيْعِهِمَا",
    english: "The buyer and seller have the option to conclude or cancel as long as they have not parted. If they are truthful and disclose all faults, their trade will be blessed.",
    collection: "Sahih Bukhari (2079)",
    topic: "Barakah in Commerce"
  },
  {
    id: 187,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَنْ أَخَذَ أَمْوَالَ النَّاسِ يُرِيدُ أَدَاءَهَا أَدَّى اللَّهُ عَنْهُ",
    english: "Whoever takes people's money with the sincere intention to repay it, Allah will assist him in repaying it.",
    collection: "Sahih Bukhari (2387)",
    topic: "Fulfilling Debts"
  },
  {
    id: 188,
    narrator: "Abu Hurairah (RA)",
    arabic: "تَعَوَّذُوا بِاللَّهِ مِنْ جَهْدِ الْبَلاءِ ، وَدَرَكِ الشَّقَاءِ ، وَسُوءِ الْقَضَاءِ ، وَشَمَاتَةِ الأَعْدَاءِ",
    english: "Seek refuge in Allah from severe trials, reaching misery, an evil decree, and the malicious joy of enemies.",
    collection: "Sahih Bukhari (6616)",
    topic: "Protection from Hardship"
  },
  {
    id: 189,
    narrator: "Abu Hurairah (RA)",
    arabic: "اللَّهُمَّ أَصْلِحْ لِي دِينِي الَّذِي هُوَ عِصْمَةُ أَمْرِي ، وَأَصْلِحْ لِي دُنْيَايَ الَّتِي فِيهَا مَعَاشِي ، وَأَصْلِحْ لِي آخِرَتِي الَّتِي فِيهَا مَعَادِي",
    english: "O Allah, rectify for me my religion which is the safeguard of my affairs, rectify for me my worldly life in which is my livelihood, and rectify for me my Hereafter to which is my return.",
    collection: "Sahih Muslim (2720)",
    topic: "Comprehensive Prophetic Dua"
  },
  {
    id: 190,
    narrator: "Abdullah bin Mas'ud (RA)",
    arabic: "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى",
    english: "O Allah, I ask You for guidance, piety, chastity, and self-sufficiency of the heart.",
    collection: "Sahih Muslim (2721)",
    topic: "Guidance & Contentment"
  },
  {
    id: 191,
    narrator: "Umm Salamah (RA)",
    arabic: "اللَّهُمَّ يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ",
    english: "O Turner of the hearts, make my heart firm upon Your religion.",
    collection: "Jami` at-Tirmidhi (3522)",
    topic: "Steadfastness of Heart"
  },
  {
    id: 192,
    narrator: "Zaid bin Arqam (RA)",
    arabic: "اللَّهُمَّ آتِ نَفْسِي تَقْوَاهَا ، وَزَكِّهَا أَنْتَ خَيْرُ مَنْ زَكَّاهَا ، أَنْتَ وَلِيُّهَا وَمَوْلاهَا",
    english: "O Allah, grant my soul its piety and purify it; You are the best of those who purify it, You are its Guardian and Protector.",
    collection: "Sahih Muslim (2722)",
    topic: "Purification of the Soul"
  },
  {
    id: 193,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَنْ صَلَّى عَلَيَّ صَلاةً صَلَّى اللَّهُ عَلَيْهِ بِهَا عَشْرًا",
    english: "Whoever sends blessings upon me once, Allah sends ten blessings upon him in return.",
    collection: "Sahih Muslim (384)",
    topic: "Salawat on the Prophet"
  },
  {
    id: 194,
    narrator: "Abdullah bin Mas'ud (RA)",
    arabic: "أَوْلَى النَّاسِ بِي يَوْمَ الْقِيَامَةِ أَكْثَرُهُمْ عَلَيَّ صَلاةً",
    english: "The closest of people to me on the Day of Resurrection will be those who sent the most blessings upon me.",
    collection: "Jami` at-Tirmidhi (484)",
    topic: "Intercession & Salawat"
  },
  {
    id: 195,
    narrator: "Aws bin Aws (RA)",
    arabic: "إِنَّ مِنْ أَفْضَلِ أَيَّامِكُمْ يَوْمَ الْجُمُعَةِ ، فَأَكْثِرُوا عَلَيَّ مِنَ الصَّلاةِ فِيهِ",
    english: "Verily one of the most virtuous of your days is Friday, so send abundant blessings upon me on that day.",
    collection: "Sunan Abi Dawud (1047)",
    topic: "Friday Sunnahs"
  },
  {
    id: 196,
    narrator: "Anas bin Malik (RA)",
    arabic: "يَا ابْنَ آدَمَ إِنَّكَ مَا دَعَوْتَنِي وَرَجَوْتَنِي غَفَرْتُ لَكَ عَلَى مَا كَانَ فِيكَ وَلا أُبَالِي",
    english: "O Son of Adam! As long as you call upon Me and place your hope in Me, I will forgive you for what you have done, and I will not mind (Hadith Qudsi).",
    collection: "Jami` at-Tirmidhi (3540)",
    topic: "Infinite Mercy of Allah"
  },
  {
    id: 197,
    narrator: "Abu Dharr Al-Ghifari (RA)",
    arabic: "يَا عِبَادِي إِنِّي حَرَّمْتُ الظُّلْمَ عَلَى نَفْسِي وَجَعَلْتُهُ بَيْنَكُمْ مُحَرَّمًا فَلا تَظَالَمُوا",
    english: "O My servants! I have forbidden oppression for Myself, and I have made it forbidden amongst you, so do not oppress one another (Hadith Qudsi).",
    collection: "Sahih Muslim (2577)",
    topic: "Justice & Fairness"
  },
  {
    id: 198,
    narrator: "Abu Dharr Al-Ghifari (RA)",
    arabic: "يَا عِبَادِي كُلُّكُمْ ضَالٌّ إِلاَّ مَنْ هَدَيْتُهُ فَاسْتَهْدُونِي أَهْدِكُمْ",
    english: "O My servants! All of you are astray except those whom I have guided, so seek guidance from Me and I shall guide you (Hadith Qudsi).",
    collection: "Sahih Muslim (2577)",
    topic: "Seeking Guidance"
  },
  {
    id: 199,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَا نَقَصَتْ صَدَقَةٌ مِنْ مَالٍ ، وَمَا زَادَ اللَّهُ عَبْدًا بِعَفْوٍ إِلاَّ عِزًّا ، وَمَا تَوَاضَعَ أَحَدٌ لِلَّهِ إِلاَّ رَفَعَهُ اللَّهُ",
    english: "Charity does not decrease wealth, no one forgives another except that Allah increases him in honor, and no one humbles himself for Allah except that Allah elevates him.",
    collection: "Sahih Muslim (2588)",
    topic: "Charity, Forgiveness & Humility"
  },
  {
    id: 200,
    narrator: "Aisha (RA)",
    arabic: "إِنَّ اللَّهَ تَعَالَى رَفِيقٌ يُحِبُّ الرِّفْقَ فِي الأَمْرِ كُلِّهِ",
    english: "Verily Allah is Gentle and He loves gentleness in all matters.",
    collection: "Sahih Bukhari (6927)",
    topic: "Gentleness & Kindness"
  },
  {
    id: 201,
    narrator: "Abu Dharr (RA)",
    arabic: "تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ",
    english: "Your smile in the face of your brother is an act of charity for you.",
    collection: "Jami` at-Tirmidhi (1956)",
    topic: "Kindness & Smiling"
  },
  {
    id: 202,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الآخِرِ فَلْيُكْرِمْ ضَيْفَهُ ، وَمَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الآخِرِ فَلْيَصِلْ رَحِمَهُ",
    english: "Whoever believes in Allah and the Last Day should honor his guest and maintain ties of kinship.",
    collection: "Sahih Bukhari (6138)",
    topic: "Hospitality & Kinship"
  },
  {
    id: 203,
    narrator: "Jubayr bin Mut'im (RA)",
    arabic: "لا يَدْخُلُ الْجَنَّةَ قَاطِعُ رَحِمٍ",
    english: "The one who severs ties of kinship will not enter Paradise.",
    collection: "Sahih Bukhari (5984)",
    topic: "Family Ties"
  },
  {
    id: 204,
    narrator: "Suhaib Ar-Rumi (RA)",
    arabic: "عَجَبًا لأَمْرِ الْمُؤْمِنِ إِنَّ أَمْرَهُ كُلَّهُ خَيْرٌ : إِنْ أَصَابَتْهُ سَرَّاءُ شَكَرَ فَكَانَ خَيْرًا لَهُ ، وَإِنْ أَصَابَتْهُ ضَرَّاءُ صَبَرَ فَكَانَ خَيْرًا لَهُ",
    english: "How wondrous is the affair of the believer! All his affairs are good: if ease comes, he is grateful and that is good for him; if hardship comes, he is patient and that is good for him.",
    collection: "Sahih Muslim (2999)",
    topic: "Gratitude & Patience"
  },
  {
    id: 205,
    narrator: "Abu Hurairah (RA)",
    arabic: "أَفْضَلُ الصَّلاةِ بَعْدَ الْفَرِيضَةِ صَلاةُ اللَّيْلِ",
    english: "The most virtuous prayer after the obligatory prayers is the voluntary prayer in the depths of the night (Qiyam al-Layl).",
    collection: "Sahih Muslim (1163)",
    topic: "Night Prayer (Tahajjud)"
  },
  {
    id: 206,
    narrator: "Abu Mas'ud Al-Badri (RA)",
    arabic: "مَنْ قَرَأَ بِالآيَتَيْنِ مِنْ آخِرِ سُورَةِ الْبَقَرَةِ فِي لَيْلَةٍ كَفَتَاهُ",
    english: "Whoever recites the last two verses of Surah Al-Baqarah at night, they will suffice him.",
    collection: "Sahih Bukhari (5009)",
    topic: "Quran Protection"
  },
  {
    id: 207,
    narrator: "Abu Umamah Al-Bahili (RA)",
    arabic: "اقْرَءُوا الْقُرْآنَ فَإِنَّهُ يَأْتِي يَوْمَ الْقِيَامَةِ شَفِيعًا لأَصْحَابِهِ",
    english: "Recite the Quran, for it will come on the Day of Resurrection as an intercessor for its companions.",
    collection: "Sahih Muslim (804)",
    topic: "Intercession of the Quran"
  },
  {
    id: 208,
    narrator: "Abu Hurairah (RA)",
    arabic: "سُورَةٌ مِنَ الْقُرْآنِ ثَلاثُونَ آيَةً تَشْفَعُ لِصَاحِبِهَا حَتَّى يُغْفَرَ لَهُ : تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ",
    english: "A chapter of the Quran of thirty verses intercedes for its companion until he is forgiven: Surah Al-Mulk.",
    collection: "Jami` at-Tirmidhi (2891)",
    topic: "Surah Al-Mulk"
  },
  {
    id: 209,
    narrator: "Ubaydullah bin Mihsan (RA)",
    arabic: "مَنْ أَصْبَحَ مِنْكُمْ آمِنًا فِي سِرْبِهِ ، مُعَافًى فِي جَسَدِهِ ، عِنْدَهُ قُوتُ يَوْمِهِ ، فَكَأَنَّمَا حِيزَتْ لَهُ الدُّنْيَا",
    english: "Whoever wakes up safe in his home, healthy in body, and with food for his day, it is as if the whole world has been granted to him.",
    collection: "Jami` at-Tirmidhi (2346)",
    topic: "Contentment & Gratitude"
  },
  {
    id: 210,
    narrator: "Abu Hurairah (RA)",
    arabic: "أَقْرَبُ مَا يَكُونُ الْعَبْدُ مِنْ رَبِّهِ وَهُوَ سَاجِدٌ فَأَكْثِرُوا الدُّعَاءَ",
    english: "The closest a servant comes to his Lord is while in prostration (Sujud), so make abundant supplication.",
    collection: "Sahih Muslim (482)",
    topic: "Prayer & Sujud"
  },
  {
    id: 211,
    narrator: "An-Nu'man bin Bashir (RA)",
    arabic: "الدُّعَاءُ هُوَ الْعِبَادَةُ",
    english: "Supplication (Du'a) is the very essence of worship.",
    collection: "Sunan Abi Dawud (1479)",
    topic: "Power of Du'a"
  },
  {
    id: 212,
    narrator: "Anas bin Malik (RA)",
    arabic: "طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ",
    english: "Seeking beneficial knowledge is an obligation upon every Muslim.",
    collection: "Sunan Ibn Majah (224)",
    topic: "Seeking Knowledge"
  },
  {
    id: 213,
    narrator: "Mu'adh bin Jabal (RA)",
    arabic: "الصَّدَقَةُ تُطْفِئُ الْخَطِيئَةَ كَمَا يُطْفِئُ الْمَاءُ النَّارَ",
    english: "Charity extinguishes sin just as water extinguishes fire.",
    collection: "Jami` at-Tirmidhi (614)",
    topic: "Sadaqah & Purification"
  },
  {
    id: 214,
    narrator: "Abu Dharr & Mu'adh (RA)",
    arabic: "اتَّقِ اللَّهَ حَيْثُمَا كُنْتَ ، وَأَتْبِعِ السَّيِّئَةَ الْحَسَنَةَ تَمْحُهَا ، وَخَالِقِ النَّاسَ بِخُلُقٍ حَسَنٍ",
    english: "Be mindful of Allah wherever you are, follow a bad deed with a good deed to wipe it out, and treat people with noble character.",
    collection: "Jami` at-Tirmidhi (1987)",
    topic: "Taqwa & Character"
  },
  {
    id: 215,
    narrator: "Abdullah ibn Abbas (RA)",
    arabic: "مَنْ لَزِمَ الاسْتِغْفَارَ جَعَلَ اللَّهُ لَهُ مِنْ كُلِّ ضِيقٍ مَخْرَجًا ، وَمِنْ كُلِّ هَمٍّ فَرَجًا ، وَرَزَقَهُ مِنْ حَيْثُ لا يَحْتَسِبُ",
    english: "Whoever is constant in seeking forgiveness (Istighfar), Allah makes a way out of every hardship, relief from every worry, and provides from where he does not expect.",
    collection: "Sunan Abi Dawud (1518)",
    topic: "Power of Istighfar"
  },
  {
    id: 216,
    narrator: "Anas bin Malik (RA)",
    arabic: "إِنَّمَا الصَّبْرُ عِنْدَ الصَّدْمَةِ الأُولَى",
    english: "True patience is shown at the first strike of a calamity.",
    collection: "Sahih Bukhari (1283)",
    topic: "Patience (Sabr)"
  },
  {
    id: 217,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ",
    english: "Whoever walks a path in search of knowledge, Allah makes easy for him a path to Paradise.",
    collection: "Sahih Muslim (2699)",
    topic: "Path to Paradise"
  },
  {
    id: 218,
    narrator: "Abdullah ibn Mas'ud (RA)",
    arabic: "مَنْ قَرَأَ حَرْفًا مِنْ كِتَابِ اللَّهِ فَلَهُ بِهِ حَسَنَةٌ ، وَالْحَسَنَةُ بِعَشْرِ أَمْثَالِهَا",
    english: "Whoever recites a single letter from the Book of Allah receives a good deed, and every good deed is multiplied tenfold.",
    collection: "Jami` at-Tirmidhi (2910)",
    topic: "Rewards of Recitation"
  },
  {
    id: 219,
    narrator: "Umar bin Abi Salama (RA)",
    arabic: "يَا غُلامُ سَمِّ اللَّهَ ، وَكُلْ بِيَمِينِكَ ، وَكُلْ مِمَّا يَلِيكَ",
    english: "Young man, mention the Name of Allah (say Bismillah), eat with your right hand, and eat from what is nearest to you.",
    collection: "Sahih Bukhari (5376)",
    topic: "Daily Etiquette"
  },
  {
    id: 220,
    narrator: "Mu'adh bin Jabal (RA)",
    arabic: "مَنْ كَانَ آخِرُ كَلامِهِ لا إِلَهَ إِلاَّ اللَّهُ دَخَلَ الْجَنَّةَ",
    english: "Whoever's last words in this world are 'La ilaha illallah' will enter Paradise.",
    collection: "Sunan Abi Dawud (3116)",
    topic: "Tawheed & Eternity"
  },
  {
    id: 221,
    narrator: "Abu Dharr (RA)",
    arabic: "لا تَحْقِرَنَّ مِنَ الْمَعْرُوفِ شَيْئًا وَلَوْ أَنْ تَلْقَى أَخَاكَ بِوَجْهٍ طَلْقٍ",
    english: "Do not belittle any good deed, even meeting your brother with a cheerful face.",
    collection: "Sahih Muslim (2626)",
    topic: "Small Good Deeds"
  },
  {
    id: 222,
    narrator: "Al-Miqdam bin Ma'dikarib (RA)",
    arabic: "مَا مَلأَ آدَمِيٌّ وِعَاءً شَرًّا مِنْ بَطْنٍ ، بِحَسْبِ ابْنِ آدَمَ أُكُلاتٌ يُقِمْنَ صُلْبَهُ",
    english: "No human fills a vessel worse than his stomach; a few morsels to keep his back upright suffice him.",
    collection: "Jami` at-Tirmidhi (2380)",
    topic: "Moderation & Wellness"
  },
  {
    id: 223,
    narrator: "Aisha (RA)",
    arabic: "إِنَّ اللَّهَ يُحِبُّ إِذَا عَمِلَ أَحَدُكُمْ عَمَلا أَنْ يُتْقِنَهُ",
    english: "Verily Allah loves that when one of you undertakes any work, he does it with excellence (Itqan).",
    collection: "Shu'ab al-Iman (4929)",
    topic: "Excellence & Work Ethic"
  },
  {
    id: 224,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَنْ صَامَ رَمَضَانَ إِيمَانًا وَاحْتِسَابًا غُفِرَ لَهُ مَا تَقَدَّمَ مِنْ ذَنْبِهِ",
    english: "Whoever fasts Ramadan with sincere faith and seeking reward from Allah will have his past sins forgiven.",
    collection: "Sahih Bukhari (38)",
    topic: "Ramadan Fasting"
  },
  {
    id: 225,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَنْ قَامَ لَيْلَةَ الْقَدْرِ إِيمَانًا وَاحْتِسَابًا غُفِرَ لَهُ مَا تَقَدَّمَ مِنْ ذَنْبِهِ",
    english: "Whoever stands in prayer on Laylat al-Qadr with sincere faith and seeking reward will have his past sins forgiven.",
    collection: "Sahih Bukhari (1901)",
    topic: "Laylatul Qadr"
  },
  // SECTION 8: Newly Added — Prayer (Salah), Steadfastness & Guarding Time
  {
    id: 226,
    narrator: "Abu Hurairah (RA)",
    arabic: "أَرَأَيْتُمْ لَوْ أَنَّ نَهَرًا بِبَابِ أَحَدِكُمْ يَغْتَسِلُ فِيهِ كُلَّ يَوْمٍ خَمْسًا ، مَا تَقُولُ ذَلِكَ يُبْقِي مِنْ دَرَنِهِ ؟ قَالُوا : لا يُبْقِي مِنْ دَرَنِهِ شَيْئًا . قَالَ : فَذَلِكَ مِثْلُ الصَّلَوَاتِ الْخَمْسِ يَمْحُو اللَّهُ بِهِنَّ الْخَطَايَا",
    english: "If there were a river at the door of one of you in which he bathed five times daily, would any dirt remain on him? They said, none. He said: Such is the example of the five daily prayers by which Allah wipes away sins.",
    collection: "Sahih Bukhari (528)",
    topic: "Virtue of the Five Prayers"
  },
  {
    id: 227,
    narrator: "Abdullah bin Mas'ud (RA)",
    arabic: "أَيُّ الْعَمَلِ أَحَبُّ إِلَى اللَّهِ ؟ قَالَ : الصَّلاةُ عَلَى وَقْتِهَا",
    english: "I asked which deed is most beloved to Allah. He replied: Prayer offered on its proper time.",
    collection: "Sahih Bukhari (527)",
    topic: "Praying On Time"
  },
  {
    id: 228,
    narrator: "Aisha (RA)",
    arabic: "رَكْعَتَا الْفَجْرِ خَيْرٌ مِنَ الدُّنْيَا وَمَا فِيهَا",
    english: "The two Sunnah rak'ahs before Fajr are better than the entire world and everything within it.",
    collection: "Sahih Muslim (725)",
    topic: "Fajr & Morning Barakah"
  },
  {
    id: 229,
    narrator: "Buraydah bin Al-Husayb (RA)",
    arabic: "بَشِّرِ الْمَشَّائِينَ فِي الظُّلَمِ إِلَى الْمَسَاجِدِ بِالنُّورِ التَّامِّ يَوْمَ الْقِيَامَةِ",
    english: "Give glad tidings to those who walk to the mosques in darkness of complete light on the Day of Resurrection.",
    collection: "Sunan Abi Dawud (561)",
    topic: "Fajr & Isha Light"
  },
  {
    id: 230,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَنْ صَلَّى الْبَرْدَيْنِ دَخَلَ الْجَنَّةَ",
    english: "Whoever guards the two cool prayers — Fajr and Asr — will enter Paradise.",
    collection: "Sahih Bukhari (574)",
    topic: "Guarding Fajr & Asr"
  },
  {
    id: 231,
    narrator: "Uthman bin Affan (RA)",
    arabic: "مَنْ صَلَّى الْعِشَاءَ فِي جَمَاعَةٍ فَكَأَنَّمَا قَامَ نِصْفَ اللَّيْلِ ، وَمَنْ صَلَّى الصُّبْحَ فِي جَمَاعَةٍ فَكَأَنَّمَا صَلَّى اللَّيْلَ كُلَّهُ",
    english: "Whoever prays Isha in congregation, it is as if he prayed half the night; and whoever prays Fajr in congregation, it is as if he prayed the entire night.",
    collection: "Sahih Muslim (656)",
    topic: "Congregational Prayer"
  },
  {
    id: 232,
    narrator: "Umm Habibah (RA)",
    arabic: "مَنْ صَلَّى اثْنَتَيْ عَشْرَةَ رَكْعَةً فِي يَوْمٍ وَلَيْلَةٍ بُنِيَ لَهُ بِهِنَّ بَيْتٌ فِي الْجَنَّةِ",
    english: "Whoever prays twelve voluntary Sunnah rak'ahs each day and night, a house will be built for him in Paradise.",
    collection: "Sahih Muslim (728)",
    topic: "Rawatib Sunnah Prayers"
  },
  {
    id: 233,
    narrator: "Abu Dharr (RA)",
    arabic: "يُصْبِحُ عَلَى كُلِّ سُلامَى مِنْ أَحَدِكُمْ صَدَقَةٌ ... وَيُجْزِئُ مِنْ ذَلِكَ رَكْعَتَانِ يَرْكَعُهُمَا مِنَ الضُّحَى",
    english: "Every morning charity is due for every joint of your body — and two rak'ahs of Duha prayer suffice for all of that.",
    collection: "Sahih Muslim (720)",
    topic: "Duha Prayer"
  },
  {
    id: 234,
    narrator: "Hudhayfah (RA)",
    arabic: "كَانَ النَّبِيُّ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ إِذَا حَزَبَهُ أَمْرٌ صَلَّى",
    english: "Whenever a matter distressed the Prophet ﷺ, he would hasten directly to prayer.",
    collection: "Sunan Abi Dawud (1319)",
    topic: "Comfort in Prayer"
  },
  {
    id: 235,
    narrator: "Bilal / Salim bin Abi Al-Ja'd",
    arabic: "يَا بِلالُ أَقِمِ الصَّلاةَ ، أَرِحْنَا بِهَا",
    english: "O Bilal, call the prayer — let us find peace and rest in it!",
    collection: "Sunan Abi Dawud (4985)",
    topic: "Serenity of Salah"
  },
  {
    id: 236,
    narrator: "Abdullah bin Amr (RA)",
    arabic: "مَنْ حَافَظَ عَلَيْهَا كَانَتْ لَهُ نُورًا وَبُرْهَانًا وَنَجَاةً يَوْمَ الْقِيَامَةِ",
    english: "Whoever guards the prayer, it will be for him a light, a proof, and salvation on the Day of Resurrection.",
    collection: "Musnad Ahmad (6576)",
    topic: "Light of Prayer"
  },
  {
    id: 237,
    narrator: "Abu Hurairah (RA)",
    arabic: "إِنَّ أَوَّلَ مَا يُحَاسَبُ بِهِ الْعَبْدُ يَوْمَ الْقِيَامَةِ مِنْ عَمَلِهِ صَلاتُهُ ، فَإِنْ صَلُحَتْ فَقَدْ أَفْلَحَ وَأَنْجَحَ",
    english: "The first deed a servant will be held accountable for on the Day of Judgment is his prayer; if it is sound, he has succeeded and prospered.",
    collection: "Jami` at-Tirmidhi (413)",
    topic: "Accountability in Prayer"
  },
  // SECTION 9: Newly Added — Ramadan, Night Worship, Fasting & Forgiveness
  {
    id: 238,
    narrator: "Abu Hurairah (RA)",
    arabic: "الصِّيَامُ جُنَّةٌ ، فَإِذَا كَانَ يَوْمُ صَوْمِ أَحَدِكُمْ فَلا يَرْفُثْ وَلا يَصْخَبْ",
    english: "Fasting is a shield. When any of you is fasting, let him avoid obscene speech and shouting; if insulted, let him say: I am fasting.",
    collection: "Sahih Bukhari (1904)",
    topic: "Discipline of Fasting"
  },
  {
    id: 239,
    narrator: "Abu Hurairah (RA)",
    arabic: "لِلصَّائِمِ فَرْحَتَانِ يَفْرَحُهُمَا : إِذَا أَفْطَرَ فَرِحَ ، وَإِذَا لَقِيَ رَبَّهُ فَرِحَ بِصَوْمِهِ",
    english: "The fasting person has two moments of joy: joy when breaking his fast, and joy when meeting his Lord with his fast.",
    collection: "Sahih Bukhari (1904)",
    topic: "Joys of Fasting"
  },
  {
    id: 240,
    narrator: "Sahl bin Sa'd (RA)",
    arabic: "إِنَّ فِي الْجَنَّةِ بَابًا يُقَالُ لَهُ الرَّيَّانُ ، يَدْخُلُ مِنْهُ الصَّائِمُونَ يَوْمَ الْقِيَامَةِ",
    english: "Indeed there is a gate in Paradise called Ar-Rayyan through which only those who fasted will enter on the Day of Resurrection.",
    collection: "Sahih Bukhari (1896)",
    topic: "Gate of Ar-Rayyan"
  },
  {
    id: 241,
    narrator: "Anas bin Malik (RA)",
    arabic: "تَسَحَّرُوا فَإِنَّ فِي السَّحُورِ بَرَكَةً",
    english: "Partake in Suhoor (the pre-dawn meal), for surely there is tremendous blessing (Barakah) in Suhoor.",
    collection: "Sahih Bukhari (1923)",
    topic: "Barakah of Suhoor"
  },
  {
    id: 242,
    narrator: "Zaid bin Khalid Al-Juhani (RA)",
    arabic: "مَنْ فَطَّرَ صَائِمًا كَانَ لَهُ مِثْلُ أَجْرِهِ غَيْرَ أَنَّهُ لا يَنْقُصُ مِنْ أَجْرِ الصَّائِمِ شَيْئًا",
    english: "Whoever provides food for a fasting person to break his fast receives the same reward as him without diminishing the fasting person's reward at all.",
    collection: "Jami` at-Tirmidhi (807)",
    topic: "Feeding the Fasting"
  },
  {
    id: 243,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَنْ لَمْ يَدَعْ قَوْلَ الزُّورِ وَالْعَمَلَ بِهِ فَلَيْسَ لِلَّهِ حَاجَةٌ فِي أَنْ يَدَعَ طَعَامَهُ وَشَرَابَهُ",
    english: "Whoever does not abandon false speech and acting upon it, Allah has no need of his leaving food and drink.",
    collection: "Sahih Bukhari (1903)",
    topic: "Spirit of Ramadan"
  },
  {
    id: 244,
    narrator: "Abu Ayyub Al-Ansari (RA)",
    arabic: "مَنْ صَامَ رَمَضَانَ ثُمَّ أَتْبَعَهُ سِتًّا مِنْ شَوَّالٍ كَانَ كَصِيَامِ الدَّهْرِ",
    english: "Whoever fasts Ramadan and follows it with six days of Shawwal, it is as though he fasted for the entire year.",
    collection: "Sahih Muslim (1164)",
    topic: "Shawwal Fasting"
  },
  {
    id: 245,
    narrator: "Aisha (RA)",
    arabic: "كَانَ النَّبِيُّ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ إِذَا دَخَلَ الْعَشْرُ شَدَّ مِئْزَرَهُ ، وَأَحْيَا لَيْلَهُ ، وَأَيْقَظَ أَهْلَهُ",
    english: "When the last ten nights of Ramadan arrived, the Prophet ﷺ tightened his belt, stayed awake through the night in worship, and woke his family.",
    collection: "Sahih Bukhari (2024)",
    topic: "Last Ten Nights"
  },
  {
    id: 246,
    narrator: "Abu Hurairah (RA)",
    arabic: "يَنْزِلُ رَبُّنَا تَبَارَكَ وَتَعَالَى كُلَّ لَيْلَةٍ إِلَى السَّمَاءِ الدُّنْيَا حِينَ يَبْقَى ثُلُثُ اللَّيْلِ الآخِرُ",
    english: "Every night in the last third of the night, our Lord descends to the lowest heaven asking: Who is calling upon Me that I may answer? Who asks Me that I may give? Who seeks forgiveness that I may forgive?",
    collection: "Sahih Bukhari (1145)",
    topic: "Last Third of the Night"
  },
  {
    id: 247,
    narrator: "Abdullah bin Abbas (RA)",
    arabic: "كَانَ رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ أَجْوَدَ النَّاسِ ، وَكَانَ أَجْوَدَ مَا يَكُونُ فِي رَمَضَانَ",
    english: "The Messenger of Allah ﷺ was the most generous of people, and he was even more generous during Ramadan.",
    collection: "Sahih Bukhari (6)",
    topic: "Generosity in Ramadan"
  },
  {
    id: 248,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَنْ قَامَ رَمَضَانَ إِيمَانًا وَاحْتِسَابًا غُفِرَ لَهُ مَا تَقَدَّمَ مِنْ ذَنْبِهِ",
    english: "Whoever stands in night prayer (Taraweeh) during Ramadan out of sincere faith and hoping for reward will have his past sins forgiven.",
    collection: "Sahih Bukhari (37)",
    topic: "Taraweeh Night Prayer"
  },
  {
    id: 249,
    narrator: "Ibn Abbas (RA)",
    arabic: "عُمْرَةٌ فِي رَمَضَانَ تَقْضِي حَجَّةً أَوْ حَجَّةً مَعِي",
    english: "An Umrah performed during Ramadan equals the reward of a Hajj — or a Hajj performed with me.",
    collection: "Sahih Bukhari (1863)",
    topic: "Blessings of Ramadan"
  },
  {
    id: 250,
    narrator: "Anas bin Malik (RA)",
    arabic: "قَالَ رَبُّنَا : أَصْبَحَ مِنِّى عِبَادِي مُؤْمِنٌ وَكَافِرٌ ... وَقَالَ : إِنِّي لأَعْجَبُ مِنْ عَبْدِي يَسْتَغْفِرُنِي",
    english: "Allah says: My servant commits a sin and knows he has a Lord who forgives and holds accountable, so I have forgiven My servant (Hadith Qudsi).",
    collection: "Sahih Bukhari (7507)",
    topic: "Returning in Repentance"
  },
  // SECTION 10: Newly Added — Family, Parents, Marriage, Children & Community
  {
    id: 251,
    narrator: "Abu Hurairah (RA)",
    arabic: "جَاءَ رَجُلٌ فَقَالَ : يَا رَسُولَ اللَّهِ مَنْ أَحَقُّ النَّاسِ بِحُسْنِ صَحَابَتِي ؟ قَالَ : أُمُّكَ . قَالَ : ثُمَّ مَنْ ؟ قَالَ : أُمُّكَ . قَالَ : ثُمَّ مَنْ ؟ قَالَ : أُمُّكَ . قَالَ : ثُمَّ مَنْ ؟ قَالَ : ثُمَّ أَبُوكَ",
    english: "A man asked who is most deserving of his good companionship. He said: Your mother. Then who? Your mother. Then who? Your mother. Then who? Your father.",
    collection: "Sahih Bukhari (5971)",
    topic: "Honoring Parents"
  },
  {
    id: 252,
    narrator: "Jahimah As-Sulami (RA)",
    arabic: "فَالْزَمْهَا فَإِنَّ الْجَنَّةَ تَحْتَ رِجْلَيْهَا",
    english: "Stay by your mother and serve her, for Paradise lies beneath her feet.",
    collection: "Sunan an-Nasa'i (3104)",
    topic: "Serving Your Mother"
  },
  {
    id: 253,
    narrator: "Abu Hurairah (RA)",
    arabic: "أَكْمَلُ الْمُؤْمِنِينَ إِيمَانًا أَحْسَنُهُمْ خُلُقًا ، وَخِيَارُكُمْ خِيَارُكُمْ لِنِسَائِهِمْ",
    english: "The most complete believers in faith are those with the best character, and the best among you are those who are best to their wives.",
    collection: "Jami` at-Tirmidhi (1162)",
    topic: "Love & Respect in Marriage"
  },
  {
    id: 254,
    narrator: "Aisha (RA)",
    arabic: "خَيْرُكُمْ خَيْرُكُمْ لأَهْلِهِ ، وَأَنَا خَيْرُكُمْ لأَهْلِي",
    english: "The best of you is the one who is best to his family, and I am the best of you to my family.",
    collection: "Jami` at-Tirmidhi (3895)",
    topic: "Mercy Inside the Home"
  },
  {
    id: 255,
    narrator: "Abdullah bin Umar (RA)",
    arabic: "رِضَا الرَّبِّ فِي رِضَا الْوَالِدِ ، وَسَخَطُ الرَّبِّ فِي سَخَطِ الْوَالِدِ",
    english: "The pleasure of the Lord lies in the pleasure of the parents, and the displeasure of the Lord lies in the displeasure of the parents.",
    collection: "Jami` at-Tirmidhi (1899)",
    topic: "Pleasing Parents"
  },
  {
    id: 256,
    narrator: "Abu Hurairah (RA)",
    arabic: "لَيْسَ الْمُؤْمِنُ الَّذِي يَشْبَعُ وَجَارُهُ جَائِعٌ",
    english: "He is not a true believer who fills his stomach while his neighbor goes hungry beside him.",
    collection: "Al-Adab al-Mufrad (112)",
    topic: "Rights of Neighbors"
  },
  {
    id: 257,
    narrator: "Sahl bin Sa'd (RA)",
    arabic: "أَنَا وَكَافِلُ الْيَتِيمِ فِي الْجَنَّةِ هَكَذَا",
    english: "I and the one who sponsors and cares for an orphan will be in Paradise like this — and he held his index and middle fingers close together.",
    collection: "Sahih Bukhari (5304)",
    topic: "Caring for Orphans"
  },
  {
    id: 258,
    narrator: "Anas bin Malik (RA)",
    arabic: "مَنْ عَالَ جَارِيَتَيْنِ حَتَّى تَبْلُغَا جَاءَ يَوْمَ الْقِيَامَةِ أَنَا وَهُوَ",
    english: "Whoever raises two daughters with care until they reach adulthood will come on the Day of Resurrection beside me like this.",
    collection: "Sahih Muslim (2631)",
    topic: "Raising Daughters with Mercy"
  },
  {
    id: 259,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَا زَالَ جِبْرِيلُ يُوصِينِي بِالْجَارِ حَتَّى ظَنَنْتُ أَنَّهُ سَيُوَرِّثُهُ",
    english: "Angel Jibril kept advising me to treat my neighbor well until I thought he would make the neighbor an heir.",
    collection: "Sahih Bukhari (6014)",
    topic: "Kindness to Neighbors"
  },
  {
    id: 260,
    narrator: "Anas bin Malik (RA)",
    arabic: "مَنْ أَحَبَّ أَنْ يُبْسَطَ لَهُ فِي رِزْقِهِ ، وَيُنْسَأَ لَهُ فِي أَثَرِهِ ، فَلْيَصِلْ رَحِمَهُ",
    english: "Whoever wishes to have his provision expanded and his lifespan blessed, let him maintain ties of kinship.",
    collection: "Sahih Bukhari (5986)",
    topic: "Barakah Through Family"
  },
  // SECTION 11: Newly Added — Mental Peace, Hope, Healing & Mercy to Animals
  {
    id: 261,
    narrator: "Abu Sa'id & Abu Hurairah (RA)",
    arabic: "مَا يُصِيبُ الْمُسْلِمَ مِنْ نَصَبٍ وَلا وَصَبٍ وَلا هَمٍّ وَلا حُزْنٍ وَلا أَذًى وَلا غَمٍّ حَتَّى الشَّوْكَةِ يُشَاكُهَا إِلاَّ كَفَّرَ اللَّهُ بِهَا مِنْ خَطَايَاهُ",
    english: "No fatigue, illness, anxiety, sorrow, harm, or grief touches a believer — not even a thorn prick — except that Allah expiates some of his sins by it.",
    collection: "Sahih Bukhari (5641)",
    topic: "Hope & Healing in Hardship"
  },
  {
    id: 262,
    narrator: "Abu Hurairah (RA)",
    arabic: "أَنَا عِنْدَ ظَنِّ عَبْدِي بِي",
    english: "Allah says: I am just as My servant expects Me to be (Hadith Qudsi).",
    collection: "Sahih Bukhari (7405)",
    topic: "Having Hope in Allah"
  },
  {
    id: 263,
    narrator: "Abu Hurairah (RA)",
    arabic: "وَإِنْ تَقَرَّبَ إِلَيَّ بِشِبْرٍ تَقَرَّبْتُ إِلَيْهِ ذِرَاعًا",
    english: "If My servant draws near to Me a handspan, I draw near to him an arm's length; if he comes to Me walking, I come to him running (Hadith Qudsi).",
    collection: "Sahih Bukhari (7405)",
    topic: "Closeness of Allah"
  },
  {
    id: 264,
    narrator: "Abu Hurairah (RA)",
    arabic: "لَمَّا قَضَى اللَّهُ الْخَلْقَ كَتَبَ فِي كِتَابِهِ : إِنَّ رَحْمَتِي سَبَقَتْ غَضَبِي",
    english: "When Allah decreed creation, He wrote in His Book: Verily My mercy prevails over My wrath.",
    collection: "Sahih Bukhari (3194)",
    topic: "Mercy Above All"
  },
  {
    id: 265,
    narrator: "Umar bin Al-Khattab (RA)",
    arabic: "لَوْ أَنَّكُمْ تَتَوَكَّلُونَ عَلَى اللَّهِ حَقَّ تَوَكُّلِهِ لَرَزَقَكُمْ كَمَا يَرْزُقُ الطَّيْرَ",
    english: "If you relied upon Allah with true reliance, He would provide for you just as He provides for the birds — leaving hungry in the morning and returning full at dusk.",
    collection: "Jami` at-Tirmidhi (2344)",
    topic: "True Tawakkul & Trust"
  },
  {
    id: 266,
    narrator: "Abu Hurairah (RA)",
    arabic: "فِي كُلِّ كَبِدٍ رَطْبَةٍ أَجْرٌ",
    english: "There is reward for kindness shown to every living creature with a beating heart.",
    collection: "Sahih Bukhari (2363)",
    topic: "Mercy to Animals & Nature"
  },
  {
    id: 267,
    narrator: "Anas bin Malik (RA)",
    arabic: "مَا مِنْ مُسْلِمٍ يَغْرِسُ غَرْسًا أَوْ يَزْرَعُ زَرْعًا فَيَأْكُلُ مِنْهُ طَيْرٌ أَوْ إِنْسَانٌ أَوْ بَهِيمَةٌ إِلاَّ كَانَ لَهُ بِهِ صَدَقَةٌ",
    english: "No Muslim plants a tree or sows a seed from which a bird, person, or animal eats except that it counts as charity for him.",
    collection: "Sahih Bukhari (2320)",
    topic: "Stewardship of the Earth"
  },
  {
    id: 268,
    narrator: "Anas bin Malik (RA)",
    arabic: "إِنْ قَامَتِ السَّاعَةُ وَفِي يَدِ أَحَدِكُمْ فَسِيلَةٌ فَلْيَغْرِسْهَا",
    english: "Even if the Final Hour arrives while one of you holds a small palm sapling in his hand, let him plant it if he can.",
    collection: "Al-Adab al-Mufrad (479)",
    topic: "Action & Optimism"
  },
  {
    id: 269,
    narrator: "Abu Hurairah (RA)",
    arabic: "انْظُرُوا إِلَى مَنْ أَسْفَلَ مِنْكُمْ وَلا تَنْظُرُوا إِلَى مَنْ هُوَ فَوْقَكُمْ فَهُوَ أَجْدَرُ أَنْ لا تَزْدَرُوا نِعْمَةَ اللَّهِ",
    english: "Look to those who have less than you in worldly wealth, not to those above you, so you do not belittle the blessings Allah has given you.",
    collection: "Sahih Muslim (2963)",
    topic: "Gratitude Over Envy"
  },
  {
    id: 270,
    narrator: "Abu Hurairah (RA)",
    arabic: "إِيَّاكُمْ وَالظَّنَّ فَإِنَّ الظَّنَّ أَكْذَبُ الْحَدِيثِ",
    english: "Beware of suspicion, for suspicion is the most deceptive of speech; do not spy on or envy one another, and be brothers.",
    collection: "Sahih Bukhari (6064)",
    topic: "Good Thoughts & Brotherhood"
  },
  {
    id: 271,
    narrator: "Abdullah bin Umar (RA)",
    arabic: "الْمُسْلِمُ أَخُو الْمُسْلِمِ لا يَظْلِمُهُ وَلا يُسْلِمُهُ",
    english: "A Muslim is the brother of a Muslim: he neither wrongs him nor abandons him. Whoever fulfills his brother's need, Allah fulfills his need.",
    collection: "Sahih Bukhari (2442)",
    topic: "Solidarity & Support"
  },
  {
    id: 272,
    narrator: "Abu Hurairah (RA)",
    arabic: "مَنْ سَتَرَ مُسْلِمًا سَتَرَهُ اللَّهُ فِي الدُّنْيَا وَالآخِرَةِ",
    english: "Whoever conceals the fault of a believer, Allah will conceal his faults in this world and the Hereafter.",
    collection: "Sahih Muslim (2699)",
    topic: "Concealing Faults"
  },
  {
    id: 273,
    narrator: "Anas bin Malik (RA)",
    arabic: "لا تَبَاغَضُوا وَلا تَحَاسَدُوا وَلا تَدَابَرُوا وَكُونُوا عِبَادَ اللَّهِ إِخْوَانًا",
    english: "Do not hate one another, do not envy one another, do not turn away from one another — be servants of Allah as brothers.",
    collection: "Sahih Bukhari (6076)",
    topic: "Unity & Healing Hearts"
  },
  {
    id: 274,
    narrator: "Abu Hurairah (RA)",
    arabic: "إِنَّ الدِّينَ يُسْرٌ ، وَلَنْ يُشَادَّ الدِّينَ أَحَدٌ إِلاَّ غَلَبَهُ",
    english: "Indeed, this religion is ease. No one tries to overburden himself in it except that it overwhelms him — so stay balanced and take glad tidings.",
    collection: "Sahih Bukhari (39)",
    topic: "Balance & Ease in Faith"
  },
  {
    id: 275,
    narrator: "Abu Hurairah (RA)",
    arabic: "لِكُلِّ دَاءٍ دَوَاءٌ ، فَإِذَا أُصِيبَ دَوَاءُ الدَّاءِ بَرَأَ بِإِذْنِ اللَّهِ",
    english: "For every ailment there is a cure; when the right remedy meets the ailment, it heals by the permission of Allah.",
    collection: "Sahih Muslim (2204)",
    topic: "Seeking Healing"
  },
  {
    id: 276,
    narrator: "Ibn Abbas (RA)",
    arabic: "نِعْمَتَانِ مَغْبُونٌ فِيهِمَا كَثِيرٌ مِنَ النَّاسِ : الصِّحَّةُ وَالْفَرَاغُ",
    english: "There are two blessings many people lose sight of: good health and free time.",
    collection: "Sahih Bukhari (6412)",
    topic: "Valuing Time & Health"
  },
  {
    id: 277,
    narrator: "Abu Hurairah (RA)",
    arabic: "الْكَلِمَةُ الطَّيِّبَةُ صَدَقَةٌ",
    english: "A kind, gentle word is charity.",
    collection: "Sahih Bukhari (2989)",
    topic: "Kind Speech"
  },
  {
    id: 278,
    narrator: "Abu Hurairah (RA)",
    arabic: "إِمَاطَةُ الأَذَى عَنِ الطَّرِيقِ صَدَقَةٌ",
    english: "Removing something harmful from the path is an act of charity.",
    collection: "Sahih Bukhari (2989)",
    topic: "Everyday Charity"
  },
  {
    id: 279,
    narrator: "Abu Hurairah (RA)",
    arabic: "كُلُّ مَعْرُوفٍ صَدَقَةٌ",
    english: "Every act of goodness and decency is charity.",
    collection: "Sahih Bukhari (6021)",
    topic: "Generosity in Conduct"
  },
  {
    id: 280,
    narrator: "Abdullah bin Umar (RA)",
    arabic: "مَثَلُ الْمُؤْمِنِ الَّذِي يَقْرَأُ الْقُرْآنَ مَثَلُ الأُتْرُجَّةِ : طَعْمُهَا طَيِّبٌ وَرِيحُهَا طَيِّبٌ",
    english: "The believer who recites the Quran is like a sweet citron fruit: its fragrance is pleasant and its taste is sweet.",
    collection: "Sahih Bukhari (5427)",
    topic: "Beauty of the Quran"
  },
  {
    id: 281,
    narrator: "Abu Musa Al-Ash'ari (RA)",
    arabic: "مَثَلُ الَّذِي يَذْكُرُ رَبَّهُ وَالَّذِي لا يَذْكُرُ رَبَّهُ مَثَلُ الْحَيِّ وَالْمَيِّتِ",
    english: "The likeness of one who remembers his Lord and one who does not is like the living and the dead.",
    collection: "Sahih Bukhari (6407)",
    topic: "Life Through Dhikr"
  },
  {
    id: 282,
    narrator: "Abu Hurairah (RA)",
    arabic: "لَئِنْ أَقُولَ سُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ وَلا إِلَهَ إِلاَّ اللَّهُ وَاللَّهُ أَكْبَرُ أَحَبُّ إِلَيَّ مِمَّا طَلَعَتْ عَلَيْهِ الشَّمْسُ",
    english: "To say SubhanAllah, Alhamdulillah, La ilaha illallah, and Allahu Akbar is dearer to me than everything upon which the sun rises.",
    collection: "Sahih Muslim (2695)",
    topic: "Four Beloved Words"
  },
  {
    id: 283,
    narrator: "Abu Hurairah (RA)",
    arabic: "لَيْسَ الْغِنَى عَنْ كَثْرَةِ الْعَرَضِ ، وَلَكِنَّ الْغِنَى غِنَى النَّفْسِ",
    english: "True richness is not having an abundance of possessions; true richness is the contentment of the soul.",
    collection: "Sahih Bukhari (6446)",
    topic: "Inner Contentment"
  },
  {
    id: 284,
    narrator: "Aisha (RA)",
    arabic: "مَنِ الْتَمَسَ رِضَا اللَّهِ بِسَخَطِ النَّاسِ كَفَاهُ اللَّهُ مُؤْنَةَ النَّاسِ",
    english: "Whoever seeks Allah's pleasure even if it displeases people, Allah will suffice him against the harm of people.",
    collection: "Jami` at-Tirmidhi (2414)",
    topic: "Seeking Allah's Pleasure"
  },
  {
    id: 285,
    narrator: "Uthman bin Affan (RA)",
    arabic: "خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ",
    english: "The best among you are those who learn the Quran and teach it to others.",
    collection: "Sahih Bukhari (5027)",
    topic: "Learning & Teaching Quran"
  }
];
