import type { TTranslation } from "../types";



/**
 * @description
 * Names of the days of the week, starting from Sunday.
 */
export const WEEK_DAYS: ReadonlyArray<TTranslation> = [
  { ar: "الأحد", en: "Sunday", es: "Domingo", fr: "Dimanche" },
  { ar: "الإثنين", en: "Monday", es: "Lunes", fr: "Lundi" },
  { ar: "الثلاثاء", en: "Tuesday", es: "Martes", fr: "Mardi" },
  { ar: "الأربعاء", en: "Wednesday", es: "Miércoles", fr: "Mercredi" },
  { ar: "الخميس", en: "Thursday", es: "Jueves", fr: "Jeudi" },
  { ar: "الجمعة", en: "Friday", es: "Viernes", fr: "Vendredi" },
  { ar: "السبت", en: "Saturday", es: "Sábado", fr: "Samedi" },
];

/**
 * @description
 * Names of the Gregorian months, the Arabic ones
 * being those used in Morocco.
 */
export const GREGORIAN_MONTHS: ReadonlyArray<TTranslation> = [
  { ar: "يناير", en: "January", es: "Enero", fr: "Janvier" },
  { ar: "فبراير", en: "February", es: "Febrero", fr: "Février" },
  { ar: "مارس", en: "March", es: "Marzo", fr: "Mars" },
  { ar: "أبريل", en: "April", es: "Abril", fr: "Avril" },
  { ar: "ماي", en: "May", es: "Mayo", fr: "Mai" },
  { ar: "يونيو", en: "June", es: "Junio", fr: "Juin" },
  { ar: "يوليوز", en: "July", es: "Julio", fr: "Juillet" },
  { ar: "غشت", en: "August", es: "Agosto", fr: "Août" },
  { ar: "شتنبر", en: "September", es: "Septiembre", fr: "Septembre" },
  { ar: "أكتوبر", en: "October", es: "Octubre", fr: "Octobre" },
  { ar: "نونبر", en: "November", es: "Noviembre", fr: "Novembre" },
  { ar: "دجنبر", en: "December", es: "Diciembre", fr: "Décembre" },
];

/**
 * @description
 * Names of the Hijri months.
 */
export const HIJRI_MONTHS: ReadonlyArray<TTranslation> = [
  { ar: "محرم", en: "Muharram", es: "Muharram", fr: "Mouharram" },
  { ar: "صفر", en: "Safar", es: "Safar", fr: "Safar" },
  { ar: "ربيع الأول", en: "Rabi al-Awwal", es: "Rabi al-Awwal", fr: "Rabia al-Awal" },
  { ar: "ربيع الآخر", en: "Rabi al-Thani", es: "Rabi al-Thani", fr: "Rabia ath-Thani" },
  { ar: "جمادى الأولى", en: "Jumada al-Ula", es: "Yumada al-Ula", fr: "Joumada al-Oula" },
  { ar: "جمادى الآخرة", en: "Jumada al-Akhirah", es: "Yumada al-Ajira", fr: "Joumada ath-Thania" },
  { ar: "رجب", en: "Rajab", es: "Rayab", fr: "Rajab" },
  { ar: "شعبان", en: "Shaban", es: "Shaabán", fr: "Chaabane" },
  { ar: "رمضان", en: "Ramadan", es: "Ramadán", fr: "Ramadan" },
  { ar: "شوال", en: "Shawwal", es: "Shawwal", fr: "Chawwal" },
  { ar: "ذو القعدة", en: "Dhu al-Qidah", es: "Du al-Qada", fr: "Dhou al-Qida" },
  { ar: "ذو الحجة", en: "Dhu al-Hijjah", es: "Du al-Hiyya", fr: "Dhou al-Hijja" },
];
