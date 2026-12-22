import { motion, AnimatePresence } from "framer-motion";
import { Moon, Sun, Sunrise, Star, Heart, Check, ChevronRight, ArrowLeft, Lock } from "lucide-react";
import { useState, useCallback, useEffect, useMemo, memo } from "react";
import { Progress } from "@/components/ui/progress";
import { useLang } from "@/contexts/langContext";
import { useAuth } from "@/contexts/authContext";
import { markAzkarCompleted, isAzkarCompletedToday, getSalahCompletionCount } from "@/lib/azkarService";
import { loadDerivedSasSummary } from "@/lib/sasService";
import { toast } from "sonner";

interface DuaItem {
  textAr: string;
  textEn: string;
  required: number;
}

interface AzkarCategory {
  id: string;
  nameEn: string;
  nameAr: string;
  icon: typeof Moon;
  reward: number;
  duas: DuaItem[];
  lockDaily: boolean;
}

// ─── Morning Azkar ───
const morningDuas: DuaItem[] = [
  { textAr: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ", textEn: "Ayat al-Kursi", required: 1 },
  { textAr: "قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ", textEn: "Surah Al-Ikhlas", required: 3 },
  { textAr: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ", textEn: "Surah Al-Falaq", required: 3 },
  { textAr: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ", textEn: "Surah An-Nas", required: 3 },
  { textAr: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", textEn: "SubhanAllahi wa bihamdihi", required: 100 },
  { textAr: "حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ", textEn: "Hasbiyallahu la ilaha illa Huwa", required: 7 },
  { textAr: "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ", textEn: "Astaghfirullah wa atubu ilayh", required: 100 },
  { textAr: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ لَكَ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ", textEn: "Allahumma anta Rabbi la ilaha illa anta (Sayyidul Istighfar)", required: 1 },
  { textAr: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ", textEn: "Bismillahil-ladhi la yadurru ma'asmihi shay'", required: 3 },
  { textAr: "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ", textEn: "Allahumma inni as'aluka al-afiyah", required: 1 },
];

const eveningDuas: DuaItem[] = [
  { textAr: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ", textEn: "Ayat al-Kursi", required: 1 },
  { textAr: "قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ", textEn: "Surah Al-Ikhlas", required: 3 },
  { textAr: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ", textEn: "Surah Al-Falaq", required: 3 },
  { textAr: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ", textEn: "Surah An-Nas", required: 3 },
  { textAr: "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ", textEn: "A'udhu bikalimatillahit-tammati", required: 3 },
  { textAr: "حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ", textEn: "Hasbunallahu wa ni'mal wakeel", required: 7 },
  { textAr: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", textEn: "SubhanAllahi wa bihamdihi", required: 100 },
  { textAr: "اللَّهُمَّ إِنِّي أَمْسَيْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلَائِكَتَكَ، وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللَّهُ لَا إِلَهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ", textEn: "Allahumma inni amsaytu ush-hiduka", required: 1 },
  { textAr: "أَسْتَغْفِرُ اللَّهَ", textEn: "Astaghfirullah", required: 100 },
  { textAr: "رَضِيتُ بِاللَّهِ رَبًّا وَبِالْإِسْلَامِ دِينًا وَبِمُحَمَّدٍ نَبِيًّا", textEn: "Raditu billahi Rabba", required: 3 },
];

const sleepDuas: DuaItem[] = [
  { textAr: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ", textEn: "Ayat al-Kursi", required: 1 },
  { textAr: "قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ", textEn: "Surah Al-Ikhlas", required: 3 },
  { textAr: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ", textEn: "Surah Al-Falaq", required: 3 },
  { textAr: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ", textEn: "Surah An-Nas", required: 3 },
  { textAr: "اللَّهُمَّ بِاسْمِكَ أَمُوتُ وَأَحْيَا", textEn: "Allahumma bismika amutu wa ahya", required: 1 },
  { textAr: "سُبْحَانَ اللَّهِ", textEn: "SubhanAllah", required: 33 },
  { textAr: "الْحَمْدُ لِلَّهِ", textEn: "Alhamdulillah", required: 33 },
  { textAr: "اللَّهُ أَكْبَرُ", textEn: "Allahu Akbar", required: 34 },
  { textAr: "اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ", textEn: "Allahumma qini adhaba", required: 1 },
  { textAr: "أَسْتَغْفِرُ اللَّهَ", textEn: "Astaghfirullah", required: 33 },
];

const salahDuas: DuaItem[] = [
  { textAr: "أَسْتَغْفِرُ اللَّهَ", textEn: "Astaghfirullah", required: 3 },
  { textAr: "اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ", textEn: "Allahumma antas-Salam wa minkas-Salam tabarakta ya dhal-jalali wal-ikram", required: 1 },
  { textAr: "سُبْحَانَ اللَّهِ", textEn: "SubhanAllah", required: 33 },
  { textAr: "الْحَمْدُ لِلَّهِ", textEn: "Alhamdulillah", required: 33 },
  { textAr: "اللَّهُ أَكْبَرُ", textEn: "Allahu Akbar", required: 33 },
  { textAr: "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ", textEn: "La ilaha illAllahu wahdahu la sharika lah, lahul-mulku wa lahul-hamd, wa huwa ala kulli shay'in qadir", required: 1 },
  { textAr: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ", textEn: "Ayat al-Kursi (2:255)", required: 1 },
  { textAr: "قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ", textEn: "Surah Al-Ikhlas (112:1-4)", required: 1 },
  { textAr: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ", textEn: "Surah Al-Falaq (113:1-5)", required: 1 },
  { textAr: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ", textEn: "Surah An-Nas (114:1-6)", required: 1 },
  { textAr: "اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ", textEn: "Allahumma a'inni ala dhikrika wa shukrika wa husni ibadatik", required: 1 },
  { textAr: "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ", textEn: "La hawla wa la quwwata illa billah", required: 1 },
];

const generalDuaPool: DuaItem[] = [
  { textAr: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ", textEn: "Rabbana atina fid-dunya hasanah…", required: 1 },
  { textAr: "رَبِّ اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ", textEn: "Rabbighfir li waliwalidayya…", required: 1 },
  { textAr: "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْجَنَّةَ وَمَا قَرَّبَ إِلَيْهَا مِنْ قَوْلٍ أَوْ عَمَلٍ", textEn: "Allahumma inni as'aluka al-jannah…", required: 1 },
  { textAr: "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ النَّارِ وَمَا قَرَّبَ إِلَيْهَا مِنْ قَوْلٍ أَوْ عَمَلٍ", textEn: "Allahumma inni a'udhu bika min an-nar…", required: 1 },
  { textAr: "اللَّهُمَّ إِنِّي أَسْأَلُكَ حُبَّكَ وَحُبَّ مَنْ يُحِبُّكَ", textEn: "Allahumma inni as'aluka hubbak…", required: 1 },
  { textAr: "اللَّهُمَّ أَصْلِحْ لِي دِينِي الَّذِي هُوَ عِصْمَةُ أَمْرِي", textEn: "Allahumma aslih li dini…", required: 1 },
  { textAr: "رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِنْ لَدُنْكَ رَحْمَةً", textEn: "Rabbana la tuzigh qulubana…", required: 1 },
  { textAr: "يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ", textEn: "Allahumma ya muqallibal qulub…", required: 1 },
  { textAr: "اللَّهُمَّ اغْفِرْ لِي ذَنْبِي كُلَّهُ دِقَّهُ وَجِلَّهُ", textEn: "Allahumma aghfir li dhanbi kullah…", required: 1 },
  { textAr: "اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي", textEn: "Allahumma anta afuwwun tuhibbul afwa…", required: 1 },
  { textAr: "اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا وَرِزْقًا طَيِّبًا وَعَمَلًا مُتَقَبَّلًا", textEn: "Allahumma inni as'aluka ilman nafi'an…", required: 1 },
  { textAr: "رَبِّ زِدْنِي عِلْمًا", textEn: "Rabbi zidni ilma", required: 1 },
  { textAr: "رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ", textEn: "Rabbana hab lana min azwajina…", required: 1 },
  { textAr: "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحُزْنِ", textEn: "Allahumma inni a'udhu bika minal hammi…", required: 1 },
  { textAr: "حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ", textEn: "Hasbunallahu wa ni'mal wakeel", required: 1 },
  { textAr: "لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ", textEn: "La ilaha illa anta subhanaka…", required: 1 },
  { textAr: "رَبِّ لَا تَذَرْنِي فَرْدًا وَأَنْتَ خَيْرُ الْوَارِثِينَ", textEn: "Rabbi la tadharni fardan…", required: 1 },
  { textAr: "اللَّهُمَّ رَحْمَتَكَ أَرْجُو فَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ", textEn: "Allahumma rahmataka arju…", required: 1 },
  { textAr: "رَبِّ إِنِّي لِمَا أَنْزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ", textEn: "Rabbi inni lima anzalta ilayya min khayrin faqir", required: 1 },
  { textAr: "رَبَّنَا تَقَبَّلْ مِنَّا إِنَّكَ أَنْتَ السَّمِيعُ الْعَلِيمُ", textEn: "Rabbana taqabbal minna…", required: 1 },
  { textAr: "اللَّهُمَّ إِنَّكَ عَفُوٌّ كَرِيمٌ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي", textEn: "Allahumma innaka afuwwun karim…", required: 1 },
  { textAr: "رَبِّ هَبْ لِي حُكْمًا وَأَلْحِقْنِي بِالصَّالِحِينَ", textEn: "Rabbi habli hukman…", required: 1 },
  { textAr: "رَبِّ اغْفِرْ وَارْحَمْ وَأَنْتَ خَيْرُ الرَّاحِمِينَ", textEn: "Rabbighfir warham…", required: 1 },
  { textAr: "اللَّهُمَّ بَارِكْ لَنَا فِيمَا رَزَقْتَنَا وَقِنَا عَذَابَ النَّارِ", textEn: "Allahumma barik lana fima razaqtana", required: 1 },
  { textAr: "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى", textEn: "Allahumma inni as'alukal huda…", required: 1 },
  { textAr: "رَبِّ أَوْزِعْنِي أَنْ أَشْكُرَ نِعْمَتَكَ الَّتِي أَنْعَمْتَ عَلَيَّ", textEn: "Rabbi awzi'ni an ashkura ni'mataka…", required: 1 },
  { textAr: "اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا", textEn: "Allahumma la sahla illa ma ja'altahu sahla…", required: 1 },
  { textAr: "رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِنْ ذُرِّيَّتِي", textEn: "Rabbi ij'alni muqimas-salati…", required: 1 },
  { textAr: "رَبَّنَا أَفْرِغْ عَلَيْنَا صَبْرًا وَثَبِّتْ أَقْدَامَنَا", textEn: "Rabbana afrigh alayna sabran…", required: 1 },
  { textAr: "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ شَرِّ مَا عَمِلْتُ", textEn: "Allahumma inni a'udhu bika min sharri ma amiltu…", required: 1 },
];

const duaSteps = [
  { step: 1, count: 10 },
  { step: 2, count: 15 },
  { step: 3, count: 20 },
  { step: 4, count: 25 },
  { step: 5, count: 30 },
];

const categories: AzkarCategory[] = [
  { id: "morning", nameEn: "Morning Azkar", nameAr: "أذكار الصباح", icon: Sunrise, reward: 20, duas: morningDuas, lockDaily: true },
  { id: "evening", nameEn: "Evening Azkar", nameAr: "أذكار المساء", icon: Sun, reward: 20, duas: eveningDuas, lockDaily: true },
  { id: "sleep", nameEn: "Sleep Azkar", nameAr: "أذكار النوم", icon: Moon, reward: 15, duas: sleepDuas, lockDaily: true },
  { id: "salah", nameEn: "After Salah", nameAr: "أذكار بعد الصلاة", icon: Star, reward: 15, duas: salahDuas, lockDaily: true },
  { id: "general", nameEn: "General Dua", nameAr: "الدعاء العام", icon: Heart, reward: 0, duas: [], lockDaily: false },
];

// Removed localStorage functions - now using Firebase via azkarService

// ─── Counter Component ───
const DuaCounter = memo(function DuaCounter({ dua, onComplete, lang }: { dua: DuaItem; onComplete: () => void; lang: string }) {
  const { t } = useLang();
  const [count, setCount] = useState(0);
  const completed = count >= dua.required;
  const remaining = Math.max(0, dua.required - count);

  const handleTap = useCallback(() => {
    if (completed) return;
    const next = count + 1;
    setCount(next);
    if (next >= dua.required) onComplete();
  }, [count, completed, dua.required, onComplete]);

  return (
    <motion.div className={`card-elevated transition-all ${completed ? "border-primary/50" : ""}`}
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      {/* Arabic text */}
      <p className="text-foreground font-amiri text-base leading-[2] text-right mb-2" dir="rtl">{dua.textAr}</p>
      {/* English */}
      <p className="text-xs text-muted-foreground mb-2">{dua.textEn} ({dua.required}x)</p>

      <div className="flex items-center gap-3">
        <Progress value={(count / dua.required) * 100} className="h-2 flex-1 bg-secondary" />
        <span className="text-xs text-muted-foreground whitespace-nowrap">{count}/{dua.required}</span>
      </div>
      <p className="text-[10px] text-muted-foreground mt-1">{t.remaining}: {remaining}</p>

      {!completed ? (
        <button onClick={handleTap}
          className="mt-3 w-full py-3 rounded-xl gold-gradient-bg text-primary-foreground font-semibold text-sm active:scale-[0.97] transition-transform">
          {t.tap} ({remaining} {t.left})
        </button>
      ) : (
        <div className="mt-3 w-full py-3 rounded-xl bg-primary/10 text-center">
          <span className="text-primary text-sm font-semibold flex items-center justify-center gap-1"><Check size={14} /> {t.completed}</span>
        </div>
      )}
    </motion.div>
  );
});

// ─── General Dua Step ───
function GeneralDuaStep({
  step,
  count,
  onStepComplete,
}: {
  step: number;
  count: number;
  onStepComplete: (step: number) => void;
}) {
  const { t, lang } = useLang();
  const duas = generalDuaPool.slice(0, count);
  const [completedSet, setCompletedSet] = useState<Set<number>>(new Set());
  const [completionNotified, setCompletionNotified] = useState(false);
  const allDone = completedSet.size >= count;

  // General Dua steps are session-only: no durable source record exists, so
  // they cannot be counted toward SAS without an untrusted client write.
  useEffect(() => {
    if (allDone && !completionNotified) {
      setCompletionNotified(true);
      onStepComplete(step);
    }
  }, [allDone, completionNotified, onStepComplete, step]);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-foreground">{t.step} {step} — {count} {t.duas}</h3>
        <span className="text-[10px] text-muted-foreground">{t.sasSessionOnly}</span>
      </div>
      {allDone && (
        <div className="card-elevated border-primary/50 text-center py-3">
          <p className="text-primary font-semibold text-sm">✓ {t.step} {step} {t.completed}</p>
        </div>
      )}
      <div className="space-y-2">
        {duas.map((dua, i) => (
          <DuaCounter key={i} dua={dua} lang={lang}
            onComplete={() => setCompletedSet(prev => new Set(prev).add(i))} />
        ))}
      </div>
    </motion.div>
  );
}

// ─── Main ───
export default function AzkarPage() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const [selectedCat, setSelectedCat] = useState<string | null>(null);
  const [selectedStep, setSelectedStep] = useState<number | null>(null);
  const [completedDuas, setCompletedDuas] = useState(0);
  const [completedCategories, setCompletedCategories] = useState<Record<string, boolean>>({});
  const [salahCount, setSalahCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());

  // Load completion status from Firebase - optimized with useMemo
  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    
    let isMounted = true;
    
    const loadCompletions = async () => {
      try {
        const completions: Record<string, boolean> = {};
        const promises = categories.map(async (cat) => {
          const completed = await isAzkarCompletedToday(user.uid, cat.id);
          return { id: cat.id, completed };
        });
        
        const results = await Promise.all(promises);
        results.forEach(({ id, completed }) => {
          completions[id] = completed;
        });
        
        const count = await getSalahCompletionCount(user.uid);
        
        if (isMounted) {
          setSalahCount(count);
          setCompletedCategories(completions);
          setLoading(false);
        }
      } catch (error) {
        console.error("Error loading completions:", error);
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    
    loadCompletions();
    
    return () => {
      isMounted = false;
    };
  }, [user]);

  const handleCategoryComplete = async (categoryId: string) => {
    if (!user) {
      toast.info(
        lang === "ar"
          ? "سجّل الدخول لحسابك لكسب وحفظ نقاط SAS بعد كل إنجاز"
          : "Sign in to earn & save SAS points after each completion!",
      );
      setTimeout(() => {
        setSelectedCat(null);
        setCompletedDuas(0);
      }, 1500);
      return;
    }
    
    try {
      const result = await markAzkarCompleted(user.uid, categoryId);
      void loadDerivedSasSummary(user.uid);
      
      if (categoryId === "salah") {
        const newCount = salahCount + 1;
        setSalahCount(newCount);
        if (newCount >= 5) {
          setCompletedCategories(prev => ({ ...prev, [categoryId]: true }));
        }
      } else {
        // For morning, evening, and sleep - mark as completed immediately
        setCompletedCategories(prev => ({ ...prev, [categoryId]: true }));
      }
      
      const message = t[result.messageKey as keyof typeof t] ?? t.sasActivitySaved;
      toast.success(`${t.completed}: ${message}`);
      
      // Navigate back to list after a short delay
      setTimeout(() => {
        setSelectedCat(null);
        setCompletedDuas(0);
      }, 1500);
    } catch (error) {
      toast.error("Failed to save progress");
      console.error(error);
    }
  };

  const cat = categories.find(c => c.id === selectedCat);

  // General Dua step selection
  if (selectedCat === "general" && selectedStep === null) {
    const allStepsCompleted = completedSteps.size === 5;
    
    return (
      <div className="min-h-screen bg-background pb-24 px-4 pt-6 max-w-lg mx-auto">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <button onClick={() => { setSelectedCat(null); setCompletedSteps(new Set()); }} className="text-primary text-sm mb-4 flex items-center gap-1">
            <ArrowLeft size={16} /> {t.back}
          </button>
          <h2 className="text-lg font-bold text-foreground mb-1">{t.generalDua}</h2>
          <p className="text-xs text-muted-foreground mb-4">
            {allStepsCompleted ? "All steps completed! You can start again." : "Complete all 5 steps to unlock replay"}
          </p>
          {allStepsCompleted && (
            <div className="card-elevated gold-glow text-center py-3 mb-4">
              <p className="text-primary font-bold text-sm">🎉 All Steps Completed!</p>
              <p className="text-xs text-muted-foreground mt-1">You can now replay from Step 1</p>
              <button 
                onClick={() => setCompletedSteps(new Set())}
                className="mt-2 px-4 py-2 rounded-lg gold-gradient-bg text-primary-foreground text-xs font-semibold"
              >
                Start Again
              </button>
            </div>
          )}
          <div className="space-y-3">
            {duaSteps.map(({ step, count }) => {
              const isCompleted = completedSteps.has(step);
              const isLocked = !allStepsCompleted && completedSteps.size > 0 && !completedSteps.has(step) && step !== Math.min(...Array.from(completedSteps)) + 1 && step !== 1;
              const canAccess = allStepsCompleted || completedSteps.size === 0 || step === 1 || completedSteps.has(step - 1);
              
              return (
                <motion.div key={step} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: step * 0.06 }}
                  onClick={() => canAccess && setSelectedStep(step)}
                  className={`card-elevated flex items-center justify-between transition-colors ${
                    isCompleted ? "border-primary/50 gold-glow" : ""
                  } ${canAccess ? "cursor-pointer hover:border-primary/30" : "opacity-50 cursor-not-allowed"}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold ${
                      isCompleted ? "gold-gradient-bg text-primary-foreground" : "bg-primary/10 text-primary"
                    }`}>
                      {isCompleted ? <Check size={18} /> : step}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{t.step} {step}</p>
                      <p className="text-[10px] text-muted-foreground">{count} {t.duas} · {t.sasSessionOnly}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isCompleted && <span className="text-xs text-primary font-medium">✓</span>}
                    {!canAccess && <Lock size={14} className="text-muted-foreground" />}
                    {canAccess && <ChevronRight size={16} className="text-muted-foreground" />}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </div>
    );
  }

  // General Dua active step
  if (selectedCat === "general" && selectedStep !== null) {
    const stepData = duaSteps.find(s => s.step === selectedStep)!;
    return (
      <div className="min-h-screen bg-background pb-24 px-4 pt-6 max-w-lg mx-auto">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <button onClick={() => setSelectedStep(null)} className="text-primary text-sm mb-4 flex items-center gap-1">
            <ArrowLeft size={16} /> {t.back}
          </button>
          <GeneralDuaStep
            step={stepData.step}
            count={stepData.count}
            onStepComplete={(step) => {
              setCompletedSteps(prev => new Set(prev).add(step));
              setTimeout(() => setSelectedStep(null), 2000);
            }}
          />
        </motion.div>
      </div>
    );
  }

  // Category detail
  if (cat && cat.id !== "general") {
    const locked = cat.lockDaily && completedCategories[cat.id];

    if (locked) {
      // Special message for salah azkar
      const message = cat.id === "salah" 
        ? "Wait for the next prayer time" 
        : t.comeBackTomorrow || "Come back tomorrow";
      
      return (
        <div className="min-h-screen bg-background pb-24 px-4 pt-6 max-w-lg mx-auto">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <button onClick={() => setSelectedCat(null)} className="text-primary text-sm mb-4 flex items-center gap-1">
              <ArrowLeft size={16} /> {t.back}
            </button>
            <div className="card-elevated gold-glow text-center py-8">
              <Lock size={40} className="text-primary mx-auto mb-4" />
              <p className="text-lg font-bold text-foreground mb-2">{t.completed} ✓</p>
              <p className="text-sm text-muted-foreground">{message}</p>
              <p className="text-xs text-muted-foreground mt-2">{t.sasAwardUnavailable}</p>
            </div>
          </motion.div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-background pb-24 px-4 pt-6 max-w-lg mx-auto">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <button onClick={() => { 
            setSelectedCat(null); 
            setCompletedDuas(0);
            // Don't mark as complete here - let user finish all duas first
          }} className="text-primary text-sm mb-4 flex items-center gap-1">
            <ArrowLeft size={16} /> {t.back}
          </button>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-foreground">{lang === "ar" ? cat.nameAr : cat.nameEn}</h2>
              <p className="text-xs text-muted-foreground font-amiri">{lang === "ar" ? cat.nameEn : cat.nameAr}</p>
            </div>
            <span className="text-xs text-muted-foreground">{t.sasAwardUnavailable}</span>
          </div>

          <div className="space-y-3">
            {cat.duas.map((dua, i) => (
              <DuaCounter key={i} dua={dua} lang={lang}
                onComplete={() => {
                  const next = completedDuas + 1;
                  setCompletedDuas(next);
                }}
              />
            ))}
          </div>

          {completedDuas >= cat.duas.length && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
              className="mt-4 card-elevated gold-glow text-center py-4">
              <p className="text-primary font-bold text-lg">🎉 {t.completed}!</p>
              <p className="text-xs text-muted-foreground mb-3">{t.sasAwardUnavailable}</p>
              <button
                onClick={() => void handleCategoryComplete(cat.id)}
                className="px-6 py-2 rounded-lg gold-gradient-bg text-primary-foreground font-semibold text-sm"
              >
                {t.sasFinishActivity}
              </button>
            </motion.div>
          )}
        </motion.div>
      </div>
    );
  }

  // Category list
  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <div className="bg-emerald-deep dark:bg-card px-6 pt-12 pb-16 rounded-b-[3rem]">
          <div className="max-w-lg mx-auto flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 dark:bg-muted" />
            <div>
              <div className="h-5 w-24 bg-white/20 dark:bg-muted rounded mb-1" />
              <div className="h-3 w-36 bg-white/10 dark:bg-muted/60 rounded" />
            </div>
          </div>
        </div>
        <div className="px-4 -mt-6 max-w-lg mx-auto space-y-3 pt-6">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="card-elevated animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-secondary" />
                <div className="flex-1">
                  <div className="h-4 bg-secondary rounded w-32 mb-2" />
                  <div className="h-3 bg-secondary rounded w-24" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Page header */}
      <div className="bg-emerald-deep dark:bg-card text-white dark:text-foreground px-6 pt-12 pb-16 rounded-b-[3rem] relative overflow-hidden transition-colors">
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 dark:bg-primary/5 rounded-full -mr-16 -mt-16 blur-3xl pointer-events-none" />
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 max-w-lg mx-auto"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 dark:bg-muted flex items-center justify-center">
              <Moon size={22} className="text-white dark:text-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold">{t.azkar}</h1>
              <p className="text-xs text-white/70 dark:text-muted-foreground">{t.independentCategories}</p>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="px-4 -mt-6 relative z-10 max-w-lg mx-auto">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>

        <div className="space-y-3">
          {categories.map((c, i) => {
            const Icon = c.icon;
            const done = c.lockDaily && completedCategories[c.id];
            return (
              <motion.div key={c.id}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                onClick={() => setSelectedCat(c.id)}
                className={`card-elevated flex items-center justify-between cursor-pointer transition-all ${
                  done ? "border-primary/50 gold-glow" : "hover:border-primary/30"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    done ? "gold-gradient-bg text-primary-foreground" : "bg-primary/10 text-primary"
                  }`}>
                    {done ? <Check size={18} /> : <Icon size={18} />}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{lang === "ar" ? c.nameAr : c.nameEn}</p>
                    <p className="text-xs text-muted-foreground font-amiri">{lang === "ar" ? c.nameEn : c.nameAr}</p>
                    {c.reward > 0 && <p className="text-[10px] text-muted-foreground">{t.sasAwardUnavailable}</p>}
                    {c.id === "salah" && salahCount > 0 && (
                      <p className="text-[10px] text-muted-foreground">{salahCount}/5 {t.completed || "completed"}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {done ? (
                    <span className="text-xs text-primary font-medium flex items-center gap-1"><Lock size={12} /> {t.completed}</span>
                  ) : c.id === "salah" ? (
                    <span className="text-xs text-muted-foreground">{salahCount}/5</span>
                  ) : (
                    <span className="text-xs text-muted-foreground">{c.id === "general" ? "5 " + t.step + "s" : c.duas.length}</span>
                  )}
                  <ChevronRight size={16} className="text-muted-foreground" />
                </div>
              </motion.div>
            );
          })}
        </div>
        </motion.div>
      </div>
    </div>
  );
}
