import type { AddressInfo } from "node:net";
import { once } from "node:events";
import { createServer } from "node:http";
import { getHorairesPath, HABOUS_HIJRI_PATH } from "@2ndpillar/adhan";
import { formatDate, fromEpochDay, fromMonthIndex, getMonthLength, getToday, HijriCalendar, toMonthIndex } from "@2ndpillar/core";
import { buildHijriSource, buildMonth, toMonthSource } from "./habous.fixture";



/**
 * @description
 * The cities it has, along with the hour the day starts at in each.
 */
const CITIES = [
  { id: 1, name: "الرباط", hour: 5 },
  { id: 14, name: "طنجة", hour: 5 },
  { id: 58, name: "الدار البيضاء", hour: 6 },
  { id: 94, name: "تاهلة", hour: 6 },
];

/**
 * @description
 * How many months it has before and after the current one.
 */
const REACH = 2;

/**
 * @description
 * Starts a website that stands for the one of the Ministry of Habous. It has the months around
 * the current one, whenever that is, and announces the Hijri months up to the current one.
 *
 * @returns Its address, along with what stops it.
 */
export async function startMinistry(): Promise<{ url: string; stop: () => void }> {
  const files = new Map<string, string>();
  const today = getToday();
  const { year, month } = fromEpochDay(today);

  for (let index = toMonthIndex(year, month) - REACH; index <= toMonthIndex(year, month) + REACH; index++) {
    const { year, month } = fromMonthIndex(index);

    files.set(`/${getHorairesPath(year, month)}`, toMonthSource(buildMonth(year, month, getMonthLength(year, month), CITIES)));
  }

  const calendar = new HijriCalendar();
  const hijri = calendar.toHijri(today);
  const current = toMonthIndex(hijri.year, hijri.month);

  files.set(`/${HABOUS_HIJRI_PATH}`, buildHijriSource([current - 1, current].map((index) => {
    const { year, month } = fromMonthIndex(index);

    return {
      year,
      month,
      start: formatDate(fromEpochDay(calendar.getMonthStart(year, month))),
      length: index === current ? null : calendar.getMonthLength(year, month) as 29 | 30,
    };
  })));

  const server = createServer((request, response) => {
    const file = files.get(new URL(request.url ?? "/", "http://localhost").pathname);

    response.writeHead(file ? 200 : 404, { "Content-Type": "application/javascript" }).end(file);
  }).listen(0, "127.0.0.1");

  await once(server, "listening");

  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    stop: () => {
      server.close();
      server.closeAllConnections();
    },
  };
}
