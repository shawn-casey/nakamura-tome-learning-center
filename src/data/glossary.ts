// English ⇄ Japanese terms used across the Learning Center, the catalogs and the Options Guide.
import { L, type T } from '../i18n';

export type TermGroup = 'machine' | 'axes' | 'cutting' | 'options' | 'sales';

export interface Term {
  en: string;
  ja: string;
  group: TermGroup;
  note?: T;
}

export const TERM_GROUPS: { id: TermGroup; name: T }[] = [
  { id: 'machine', name: L('Machine', '機械') },
  { id: 'axes', name: L('Axes', '軸') },
  { id: 'cutting', name: L('Cutting', '加工') },
  { id: 'options', name: L('Options', 'オプション') },
  { id: 'sales', name: L('Sales', '営業') },
];

const T_ = (en: string, ja: string, group: TermGroup, note?: T): Term => ({ en, ja, group, note });

export const TERMS: Term[] = [
  T_('Multitasking machine', '複合加工機', 'machine', L('Turns and mills in one machine.', '旋削とミーリングを1台で行う機械。')),
  T_('Turning center', 'ターニングセンター（CNC旋盤）', 'machine'),
  T_('ATC-type multitasking machine', 'ATC型複合加工機', 'machine', L('Tool spindle with an automatic tool changer (JX, MX, RX, NTRX).', 'ATC付きの工具主軸を持つ機種（JX・MX・RX・NTRX）。')),
  T_('Single-turret machine', '1タレット機（シングルタレット）', 'machine'),
  T_('Two-turret machine', '2タレット機', 'machine'),
  T_('Three-turret machine', '3タレット機', 'machine'),
  T_('Turret', 'タレット', 'machine'),
  T_('Upper turret', '上タレット', 'machine'),
  T_('Lower turret', '下タレット', 'machine'),
  T_('Fixed turret (index only)', '割出し専用の固定タレット', 'machine', L('SC-100X² lower turret: indexes, no axis travel.', 'SC-100X²の下タレット。割出しのみで軸移動なし。')),
  T_('B-axis turret', 'B軸タレット', 'machine', L('NTJ-100, Super NTJ.', 'NTJ-100、Super NTJ。')),
  T_('B-axis tool spindle', 'B軸工具主軸', 'machine'),
  T_('Dodecagonal drum turret', '12角ドラムタレット', 'machine', L('A 12-sided drum that turns about an axis parallel to Z; holders bolt onto its faces.', 'Z軸と平行な軸で回る12角形のドラム。各面にホルダを取り付ける。')),
  T_('Index (indexing)', '割出し', 'machine', L('Turning the turret so the next tool comes into the cutting position.', 'タレットを回して、次の工具を加工位置へ移すこと。')),
  T_('Radial / axial holder', 'ラジアル／アキシャルホルダ', 'machine', L('Radial: the tool points at the part. Axial: the tool lies along Z, toward the end of the part.', 'ラジアル：工具がワークに向く。アキシャル：工具がZ方向（ワーク端面）を向く。')),
  T_('Driven (live) tool', '回転工具', 'machine'),
  T_('L-spindle', 'L側主軸', 'machine'),
  T_('R-spindle', 'R側主軸', 'machine'),
  T_('Opposed two spindles', '対向2スピンドル', 'machine'),
  T_('Sub spindle', '又兵衛（R側主軸）', 'machine', L("Nakamura's name for the R-side spindle on single-turret machines.", '1タレット機のR側主軸を指す中村留の呼び方。')),
  T_('Chuck / jaws', 'チャック／爪', 'machine'),
  T_('Bar capacity', 'バー能力（棒材径）', 'machine'),
  T_('Max turning diameter', '最大加工径', 'machine'),
  T_('Max turning length', '最大加工長さ', 'machine'),
  T_('Distance between spindles', '主軸端面間距離', 'machine'),
  T_('Box way (sliding guide)', '角スライド（すべり案内）', 'machine'),
  T_('Linear guide', 'リニアガイド', 'machine'),
  T_('Channel (path)', '系統（CH1＝第1系統）', 'axes', L('Each turret or tool spindle has its own program channel.', 'タレットや工具主軸ごとに、プログラムの系統が分かれる。')),
  T_('X axis', 'X軸', 'axes', L('Toward and away from the centerline.', '中心線に近づく・離れる方向。')),
  T_('Z axis', 'Z軸', 'axes', L('Along the centerline.', '中心線に沿った方向。')),
  T_('Y axis', 'Y軸', 'axes', L('Off-center: lets a tool cut flats and off-center holes.', '中心から外れた方向。二面幅や偏心穴を加工できる。')),
  T_('C axis', 'C軸', 'axes', L('Spindle indexing for milling.', 'ミーリングのための主軸の割出し。')),
  T_('B1 (swivel)', 'B1軸（旋回軸）', 'axes'),
  T_('B2 (R-spindle Z travel)', 'B2軸（R側主軸のZ方向移動）', 'axes'),
  T_('X3 (R-spindle X travel)', 'X3軸（R側主軸のX軸）', 'axes', L('SC-100X² brochure: X2 / Z2.', 'SC-100X²のカタログ表記はX2・Z2。')),
  T_('Cross-over travel', 'クロスオーバー', 'axes', L('A turret can travel past the middle to the other spindle.', 'タレットが中央を越えて、反対側の主軸まで移動できること。')),
  T_('L/R simultaneous machining', '左右同時加工', 'cutting'),
  T_('Upper/lower simultaneous machining', '上下同時加工', 'cutting'),
  T_('Balanced cut (pinch turning)', 'バランスカット', 'cutting'),
  T_('Superimposed control', '重畳制御', 'cutting', L("One axis's motion is added to another channel's axis.", 'ある軸の動きを、別系統の軸の動きに足し合わせる制御。')),
  T_('Superimposed machining (2 tools in cut)', '重畳加工', 'cutting'),
  T_('Synchronous control', '同期制御', 'cutting'),
  T_('Wait code (waiting M-code)', '待ち合わせ（待ち合わせMコード）', 'cutting'),
  T_('Time balance (L/R)', 'タイムバランス（左右）', 'cutting'),
  T_('Part transfer', 'ワーク受け渡し', 'cutting'),
  T_('Cycle time', 'サイクルタイム', 'cutting'),
  T_('Idle time', 'アイドルタイム', 'cutting'),
  T_('Process integration (one-hit machining)', '工程集約', 'cutting'),
  T_('Oscillation cutting', '揺動切削', 'cutting'),
  T_('Chip breaking', '切粉分断', 'cutting'),
  T_('Center support', 'センターサポート', 'cutting'),
  T_('Gear cutting', 'ギヤ加工', 'cutting'),
  T_('Polygon turning', 'ポリゴン加工', 'cutting'),
  T_('Thermal growth (compensation)', '熱変位（補正）', 'cutting'),
  T_('Parts catcher', 'パーツキャッチャ', 'options'),
  T_('Remnant unloading', '残材排出', 'options'),
  T_('Turret gripper', 'タレットハンド', 'options'),
  T_('Tool spindle gripper', '工具主軸ハンド', 'options'),
  T_('Tailstock', 'テールストック', 'options'),
  T_('Knock-type tailstock', 'ノック式テールストック', 'options'),
  T_('NC tailstock (servo driven)', 'NCテールストック', 'options'),
  T_('Retractable NC tailstock', '退避式NCテールストック', 'options'),
  T_('Steady rest', '振れ止め', 'options'),
  T_('Bar feeder', 'バーフィーダ', 'options'),
  T_('Mist collector', 'ミストコレクタ', 'options'),
  T_('Option (op.)', 'オプション（op.）', 'options'),
  T_('Standard', '標準', 'options'),
  T_('Time study', '加工検討（タイムスタディ）', 'sales', L('Applications estimate of process and cycle time for a customer part.', 'お客様のワークについて、工程とサイクルタイムを見積もること。')),
  T_('Test cut', 'テストカット', 'sales'),
  T_('Applications engineer', 'アプリケーションエンジニア', 'sales'),
  T_('Distributor', '販売店（代理店）', 'sales'),
  T_('Lead time', '納期', 'sales'),
  T_('Floor space', '設置面積', 'sales'),
  T_('Private show', 'プライベートショー', 'sales'),
];
