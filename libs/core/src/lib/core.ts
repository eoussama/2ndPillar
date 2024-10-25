export * from './types';
import { adhan } from '@eoussama/adhan';

export function test(): string {
  return adhan();
}

// import { TPrayerTimes } from "./core/types/prayer-times.type"

// enum City { }
// enum Country { 
//   Morocco = 'MA'
// }

// function getMoroccoPrayerTimes(city: City): TPrayerTimes {
//   throw new Error('Not implemented');
// }

// function getGenericPrayerTimes(country: Country): TPrayerTimes {
//   throw new Error('Not implemented');
// }

// function getPrayerTimes(country: Country, city: City): TPrayerTimes {
//   if (country === Country.Morocco) {
//     return getMoroccoPrayerTimes(city);
//   } else {
//     return getGenericPrayerTimes(country);
//   }
// }