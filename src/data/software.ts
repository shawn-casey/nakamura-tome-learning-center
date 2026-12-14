// Nakamura-Tome software and solutions, from public catalogs, press releases and
// distributor pages (Nov 2026). Each card: what it does, the problem it prevents,
// and a one-line summary (pitch, not shown at the moment).
import { L, type T } from '../i18n';

export type SoftKind = 'std' | 'op' | 'product';
export type SoftGroup = 'smartx' | 'speed' | 'program' | 'solutions';

export interface SoftItem {
  id: string;
  group: SoftGroup;
  name: T | string;
  kind: SoftKind;
  what: T;
  prevents: T;
  pitch: T;
  where?: T;
  /** A hands-on course for this software, when there is one. */
  training?: { label: T; url: string };
  src: { label: string; url: string };
}

export const SOFT_GROUPS: { id: SoftGroup; name: T; lead: T }[] = [
  {
    id: 'smartx',
    name: L('NT Smart X: the control', 'NT Smart X：操作盤'),
    lead: L(
      "Nakamura's own screens and safety functions on top of the FANUC control. Standard on current models.",
      'FANUCのNC装置に、中村留独自の画面と安全機能を組み合わせた操作盤です。現行機種に標準搭載されています。',
    ),
  },
  {
    id: 'speed',
    name: L('Speed and chips', 'スピードと切粉処理'),
    lead: L('Software that cuts idle time and breaks chips, without new tools.', '工具を変えずに、アイドルタイムを削り、切粉を分断するソフトウェアです。'),
  },
  {
    id: 'program',
    name: L('Programming', 'プログラム作成'),
    lead: L('Ways to get from a drawing or a 3D model to a running program faster.', '図面や3Dモデルから、加工プログラムを短時間で作るための機能です。'),
  },
  {
    id: 'solutions',
    name: L('Solutions and automation', 'ソリューションと自動化'),
    lead: L(
      'Products sold alongside the machines. Availability can differ by country; check with Nakamura before quoting.',
      '機械と組み合わせて提案する製品です。国・地域によって取り扱いが異なる場合があるため、見積り前に中村留へ確認してください。',
    ),
  },
];

const JX250 = { label: 'JX-250 catalog (NT SmartX features)', url: 'https://www.headland.com.au/static/5281a7cd59c17dd4bedd830da88355da/JX-250_English.pdf' };
const WT250 = { label: 'WT-250II catalog', url: 'https://methodsmachine.com/wp-content/uploads/Nakamura-Tome-WT-250II-cnc-turning-center-20221012-compressed.pdf' };

export const SOFTWARE: SoftItem[] = [
  {
    id: 'nt-smartx',
    group: 'smartx',
    name: 'NT Smart X',
    kind: 'std',
    what: L(
      "Nakamura's operator panel on the FANUC control: its own menu screens, multi-touch, voice guidance, setup and status displays, and trouble guidance.",
      'FANUCのNC装置に載る中村留の操作盤です。独自のメニュー画面、マルチタッチ、音声ガイダンス、段取り・状態表示、トラブルガイダンスを備えます。',
    ),
    prevents: L('Operators hunting through standard CNC screens on a machine with several turrets.', '複数タレットの機械で、オペレーターが標準のNC画面を探し回ること。'),
    pitch: L('Setup, status and trouble guidance on one Nakamura screen, on top of a standard FANUC control.', '標準のFANUC制御の上に、段取り・状態確認・トラブル対応を中村留の画面にまとめています。'),
    src: JX250,
  },
  {
    id: 'work-navigator',
    group: 'smartx',
    name: 'NT Work Navigator',
    kind: 'std',
    what: L(
      'A tool touches the part; the change in motor torque gives its position, which goes straight into the CNC. Used to find where a feature sits before machining.',
      '工具をワークに当て、モーターのトルク変化から位置を検出し、そのままNCに取り込みます。加工前に形状の位置を見つけるための機能です。',
    ),
    prevents: L('Special positioning jigs and fixtures for parts that must be clamped in a set phase.', '位相を決めてチャッキングするための、専用の位置決め治具。'),
    pitch: L('The machine finds the part by touch, so you skip the positioning jig.', '機械がワークの位置を自分で見つけるので、位置決め治具が要りません。'),
    src: { label: 'Super NTY3 release (Today’s Medical Developments)', url: 'https://www.todaysmedicaldevelopments.com/article/three-turret-turning-center-cuts-cycle-time' },
  },
  {
    id: 'airbag',
    group: 'smartx',
    name: 'Airbag',
    kind: 'std',
    what: L('Overload detection: when a slide hits something, the feed is stopped within milliseconds.', '過負荷検知機能です。スライドが衝突すると、数ミリ秒で送りを止めます。'),
    prevents: L('A small crash turning into a large repair.', '小さな衝突が大きな修理につながること。'),
    pitch: L('A standard crash detector that greatly reduces the force of a collision.', '衝突時の衝撃を大きく抑える検知機能が、標準で付いています。'),
    src: { label: 'JX-250 release (New Equipment Digest)', url: 'https://www.newequipment.com/product-news/product/21130561/methods-machine-tools-inc-multitasking-machining-center' },
  },
  {
    id: 'collision-guard',
    group: 'smartx',
    name: 'NT Collision Guard',
    kind: 'std',
    what: L('Collision protection inside NT Smart X, listed with the machine simulation in the catalog.', 'NT Smart Xに含まれる干渉防止機能です。カタログではマシンシミュレーションと並んで記載されています。'),
    prevents: L('Turrets, tools and chucks running into each other on a crowded multi-turret machine.', '機内の込み合う複数タレット機で、タレット・工具・チャック同士がぶつかること。'),
    pitch: L('Three turrets in one machine, with collision protection built into the control.', '3つのタレットが動く機械でも、干渉防止機能が制御に組み込まれています。'),
    src: JX250,
  },
  {
    id: 'nt-nurse',
    group: 'smartx',
    name: 'NT Nurse',
    kind: 'std',
    what: L('Programming and monitoring support on the control.', 'NC上でのプログラム作成と稼働監視を支援する機能です。'),
    prevents: L('Mistakes when writing and checking programs for several turrets at once.', '複数タレットのプログラムを作成・確認するときのミス。'),
    pitch: L('Helps operators write, check and watch multi-turret programs at the machine.', '複数タレットのプログラムを、機械の前で作成・確認・監視できるよう支援します。'),
    src: { label: 'Super NTY3 release (Today’s Medical Developments)', url: 'https://www.todaysmedicaldevelopments.com/article/three-turret-turning-center-cuts-cycle-time' },
  },
  {
    id: 'machine-sim',
    group: 'smartx',
    name: 'NT Machine Simulation',
    kind: 'std',
    what: L('Runs the program as a simulation on the control before any metal is cut.', '切削を始める前に、NC上でプログラムをシミュレーションします。'),
    prevents: L('Finding a programming error on the first real part.', '最初の実加工でプログラムの誤りに気付くこと。'),
    pitch: L('Check the program on the screen first, then cut.', 'まず画面でプログラムを確認してから、加工に入れます。'),
    src: JX250,
  },
  {
    id: 'thermo',
    group: 'smartx',
    name: 'NT Thermo Navigator AI',
    kind: 'std',
    what: L(
      'Thermal growth compensation using AI. On the V series it was renewed to use temperatures from the whole machine.',
      'AIを使った熱変位補正です。Vシリーズでは、機械全体の温度情報を使う方式に一新されました。',
    ),
    prevents: L('Sizes drifting as the machine warms up or the shop temperature changes.', '機械の暖機や工場の温度変化で、寸法がずれること。'),
    pitch: L('Holds size through warm-up and long runs, because the machine corrects for its own heat.', '機械が自らの熱を補正するので、暖機中も長時間運転でも寸法が安定します。'),
    src: { label: 'Nakamura V series page (DirectIndustry)', url: 'https://www.directindustry.com/prod/nakamura-tome-precision-industry/product-34406-2630900.html' },
  },
  {
    id: 'smart-sign',
    group: 'smartx',
    name: 'NT Smart Sign',
    kind: 'std',
    what: L("Nakamura-Tome's IoT software for sharing machine status.", '機械の稼働状態を共有する、中村留のIoTソフトウェアです。'),
    prevents: L('Walking the floor to see which machines are running.', '稼働状況を確認するために、現場を見て回ること。'),
    pitch: L('Machine status you can see without standing at the machine.', '機械の前に立たなくても、稼働状態を確認できます。'),
    src: WT250,
  },
  {
    id: 'chuck-interlock',
    group: 'smartx',
    name: 'Digital chuck interlock',
    kind: 'std',
    what: L('The chuck open and closed detection points are set on the screen instead of with sensors adjusted by hand.', 'チャックの開端・閉端の検出位置を、手で調整するセンサーではなく画面上で設定できます。'),
    prevents: L('Re-adjusting chuck sensors every time the jaws or the part change.', '爪やワークが変わるたびに、チャックのセンサーを調整し直すこと。'),
    pitch: L('Change jaws and set the chuck check on the screen.', '爪を替えても、チャック確認の設定は画面で済みます。'),
    src: JX250,
  },
  {
    id: 'chronocut',
    group: 'speed',
    name: 'ChronoCut',
    kind: 'std',
    what: L(
      'Nakamura software that shortens idle time between cuts without changing the cutting conditions or the accuracy. Standard on the V series.',
      '切削条件も精度も変えずに、加工の合間のアイドルタイムを短縮する中村留独自のソフトウェアです。Vシリーズに標準搭載。',
    ),
    prevents: L('Seconds lost every cycle to tool changes, approaches and waiting.', '工具交換・アプローチ・待ちで、毎サイクル失われる数秒。'),
    pitch: L('Part of how the V series cuts cycle time by up to 30%: same tools, same conditions, less idle time. Results depend on the part.', 'Vシリーズの最大30%のサイクルタイム短縮を支える機能の一つです。工具も条件もそのまま、アイドルタイムだけを削ります（効果はワークにより異なります）。'),
    where: L('WY-100V, WY-150V, NTY³-100V and other V-series machines; also available on NT-Flex.', 'WY-100V、WY-150V、NTY³-100VなどのVシリーズ。NT-Flexでも使用可能。'),
    src: { label: 'Nakamura V series page (DirectIndustry)', url: 'https://www.directindustry.com/prod/nakamura-tome-precision-industry/product-34406-2630900.html' },
  },
  {
    id: 'triangle-cut',
    group: 'speed',
    name: 'Triangle Cut',
    kind: 'op',
    what: L(
      'Breaks chips by running the turning path as small triangles: at the tip of each triangle the tool briefly leaves the material, and the chip breaks. Programmed between G338 (on) and G339 (off).',
      '旋削の経路を小さな三角形で動かし、刃先が一瞬ワークから離れる（エアカット）ことで切粉を分断します。G338（開始）とG339（終了）で挟んで使います。',
    ),
    prevents: L('Long stringy chips wrapping around the part and tools on machines where oscillation cutting is hard to use.', '揺動切削が使いにくい機械で、長い切粉がワークや工具に絡むこと。'),
    pitch: L('Chip breaking on every Nakamura model, including box-way machines, with two lines of code.', '角スライド機を含む全機種で、2行のコードで切粉を分断できます。'),
    where: L('Option, May 2024. Peer-reviewed: JAMDSM 2025 (Nakamura, Ohara, Nakanishi, Sugita).', 'オプション、2024年5月発表。学術論文：JAMDSM 2025（中村・大原・中西・杉田）。'),
    src: { label: 'MONOist, May 2024', url: 'https://monoist.itmedia.co.jp/mn/articles/2405/15/news070.html' },
  },
  {
    id: 'oscillation',
    group: 'speed',
    name: L('Oscillation cutting', '揺動切削'),
    kind: 'std',
    what: L('The servo vibrates the tool along its path so the chip is cut into short pieces.', 'サーボ制御で工具を経路に沿って振動させ、切粉を短く分断します。'),
    prevents: L('Long chips on linear-guide machines, where the fast motion is safe to use.', 'リニアガイド機での長い切粉（高速動作が使える機械向け）。'),
    pitch: L('Short chips without a special insert, switched on in the program.', '特別なチップを使わず、プログラムで切粉を短くできます。'),
    where: L('Standard on the WY-100V (Methods spec page).', 'WY-100Vに標準（Methods社の仕様ページ）。'),
    src: { label: 'Methods WY-100V page', url: 'https://www.methodsmachine.com/?p=19837' },
  },
  {
    id: '3d-smart-pro-ai',
    group: 'program',
    name: '3D Smart Pro AI',
    kind: 'std',
    what: L(
      'Reads a 3D CAD model, works out the shape, tools, paths, conditions and process order, and writes the NC program in under a minute. Some steps use AI.',
      '3D CADモデルを読み込み、形状・工具・パス・条件・工程順序を解析して、1分以内にNCプログラムを自動作成します。一部の機能にAIを使っています。',
    ),
    prevents: L('Hours of manual programming for each new part. One case went from 420 minutes to 20.', '新しいワークごとの、何時間もの手作業のプログラミング。420分が20分になった事例があります。'),
    pitch: L('Load the 3D model and get a program in a minute, standard with the machine.', '3Dモデルを読み込めば1分でプログラムができます。機械に標準で付いてきます。'),
    src: { label: 'MONOist, May 2022', url: 'https://monoist.itmedia.co.jp/mn/articles/2205/06/news008.html' },
  },
  {
    id: 'protona',
    group: 'program',
    name: 'Protona',
    kind: 'std',
    what: L('New conversational programming software for multitasking machines, simpler than the earlier conversational system. The name comes from becoming a "pro".', '複合加工機向けの新しい対話型プログラミングソフトです。従来の対話機能より、シンプルで直感的に操作できます。名前は「誰もがプロとなる」に由来します。'),
    prevents: L('Long training before a new operator can program a multitasking machine.', '新人オペレーターが複合加工機のプログラムを作れるまでの、長い教育期間。'),
    pitch: L('Conversational programming built so a new operator can program a multitasking machine.', '新人でも複合加工機のプログラムを作れるように作られた対話型ソフトです。'),
    where: L('Standard on NT-Flex from June 2025, then more models.', '2025年6月からNT-Flexに標準搭載、順次機種を拡大。'),
    training: {
      label: L('Open the Protona training: click-through lessons on real screens', 'Protonaトレーニングを開く：実際の画面で学ぶレッスン'),
      url: 'https://nt-protona-training.vercel.app/',
    },
    src: { label: 'MONOist, Jun 2025', url: 'https://monoist.itmedia.co.jp/mn/spv/2506/27/news036.html' },
  },
  {
    id: 'nt-smartxs',
    group: 'program',
    name: 'NT-SmartXs',
    kind: 'std',
    what: L('A 15-inch touch panel developed in-house, with guided conversational programming: fill in the guidance and the program is made.', '自社開発の15インチタッチパネル操作盤です。ガイダンスに従って入力すれば、加工プログラムができる対話機能を備えます。'),
    prevents: L('Typing G-code by hand for routine parts.', '定型的なワークでも、Gコードを手で打ち込むこと。'),
    pitch: L('Follow the guidance on the screen and the program is written for you.', '画面のガイダンスに沿って入力するだけで、プログラムができます。'),
    where: L('NT-Flex (2024).', 'NT-Flex（2024年）。'),
    src: { label: 'MONOist, JIMTOF 2024', url: 'https://monoist.itmedia.co.jp/mn/spv/2411/07/news103.html' },
  },
  {
    id: 'multitasking-office',
    group: 'program',
    name: 'NT Multitasking Office',
    kind: 'op',
    what: L('Office-side software for working on multi-turret programs away from the machine.', '機械から離れた事務所側で、複数タレットのプログラムを扱うためのソフトウェアです。'),
    prevents: L('Tying up the machine while a program is being prepared.', 'プログラムの準備中に、機械を止めてしまうこと。'),
    pitch: L('Prepare the next job in the office while the machine keeps cutting.', '機械が加工を続けている間に、次の仕事を事務所で準備できます。'),
    src: JX250,
  },
  {
    id: 'dr-tool',
    group: 'solutions',
    name: 'Dr. Tool',
    kind: 'product',
    what: L(
      'A small AI device plus current sensors on the axes. It learns from one dry run, then detects tool breakage (and, since May 2025, tool wear) and can stop the machine. Viewed in a web browser.',
      '小型のAIデバイスと軸に付ける電流センサーで構成されます。空運転を1回通すだけで設定でき、工具の破損（2025年5月からは摩耗も）を検知して機械を止められます。状態はWebブラウザで確認します。',
    ),
    prevents: L('A broken small drill making a run of scrap parts before anyone notices.', '小径ドリルの折損に気付かないまま、不良品を作り続けること。'),
    pitch: L('Plug-in tool breakage and wear detection that works on other makers’ machines too, starting with FANUC controls.', '後付けできる工具の破損・摩耗検知です。FANUC制御から始まり、他社の機械にも使えます。'),
    where: L('From May 2024, Bridg3 division.', '2024年5月から提供（Bridg3事業部）。'),
    src: { label: 'MONOist, Apr 2024 / May 2025', url: 'https://monoist.itmedia.co.jp/mn/articles/2404/01/news064.html' },
  },
  {
    id: 'robosync',
    group: 'solutions',
    name: 'RoboSync',
    kind: 'product',
    what: L(
      'A robot cell that connects to machine tools, washers and gauges of any maker or control. A vision sensor reads markers, so the robot finds its place again after being moved. Type D (Oct 2025) adds a built-in stocker and an automatic changeover rack.',
      'メーカーやNCを問わず、工作機械・洗浄機・測定機とつながるロボットシステムです。ビジョンセンサーがマーカーを読むため、ロボットを動かしても元の状態にすぐ復帰できます。TypeD（2025年10月）は、ワークストッカーと自動交換用ラックを内蔵しています。',
    ),
    prevents: L('Automation that sits idle because re-teaching the robot for each new part takes too long.', 'ワークが変わるたびのティーチングに時間がかかり、自動化設備が止まってしまうこと。'),
    pitch: L('Easy automation for high-mix work: enter the part, and the robot updates its own teaching points.', '多品種でも手軽に自動化できます。ワーク情報を入力すれば、ロボットがティーチング位置を自動で変更します。'),
    src: { label: 'MONOist, Nov 2024 / Sep 2025', url: 'https://monoist.itmedia.co.jp/mn/articles/2411/11/news078.html' },
  },
  {
    id: 'plug-one',
    group: 'solutions',
    name: 'Plug One',
    kind: 'product',
    what: L('A compact automation system from Nakamura-Tome for shops with changing demand, without the large safety fences of a robot cell.', '需要の変動がある工場向けの、中村留のコンパクトな自動化システムです。ロボットセルのような大きな安全柵を必要としません。'),
    prevents: L('Robot cells that take up floor space and stand idle when volumes change.', '場所を取り、生産量が変わると止まってしまうロボットセル。'),
    pitch: L('Automation sized for real shops: small footprint, no big fence.', '実際の工場に合わせた自動化です。省スペースで、大きな安全柵が要りません。'),
    src: { label: 'Nakamura Plug One (DirectIndustry)', url: 'https://directindustry.com/prod/nakamura-tome-precision-industry/product-34406-2630910.html' },
  },
  {
    id: 'turn-assist',
    group: 'solutions',
    name: 'Turn-Assist 200i / 270i',
    kind: 'product',
    what: L(
      'Standard RoboJob automation for Nakamura-Tome turning centers, sold and supported by Methods in North America. A tablet-style screen changes over to a new part in minutes.',
      'RoboJob社による、中村留のターニングセンター向け標準自動化システムです。北米ではMethods社が販売・サポートしています。タブレット型の画面で、数分で品種を切り替えられます。',
    ),
    prevents: L('Waiting months for a custom robot cell.', '専用ロボットセルの完成を何か月も待つこと。'),
    pitch: L('Bolt-on automation for round parts, run by operators of any skill level.', '丸物ワーク向けの後付け自動化で、経験を問わず誰でも運用できます。'),
    where: L('North America (Methods Machine Tools).', '北米（Methods Machine Tools）。'),
    src: { label: 'Methods, Aug 2022', url: 'https://www.methodsmachine.com/?p=14790' },
  },
];

export const KIND_LABEL: Record<SoftKind, T> = {
  std: L('Standard', '標準'),
  op: L('Option', 'オプション'),
  product: L('Separate product', '別売製品'),
};
