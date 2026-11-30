// Judgment calls made while building the data. Each one says what was
// decided and why, so a reviewer can accept or overturn it quickly.
import { L, type T } from '../i18n';

export interface JudgmentCall {
  id: string;
  title: T;
  decision: T;
  why: T;
}

export const CALLS: JudgmentCall[] = [
  {
    id: 'sc-450l',
    title: L('"SC 400L" → SC-450L', '「SC 400L」→ SC-450L'),
    decision: L('Listed as SC-450L.', 'SC-450Lとして掲載。'),
    why: L('Both the 2024 General Catalog and the English and Japanese websites list SC-450L. No SC-400L appears in either.', '2024年版総合カタログ、英語サイト、日本語サイトのいずれもSC-450Lと記載しており、SC-400Lはどこにもない。'),
  },
  {
    id: 'rx-50',
    title: L('"NTRX50" → RX-50; right-spindle movement', '「NTRX50」→ RX-50、R側主軸の動き'),
    decision: L('Listed as RX-50. "NTRX-50" is accepted when you type answers. Drawn with B2 only on the right spindle.', 'RX-50として掲載。回答入力では「NTRX-50」も正解扱い。R側主軸はB2軸のみで描画。'),
    why: L('The Oct 2026 announcement and product pages call it RX-50. They describe a turret-less layout with opposed spindles but don\'t say whether the right spindle travels in X.', '2026年10月の発表と製品ページではRX-50。タレットなし・対向主軸の構成とあるが、R側主軸がX方向に動くかは書かれていない。'),
  },
  {
    id: 'tw-8',
    title: L('TW-8 left out', 'TW-8は除外'),
    decision: L('Only TW-30 is in the lineup.', '機種一覧にはTW-30のみ掲載。'),
    why: L('TW-8 appears in team notes and in the 2024 catalog\'s gantry-loader table, but neither the English nor the Japanese machine list shows it today.', 'TW-8はチームのメモと2024年版カタログのガントリーローダの表に出てくるが、現在の英語・日本語の機種一覧には載っていない。'),
  },
  {
    id: 'tw-30',
    title: L('TW-30 axes', 'TW-30の軸構成'),
    decision: L('CH1: X/Z. CH2: X only. Right spindle: Z travel (RZ). No Y anywhere.', 'CH1：X/Z、CH2：Xのみ、R側主軸：Z方向移動（RZ）。Y軸はどこにもない。'),
    why: L('Taken from team notes. The catalog only lists the RZ-axis stroke, so the per-turret axes still need checking against the TW-30 catalog.', 'チームのメモによる。カタログにはRZ軸のストロークしか載っていないため、タレットごとの軸はTW-30のカタログで要確認。'),
  },
  {
    id: 'wy-250',
    title: L('WY-250 / WY-250L lower turret', 'WY-250／WY-250Lの下タレット'),
    decision: L('Only WY-250L is listed, with Y on the lower turret.', 'WY-250Lのみ掲載し、下タレットにY軸ありとする。'),
    why: L('Both websites list only WY-250L. The catalog gives the WY-250L Y1 ±50 / Y2 −50,+20 mm, so the lower turret has Y even though the team notes show a cross.', '両サイトともWY-250Lのみ掲載。カタログのWY-250LはY1 ±50／Y2 −50,+20mmなので、チームのメモが十字（Yなし）でも下タレットにY軸がある。'),
  },
  {
    id: 'wy-nt',
    title: L('"WY, NT" label in team notes', 'チームのメモの「WY, NT」表記'),
    decision: L('Read as a group label. NT-Flex has its own entry, with NT-Flex+ as a second spec.', 'グループ名として解釈。NT-Flexは単独で掲載し、NT-Flex+を2つ目の仕様とする。'),
    why: L('NT-Flex+ has Y on both turrets, which matches the WY drawing, but the base NT-Flex has Y on the upper turret only.', 'NT-Flex+は両タレットにY軸があってWYの図と一致するが、標準のNT-FlexはY軸が上タレットのみ。'),
  },
  {
    id: 'wt-150v',
    title: L('WT-150V specs', 'WT-150Vの仕様'),
    decision: L('Shown as three specs: milling, milling + upper Y, turning only.', 'ミーリング、ミーリング＋上Y軸、旋削の3仕様として表示。'),
    why: L('The product page and the Jul 2026 release list these three specs without naming one as standard. The upper-Y spec is shown as an option.', '製品ページと2026年7月のリリースはこの3仕様を挙げているが、どれが標準かは示していない。上Y軸仕様はオプション扱いで表示。'),
  },
  {
    id: 'jx-250',
    title: L('JX-250S / JX-250W', 'JX-250S／JX-250W'),
    decision: L(
      'One model with two specs: S (right lower turret) and W (adds a left lower turret). Both lower turrets have Y.',
      '1機種2仕様として掲載：S（右の下タレット）とW（左の下タレットを追加）。下タレットはどちらもY軸付き。',
    ),
    why: L(
      'The names are the team\'s. The catalog shows the left lower turret as an option; Methods lists "L/R twin turret with Y axis (op. L turret)", and the team confirmed Y on both lower turrets.',
      'S／Wはチーム内の呼び方。カタログではL側下タレットはオプション。Methods社の資料には「L/R twin turret with Y axis (op. L turret)」とあり、チームでも両方の下タレットにY軸があることを確認済み。',
    ),
  },
  {
    id: 'sc100x2',
    title: L('SC-100X² layout', 'SC-100X²の構成'),
    decision: L('One Y-axis turret, a fixed lower turret (indexes only, no axis travel), and a sub spindle with X3 and Z as standard.', 'Y軸付きタレット1台、固定下タレット（割出しのみ・軸移動なし）、X3とZを持つ又兵衛（R側主軸）を標準とする。'),
    why: L('The catalog lists a lower "flexible special design turret / 9", the team marks it "Fix" (confirmed: it is a turret that indexes but does not move), and the English product page says X and Z are standard on the R-spindle. The Japanese machine list doesn\'t include SC-100X²; it is kept because the English site does.', 'カタログには下部の専用設計タレット（9本）があり、チームのメモでは「Fix」（割出しはするが移動しないタレットと確認済み）。英語の製品ページにはR側主軸のX・Zが標準とある。日本語の機種一覧にSC-100X²はないが、英語サイトにあるため掲載。'),
  },
  {
    id: 'single-y',
    title: L('Y-axis on single-turret machines', '1タレット機のY軸'),
    decision: L('Y standard on AS-200, AS-200L, SC-100, SC-100X², SC-300II, SC-300IIL. Option on SC-200II, SC-200IIL, SC-450L.', 'AS-200、AS-200L、SC-100、SC-100X²、SC-300II、SC-300IILはY軸が標準。SC-200II、SC-200IIL、SC-450Lはオプション。'),
    why: L('From the catalog: SC-450L is marked "(op.)", and footnote 10 says Y can be selected or left off with the SC-200II milling spec.', 'カタログによる：SC-450Lには「(op.)」の表記があり、注記10にはSC-200IIのミーリング仕様でY軸の有無を選べるとある。'),
  },
  {
    id: 'site-extra',
    title: L('Machines on the website but not in team notes', 'サイトにあってチームのメモにない機種'),
    decision: L('WT-100 and Super NTJ are included.', 'WT-100とSuper NTJを掲載。'),
    why: L('Both are on the current English and Japanese machine lists.', 'どちらも現在の英語・日本語の機種一覧に載っている。'),
  },
  {
    id: 'catalog-replaced',
    title: L('Catalog models that are gone from the website', 'カタログにあってサイトから消えた機種'),
    decision: L('WT-150II and NTY³-150 are left out; their V successors are listed.', 'WT-150IIとNTY³-150は除外し、後継のV機を掲載。'),
    why: L('Both appear in the 2024 catalog but not on the current machine lists, which show WT-150V and NTY³-150V instead.', 'どちらも2024年版カタログには載っているが、現在の機種一覧にはなく、代わりにWT-150VとNTY³-150Vが載っている。'),
  },
  {
    id: 'positions',
    title: L('Where turrets are drawn', 'タレットの描画位置'),
    decision: L('Upper vs lower is meaningful everywhere. Left vs right is drawn from the Options Guide and catalog: which spindle each turret mainly serves.', '上下の区別はすべての機種で意味がある。左右はオプション説明書とカタログに基づき、各タレットが主にどちらの主軸を加工するかで描く。'),
    why: L('A turret travels the whole Z stroke, but each one sits on one side of the machine. On the WY-100V the lower turret serves the left spindle; on the WT-100 it serves the right.', 'タレットはZストローク全体を移動するが、それぞれ機械の片側に配置されている。WY-100Vの下タレットはL側主軸、WT-100ではR側主軸を担当する。'),
  },
  {
    id: 'b2-names',
    title: L('Right-spindle Z travel is drawn as B2', 'R側主軸のZ方向移動はB2と表記'),
    decision: L('Drawn as B2 everywhere, except TW-30 (RZ) and the SC/AS sub spindle (B), where the catalog uses those names.', 'すべてB2で表記。ただしカタログが別名を使うTW-30（RZ）とSC/ASの又兵衛（R側主軸）（B）は除く。'),
    why: L('The General Catalog uses "B2-axis slide travel" for twin-spindle machines. Distributor sheets sometimes write "B".', '総合カタログでは2スピンドル機のR側主軸の移動量をB2軸として記載している。販売店の資料では「B」と書くこともある。'),
  },
  {
    id: 'x3-meaning',
    title: L('X3 means different things on different machines', 'X3の意味は機種によって違う'),
    decision: L('X3 on the right spindle (JX-50, SC-100X², NT-Flex+) is taught separately from X3 on a third turret (NTY³ CH3, JX-250W).', 'R側主軸のX3（JX-50、SC-100X²、NT-Flex+）と、3台目のタレットのX3（NTY³のCH3、JX-250W）は分けて教える。'),
    why: L('Axis numbers follow the control channels of that machine. Always read the axis list of the model you are working on.', '軸番号はその機械の制御系統に従う。必ず対象機種の軸一覧を確認すること。'),
  },
  {
    id: 'wy-sides',
    title: L('Which side the WY turrets are on', 'WYのタレットの左右'),
    decision: L('WY-100V and WY-150V: upper turret on the right, lower turret on the left, as standard. WY-250L and every WT: upper left, lower right. No separate "parts catcher layout".', 'WY-100VとWY-150Vは標準で上タレットが右、下タレットが左。WY-250LとすべてのWTは上が左、下が右。「パーツキャッチャ用の配置」という別構成はない。'),
    why: L('The Options Guide (Ver.4.0) shows this in three places: the parts catcher overview drawings, the drill-breakage table (lower turret works on the L spindle on WY-100V / WY-150) and the home-mark table (R-upper and L-lower on WY-100II / WY-150). The General Catalog\'s two WY / WT pictograms are these two layouts. WY-150V is assumed to keep the WY-150 layout. Tell us if a parts catcher option really swaps the turrets on a specific model.', 'オプション説明書（Ver.4.0）の3か所で確認できる：パーツキャッチャ一覧の配置図、ドリル破損検知の適応機種表（WY-100V／WY-150では下タレットがL側）、原点合いマークの適応機種表（WY-100II／WY-150ではR側アッパーとL側ロア）。総合カタログのWY／WTの2種類のピクトグラムはこの2つの配置。WY-150VはWY-150の配置を引き継ぐものとした。特定の機種でパーツキャッチャのオプションにより実際にタレットが入れ替わる場合は知らせてください。'),
  },
  {
    id: 'nty3-sides',
    title: L('NTY³ lower turret side', 'NTY³の下タレットの位置'),
    decision: L('NTY³-100V and NTY³-150V: lower turret under the left spindle. NTY³-250: under the right spindle.', 'NTY³-100VとNTY³-150Vは下タレットがL側、NTY³-250はR側。'),
    why: L('From the Options Guide drawings and home-mark table (L-lower on NTY3-100 / 150, R-lower on NTY3-250). The V models are assumed to keep the layout of the machines they replace.', 'オプション説明書の図と原点合いマークの表による（NTY3-100／150はL側ロア、NTY3-250はR側ロア）。V機は前機種の配置を引き継ぐものとした。'),
  },
  {
    id: 'mx-100-side',
    title: L('MX-100 lower turret side', 'MX-100の下タレットの位置'),
    decision: L('Drawn on the left (TL).', '左側（TL）に描画。'),
    why: L('The 2024 General Catalog badges the MX-100 "TL: L-lower turret". The older Options Guide overview sketch draws it on the right; the newer catalog wins.', '2024年版総合カタログではMX-100に「TL：L側下タレット」の表示がある。古いオプション説明書の一覧図では右側に描かれているが、新しいカタログを優先した。'),
  },
  {
    id: 'guide-successors',
    title: L('Options for machines newer than the Options Guide', 'オプション説明書より新しい機種のオプション'),
    decision: L('WT-100V, WT-150V, WY-150V, NTY³-100V and NTY³-150V show the parts catchers of the machine they replace, marked as such. AS-200, SC-100X², NT-Flex, JX-50, RX-50 and TW-30 show none.', 'WT-100V、WT-150V、WY-150V、NTY³-100V、NTY³-150Vは前機種のパーツキャッチャを、その旨を明記して表示。AS-200、SC-100X²、NT-Flex、JX-50、RX-50、TW-30は表示なし。'),
    why: L('The Options Guide is Ver.4.0 from Feb 2024 and doesn\'t list those models.', 'オプション説明書はVer.4.0（2024年2月）で、これらの機種は載っていない。'),
  },
];

export const CALL_BY_ID = Object.fromEntries(CALLS.map((c) => [c.id, c])) as Record<string, JudgmentCall>;

export const DATA_AS_OF = L('Nov 2026', '2026年11月');
