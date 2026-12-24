import type { TNullable } from "@eoussama/core";



/**
 * @description
 * What is known of a city besides what the Ministry of Habous publishes.
 */
export type TCityDetails = {

  /**
   * @description
   * Arabic name, as published.
   */
  ar: string;

  /**
   * @description
   * French name.
   */
  fr: string;

  /**
   * @description
   * English name.
   */
  en: string;

  /**
   * @description
   * Spanish name.
   */
  es: string;

  /**
   * @description
   * Latitude and longitude, null when the place could not be located for sure.
   */
  at: TNullable<readonly [number, number]>;
};

/**
 * @description
 * Names and coordinates of the cities, by their Habous identifier.
 *
 * Coordinates come from GeoNames (https://www.geonames.org, CC BY 4.0). Every one of
 * them was checked against the published times: Dhuhr gives away the longitude of a
 * city, the length of its day gives away its latitude.
 */
export const CITIES: Readonly<Record<number, TCityDetails>> = {
  1: { ar: "الرباط", fr: "Rabat", en: "Rabat", es: "Rabat", at: [34.0132, -6.8326] },
  2: { ar: "الخميسات", fr: "Khémisset", en: "Khemisset", es: "Khemisset", at: [33.824, -6.0663] },
  3: { ar: "تيفلت", fr: "Tiflet", en: "Tiflet", es: "Tiflet", at: [33.8947, -6.3065] },
  4: { ar: "الرماني", fr: "Rommani", en: "Rommani", es: "Rommani", at: [33.5284, -6.6035] },
  5: { ar: "والماس", fr: "Oulmès", en: "Oulmes", es: "Oulmes", at: [33.4258, -6.0014] },
  6: { ar: "بوزنيقة", fr: "Bouznika", en: "Bouznika", es: "Bouznika", at: [33.7894, -7.1597] },
  7: { ar: "القنيطرة", fr: "Kénitra", en: "Kenitra", es: "Kenitra", at: [34.261, -6.5802] },
  8: { ar: "سيدي قاسم", fr: "Sidi Kacem", en: "Sidi Kacem", es: "Sidi Kacem", at: [34.2215, -5.7077] },
  9: { ar: "سيدي يحيى الغرب", fr: "Sidi Yahya du Gharb", en: "Sidi Yahya El Gharb", es: "Sidi Yahya El Gharb", at: [34.3049, -6.304] },
  10: { ar: "سيدي سليمان", fr: "Sidi Slimane", en: "Sidi Slimane", es: "Sidi Slimane", at: [34.2648, -5.926] },
  11: { ar: "سوق أربعاء الغرب", fr: "Souk El Arbaa du Gharb", en: "Souk El Arbaa El Gharb", es: "Souk El Arbaa El Gharb", at: [34.6866, -6.0027] },
  12: { ar: "عرباوة", fr: "Arbaoua", en: "Arbaoua", es: "Arbaoua", at: [34.9024, -5.9487] },
  13: { ar: "مولاي بوسلهام", fr: "Moulay Bousselham", en: "Moulay Bousselham", es: "Moulay Bousselham", at: [34.8816, -6.2946] },
  14: { ar: "طنجة", fr: "Tanger", en: "Tangier", es: "Tánger", at: [35.7673, -5.7998] },
  15: { ar: "تطوان", fr: "Tétouan", en: "Tetouan", es: "Tetuán", at: [35.5784, -5.3684] },
  16: { ar: "العرائش", fr: "Larache", en: "Larache", es: "Larache", at: [35.1932, -6.1557] },
  17: { ar: "أصيلة", fr: "Asilah", en: "Asilah", es: "Arcila", at: [35.4652, -6.0342] },
  18: { ar: "شفشاون", fr: "Chefchaouen", en: "Chefchaouen", es: "Chauen", at: [35.1688, -5.2636] },
  19: { ar: "مرتيل", fr: "Martil", en: "Martil", es: "Martil", at: [35.6166, -5.2752] },
  20: { ar: "المضيق", fr: "M'diq", en: "M'diq", es: "Rincón", at: [35.6831, -5.3287] },
  21: { ar: "القصر الكبير", fr: "Ksar El Kébir", en: "Ksar El Kebir", es: "Alcazarquivir", at: [35.0004, -5.9038] },
  22: { ar: "القصر الصغير", fr: "Ksar Sghir", en: "Ksar es-Seghir", es: "Alcazarseguer", at: [35.8421, -5.5543] },
  23: { ar: "الحسيمة", fr: "Al Hoceïma", en: "Al Hoceima", es: "Alhucemas", at: [35.2516, -3.9372] },
  24: { ar: "سبتة", fr: "Ceuta", en: "Ceuta", es: "Ceuta", at: [35.8892, -5.3204] },
  25: { ar: "الفنيدق", fr: "Fnideq", en: "Fnideq", es: "Castillejos", at: [35.8491, -5.3575] },
  26: { ar: "الجبهة", fr: "El Jebha", en: "El Jebha", es: "El Jebha", at: [35.2055, -4.6652] },
  27: { ar: "واد لاو", fr: "Oued Laou", en: "Oued Laou", es: "Río Lau", at: [35.4484, -5.0963] },
  28: { ar: "باب برد", fr: "Bab Berred", en: "Bab Berred", es: "Bab Berred", at: [34.9891, -4.9307] },
  29: { ar: "وزان", fr: "Ouezzane", en: "Ouazzane", es: "Ouazzane", at: [34.7958, -5.5785] },
  30: { ar: "بوسكور", fr: "Bouskour", en: "Bouskour", es: "Bouskour", at: null },
  31: { ar: "وجدة", fr: "Oujda", en: "Oujda", es: "Uchda", at: [34.6814, -1.9086] },
  32: { ar: "بركان", fr: "Berkane", en: "Berkane", es: "Berkane", at: [34.92, -2.32] },
  33: { ar: "فكيك", fr: "Figuig", en: "Figuig", es: "Figuig", at: [32.1089, -1.2286] },
  34: { ar: "بوعرفة", fr: "Bouarfa", en: "Bouarfa", es: "Bouarfa", at: [32.5338, -1.9621] },
  35: { ar: "كرسيف", fr: "Guercif", en: "Guercif", es: "Guercif", at: [34.2257, -3.3536] },
  36: { ar: "جرادة", fr: "Jerada", en: "Jerada", es: "Jerada", at: [34.31, -2.16] },
  37: { ar: "عين الشعير", fr: "Aïn Chair", en: "Ain Chair", es: "Ain Chair", at: [32.2044, -2.5194] },
  38: { ar: "تاوريرت", fr: "Taourirt", en: "Taourirt", es: "Taourirt", at: [34.4073, -2.8973] },
  39: { ar: "الناظور", fr: "Nador", en: "Nador", es: "Nador", at: [35.1681, -2.9335] },
  40: { ar: "مليلية", fr: "Melilla", en: "Melilla", es: "Melilla", at: [35.2937, -2.9383] },
  41: { ar: "دبدو", fr: "Debdou", en: "Debdou", es: "Debdou", at: [33.9823, -3.0426] },
  42: { ar: "سلوان", fr: "Selouane", en: "Selouane", es: "Selouane", at: [35.0731, -2.9423] },
  43: { ar: "بني أنصار", fr: "Beni Ensar", en: "Beni Ansar", es: "Beni Ansar", at: [35.26, -2.93] },
  44: { ar: "فرخانة", fr: "Farkhana", en: "Farkhana", es: "Farkhana", at: [35.2878, -2.9853] },
  45: { ar: "تالسينت", fr: "Talsint", en: "Talsint", es: "Talsint", at: [32.536, -3.4414] },
  46: { ar: "تندرارة", fr: "Tendrara", en: "Tendrara", es: "Tendrara", at: [33.0496, -2.0002] },
  47: { ar: "العيون الشرقية", fr: "El Aïoun Sidi Mellouk", en: "El Aioun Sidi Mellouk", es: "El Aioun Sidi Mellouk", at: [34.5832, -2.5061] },
  48: { ar: "بني ادرار", fr: "Beni Drar", en: "Beni Drar", es: "Beni Drar", at: [34.8601, -1.9898] },
  49: { ar: "السعيدية", fr: "Saïdia", en: "Saidia", es: "Saidia", at: [35.0819, -2.229] },
  50: { ar: "رأس الماء", fr: "Ras El Ma", en: "Ras El Ma", es: "Ras El Ma", at: [35.1407, -2.4245] },
  51: { ar: "تافوغالت", fr: "Tafoughalt", en: "Tafoughalt", es: "Tafoughalt", at: [34.8078, -2.4109] },
  52: { ar: "فزوان", fr: "Fezouane", en: "Fezouane", es: "Fezouane", at: [34.888, -2.2435] },
  53: { ar: "أحفير", fr: "Ahfir", en: "Ahfir", es: "Ahfir", at: [34.9537, -2.1003] },
  54: { ar: "زايو", fr: "Zaïo", en: "Zaio", es: "Zaio", at: [34.9428, -2.7329] },
  55: { ar: "دريوش", fr: "Driouch", en: "Driouch", es: "Driouch", at: [34.977, -3.379] },
  56: { ar: "بني تجيت", fr: "Beni Tajjite", en: "Beni Tajjite", es: "Beni Tajjite", at: [32.2893, -3.4662] },
  57: { ar: "بوعنان", fr: "Bouanane", en: "Bouanane", es: "Bouanane", at: [32.0374, -3.0498] },
  58: { ar: "الدار البيضاء", fr: "Casablanca", en: "Casablanca", es: "Casablanca", at: [33.5883, -7.6114] },
  59: { ar: "المحمدية", fr: "Mohammédia", en: "Mohammedia", es: "Mohammedia", at: [33.6861, -7.383] },
  60: { ar: "بن سليمان", fr: "Benslimane", en: "Benslimane", es: "Benslimane", at: [33.616, -7.1215] },
  61: { ar: "سطات", fr: "Settat", en: "Settat", es: "Settat", at: [33.001, -7.6166] },
  62: { ar: "الكارة", fr: "El Gara", en: "El Gara", es: "El Gara", at: [33.2773, -7.2324] },
  63: { ar: "البروج", fr: "El Borouj", en: "El Borouj", es: "El Borouj", at: [32.5047, -7.1924] },
  64: { ar: "ابن أحمد", fr: "Ben Ahmed", en: "Ben Ahmed", es: "Ben Ahmed", at: [33.0663, -7.2416] },
  65: { ar: "برشيد", fr: "Berrechid", en: "Berrechid", es: "Berrechid", at: [33.2655, -7.5875] },
  66: { ar: "الجديدة", fr: "El Jadida", en: "El Jadida", es: "El Jadida", at: [33.2568, -8.5088] },
  67: { ar: "أزمور", fr: "Azemmour", en: "Azemmour", es: "Azemmour", at: [33.2895, -8.3425] },
  68: { ar: "سيدي بنور", fr: "Sidi Bennour", en: "Sidi Bennour", es: "Sidi Bennour", at: [32.6524, -8.4277] },
  69: { ar: "خميس الزمامرة", fr: "Khémis Zemamra", en: "Khemis Zemamra", es: "Khemis Zemamra", at: [32.6229, -8.7023] },
  70: { ar: "خنيفرة", fr: "Khénifra", en: "Khenifra", es: "Khenifra", at: [32.9349, -5.6617] },
  71: { ar: "مولاي بوعزة", fr: "Moulay Bouazza", en: "Moulay Bouazza", es: "Moulay Bouazza", at: [33.2258, -6.1981] },
  72: { ar: "زاوية أحنصال", fr: "Zaouiat Ahansal", en: "Zaouiat Ahansal", es: "Zaouiat Ahansal", at: [31.8479, -6.0681] },
  73: { ar: "بني ملال", fr: "Béni Mellal", en: "Beni Mellal", es: "Beni Mellal", at: [32.3372, -6.3498] },
  74: { ar: "أزيلال", fr: "Azilal", en: "Azilal", es: "Azilal", at: [31.9616, -6.5711] },
  75: { ar: "الفقيه بنصالح", fr: "Fquih Ben Salah", en: "Fquih Ben Salah", es: "Fquih Ben Salah", at: [32.5021, -6.6877] },
  76: { ar: "دمنات", fr: "Demnate", en: "Demnate", es: "Demnate", at: [31.7344, -7.005] },
  77: { ar: "القصيبة", fr: "El Ksiba", en: "El Ksiba", es: "El Ksiba", at: [32.5729, -6.0195] },
  78: { ar: "قصبة تادلة", fr: "Kasba Tadla", en: "Kasba Tadla", es: "Kasba Tadla", at: [32.5977, -6.2684] },
  79: { ar: "خريبكة", fr: "Khouribga", en: "Khouribga", es: "Khouribga", at: [32.8811, -6.9063] },
  80: { ar: "وادي زم", fr: "Oued Zem", en: "Oued Zem", es: "Oued Zem", at: [32.8627, -6.5736] },
  81: { ar: "فاس", fr: "Fès", en: "Fez", es: "Fez", at: [34.0331, -5.0003] },
  82: { ar: "صفرو", fr: "Sefrou", en: "Sefrou", es: "Sefrou", at: [33.8319, -4.828] },
  83: { ar: "مولاي يعقوب", fr: "Moulay Yacoub", en: "Moulay Yacoub", es: "Moulay Yacoub", at: [34.0879, -5.1817] },
  84: { ar: "بولمان", fr: "Boulemane", en: "Boulemane", es: "Boulemane", at: [33.3638, -4.729] },
  85: { ar: "ميسور", fr: "Missour", en: "Missour", es: "Missour", at: [33.0489, -3.9895] },
  86: { ar: "رباط الخير", fr: "Ribat El Kheir", en: "Ribat El Kheir", es: "Ribat El Kheir", at: [33.8152, -4.4072] },
  87: { ar: "المنزل بني يازغة", fr: "El Menzel", en: "El Menzel", es: "El Menzel", at: [33.8376, -4.5447] },
  88: { ar: "إموزار كندر", fr: "Imouzzer Kandar", en: "Imouzzer Kandar", es: "Imouzzer Kandar", at: [33.7287, -5.0109] },
  89: { ar: "تازة", fr: "Taza", en: "Taza", es: "Taza", at: [34.21, -4.01] },
  90: { ar: "تاونات", fr: "Taounate", en: "Taounate", es: "Taounate", at: [34.5366, -4.6401] },
  91: { ar: "أكنول", fr: "Aknoul", en: "Aknoul", es: "Aknoul", at: [34.6537, -3.8675] },
  92: { ar: "تيزي وسلي", fr: "Tizi Ouasli", en: "Tizi Ouasli", es: "Tizi Ouasli", at: [34.7451, -3.7612] },
  93: { ar: "بورد", fr: "Boured", en: "Boured", es: "Boured", at: [34.7246, -4.0992] },
  94: { ar: "تاهلة", fr: "Tahla", en: "Tahla", es: "Tahla", at: [34.0496, -4.4216] },
  95: { ar: "تيسة", fr: "Tissa", en: "Tissa", es: "Tissa", at: [34.2879, -4.6637] },
  96: { ar: "قرية با محمد", fr: "Karia Ba Mohamed", en: "Karia Ba Mohamed", es: "Karia Ba Mohamed", at: [34.3709, -5.2138] },
  97: { ar: "كتامة", fr: "Ketama", en: "Ketama", es: "Ketama", at: [34.9177, -4.5713] },
  98: { ar: "واد أمليل", fr: "Oued Amlil", en: "Oued Amlil", es: "Oued Amlil", at: [34.2, -4.28] },
  99: { ar: "مكناس", fr: "Meknès", en: "Meknes", es: "Mequinez", at: [33.8935, -5.5473] },
  100: { ar: "يفرن", fr: "Ifrane", en: "Ifrane", es: "Ifrane", at: [33.5267, -5.1102] },
  101: { ar: "الحاجب", fr: "El Hajeb", en: "El Hajeb", es: "El Hajeb", at: [33.6879, -5.371] },
  102: { ar: "زرهون", fr: "Moulay Driss Zerhoun", en: "Moulay Idriss Zerhoun", es: "Moulay Idriss Zerhoun", at: [34.0555, -5.5213] },
  103: { ar: "آزرو", fr: "Azrou", en: "Azrou", es: "Azrou", at: [33.4344, -5.2213] },
  104: { ar: "مراكش", fr: "Marrakech", en: "Marrakesh", es: "Marrakech", at: [31.6342, -7.9999] },
  105: { ar: "قلعة السراغنة", fr: "El Kelâa des Sraghna", en: "El Kelaa des Sraghna", es: "El Kelaa des Sraghna", at: [32.0512, -7.4108] },
  106: { ar: "الصويرة", fr: "Essaouira", en: "Essaouira", es: "Esauira", at: [31.5125, -9.77] },
  107: { ar: "شيشاوة", fr: "Chichaoua", en: "Chichaoua", es: "Chichaoua", at: [31.5435, -8.7628] },
  108: { ar: "بنجرير", fr: "Benguerir", en: "Ben Guerir", es: "Ben Guerir", at: [32.2409, -7.954] },
  109: { ar: "الرحامنة", fr: "Rehamna", en: "Rehamna", es: "Rehamna", at: [32.2458, -7.9314] },
  110: { ar: "تمنار", fr: "Tamanar", en: "Tamanar", es: "Tamanar", at: [31.0009, -9.678] },
  111: { ar: "آسفي", fr: "Safi", en: "Safi", es: "Safi", at: [32.2994, -9.2372] },
  112: { ar: "الوليدية", fr: "Oualidia", en: "Oualidia", es: "Oualidia", at: [32.7337, -9.0306] },
  113: { ar: "اليوسفية", fr: "Youssoufia", en: "Youssoufia", es: "Youssoufia", at: [32.2463, -8.5294] },
  114: { ar: "تسلطانت", fr: "Tassoultante", en: "Tassoultante", es: "Tassoultante", at: [31.5505, -7.9904] },
  115: { ar: "تامصلوحت", fr: "Tameslouht", en: "Tameslouht", es: "Tameslouht", at: [31.4947, -8.0977] },
  116: { ar: "قطارة", fr: "Kettara", en: "Kettara", es: "Kettara", at: [31.8723, -8.1744] },
  117: { ar: "أكادير", fr: "Agadir", en: "Agadir", es: "Agadir", at: [30.4202, -9.5982] },
  118: { ar: "تارودانت", fr: "Taroudant", en: "Taroudant", es: "Taroudant", at: [30.4703, -8.877] },
  119: { ar: "تزنيت", fr: "Tiznit", en: "Tiznit", es: "Tiznit", at: [29.6974, -9.7316] },
  120: { ar: "إغرم", fr: "Igherm", en: "Igherm", es: "Igherm", at: [30.0893, -8.4602] },
  121: { ar: "تالوين", fr: "Taliouine", en: "Taliouine", es: "Taliouine", at: [30.5292, -7.9126] },
  122: { ar: "تافراوت", fr: "Tafraoute", en: "Tafraout", es: "Tafraout", at: [29.7245, -8.9747] },
  123: { ar: "طاطا", fr: "Tata", en: "Tata", es: "Tata", at: [29.7441, -7.973] },
  124: { ar: "أقا", fr: "Akka", en: "Akka", es: "Akka", at: [29.3891, -8.2549] },
  125: { ar: "فم لحصن", fr: "Fam El Hisn", en: "Fam El Hisn", es: "Fam El Hisn", at: [29.0189, -8.8911] },
  126: { ar: "بويكرة", fr: "Biougra", en: "Biougra", es: "Biougra", at: [30.2179, -9.3702] },
  127: { ar: "أولاد تايمة", fr: "Ouled Teïma", en: "Oulad Teima", es: "Oulad Teima", at: [30.3947, -9.209] },
  128: { ar: "الرشيدية", fr: "Errachidia", en: "Errachidia", es: "Errachidia", at: [31.9314, -4.4266] },
  129: { ar: "الريصاني", fr: "Rissani", en: "Rissani", es: "Rissani", at: [31.2832, -4.2656] },
  130: { ar: "أرفود", fr: "Erfoud", en: "Erfoud", es: "Erfoud", at: [31.4353, -4.2326] },
  131: { ar: "تنديت", fr: "Tendit", en: "Tendit", es: "Tendit", at: [33.675, -3.4693] },
  132: { ar: "كلميمة", fr: "Goulmima", en: "Goulmima", es: "Goulmima", at: [31.6923, -4.9526] },
  133: { ar: "إملشيل", fr: "Imilchil", en: "Imilchil", es: "Imilchil", at: [32.1531, -5.6245] },
  134: { ar: "تنجداد", fr: "Tinejdad", en: "Tinejdad", es: "Tinejdad", at: [31.5076, -5.0329] },
  135: { ar: "الريش", fr: "Rich", en: "Er-Rich", es: "Er-Rich", at: [32.2564, -4.5015] },
  136: { ar: "ميدلت", fr: "Midelt", en: "Midelt", es: "Midelt", at: [32.6852, -4.7451] },
  137: { ar: "زاكورة", fr: "Zagora", en: "Zagora", es: "Zagora", at: [30.3324, -5.8384] },
  138: { ar: "ورزازات", fr: "Ouarzazate", en: "Ouarzazate", es: "Uarzazat", at: [30.9189, -6.8934] },
  139: { ar: "تنغير", fr: "Tinghir", en: "Tinghir", es: "Tinghir", at: [31.5147, -5.5328] },
  140: { ar: "هسكورة", fr: "Skoura", en: "Skoura", es: "Skoura", at: [31.0626, -6.5525] },
  141: { ar: "قلعة مكونة", fr: "Kelaat M'Gouna", en: "Kalaat M'Gouna", es: "Kalaat M'Gouna", at: [31.2457, -6.1326] },
  142: { ar: "أكدز", fr: "Agdz", en: "Agdz", es: "Agdz", at: [30.6936, -6.4463] },
  143: { ar: "بومالن دادس", fr: "Boumalne Dadès", en: "Boumalne Dades", es: "Boumalne Dades", at: [31.3799, -5.9882] },
  144: { ar: "النيف", fr: "Alnif", en: "Alnif", es: "Alnif", at: [31.1141, -5.1715] },
  145: { ar: "أسول", fr: "Assoul", en: "Assoul", es: "Assoul", at: [31.9529, -5.2081] },
  146: { ar: "أمسمرير", fr: "M'semrir", en: "M'semrir", es: "M'semrir", at: [31.7016, -5.8012] },
  147: { ar: "تازارين", fr: "Tazarine", en: "Tazarine", es: "Tazarine", at: [30.7779, -5.56] },
  148: { ar: "سيدي إفني", fr: "Sidi Ifni", en: "Sidi Ifni", es: "Sidi Ifni", at: [29.3798, -10.173] },
  149: { ar: "كلميم", fr: "Guelmim", en: "Guelmim", es: "Guelmim", at: [28.987, -10.0574] },
  150: { ar: "أسا", fr: "Assa", en: "Assa", es: "Assa", at: [28.6099, -9.4299] },
  151: { ar: "الزاك", fr: "Zag", en: "Zag", es: "Zag", at: [28.0221, -9.294] },
  152: { ar: "طانطان", fr: "Tan-Tan", en: "Tan-Tan", es: "Tan-Tan", at: [28.438, -11.1032] },
  153: { ar: "بويزكارن", fr: "Bouizakarne", en: "Bouizakarne", es: "Bouizakarne", at: [29.1771, -9.7118] },
  154: { ar: "المحبس", fr: "Mahbès", en: "Mahbes", es: "Mahbes", at: [27.4143, -9.0479] },
  155: { ar: "لمسيد", fr: "Msied", en: "Msied", es: "Msied", at: [28.0151, -10.814] },
  156: { ar: "العيون", fr: "Laâyoune", en: "Laayoune", es: "El Aaiún", at: [27.1418, -13.188] },
  157: { ar: "السمارة", fr: "Smara", en: "Smara", es: "Esmara", at: [26.7384, -11.6719] },
  158: { ar: "بوجدور", fr: "Boujdour", en: "Boujdour", es: "Bojador", at: [26.1307, -14.4851] },
  159: { ar: "طرفاية", fr: "Tarfaya", en: "Tarfaya", es: "Tarfaya", at: [27.9392, -12.926] },
  160: { ar: "تفاريتي", fr: "Tifariti", en: "Tifariti", es: "Tifariti", at: [26.1579, -10.5589] },
  161: { ar: "بوكراع", fr: "Boucraa", en: "Bou Craa", es: "Bucraa", at: [26.3539, -12.7839] },
  162: { ar: "كلتة زمور", fr: "Guelta Zemmour", en: "Guelta Zemmur", es: "Guelta Zemmur", at: [25.1428, -12.3717] },
  163: { ar: "أمكالة", fr: "Amgala", en: "Amgala", es: "Amgala", at: [26.2873, -11.1355] },
  164: { ar: "أخفنير", fr: "Akhfennir", en: "Akhfennir", es: "Akhfennir", at: [28.0946, -12.0516] },
  165: { ar: "الداخلة", fr: "Dakhla", en: "Dakhla", es: "Dajla", at: [23.6848, -15.958] },
  166: { ar: "الكويرة", fr: "Lagouira", en: "La Guera", es: "La Güera", at: [20.8323, -17.0899] },
  167: { ar: "أوسرد", fr: "Aousserd", en: "Aousserd", es: "Auserd", at: [22.554, -14.33] },
  168: { ar: "بئر كندوز", fr: "Bir Gandouz", en: "Bir Gandus", es: "Bir Gandús", at: [21.6034, -16.4502] },
  169: { ar: "بئر أنزاران", fr: "Bir Anzarane", en: "Bir Anzarane", es: "Bir Enzarán", at: [23.89, -14.536] },
  301: { ar: "خميس سيدي عبد الجليل", fr: "Khemis Sidi Abdeljalil", en: "Khemis Sidi Abdeljalil", es: "Khemis Sidi Abdeljalil", at: [34.2743, -4.5196] },
  302: { ar: "أولاد عياد", fr: "Ouled Ayad", en: "Oulad Ayad", es: "Oulad Ayad", at: [34.5298, -4.6009] },
  304: { ar: "مطماطة", fr: "Matmata", en: "Matmata", es: "Matmata", at: [34.0991, -4.5522] },
  305: { ar: "إيمنتانوت", fr: "Imintanoute", en: "Imintanoute", es: "Imintanoute", at: [31.1721, -8.8473] },
  306: { ar: "سيدي غانم", fr: "Sidi Ghanem", en: "Sidi Ghanem", es: "Sidi Ghanem", at: [31.2821, -9.4686] },
  307: { ar: "تفنتان", fr: "Tafantane", en: "Tafantane", es: "Tafantane", at: null },
  308: { ar: "آيت القاق", fr: "Aït El Gag", en: "Ait El Gag", es: "Ait El Gag", at: null },
  309: { ar: "أكدال أملشيل", fr: "Agoudal Imilchil", en: "Agoudal Imilchil", es: "Agoudal Imilchil", at: [32.0088, -5.4914] },
  310: { ar: "اكودال املشيل ميدلت", fr: "Agoudal Imilchil (Midelt)", en: "Agoudal Imilchil (Midelt)", es: "Agoudal Imilchil (Midelt)", at: [32.0088, -5.4914] },
  311: { ar: "أكايوار", fr: "Agaiouar", en: "Agaywar", es: "Agaywar", at: [31.2827, -7.8185] },
  312: { ar: "عين العودة", fr: "Aïn El Aouda", en: "Ain El Aouda", es: "Ain El Aouda", at: [33.8033, -6.7946] },
  313: { ar: "أسكين", fr: "Asguine", en: "Asguine", es: "Asguine", at: [31.3281, -7.7594] },
  314: { ar: "آيت ورير", fr: "Aït Ourir", en: "Ait Ourir", es: "Ait Ourir", at: [31.5652, -7.6616] },
  315: { ar: "زاوية مولاي ابراهيم", fr: "Moulay Brahim", en: "Moulay Brahim", es: "Moulay Brahim", at: [31.2878, -7.9683] },
  316: { ar: "تولكولت", fr: "Taouloukoult", en: "Taouloukoult", es: "Taouloukoult", at: [31.2222, -9.0794] },
  317: { ar: "إيكس", fr: "Ikkiss", en: "Ikkiss", es: "Ikkiss", at: [31.1665, -7.889] },
  318: { ar: "كرس", fr: "Kerse", en: "Kerse", es: "Kerse", at: null },
  319: { ar: "تيسنت", fr: "Tissint", en: "Tissint", es: "Tissint", at: [29.8983, -7.3162] },
  320: { ar: "فم زكيد", fr: "Foum Zguid", en: "Foum Zguid", es: "Foum Zguid", at: [30.0879, -6.8712] },
  321: { ar: "قصر إيش", fr: "Ksar Ich", en: "Ksar Ich", es: "Ksar Ich", at: [32.5124, -1.0034] },
  322: { ar: "إيمين ثلاث", fr: "Imin Tlat", en: "Imin Tlat", es: "Imin Tlat", at: null },
};
