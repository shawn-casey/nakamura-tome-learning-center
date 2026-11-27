// Builds the USB folder: one self-contained HTML file plus a short read-me.
// Run with: npm run build:usb   (output: usb/Nakamura-Tome Learning Center/)
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = join('usb', 'Nakamura-Tome Learning Center');
rmSync('usb', { recursive: true, force: true });
mkdirSync(out, { recursive: true });
copyFileSync(join('dist-offline', 'index.html'), join(out, 'Nakamura-Tome Learning Center.html'));

const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
const readme = `Nakamura-Tome Learning Center
Version ${today}

TO OPEN IT
1. Copy this folder to your computer, or open it straight from the USB stick.
2. Double-click "Nakamura-Tome Learning Center.html".
   It opens in your web browser. Nothing to install, no internet, no login.

IF IT OPENS IN THE WRONG PROGRAM
Right-click the file, choose "Open with", then Microsoft Edge or Google Chrome.

GOOD TO KNOW
- Works in Edge, Chrome and Firefox, on Windows and Mac. Internet Explorer is not supported.
- Practice scores are saved in that browser, on that computer only.
- To update, replace the .html file with the new one. Saved scores stay.
`;
writeFileSync(join(out, 'Read me first.txt'), readme.replace(/\n/g, '\r\n'));
console.log(`USB folder ready: ${out}`);

// Same file as index.html, ready to drag onto vercel.com/drop (or any static host).
const web = join('web', 'nakamura-tome-learning-center');
rmSync('web', { recursive: true, force: true });
mkdirSync(web, { recursive: true });
copyFileSync(join('dist-offline', 'index.html'), join(web, 'index.html'));
console.log(`Web folder ready: ${web}`);
