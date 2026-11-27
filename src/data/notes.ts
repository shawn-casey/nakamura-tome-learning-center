// Judgment calls made while building the data. Each one says what was
// decided and why, so a reviewer can accept or overturn it quickly.

export interface JudgmentCall {
  id: string;
  title: string;
  decision: string;
  why: string;
}

export const CALLS: JudgmentCall[] = [
  {
    id: 'sc-450l',
    title: '"SC 400L" → SC-450L',
    decision: 'Listed as SC-450L.',
    why: 'Both the 2024 General Catalog and the English and Japanese websites list SC-450L. No SC-400L appears in either.',
  },
  {
    id: 'rx-50',
    title: '"NTRX50" → RX-50; right-spindle movement',
    decision: 'Listed as RX-50. "NTRX-50" is accepted when you type answers. Drawn with B2 only on the right spindle.',
    why: 'The Oct 2026 announcement and product pages call it RX-50. They describe a turret-less layout with opposed spindles but don\'t say whether the right spindle travels in X.',
  },
  {
    id: 'tw-8',
    title: 'TW-8 left out',
    decision: 'Only TW-30 is in the lineup.',
    why: 'TW-8 appears in team notes and in the 2024 catalog\'s gantry-loader table, but neither the English nor the Japanese machine list shows it today.',
  },
  {
    id: 'tw-30',
    title: 'TW-30 axes',
    decision: 'CH1: X/Z. CH2: X only. Right spindle: Z travel (RZ). No Y anywhere.',
    why: 'Taken from team notes. The catalog only lists the RZ-axis stroke, so the per-turret axes still need checking against the TW-30 catalog.',
  },
  {
    id: 'wy-250',
    title: 'WY-250 / WY-250L lower turret',
    decision: 'Only WY-250L is listed, with Y on the lower turret.',
    why: 'Both websites list only WY-250L. The catalog gives the WY-250L Y1 ±50 / Y2 −50,+20 mm, so the lower turret has Y even though the team notes show a cross.',
  },
  {
    id: 'wy-nt',
    title: '"WY, NT" label in team notes',
    decision: 'Read as a group label. NT-Flex has its own entry, with NT-Flex+ as a second spec.',
    why: 'NT-Flex+ has Y on both turrets, which matches the WY drawing, but the base NT-Flex has Y on the upper turret only.',
  },
  {
    id: 'wt-150v',
    title: 'WT-150V specs',
    decision: 'Shown as three specs: milling, milling + upper Y, turning only.',
    why: 'The product page and the Jul 2026 release list these three specs without naming one as standard. The upper-Y spec is shown as an option.',
  },
  {
    id: 'jx-250',
    title: 'JX-250S / JX-250W',
    decision: 'One model with two specs: S (right lower turret) and W (adds a left lower turret with Y as an option).',
    why: 'The names are the team\'s. The catalog shows the L-lower turret and its Y3 axis as options.',
  },
  {
    id: 'sc100x2',
    title: 'SC-100X² layout',
    decision: 'One Y-axis turret, a fixed lower turret (indexes only, no axis travel), and a sub spindle with X3 and Z as standard.',
    why: 'The catalog lists a lower "flexible special design turret / 9", the team marks it "Fix" (confirmed: it is a turret that indexes but does not move), and the English product page says X and Z are standard on the R-spindle. The Japanese machine list doesn\'t include SC-100X²; it is kept because the English site does.',
  },
  {
    id: 'single-y',
    title: 'Y-axis on single-turret machines',
    decision: 'Y standard on AS-200, AS-200L, SC-100, SC-100X², SC-300II, SC-300IIL. Option on SC-200II, SC-200IIL, SC-450L.',
    why: 'From the catalog: SC-450L is marked "(op.)", and footnote 10 says Y can be selected or left off with the SC-200II milling spec.',
  },
  {
    id: 'site-extra',
    title: 'Machines on the website but not in team notes',
    decision: 'WT-100 and Super NTJ are included.',
    why: 'Both are on the current English and Japanese machine lists.',
  },
  {
    id: 'catalog-replaced',
    title: 'Catalog models that are gone from the website',
    decision: 'WT-150II and NTY³-150 are left out; their V successors are listed.',
    why: 'Both appear in the 2024 catalog but not on the current machine lists, which show WT-150V and NTY³-150V instead.',
  },
  {
    id: 'positions',
    title: 'Where turrets are drawn',
    decision: 'Upper vs lower is meaningful everywhere. Left vs right is drawn from the Options Guide and catalog: which spindle each turret mainly serves.',
    why: 'A turret travels the whole Z stroke, but each one sits on one side of the machine. On the WY-100V the lower turret serves the left spindle; on the WT-100 it serves the right.',
  },
  {
    id: 'b2-names',
    title: 'Right-spindle Z travel is drawn as B2',
    decision: 'Drawn as B2 everywhere, except TW-30 (RZ) and the SC/AS sub spindle (B), where the catalog uses those names.',
    why: 'The General Catalog uses "B2-axis slide travel" for twin-spindle machines. Distributor sheets sometimes write "B".',
  },
  {
    id: 'x3-meaning',
    title: 'X3 means different things on different machines',
    decision: 'X3 on the right spindle (JX-50, SC-100X², NT-Flex+) is taught separately from X3 on a third turret (NTY³ CH3, JX-250W).',
    why: 'Axis numbers follow the control channels of that machine. Always read the axis list of the model you are working on.',
  },
  {
    id: 'wy-sides',
    title: 'Which side the WY turrets are on',
    decision: 'WY-100V and WY-150V: upper turret on the right, lower turret on the left, as standard. WY-250L and every WT: upper left, lower right. No separate "parts catcher layout".',
    why: 'The Options Guide (Ver.4.0) shows this in three places: the parts catcher overview drawings, the drill-breakage table (lower turret works on the L spindle on WY-100V / WY-150) and the home-mark table (R-upper and L-lower on WY-100II / WY-150). The General Catalog\'s two WY / WT pictograms are these two layouts. WY-150V is assumed to keep the WY-150 layout. Tell us if a parts catcher option really swaps the turrets on a specific model.',
  },
  {
    id: 'nty3-sides',
    title: 'NTY³ lower turret side',
    decision: 'NTY³-100V and NTY³-150V: lower turret under the left spindle. NTY³-250: under the right spindle.',
    why: 'From the Options Guide drawings and home-mark table (L-lower on NTY3-100 / 150, R-lower on NTY3-250). The V models are assumed to keep the layout of the machines they replace.',
  },
  {
    id: 'mx-100-side',
    title: 'MX-100 lower turret side',
    decision: 'Drawn on the left (TL).',
    why: 'The 2024 General Catalog badges the MX-100 "TL: L-lower turret". The older Options Guide overview sketch draws it on the right; the newer catalog wins.',
  },
  {
    id: 'guide-successors',
    title: 'Options for machines newer than the Options Guide',
    decision: 'WT-100V, WT-150V, WY-150V, NTY³-100V and NTY³-150V show the parts catchers of the machine they replace, marked as such. AS-200, SC-100X², NT-Flex, JX-50, RX-50 and TW-30 show none.',
    why: 'The Options Guide is Ver.4.0 from Feb 2024 and doesn\'t list those models.',
  },
];

export const CALL_BY_ID = Object.fromEntries(CALLS.map((c) => [c.id, c])) as Record<string, JudgmentCall>;

export const DATA_AS_OF = 'Nov 2026';
