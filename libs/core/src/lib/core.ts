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

// const browser = await puppeteer.launch();
// const page = await browser.newPage();

// try {
//   await page.goto('https://www.habous.gov.ma/prieres/horaire_hijri_2.php?ville=5', { waitUntil: 'networkidle2' });

//   const elems = await page.evaluate(() => {
//     return Array.from(document.querySelectorAll('td')).map(p => p.textContent);
//   });

//   resolve(elems);
// } catch (error) {
//   reject('Error scraping the webpage');
// } finally {
//   await browser.close();
// }