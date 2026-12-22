// 每個交易日抓證交所與櫃買中心的開放資料（政府資料開放授權），寫成 app 讀的 JSON。
// data/quotes.json：全部股票最新收盤；data/h/<代號>.json：從開始收集那天起的日 K。
import {mkdir, readFile, writeFile} from 'node:fs/promises';
const get = async url => {
  for (let i = 0; ; i++) {
    try { const r = await fetch(url, {headers: {accept: 'application/json'}}); if (!r.ok) throw new Error(`${r.status}`); return await r.json(); }
    catch (e) { if (i === 3) throw new Error(`${url}: ${e.message}`); await new Promise(f => setTimeout(f, 5000 * (i + 1))); }
  }
};
const num = v => { const n = Number(String(v ?? '').replace(/[,+\s]/g, '')); return String(v ?? '').trim() && Number.isFinite(n) ? n : null; };
const date = v => `${+v.slice(0, -4) + 1911}-${v.slice(-4, -2)}-${v.slice(-2)}`; // 民國 1151222
const keep = c => /^(\d{4}|00\d{2,4}[A-Z]?|\d{4}[A-Z])$/.test(c); // 股票、ETF、特別股；不含權證
const sources = [
  ['https://openapi.twse.com.tw/v1/exchangeReport/STOCK_DAY_ALL', r => [r.Code, r.Name, r.OpeningPrice, r.HighestPrice, r.LowestPrice, r.ClosingPrice, r.Change, r.TradeVolume, r.Date]],
  ['https://www.tpex.org.tw/openapi/v1/tpex_mainboard_quotes', r => [r.SecuritiesCompanyCode, r.CompanyName, r.Open, r.High, r.Low, r.Close, r.Change, r.TradingShares, r.Date]],
];
const read = async (f, d) => { try { return JSON.parse(await readFile(f, 'utf8')); } catch { return d; } };
await mkdir('data/h', {recursive: true});
const out = await read('data/quotes.json', {date: '', stocks: {}});
let count = 0;
for (const [url, map] of sources) {
  const rows = await get(url);
  if (!Array.isArray(rows) || rows.length < 100) throw new Error(`資料筆數異常：${url}`);
  for (const row of rows) {
    const [code, name, o, h, l, c, chg, vol, roc] = map(row);
    if (!keep(code)) continue;
    const close = num(c), d = date(roc), old = out.stocks[code];
    if (close === null) continue; // 當天沒成交，沿用舊價
    const diff = num(chg), prev = diff === null ? (old && old[3] < d ? old[1] : close) : +(close - diff).toFixed(2);
    out.stocks[code] = [name.trim(), close, prev, d];
    if (d > out.date) out.date = d;
    count++;
    const f = `data/h/${code}.json`, list = await read(f, []);
    const bar = [d, num(o) ?? close, num(h) ?? close, num(l) ?? close, close, Math.round((num(vol) ?? 0) / 1000)];
    const i = list.findIndex(b => b[0] === d);
    if (i < 0) list.push(bar); else list[i] = bar;
    list.sort((a, b) => a[0] < b[0] ? -1 : 1);
    await writeFile(f, JSON.stringify(list));
  }
}
await writeFile('data/quotes.json', JSON.stringify(out));
console.log(`更新 ${count} 檔，資料日 ${out.date}`);
