import {
  KidsGameItem,
  KidsDifficulty,
  KidsGameType,
  KidsGameQuestion,
  HabibiKidsService,
} from '../services/habibiKidsService.ts';

function q(
  id: string,
  prompt: string,
  options: string[],
  correctIndex: number,
  explanation: string
): KidsGameQuestion {
  return { id, prompt, options, correctIndex, explanation };
}

function makeGame(
  id: string,
  order: number,
  difficulty: KidsDifficulty,
  type: KidsGameType,
  category: string,
  title: string,
  description: string,
  badgeLabel: string,
  starsReward: number,
  questions: KidsGameQuestion[]
): Omit<KidsGameItem, 'createdAt' | 'updatedAt'> {
  const ageMap: Record<KidsDifficulty, string> = {
    beginner: 'Ages 4–5',
    easy: 'Ages 6–7',
    intermediate: 'Ages 8–10',
    advanced: 'Ages 11–12',
  };
  return {
    id,
    order,
    difficulty,
    ageRange: ageMap[difficulty],
    type,
    category,
    title,
    description,
    badgeLabel,
    starsReward,
    isPublished: true,
    questions,
  };
}

/**
 * 40 Admin-Managed Islamic Games (10 per difficulty level).
 * Deterministic IDs prevent duplicates when an Admin reloads/syncs the pack.
 */
export const HABIBI_KIDS_40_GAMES: Array<Omit<KidsGameItem, 'createdAt' | 'updatedAt'>> = [
  // =========================================================================
  // BEGINNER (10 Games · Ages 4–5)
  // =========================================================================
  makeGame('game_beg_01', 1, 'beginner', 'quiz', 'Faith Basics', 'Little Believer First Quiz', 'Gentle Islamic basics about Allah and kindness.', 'Little Star', 10, [
    q('b1q1', 'What do Muslims say before starting something good?', ['Bismillah', 'Goodbye', 'Later'], 0, 'Bismillah means "In the name of Allah."'),
    q('b1q2', 'What do we say to thank Allah?', ['Alhamdulillah', 'Oops', 'Hello'], 0, 'Alhamdulillah means "All praise is due to Allah."'),
    q('b1q3', 'Who created the sun, moon, and stars?', ['Allah', 'Robots', 'Cars'], 0, 'Allah is the Creator of everything.'),
  ]),
  makeGame('game_beg_02', 2, 'beginner', 'quiz', 'Daily Words', 'Magic Islamic Words', 'Learn everyday Arabic phrases Muslims love to say.', 'Kind Speaker', 10, [
    q('b2q1', 'What do we say when we sneeze?', ['Alhamdulillah', 'Bismillah', 'Good night'], 0, 'When we sneeze, we thank Allah by saying Alhamdulillah.'),
    q('b2q2', 'What do we say when we make a mistake?', ['Astaghfirullah', 'Hooray', 'Sleep well'], 0, 'Astaghfirullah means "I ask Allah for forgiveness."'),
    q('b2q3', 'What do we say for something amazing?', ['MashaAllah', 'Oh no', 'See you'], 0, 'MashaAllah reminds us all blessings come from Allah.'),
  ]),
  makeGame('game_beg_03', 3, 'beginner', 'matching', 'Greetings', 'Peace Greetings Match', 'Match gentle greetings with when we say them.', 'Peace Friend', 10, [
    q('b3q1', 'As-salamu alaykum', ['Peace be upon you', 'Let us eat', 'Time for bed'], 0, 'Muslims greet each other with peace!'),
    q('b3q2', 'JazakAllahu khayran', ['May Allah reward you', 'Open the door', 'Run fast'], 0, 'A lovely way to thank someone in Islam.'),
    q('b3q3', 'InshaAllah', ['If Allah wills', 'Yesterday', 'No thanks'], 0, 'We say InshaAllah when planning something good.'),
  ]),
  makeGame('game_beg_04', 4, 'beginner', 'quiz', 'Five Prayers', 'Counting Daily Prayers', 'Fun number game about our five special prayers.', 'Prayer Sprout', 10, [
    q('b4q1', 'How many daily prayers do Muslims pray?', ['5', '2', '10'], 0, 'Fajr, Dhuhr, Asr, Maghrib, and Isha make 5 prayers!'),
    q('b4q2', 'Which prayer is early in the morning?', ['Fajr', 'Isha', 'Maghrib'], 0, 'Fajr is prayed right before sunrise.'),
    q('b4q3', 'Which prayer is at night before sleep?', ['Isha', 'Fajr', 'Dhuhr'], 0, 'Isha is the last prayer of the day.'),
  ]),
  makeGame('game_beg_05', 5, 'beginner', 'quiz', 'Kind Manners', 'Helping & Sharing Game', 'Choose the kindest choice in each little story.', 'Kind Heart', 10, [
    q('b5q1', 'Your friend drops their toy. What do you do?', ['Help pick it up', 'Laugh at them', 'Walk away'], 0, 'Prophet Muhammad (peace be upon him) loved helping others.'),
    q('b5q2', 'Which hand do we eat with?', ['Right hand', 'On our head', 'With our elbow'], 0, 'We say Bismillah and eat with our right hand.'),
    q('b5q3', 'Should we speak softly and kindly to parents?', ['Yes, always!', 'No, shout', 'Ignore them'], 0, 'Being gentle with parents makes Allah very happy.'),
  ]),
  makeGame('game_beg_06', 6, 'beginner', 'matching', 'Arabic Letters', 'First Letters Spotter', 'Spot the right name for early Arabic letters.', 'Letter Buddy', 10, [
    q('b6q1', 'أ', ['Alif', 'Seen', 'Meem'], 0, 'Alif is the very first letter of the Arabic alphabet!'),
    q('b6q2', 'ب', ['Baa', 'Taa', 'Jeem'], 0, 'Baa looks like a little boat with one dot underneath.'),
    q('b6q3', 'ت', ['Taa', 'Haa', 'Alif'], 0, 'Taa has two friendly dots on top like two eyes!'),
  ]),
  makeGame('game_beg_07', 7, 'beginner', 'quiz', 'Wudu', 'Splish Splash Wudu Quiz', 'Learn how we get clean before talking to Allah.', 'Clean Cub', 10, [
    q('b7q1', 'What do we use to make Wudu?', ['Clean water', 'Juice', 'Paint'], 0, 'We use fresh, clean water to make Wudu.'),
    q('b7q2', 'How many times do we usually wash our hands in Wudu?', ['3 times', '10 times', 'Once'], 0, 'We wash our hands nicely three times.'),
    q('b7q3', 'Should we waste lots of water during Wudu?', ['No, use gently', 'Yes, splash everywhere', 'Leave tap on'], 0, 'Muslims care for water and never waste it.'),
  ]),
  makeGame('game_beg_08', 8, 'beginner', 'quiz', 'Ramadan', 'Happy Ramadan Basics', 'Discover the special month of Ramadan.', 'Moon Beam', 10, [
    q('b8q1', 'What special book was revealed in Ramadan?', ['The Quran', 'A comic book', 'A cookbook'], 0, 'The Noble Quran was first revealed in Ramadan!'),
    q('b8q2', 'What celebration comes right after Ramadan?', ['Eid al-Fitr', 'Monday', 'Winter break'], 0, 'Eid al-Fitr is a joyful day of thanks and gifts.'),
    q('b8q3', 'What shape shines in the night sky at the start of Ramadan?', ['Crescent moon', 'Square', 'Triangle'], 0, 'Muslims look for the new crescent moon!'),
  ]),
  makeGame('game_beg_09', 9, 'beginner', 'memory', 'Creation', 'Allah’s Wonderful World', 'Celebrate the amazing things Allah created.', 'Nature Friend', 10, [
    q('b9q1', 'Which fruit grows on palm trees and is eaten at iftar?', ['Dates', 'Ice cream', 'Pizza'], 0, 'Dates are a sweet Sunnah food to break fast with.'),
    q('b9q2', 'Which small insect makes honey mentioned in the Quran?', ['The Bee', 'The Ant', 'The Spider'], 0, 'Surah An-Nahl celebrates the amazing honeybee!'),
    q('b9q3', 'What should we say when we see pretty flowers?', ['SubhanAllah', 'Boring', 'Yuck'], 0, 'SubhanAllah means "Glory be to Allah!"'),
  ]),
  makeGame('game_beg_10', 10, 'beginner', 'puzzle', 'Bedtime Duas', 'Sweet Dreams Sequence', 'Pick the calm bedtime habit for Muslim kids.', 'Dream Guard', 10, [
    q('b10q1', 'What do we recite before sleeping?', ['Short Surahs & Dua', 'Loud shouting', 'Jumping on bed'], 0, 'Reciting short surahs keeps us calm and protected.'),
    q('b10q2', 'Which side is Sunnah to sleep on first?', ['Right side', 'Standing up', 'Sitting'], 0, 'Sleeping on our right side is a gentle Sunnah.'),
    q('b10q3', 'Who watches over us while we sleep?', ['Allah', 'Nobody', 'Toys'], 0, 'Allah always cares for and protects us.'),
  ]),

  // =========================================================================
  // EASY (10 Games · Ages 6–7)
  // =========================================================================
  makeGame('game_ez_01', 11, 'easy', 'matching', 'Five Pillars', 'Pillars of Islam Match', 'Match each pillar with what it teaches us.', 'Pillar Explorer', 15, [
    q('e1q1', 'Shahadah', ['Declaration of Faith', 'Fasting', 'Charity', 'Pilgrimage'], 0, 'Shahadah testifies there is only One God, Allah, and Muhammad is His Messenger.'),
    q('e1q2', 'Salah', ['Five Daily Prayers', 'Helping plants', 'Reading maps', 'Cooking'], 0, 'Salah keeps our hearts close to Allah every day.'),
    q('e1q3', 'Zakah', ['Charity for those in need', 'Running races', 'Sleeping late', 'Drawing'], 0, 'Zakah shares our blessings with people in need.'),
  ]),
  makeGame('game_ez_02', 12, 'easy', 'quiz', 'Prophet Muhammad', 'Beloved Prophet Quiz', 'Learn sweet facts about Prophet Muhammad (peace be upon him).', 'Seerah Buddy', 15, [
    q('e2q1', 'In which city was Prophet Muhammad (peace be upon him) born?', ['Makkah', 'Paris', 'Tokyo', 'London'], 0, 'He was born in the blessed city of Makkah.'),
    q('e2q2', 'What did people call him because he never lied?', ['As-Sadiq (The Truthful)', 'The Loud', 'The Fast', 'The Tall'], 0, 'Everyone trusted him and called him Al-Amin and As-Sadiq.'),
    q('e2q3', 'What was his mother’s name?', ['Aminah', 'Maryam', 'Asiyah', 'Fatimah'], 0, 'His beloved mother was Aminah bint Wahb.'),
  ]),
  makeGame('game_ez_03', 13, 'easy', 'quiz', 'Quran Gems', 'Short Surahs Quiz', 'Test your knowledge of short surahs kids love!', 'Surah Scout', 15, [
    q('e3q1', 'Which Surah is recited in every rakah of prayer?', ['Surah Al-Fatihah', 'Surah An-Nas', 'Surah Al-Fil', 'Surah Al-Asr'], 0, 'Al-Fatihah means "The Opening."'),
    q('e3q2', 'Which Surah teaches that Allah is One (Ahad)?', ['Surah Al-Ikhlas', 'Surah Al-Kawthar', 'Surah Al-Falaq', 'Surah Quraysh'], 0, 'Surah Al-Ikhlas beautifully describes Allah’s Oneness.'),
    q('e3q3', 'How many verses are in Surah Al-Kawthar?', ['3', '7', '10', '15'], 0, 'Al-Kawthar is the shortest surah in the Quran with 3 verses!'),
  ]),
  makeGame('game_ez_04', 14, 'easy', 'puzzle', 'Wudu Order', 'Step-by-Step Wudu Puzzle', 'Put Wudu steps in the right clean order.', 'Wudu Wizard', 15, [
    q('e4q1', 'What do we wash right after our hands?', ['Mouth and nose', 'Feet', 'Head', 'Ears'], 0, 'After hands, we rinse our mouth and nose gently.'),
    q('e4q2', 'What comes after washing the face?', ['Arms up to the elbows', 'Sleeping', 'Eating', 'Shoes'], 0, 'We wash right arm then left arm up to the elbows.'),
    q('e4q3', 'Which part is washed LAST in Wudu?', ['Feet up to the ankles', 'Hands', 'Face', 'Mouth'], 0, 'Washing both feet up to the ankles finishes Wudu!'),
  ]),
  makeGame('game_ez_05', 15, 'easy', 'matching', 'Salah Postures', 'Prayer Moves Match', 'Match each Salah position with its Arabic name.', 'Salah Star', 15, [
    q('e5q1', 'Standing quietly in prayer', ['Qiyam', 'Ruku', 'Sujood', 'Salam'], 0, 'Qiyam is standing respectfully before Allah.'),
    q('e5q2', 'Bowing with hands on knees', ['Ruku', 'Qiyam', 'Takbir', 'Juloos'], 0, 'In Ruku we say Subhana Rabbiyal Adheem.'),
    q('e5q3', 'Placing forehead on the mat', ['Sujood', 'Qiyam', 'Ruku', 'Wudu'], 0, 'Sujood is the closest moment to Allah!'),
  ]),
  makeGame('game_ez_06', 16, 'easy', 'quiz', 'Angels', 'Angels Around Us', 'Learn about the noble angels created from light.', 'Light Learner', 15, [
    q('e6q1', 'What did Allah create angels from?', ['Light (Noor)', 'Wood', 'Stone', 'Plastic'], 0, 'Angels are pure beings created from light.'),
    q('e6q2', 'Which angel brought the Quran to Prophet Muhammad (peace be upon him)?', ['Jibril (AS)', 'Mikail (AS)', 'Israfil (AS)', 'Malik (AS)'], 0, 'Angel Jibril (AS) delivered Allah’s revelation.'),
    q('e6q3', 'Do angels ever disobey Allah?', ['No, they always obey', 'Sometimes', 'Every day', 'At night'], 0, 'Angels faithfully do everything Allah commands.'),
  ]),
  makeGame('game_ez_07', 17, 'easy', 'quiz', 'Masjid Manners', 'At the Masjid Quiz', 'Learn respectful manners when visiting the mosque.', 'Masjid Helper', 15, [
    q('e7q1', 'Which foot do we step into the masjid with?', ['Right foot', 'Jump with both', 'Backward', 'Left foot'], 0, 'Step in with the right foot and say the masjid dua.'),
    q('e7q2', 'How should we keep our voice inside the masjid?', ['Soft and quiet', 'Shouting loud', 'Running fast', 'Singing pop'], 0, 'Keeping calm helps everyone focus in prayer.'),
    q('e7q3', 'What is the tall tower next to many mosques called?', ['Minaret', 'Bridge', 'Slide', 'Garage'], 0, 'The minaret has long been a landmark for the Adhan.'),
  ]),
  makeGame('game_ez_08', 18, 'easy', 'memory', 'Islamic Calendar', 'Months & Special Days', 'Remember key Islamic days and celebrations.', 'Moon Tracker', 15, [
    q('e8q1', 'Which day of the week is the special congregational prayer day?', ['Friday (Jumuah)', 'Tuesday', 'Wednesday', 'Monday'], 0, 'Friday is Jumuah — the best day of the week!'),
    q('e8q2', 'What are the two major Eid holidays?', ['Eid al-Fitr & Eid al-Adha', 'Eid & Monday', 'Spring & Fall', 'Summer & Winter'], 0, 'Muslims celebrate Eid al-Fitr and Eid al-Adha every year.'),
    q('e8q3', 'Which month is the ninth month of the Islamic calendar?', ['Ramadan', 'Safar', 'Rajab', 'Shawwal'], 0, 'Ramadan is the ninth month of the Hijri calendar.'),
  ]),
  makeGame('game_ez_09', 19, 'easy', 'matching', 'Arabic Words', 'Little Arabic Vocabulary', 'Match Arabic words kids use every single day.', 'Word Builder', 15, [
    q('e9q1', 'Kitab (كِتَاب)', ['Book', 'Tree', 'Car', 'Cloud'], 0, 'Kitab means Book — the Quran is Al-Kitab!'),
    q('e9q2', 'Bayt (بَيْت)', ['House / Home', 'River', 'Bird', 'Hat'], 0, 'Bayt means House — the Kaabah is called Baytullah.'),
    q('e9q3', 'Qamar (قَمَر)', ['Moon', 'Shoe', 'Bread', 'Door'], 0, 'Qamar means Moon — Surah Al-Qamar is in the Quran!'),
  ]),
  makeGame('game_ez_10', 20, 'easy', 'quiz', 'Good Character', 'Akhlaq Hero Challenge', 'Choose the best Islamic character in daily life.', 'Akhlaq Hero', 15, [
    q('e10q1', 'What did Prophet Muhammad (peace be upon him) say about smiling?', ['It is charity (Sadaqah)', 'It is boring', 'Only on Sundays', 'Never smile'], 0, 'A warm smile at your brother or sister is charity!'),
    q('e10q2', 'If you promise something to someone, what should you do?', ['Keep your promise', 'Forget it', 'Pretend you did not', 'Blame someone'], 0, 'True believers are trustworthy and keep promises.'),
    q('e10q3', 'How should we treat animals and pets?', ['With mercy & kindness', 'Scare them', 'Forget to feed', 'Be rough'], 0, 'Islam teaches mercy to every living creature.'),
  ]),

  // =========================================================================
  // INTERMEDIATE (10 Games · Ages 8–10)
  // =========================================================================
  makeGame('game_int_01', 21, 'intermediate', 'quiz', 'Prophet Stories', 'Seerah & Prophets Challenge', 'Journey through the lives of the noble Prophets.', 'Seerah Scholar', 20, [
    q('i1q1', 'Which Prophet built the ark by Allah’s command?', ['Prophet Nuh (AS)', 'Prophet Ibrahim (AS)', 'Prophet Dawud (AS)', 'Prophet Isa (AS)'], 0, 'Prophet Nuh (AS) stayed patient for hundreds of years.'),
    q('i1q2', 'Which Prophet was swallowed by a great fish?', ['Prophet Yunus (AS)', 'Prophet Musa (AS)', 'Prophet Yusuf (AS)', 'Prophet Ayub (AS)'], 0, 'He prayed La ilaha illa Anta subhanaka inni kuntu minaz-zalimin.'),
    q('i1q3', 'Which Prophet could speak to animals and control the wind?', ['Prophet Sulaiman (AS)', 'Prophet Adam (AS)', 'Prophet Hud (AS)', 'Prophet Lut (AS)'], 0, 'Allah blessed Prophet Sulaiman (AS) with unique miracles.'),
  ]),
  makeGame('game_int_02', 22, 'intermediate', 'quiz', 'Daily Salah', 'Rakahs Master Quiz', 'Know the fard rakahs in all five daily prayers.', 'Rakah Pro', 20, [
    q('i2q1', 'How many fard rakahs are in Fajr?', ['2', '3', '4', '1'], 0, 'Fajr has 2 fard rakahs.'),
    q('i2q2', 'How many fard rakahs are in Maghrib?', ['3', '2', '4', '5'], 0, 'Maghrib has 3 fard rakahs prayed right after sunset.'),
    q('i2q3', 'Which prayers each have 4 fard rakahs?', ['Dhuhr, Asr & Isha', 'Fajr & Maghrib', 'Fajr only', 'Maghrib only'], 0, 'Dhuhr, Asr, and Isha all have 4 fard rakahs.'),
  ]),
  makeGame('game_int_03', 23, 'intermediate', 'matching', 'Names of Allah', 'Asmaul Husna Explorer', 'Match the beautiful Names of Allah with their meaning.', 'Dhikr Gem', 20, [
    q('i3q1', 'Ar-Rahman', ['The Most Merciful', 'The Strongest Wind', 'The Brightest Star', 'The Tallest Peak'], 0, 'Ar-Rahman shows Allah’s vast mercy for all creation.'),
    q('i3q2', 'Al-Khaliq', ['The Creator', 'The Listener', 'The Traveler', 'The Teacher'], 0, 'Al-Khaliq means the One who creates everything perfectly.'),
    q('i3q3', 'As-Sami', ['The All-Hearing', 'The Silent', 'The Distant', 'The Fast'], 0, 'Allah hears every whispered dua in our hearts.'),
  ]),
  makeGame('game_int_04', 24, 'intermediate', 'quiz', 'Quran Knowledge', 'Inside the Noble Quran', 'Explore surahs, juz, and Quranic wonders.', 'Quran Detective', 20, [
    q('i4q1', 'How many Surahs are in the Noble Quran?', ['114', '30', '66', '99'], 0, 'The Quran contains 114 surahs divided into 30 Juz.'),
    q('i4q2', 'How many Juz (parts) are in the Quran?', ['30', '12', '50', '114'], 0, 'Many Muslims read one Juz per day in Ramadan!'),
    q('i4q3', 'Which is the longest Surah in the Quran?', ['Surah Al-Baqarah', 'Surah Yasin', 'Surah Al-Mulk', 'Surah Al-Kahf'], 0, 'Surah Al-Baqarah has 286 verses.'),
  ]),
  makeGame('game_int_05', 25, 'intermediate', 'puzzle', 'Hijrah Journey', 'Makkah to Madinah Puzzle', 'Recall the historic migration (Hijrah) events.', 'Hijrah Guide', 20, [
    q('i5q1', 'Who accompanied the Prophet (peace be upon him) during Hijrah?', ['Abu Bakr as-Siddiq (RA)', 'Musa (AS)', 'Umar ibn Abd al-Aziz', 'Tariq ibn Ziyad'], 0, 'Abu Bakr (RA) stayed by his side in Cave Thawr.'),
    q('i5q2', 'What was Madinah originally called before Hijrah?', ['Yathrib', 'Cairo', 'Damascus', 'Cordoba'], 0, 'It became known as Madinatun-Nabi — City of the Prophet.'),
    q('i5q3', 'What was the very first masjid built after Hijrah?', ['Masjid Quba', 'Al-Azhar', 'Blue Mosque', 'Badshahi'], 0, 'Masjid Quba is honored as the first mosque in Islam.'),
  ]),
  makeGame('game_int_06', 26, 'intermediate', 'quiz', 'Companions', 'Noble Sahabah Quiz', 'Learn about the brave companions who supported Islam.', 'Sahabah Star', 20, [
    q('i6q1', 'Who was the first Muezzin to call the Adhan?', ['Bilal ibn Rabah (RA)', 'Zaid (RA)', 'Salman (RA)', 'Khalid (RA)'], 0, 'Bilal (RA) had a soaring, heartfelt voice calling people to prayer.'),
    q('i6q2', 'Who was the first woman to accept Islam?', ['Khadijah (RA)', 'Aishah (RA)', 'Hafsah (RA)', 'Sumayyah (RA)'], 0, 'Lady Khadijah (RA) comforted and believed in the Prophet first.'),
    q('i6q3', 'Which young cousin stayed in the Prophet’s bed on the night of Hijrah?', ['Ali ibn Abi Talib (RA)', 'Uthman (RA)', 'Hamzah (RA)', 'Saad (RA)'], 0, 'Ali (RA) bravely returned people’s entrusted items.'),
  ]),
  makeGame('game_int_07', 27, 'intermediate', 'quiz', 'Six Articles', 'Pillars of Iman (Faith)', 'Master the six beliefs inside a believer’s heart.', 'Iman Builder', 20, [
    q('i7q1', 'How many Articles of Faith (Iman) are there?', ['6', '5', '3', '10'], 0, 'Belief in Allah, Angels, Books, Messengers, Last Day, and Qadar.'),
    q('i7q2', 'Which holy book was given to Prophet Musa (AS)?', ['The Tawrah', 'The Zabur', 'The Injil', 'The Quran'], 0, 'Allah sent Tawrah to Musa, Zabur to Dawud, Injil to Isa, and Quran to Muhammad.'),
    q('i7q3', 'What does Qadar mean?', ['Divine Decree', 'Morning fog', 'Charity box', 'Prayer mat'], 0, 'Qadar teaches us to try our best and trust Allah’s wisdom.'),
  ]),
  makeGame('game_int_08', 28, 'intermediate', 'matching', 'Sunnah Duas', 'Everyday Dua Match', 'Match the right dua occasion with its benefit.', 'Dua Keeper', 20, [
    q('i8q1', 'Dua before leaving home', ['Bismillahi tawakkaltu alallah', 'Alhamdulillah after eating', 'Astaghfirullah', 'Eid Mubarak'], 0, 'Reminding us to rely on Allah whenever we step out.'),
    q('i8q2', 'Dua asking for more knowledge', ['Rabbi zidni ilma', 'Allahu Akbar', 'SubhanAllah', 'Marhaban'], 0, 'Means "My Lord, increase me in knowledge!"'),
    q('i8q3', 'Dua for parents', ['Rabbir-hamhuma kama rabbayani sagheera', 'Bismillah', 'InshaAllah', 'MashaAllah'], 0, 'A precious Quranic prayer asking mercy for our parents.'),
  ]),
  makeGame('game_int_09', 29, 'intermediate', 'quiz', 'Sacred Mosques', 'Three Blessed Masjids', 'Discover the three holiest sites in Islam.', 'Traveler Badge', 20, [
    q('i9q1', 'Which mosque houses the Kaabah?', ['Masjid al-Haram (Makkah)', 'Masjid an-Nabawi', 'Masjid al-Aqsa', 'Masjid Quba'], 0, 'Muslims around the world face the Kaabah in prayer.'),
    q('i9q2', 'In which city is Masjid an-Nabawi located?', ['Madinah', 'Jeddah', 'Amman', 'Doha'], 0, 'It is the Prophet’s Mosque in Madinah.'),
    q('i9q3', 'Which mosque was the FIRST Qiblah of Muslims?', ['Masjid al-Aqsa', 'Masjid Quba', 'Istiqlal', 'Hassan II'], 0, 'Muslims prayed toward Jerusalem before Makkah.'),
  ]),
  makeGame('game_int_10', 30, 'intermediate', 'quiz', 'Islamic History', 'Golden Age Inventors', 'Meet Muslim scientists who changed the world!', 'Inventor Spark', 20, [
    q('i10q1', 'Who is called the father of Algebra?', ['Al-Khwarizmi', 'Ibn Battuta', 'Saladin', 'Imam Malik'], 0, 'His book Al-Jabr gave us the word "Algebra"!'),
    q('i10q2', 'Who opened the world’s oldest existing university (Al-Qarawiyyin)?', ['Fatima al-Fihri', 'Al-Razi', 'Ibn Sina', 'Al-Biruni'], 0, 'Fatima al-Fihri founded Al-Qarawiyyin in Fez in 859 CE.'),
    q('i10q3', 'Who pioneered early optics and the pinhole camera?', ['Ibn al-Haytham', 'Al-Jazari', 'Averroes', 'Al-Idrisi'], 0, 'Ibn al-Haytham helped invent the modern scientific method!'),
  ]),

  // =========================================================================
  // ADVANCED (10 Games · Ages 11–12)
  // =========================================================================
  makeGame('game_adv_01', 31, 'advanced', 'puzzle', 'Fiqh & Character', 'Quran & Manners Order Puzzle', 'Thoughtful steps on prayer, greetings, and revelation.', 'Wisdom Champion', 25, [
    q('a1q1', 'What is required first before beginning Salah?', ['Valid Wudu (purification)', 'Salam', 'Sujood', 'Tashahhud'], 0, 'Ritual purity is a condition for valid Salah.'),
    q('a1q2', 'Which angel delivered revelation to Prophet Muhammad (peace be upon him)?', ['Jibril (AS)', 'Mikail (AS)', 'Israfil (AS)', 'Malik (AS)'], 0, 'Jibril (AS) conveyed the Quran over 23 years.'),
    q('a1q3', 'What does "As-salamu alaykum" literally pray for?', ['Peace be upon you', 'Good morning', 'Happy day', 'Safe trip'], 0, 'Greeting with Salam spreads peace and brotherhood.'),
  ]),
  makeGame('game_adv_02', 32, 'advanced', 'quiz', 'Tajweed Basics', 'Art of Quran Recitation', 'Test your eye on core Tajweed rules.', 'Tajweed Ace', 25, [
    q('a2q1', 'What does "Qalqalah" mean in Tajweed?', ['Echoing / bouncing sound', 'Silent stop', 'Whispering', 'Fast reading'], 0, 'The five Qalqalah letters are ق ط ب ج د (Qutb Jad).'),
    q('a2q2', 'What is "Ghunnah"?', ['Nasal sound on Noon/Meem Mushaddadah', 'Short vowel', 'Stopping at ayah', 'Changing surah'], 0, 'Hold the nasal sound gently for about 2 counts.'),
    q('a2q3', 'Which term means elongation of a vowel sound?', ['Madd', 'Sukun', 'Shaddah', 'Fatha'], 0, 'Madd stretches long vowels melodically and accurately.'),
  ]),
  makeGame('game_adv_03', 33, 'advanced', 'quiz', 'Prophet Stories', 'Prophet Yusuf (AS) Wisdom', 'Reflect on patience, forgiveness, and trust in Allah.', 'Patience Crown', 25, [
    q('a3q1', 'Who was Prophet Yusuf’s (AS) father?', ['Prophet Yaqub (AS)', 'Prophet Musa (AS)', 'Prophet Nuh (AS)', 'Prophet Zakariya (AS)'], 0, 'Both were noble Prophets praised for patience.'),
    q('a3q2', 'What special gift did Allah give Prophet Yusuf (AS)?', ['Interpreting dreams', 'Making iron soft', 'Parting the sea', 'Splitting moon'], 0, 'His dream interpretation later saved Egypt from famine.'),
    q('a3q3', 'How did Yusuf (AS) treat his brothers after becoming leader?', ['Forgave them generously', 'Sent them away', 'Refused to talk', 'Fought them'], 0, 'He showed remarkable mercy: "No blame upon you today."'),
  ]),
  makeGame('game_adv_04', 34, 'advanced', 'matching', 'Hadith Wisdom', 'Forty Hadith Reflections', 'Match famous Prophetic teachings with their core lesson.', 'Hadith Keeper', 25, [
    q('a4q1', 'Actions are judged by intentions', ['Innamal a’malu bin-niyyat', 'Smile is charity', 'Speak good or stay silent', 'Be gentle'], 0, 'Sincerity transforms everyday habits into worship.'),
    q('a4q2', 'The strong person controls anger', ['Self-control over rage', 'Lifting heavy weights', 'Winning races', 'Arguing loudly'], 0, 'True strength is restraint and mercy when upset.'),
    q('a4q3', 'Cleanliness is part of faith', ['At-tuhoor shatrul iman', 'Walk slowly', 'Read fast', 'Sleep early'], 0, 'Inner and outer purity belong together in Islam.'),
  ]),
  makeGame('game_adv_05', 35, 'advanced', 'quiz', 'Seerah Milestones', 'Timeline of Early Islam', 'Challenge your recall of major Seerah turning points.', 'Historian Badge', 25, [
    q('a5q1', 'What was the very first word revealed in the Quran?', ['Iqra (Read!)', 'Qul (Say)', 'Sabbih (Glorify)', 'Ya (Oh)'], 0, 'Surah Al-Alaq began with Iqra — honoring learning.'),
    q('a5q2', 'In which cave did the Prophet receive the first revelation?', ['Cave Hira', 'Cave Thawr', 'Cave Kahf', 'Sinai'], 0, 'Cave Hira sits atop Jabal al-Noor near Makkah.'),
    q('a5q3', 'What treaty brought a peaceful 10-year truce with Quraysh?', ['Treaty of Hudaybiyyah', 'Magna Carta', 'Pact of Medina', 'Battle of Uhud'], 0, 'The Quran called Hudaybiyyah a clear victory (Fathan Mubeena).'),
  ]),
  makeGame('game_adv_06', 36, 'advanced', 'quiz', 'Fiqh of Worship', 'Smart Prayer & Fasting Quiz', 'Practical Islamic rulings for growing Muslims.', 'Fiqh Mind', 25, [
    q('a6q1', 'Which special prayer is prayed for guidance before big choices?', ['Salat al-Istikharah', 'Salat al-Eid', 'Salat al-Janazah', 'Jumuah'], 0, 'Istikharah asks Allah to guide what is best for us.'),
    q('a6q2', 'What is the pre-dawn meal before fasting called?', ['Suhoor', 'Iftar', 'Walima', 'Sadaqah'], 0, 'There is great blessing (barakah) in eating Suhoor.'),
    q('a6q3', 'Which special night in Ramadan is better than 1,000 months?', ['Laylat al-Qadr', 'Ashura', 'First of Shawwal', 'Arafah'], 0, 'Seek Laylat al-Qadr in the odd nights of the last ten days!'),
  ]),
  makeGame('game_adv_07', 37, 'advanced', 'matching', 'Quranic Themes', 'Makki vs Madani Insight', 'Identify key themes emphasized across the Quran.', 'Tafsir Thinker', 25, [
    q('a7q1', 'Makki Surahs mostly focus on...', ['Faith, Tawhid & the Hereafter', 'Detailed trade contracts', 'Army laws', 'Tax rates'], 0, 'Early Makkah verses built deep belief in the heart.'),
    q('a7q2', 'Madani Surahs often guide...', ['Community, ethics & laws', 'Only astronomy', 'Poetry contests', 'None'], 0, 'In Madinah, believers built a just, compassionate society.'),
    q('a7q3', 'What does "Tafsir" mean?', ['Explanation & meaning of Quran', 'Fast reading', 'Calligraphy pen', 'Mosque dome'], 0, 'Tafsir helps us understand context and wisdom accurately.'),
  ]),
  makeGame('game_adv_08', 38, 'advanced', 'quiz', 'Zakah & Hajj', 'Generosity & Pilgrimage', 'Understand how Islam cares for the global Ummah.', 'Ummah Guide', 25, [
    q('a8q1', 'How many times do pilgrims walk around the Kaabah during Tawaf?', ['7 times', '5 times', '3 times', '10 times'], 0, 'Tawaf goes counter-clockwise seven times.'),
    q('a8q2', 'What is the brisk walking between Safa and Marwah called?', ['Sa’i', 'Ruku', 'Ihram', 'Qurbani'], 0, 'Sa’i honors Hajar’s (AS) trust in Allah while seeking water.'),
    q('a8q3', 'What is the standard annual rate of Zakah on eligible savings?', ['2.5%', '10%', '15%', '50%'], 0, 'Giving 2.5% purifies wealth and lifts families in need.'),
  ]),
  makeGame('game_adv_09', 39, 'advanced', 'quiz', 'Arabic Roots', 'Unlocking Quranic Words', 'Discover how 3-letter Arabic roots unlock meanings!', 'Root Master', 25, [
    q('a9q1', 'The root س-ل-م (S-L-M) gives Islam, Muslim, and what else?', ['Salam (Peace)', 'Book', 'River', 'Mountain'], 0, 'Peace and submission to Allah share the exact same root.'),
    q('a9q2', 'The root ع-ل-م (A-L-M) connects Ilm (knowledge) and...', ['Alim (Scholar) & Al-Aleem', 'Sun', 'Rain', 'Bread'], 0, 'Knowledge and Allah’s omniscience share this noble root.'),
    q('a9q3', 'The root ح-م-د (H-M-D) forms Hamd, Alhamdulillah, and...', ['Muhammad & Ahmad', 'Qalam', 'Layl', 'Bahr'], 0, 'The Prophet’s name means "the praised one"!'),
  ]),
  makeGame('game_adv_10', 40, 'advanced', 'memory', 'Global Ummah', 'Islamic World Geography', 'Connect historic Islamic landmarks with their cities.', 'World Scholar', 25, [
    q('a10q1', 'Where is the Dome of the Rock located?', ['Jerusalem (Al-Quds)', 'Istanbul', 'Baghdad', 'Fez'], 0, 'It stands inside the sacred Al-Aqsa compound in Jerusalem.'),
    q('a10q2', 'Where is the historic House of Wisdom (Bayt al-Hikmah) from?', ['Baghdad', 'Granada', 'Samarkand', 'Kuala Lumpur'], 0, 'Scholars of many backgrounds translated and invented there.'),
    q('a10q3', 'Which city is famous for the historic Great Mosque of Cordoba?', ['Cordoba, Spain', 'Oslo', 'Lisbon', 'Rome'], 0, 'Al-Andalus was celebrated for libraries, gardens, and science.'),
  ]),
];

export async function loadAll40HabibiKidsGames(adminUid?: string): Promise<number> {
  let count = 0;
  for (const game of HABIBI_KIDS_40_GAMES) {
    await HabibiKidsService.saveGame({ ...game }, adminUid);
    count += 1;
  }
  return count;
}
