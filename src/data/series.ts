import { L, type T } from '../i18n';
import type { FamilyId, SeriesId } from './types';

export interface FamilyInfo {
  id: FamilyId;
  name: T;
  short: T;
  rule: T;
  series: SeriesId[];
}

export const FAMILIES: FamilyInfo[] = [
  {
    id: 'one',
    name: L('One turret', '1タレット機'),
    short: L('1 turret', '1タレット'),
    rule: L('One upper turret and one main spindle. A sub spindle or tailstock on the right is usually an option.', 'タレット1台と主軸1つ。又兵衛（R側主軸）やテールストックは、多くの機種でオプション。'),
    series: ['AS', 'SC'],
  },
  {
    id: 'two',
    name: L('Two turrets', '2タレット機'),
    short: L('2 turrets', '2タレット'),
    rule: L('Two turrets and opposed twin spindles. The series letters tell you where the Y-axes are.', '上下2台のタレットと対向2スピンドル。Y軸の位置はシリーズ名の文字でわかる。'),
    series: ['WT', 'WY', 'FLEX', 'NTJ', 'TW'],
  },
  {
    id: 'three',
    name: L('Three turrets', '3タレット機'),
    short: L('3 turrets', '3タレット'),
    rule: L('Two upper turrets and one lower turret, every one with a Y-axis.', '上タレット2台と下タレット1台で、すべてにY軸。'),
    series: ['NTY3'],
  },
  {
    id: 'atc',
    name: L('Tool spindle (ATC)', 'ATC型複合加工機'),
    short: L('Tool spindle', 'ATC型'),
    rule: L('A B-axis tool spindle (B1) with an automatic tool changer up top, and zero, one or two lower turrets.', '上部にATC（自動工具交換装置）付きのB軸工具主軸（B1）、下部に0〜2台のタレット。'),
    series: ['JX', 'MX', 'RX', 'NTRX'],
  },
];

export const FAMILY_BY_ID = Object.fromEntries(FAMILIES.map((f) => [f.id, f])) as Record<FamilyId, FamilyInfo>;

export interface SeriesInfo {
  id: SeriesId;
  name: string;
  family: FamilyId;
  rule: T;
}

export const SERIES: SeriesInfo[] = [
  { id: 'AS', name: 'AS', family: 'one', rule: L('Single turret with Y-axis. AS-200L can add a sub spindle.', 'Y軸標準の1タレット。AS-200Lは又兵衛（R側主軸）を選択可能。') },
  { id: 'SC', name: 'SC', family: 'one', rule: L('Single turret, sizes 100 to 450. Y is standard on some, optional on others.', 'シングルタレット、サイズは100〜450。Y軸は機種により標準またはオプション。') },
  { id: 'WT', name: 'WT', family: 'two', rule: L('Upper + lower turret. Y on the upper turret only (standard or option).', '上下タレット。Y軸は上タレットのみ（標準またはオプション）。') },
  { id: 'WY', name: 'WY', family: 'two', rule: L('Upper + lower turret, Y on both. WY-100V and WY-150V put the upper turret on the right.', 'Y軸標準の上下タレット。WY-100VとWY-150Vは上タレットが右側。') },
  { id: 'FLEX', name: 'NT-Flex', family: 'two', rule: L('Compact WT-style layout. NT-Flex+ adds X3 on the R-spindle and lower Y.', 'コンパクトなWT型の構成。NT-Flex+はR側主軸のX軸と下タレットのY軸を追加。') },
  { id: 'NTJ', name: 'NTJ', family: 'two', rule: L('The upper turret swivels on B1. The lower turret is a normal turret.', '上タレットがB1軸で旋回。下タレットは通常のタレット。') },
  { id: 'TW', name: 'TW', family: 'two', rule: L('Two turrets side by side on top, no Y-axis, heavy duty.', '上部に2タレットを左右に配置。Y軸なしの重切削機。') },
  { id: 'NTY3', name: 'NTY³', family: 'three', rule: L('Three turrets, three Y-axes. The lower turret is on the left on the 100V and 150V, on the right on the 250.', '3タレット・3つのY軸。下タレットは100V・150VがL側、250がR側。') },
  { id: 'JX', name: 'JX', family: 'atc', rule: L('Tool spindle + lower turret(s) with Y. Which side the turret is on depends on the model.', '工具主軸＋Y軸付き下タレット。下タレットの左右は機種による。') },
  { id: 'MX', name: 'MX', family: 'atc', rule: L('Tool spindle + one lower turret on the left, no Y on the turret.', '工具主軸＋L側の下タレット1台。タレットにY軸はない。') },
  { id: 'RX', name: 'RX', family: 'atc', rule: L('Compact tool spindle, no turret.', 'コンパクトな工具主軸機。タレットなし。') },
  { id: 'NTRX', name: 'NTRX', family: 'atc', rule: L('Heavy-duty tool spindle, no turret. R-spindle or tailstock.', '重切削向けの工具主軸機。タレットなし。R側主軸またはテールストック。') },
];

export const SERIES_BY_ID = Object.fromEntries(SERIES.map((s) => [s.id, s])) as Record<SeriesId, SeriesInfo>;

// ---------------------------------------------------------------------------
// Name decoder. Every entry says where it comes from so nobody mistakes a
// memory aid for an official definition.
// ---------------------------------------------------------------------------
export type TokenSource = 'fact' | 'aid';

export interface NameToken {
  token: string;
  where: T | string;
  meaning: T;
  source: TokenSource;
  detail?: T;
}

export const NAME_TOKENS: NameToken[] = [
  {
    token: 'W',
    where: 'WT, WY, JX-250W',
    meaning: L('Two turrets.', '2タレット。'),
    source: 'fact',
    detail: L('WT and WY are the two-turret series. JX-250W is the JX-250 with two lower turrets.', 'WTとWYは2タレットのシリーズ。JX-250Wは下タレットが2台（ツイン）のJX-250。'),
  },
  {
    token: 'S',
    where: 'JX-250S',
    meaning: L('Single lower turret.', '下タレット1台（シングル）。'),
    source: 'fact',
    detail: L('JX-250S has one lower turret; JX-250W adds the optional second one.', 'JX-250Sは下タレット1台。JX-250WはオプションでL側に2台目を追加。'),
  },
  {
    token: 'WT',
    where: 'WT-100, WT-150V, WT-250II, WT-300',
    meaning: L('Two turrets, Y on the Top turret only.', '2タレット、Y軸は上（Top）タレットのみ。'),
    source: 'aid',
    detail: L('Fact from the catalog: the WT page is headed "2 Turrets, 1 Y-axis". "T for Top" is only a memory aid.', 'カタログのWTのページ見出しは「2 Turrets, 1 Y-axis」。「T＝Top」は覚え方にすぎない。'),
  },
  {
    token: 'WY',
    where: 'WY-100V, WY-150V, WY-250L',
    meaning: L('Two turrets, Y on both.', '2タレット、両方にY軸。'),
    source: 'fact',
    detail: L('The catalog WY page is headed "2 Turrets, 2 Y-axes". On the WY-100V and WY-150V the upper turret sits on the right and the lower one on the left.', 'カタログのWYのページ見出しは「2 Turrets, 2 Y-axes」。WY-100VとWY-150Vは上タレットが右、下タレットが左。'),
  },
  {
    token: 'Y³',
    where: 'NTY³-100V, NTY³-150V, NTY³-250',
    meaning: L('Three turrets, three Y-axes.', '3タレット・3つのY軸。'),
    source: 'fact',
    detail: L('The catalog NTY³ page is headed "3 Turrets, 3 Y-axes".', 'カタログのNTY³のページ見出しは「3 Turrets, 3 Y-axes」。'),
  },
  {
    token: 'J',
    where: 'NTJ-100, Super NTJ',
    meaning: L('Swiveling B-axis turret (B1 on the upper turret).', 'B軸タレット（上タレットにB1軸）。'),
    source: 'aid',
    detail: L('The catalog calls the NTJ a "B-axis turret Multitasking Machine". What the letter J stands for isn\'t published; think "J for joint": the turret bends.', 'カタログではNTJを「B-axis turret Multitasking Machine」と表記。Jの意味は公表されていないため、「J＝joint（関節）＝タレットが曲がる」と覚える。'),
  },
  {
    token: '…X',
    where: 'JX, MX, RX, NTRX',
    meaning: L('Series letters ending in X → B-axis tool spindle with ATC.', 'シリーズ名がXで終わる → ATC付きのB軸工具主軸。'),
    source: 'aid',
    detail: L('True for the whole current lineup. Exception: SC-100X² is a one-turret machine. Its X² comes after the number.', '現行機種すべてに当てはまる。例外はSC-100X²で、これは1タレット機。X²は数字の後ろに付く。'),
  },
  {
    token: 'TW',
    where: 'TW-30',
    meaning: L('Two turrets side by side up top, no Y.', '上部に2タレットを左右に配置、Y軸なし。'),
    source: 'aid',
    detail: L('Two turrets, no Y-axis. Remember it as "Twin, Without Y".', '2タレットでY軸なし。「Twin, Without Y」で覚える。'),
  },
  {
    token: 'V',
    where: 'WT-100V, WT-150V, WY-100V, WY-150V, NTY³-100V, NTY³-150V',
    meaning: L('The speed generation ("Faster than the fastest"), with ChronoCut.', '速さに特化したVシリーズ（「最速の、その先へ。」）。クロノカットを搭載。'),
    source: 'fact',
    detail: L('V machines have ChronoCut. The website lists ChronoCut (full version) as standard on WT-100V and WT-150V.', 'V機はクロノカットを搭載。サイトではWT-100VとWT-150Vにクロノカット（フル版）が標準と記載。'),
  },
  {
    token: 'L',
    where: 'AS-200L, SC-200IIL, SC-300IIL, SC-450L, WY-250L, NTRX-300L',
    meaning: L('Long bed: more distance between spindles or centers.', 'ロングベッド：主軸間またはセンター間の距離が長い。'),
    source: 'fact',
    detail: L('Example from the catalog: SC-200II 510 mm vs SC-200IIL 715 mm between centers; NTRX-300 1,350 mm vs NTRX-300L 1,850 mm between spindles.', 'カタログの例：センター間距離はSC-200IIの510mmに対しSC-200IILは715mm。主軸端面間距離はNTRX-300の1,350mmに対しNTRX-300Lは1,850mm。'),
  },
  {
    token: 'II',
    where: 'SC-200II, SC-300II, WT-250II',
    meaning: L('Mk 2: the second generation of that model.', 'Mk 2：その機種の第2世代。'),
    source: 'fact',
    detail: L('Written "-2" in the website addresses (sc-200-2). "SC-200-2" is accepted when you type answers.', 'サイトのURLでは「-2」と書く（sc-200-2）。回答入力では「SC-200-2」も正解扱い。'),
  },
  {
    token: 'X²',
    where: 'SC-100X²',
    meaning: L('The sub spindle gets its own X (X3) and Z.', 'R側主軸に専用のX軸（X3）とZ軸。'),
    source: 'aid',
    detail: L('The website says X and Z are standard on the R-spindle, and that the SC-100X² is 41% faster than the SC-100. It doesn\'t define the X².', 'サイトにはR側主軸のX・Zが標準で、SC-100より41%速いとあるが、X²の意味は説明されていない。'),
  },
  {
    token: '+',
    where: 'NT-Flex+',
    meaning: L('Adds X travel on the R-spindle, Y on the lower turret and an optional NC tailstock.', 'R側主軸のX軸、下タレットのY軸、オプションの退避式NCテールストックを追加。'),
    source: 'fact',
    detail: L('From the Aug 2025 NT-Flex+ announcement.', '2025年8月のNT-Flex+発表による。'),
  },
  {
    token: '100–450',
    where: L('every series', '全シリーズ'),
    meaning: L('A rough size class inside a series. Bigger number, bigger machine.', 'シリーズ内のおおよそのサイズ。数字が大きいほど大きい機械。'),
    source: 'aid',
    detail: L('Not a dimension. Compare within one series only.', '寸法ではない。同じシリーズ内でだけ比べる。'),
  },
  {
    token: 'NT',
    where: 'NTJ, NTY³, NTRX, NT-Flex',
    meaning: L('Nakamura-Tome.', '中村留（Nakamura-Tome）。'),
    source: 'aid',
    detail: L('Used the same way as in NT SmartX and NT Thermo Navigator.', 'NT SmartXやNT Thermo NavigatorのNTと同じ使い方。'),
  },
];

export const SOURCE_LABEL: Record<TokenSource, T> = {
  fact: L('', ''),
  aid: L('Memory aid', '覚え方'),
};
