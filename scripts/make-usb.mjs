// Builds the USB folder: one self-contained HTML file plus a short read-me.
// Run with: npm run build:usb   (output: usb/Nakamura-Tome Learning Center/)
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = join('usb', 'Nakamura-Tome Learning Center');
rmSync('usb', { recursive: true, force: true });
mkdirSync(out, { recursive: true });
copyFileSync(join('dist-offline', 'index.html'), join(out, 'Nakamura-Tome Learning Center.html'));

const now = new Date();
const today = now.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
const todayJa = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;
// Japanese first: most people opening the stick read Japanese. Saved as UTF-8 with a BOM and
// Windows line endings, so even older Notepad shows the Japanese correctly.
const readme = `中村留 ラーニングセンター
バージョン ${todayJa}

開き方
1. このフォルダをパソコンにコピーするか、USBメモリから直接開きます。
2. 「Nakamura-Tome Learning Center.html」をダブルクリックします。
   Webブラウザで開きます。インストール、インターネット接続、ログインは不要です。

別のアプリで開いてしまう場合
ファイルを右クリックし、「プログラムから開く」から Microsoft Edge または Google Chrome を選んでください。

補足
- Edge、Chrome、Firefox（Windows・Mac）で動作します。Internet Explorer には対応していません。
- 最初は日本語で表示されます。画面右上の「English」で英語に切り替えられます。
- 練習問題のスコアは、そのパソコンのそのブラウザにだけ保存されます。
- 更新するときは、.html ファイルを新しいものに置き換えてください。保存したスコアは残ります。

------------------------------------------------------------

Nakamura-Tome Learning Center
Version ${today}

TO OPEN IT
1. Copy this folder to your computer, or open it straight from the USB stick.
2. Double-click "Nakamura-Tome Learning Center.html".
   It opens in your web browser. Nothing to install, no internet, no login.

IF IT OPENS IN THE WRONG PROGRAM
Right-click the file, choose "Open with", then Microsoft Edge or Google Chrome.

GOOD TO KNOW
- Works in Edge, Chrome and Firefox, on Windows and Mac. Internet Explorer is not supported.
- It opens in Japanese. Click "English" at the top right to switch; the choice is remembered.
- Practice scores are saved in that browser, on that computer only.
- To update, replace the .html file with the new one. Saved scores stay.
`;
writeFileSync(join(out, 'はじめにお読みください (Read me first).txt'), '\uFEFF' + readme.replace(/\n/g, '\r\n'));
console.log(`USB folder ready: ${out}`);

// Same file as index.html, ready to drag onto vercel.com/drop (or any static host).
const web = join('web', 'nakamura-tome-learning-center');
rmSync('web', { recursive: true, force: true });
mkdirSync(web, { recursive: true });
copyFileSync(join('dist-offline', 'index.html'), join(web, 'index.html'));
console.log(`Web folder ready: ${web}`);
