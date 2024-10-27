import { Injectable } from '@nestjs/common';
import { test } from '@eoussama/core';
import puppeteer from 'puppeteer';

@Injectable()
export class AppService {
  async getData(): Promise<any> {
    return new Promise(async (resolve, reject) => {
      const browser = await puppeteer.launch();
      const page = await browser.newPage();

      try {
        await page.goto('https://www.habous.gov.ma/prieres/horaire_hijri_2.php?ville=5', { waitUntil: 'networkidle2' });

        const elems = await page.evaluate(() => {
          return Array.from(document.querySelectorAll('td')).map(p => p.textContent);
        });

        resolve(elems);
      } catch (error) {
        reject('Error scraping the webpage');
      } finally {
        await browser.close();
      }
    });
  }
}