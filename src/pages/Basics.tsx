import { useState } from 'react';
import { Link } from 'react-router-dom';
import MachineDiagram, { specFromConfig } from '../components/MachineDiagram';
import QuickCheck, { type QuickCheckProps } from '../components/QuickCheck';
import { IconCheck, IconNext, IconPrev } from '../components/icons';
import { MODEL_BY_ID } from '../data/models';
import { getLessonDone, markLesson } from '../lib/storage';
import { t } from '../i18n';

interface Step {
  title: string;
  model: string;
  config?: string;
  focus?: string[];
  motion?: string;
  body: React.ReactNode;
  check?: Omit<QuickCheckProps, 'onSolved'>;
  play?: { label: React.ReactNode; focus: string[]; motion: string }[];
  alt?: { label: string; model: string; config?: string; focus?: string[]; motion?: string };
}

const X = <span className="ax ax-x">X</span>;
const Y = <span className="ax ax-y">Y</span>;
const Z = <span className="ax ax-z">Z</span>;

const steps = (): Step[] => [
  {
    title: t('It’s a front view', '図は機械の正面図'),
    model: 'wt-100v',
    focus: ['spindles'],
    body: t(
      <>
        <p>
          Every drawing looks at the machine from the front. The left spindle (L) is the main
          spindle. Most machines also have an opposed right spindle (R) that takes the part for back-side work.
        </p>
        <p>The dash-dot line through both chucks is the spindle centerline. Everything cuts toward that line.</p>
      </>,
      <>
        <p>
          どの図も、機械を正面から見たものです。左の主軸（L）がメイン主軸。多くの機種には向かい合う右の主軸（R側主軸）もあり、ワークを受け取って背面加工を行います。
        </p>
        <p>両方のチャックを通る一点鎖線が主軸中心線です。工具はすべてこの線に向かって加工します。</p>
      </>,
    ),
    check: {
      question: t('Which spindle is the main spindle?', 'メイン主軸はどちらですか？'),
      options: t(['Left (L)', 'Right (R)'], ['左（L）', '右（R）']),
      answer: 0,
      explain: t(
        'The left spindle does the first operation. The right spindle picks the part up for the back side.',
        '第1工程はL側主軸で加工します。R側主軸はワークを受け取って背面加工を行います。',
      ),
    },
  },
  {
    title: t('Turrets are channels', 'タレットごとに系統がある'),
    model: 'nty3-150v',
    focus: ['units'],
    body: t(
      <>
        <p>
          A turret is a 12-sided drum. From the front you see its side: a tall block with bands where the faces meet, a short
          neck, and the housing that turns it. Only the tool in the cutting position is drawn, pointing at the centerline.
        </p>
        <p>
          Each unit runs on its own control channel: <strong>CH1</strong>, <strong>CH2</strong>, <strong>CH3</strong>. On the
          three-turret NTY³, CH1 and CH2 are on top and CH3 is underneath. On tool-spindle (ATC) machines the tool spindle is CH1.
        </p>
      </>,
      <>
        <p>
          タレットは12角形のドラムです。正面からはその側面が見え、面の境目に帯がある縦長のブロック、首部、ドラムを回す本体として描いています。描いている工具は加工位置の1本だけで、主軸中心線を向いています。
        </p>
        <p>
          各ユニットは、それぞれ独立した制御系統で動きます（<strong>CH1</strong>、<strong>CH2</strong>、<strong>CH3</strong>＝第1〜第3系統）。3タレットのNTY³では上にCH1とCH2、下にCH3。ATC型複合加工機では工具主軸がCH1です。
        </p>
      </>,
    ),
    check: {
      question: t('How many channels does this machine have?', 'この機械の系統はいくつですか？'),
      options: ['2', '3', '4'],
      answer: 1,
      explain: t('CH1 and CH2 on top, CH3 below. Three turrets, three channels.', '上にCH1とCH2、下にCH3。3タレットで3系統です。'),
    },
  },
  {
    title: t('X, Z and Y', 'X軸・Z軸・Y軸'),
    model: 'wy-150v',
    focus: ['CH1'],
    motion: 'CH1.X',
    play: [
      { label: <span className="ax ax-x">X1</span>, focus: ['CH1.X'], motion: 'CH1.X' },
      { label: <span className="ax ax-z">Z1</span>, focus: ['CH1.Z'], motion: 'CH1.Z' },
      { label: <span className="ax ax-y">Y1</span>, focus: ['CH1.Y'], motion: 'CH1.Y' },
    ],
    body: t(
      <>
        <p>
          {X} moves the tool toward or away from the centerline, so it sets the diameter. {Z} moves along the centerline. {Y} moves the
          tool off-center, at right angles to both, so a turret can mill flats, slots and off-center holes.
        </p>
        <p>
          The colors stay the same everywhere in this app: {X} red, {Y} green, {Z} blue, and orange for <span className="ax ax-b">B</span>{' '}
          (rotation). The number after the letter is the channel: X1 belongs to CH1.
        </p>
      </>,
      <>
        <p>
          {X}は工具を主軸中心線に近づけたり離したりする軸で、加工径を決めます。{Z}は中心線に沿って動く軸です。{Y}はXとZの両方に直交し、工具を中心からずらす軸です。Y軸があれば、タレットで平面、溝、偏心穴などのミーリング加工ができます。
        </p>
        <p>
          色はサイト全体で共通です：{X}は赤、{Y}は緑、{Z}は青、<span className="ax ax-b">B</span>（回転軸）はオレンジ。文字の後ろの数字は系統番号で、X1はCH1の軸です。
        </p>
      </>,
    ),
  },
  {
    title: t('Star or cross', '矢印の形でY軸を見分ける'),
    model: 'wt-100v',
    focus: ['CH1', 'CH2'],
    body: t(
      <>
        <p>
          A three-arrow <strong>star</strong> next to a turret means it has {X}, {Y} and {Z}. A <strong>cross</strong> means {X} and{' '}
          {Z} only.
        </p>
        <p>Here the upper turret has the star and the lower turret has the cross. That is the WT layout: Y on the top turret only.</p>
      </>,
      <>
        <p>
          タレットの横に<strong>3方向の矢印</strong>があれば、{X}・{Y}・{Z}の3軸です。<strong>十字の矢印</strong>なら{X}と{Z}の2軸だけです。
        </p>
        <p>この図では、上タレットが3方向、下タレットが十字です。これがWTの構成で、Y軸は上タレットだけにあります。</p>
      </>,
    ),
    check: {
      question: t('Which turret on this machine has a Y-axis?', 'この機械でY軸があるタレットはどれですか？'),
      options: t(['Upper (CH1)', 'Lower (CH2)', 'Both'], ['上（CH1）', '下（CH2）', '両方']),
      answer: 0,
      explain: t(
        'WT = Y on the Top turret. A WY machine would have the star on both turrets.',
        'WT＝Y軸は上（Top）タレット。WYなら上下どちらのタレットも3方向の矢印になります。',
      ),
    },
  },
  {
    title: t('Which side', 'タレットの左右配置'),
    model: 'wy-150v',
    focus: ['CH1', 'CH2'],
    alt: { label: t('Compare with the WT-100V', 'WT-100Vと比べる'), model: 'wt-100v', focus: ['CH1', 'CH2'] },
    body: t(
      <>
        <p>
          Each turret mostly works on one spindle, so the side matters. WT machines and the WY-250L put the upper turret on the
          left and the lower turret on the right.
        </p>
        <p>
          The WY-100V and WY-150V flip that: upper turret on the right, lower turret on the left. Three turrets work the same way:
          the NTY³-100V and 150V have the lower turret on the left, the NTY³-250 on the right. On ATC machines the catalog badge
          says it: TL or TR.
        </p>
      </>,
      <>
        <p>
          各タレットは主にどちらか一方の主軸を加工するため、左右の配置に意味があります。WTとWY-250Lは、上タレットが左側、下タレットが右側です。
        </p>
        <p>
          WY-100VとWY-150Vはその逆で、上タレットが右側、下タレットが左側です。3タレット機も同様に、NTY³-100Vと150Vは下タレットがL側、NTY³-250はR側。ATC型複合加工機では、カタログの表記（TL／TR）で分かります。
        </p>
      </>,
    ),
    check: {
      question: t('On the WY-150V, which spindle does the lower turret work on?', 'WY-150Vの下タレットが加工するのはどちらの主軸ですか？'),
      options: t(['Left (L)', 'Right (R)'], ['左（L）', '右（R）']),
      answer: 0,
      explain: t('Lower turret on the left, upper turret on the right. It is the opposite of a WT.', '下タレットが左側、上タレットが右側。WTとは逆です。'),
    },
  },
  {
    title: t('B1: the swivel', 'B1：工具の旋回軸'),
    model: 'jx-200',
    focus: ['CH1.B1'],
    motion: 'B1',
    alt: { label: t('Show the NTJ-100 instead', 'NTJ-100で見る'), model: 'ntj-100', focus: ['CH1.B1'], motion: 'B1' },
    body: t(
      <>
        <p>
          <span className="ax ax-b">B1</span> is a rotary axis, always at the top middle. On the tool-spindle machines (JX, MX, RX,
          NTRX) the tool spindle swivels on B1, so one tool can cut at any angle.
        </p>
        <p>On the NTJ-100 and Super NTJ the whole upper turret swivels instead. Those are the only turrets with B1.</p>
      </>,
      <>
        <p>
          <span className="ax ax-b">B1</span>は回転軸で、図では常に上部中央にあります。ATC型複合加工機（JX、MX、RX、NTRX）では工具主軸がB1軸で旋回するため、1本の工具でさまざまな角度の加工ができます。
        </p>
        <p>NTJ-100とSuper NTJでは、工具主軸ではなく上タレット全体が旋回します。B1軸を持つタレットはこの2機種だけです。</p>
      </>,
    ),
    check: {
      question: t('On the NTJ-100, what swivels on B1?', 'NTJ-100で、B1軸で旋回するのはどれですか？'),
      options: t(['A tool spindle', 'The upper turret', 'The right spindle'], ['工具主軸', '上タレット', 'R側主軸']),
      answer: 1,
      explain: t('NTJ = the turret that tilts. There is no ATC tool spindle on the NTJ.', 'NTJ＝傾くタレット。NTJにATC工具主軸はありません。'),
    },
  },
  {
    title: t('B2: the right spindle travels', 'B2：R側主軸の移動'),
    model: 'wy-150v',
    focus: ['B2'],
    motion: 'B2',
    body: t(
      <>
        <p>
          The right spindle slides along Z to meet the left spindle and take the part. The General Catalog calls this travel{' '}
          <span className="ax ax-z">B2</span> (“B2-axis slide travel”).
        </p>
        <p>Other sheets name the same movement differently: “B” on some spec sheets and on the SC sub spindle, and “RZ” on the TW-30.</p>
      </>,
      <>
        <p>
          R側主軸はZ方向に移動してL側主軸に近づき、ワークを受け取ります。総合カタログでは、この移動軸を<span className="ax ax-z">B2</span>軸と表記しています。
        </p>
        <p>同じ動きでも資料によって呼び方が異なり、一部の仕様書やSCシリーズの又兵衛では「B」、TW-30では「RZ」と表記します。</p>
      </>,
    ),
  },
  {
    title: t('X3: the right spindle moves in X', 'X3：R側主軸のX軸'),
    model: 'jx-50',
    focus: ['X3'],
    motion: 'X3',
    body: t(
      <>
        <p>
          On three machines the right spindle can also move in X: <strong>JX-50</strong>, <strong>SC-100X²</strong> and{' '}
          <strong>NT-Flex+</strong>. That axis is <span className="ax ax-x">X3</span> (the SC-100X² brochure prints it as X2, with Z2 for the spindle's Z).
        </p>
        <p>
          It lets the right spindle line up with a tool on its own while another tool keeps cutting on the left. Nakamura calls that
          superimposed machining.
        </p>
      </>,
      <>
        <p>
          R側主軸がX方向にも動ける機種が3つあります：<strong>JX-50</strong>、<strong>SC-100X²</strong>、<strong>NT-Flex+</strong>。この軸が<span className="ax ax-x">X3</span>です（SC-100X²のカタログでは、X2・Z2と表記）。
        </p>
        <p>X3があると、L側で別の工具が加工を続けたまま、R側主軸が自ら工具の位置に合わせて動けます。左右の主軸で、干渉なく同時に加工できます。</p>
      </>,
    ),
    check: {
      question: t('Which of these has X3 on the right spindle?', 'R側主軸にX3があるのはどれですか？'),
      options: ['WY-150V', 'JX-50', 'NTJ-100'],
      answer: 1,
      explain: t('JX-50, SC-100X² and NT-Flex+ are the three X3 machines.', 'X3を持つのはJX-50、SC-100X²、NT-Flex+の3機種です。'),
    },
  },
  {
    title: t('Numbers follow channels', '軸の番号は系統の番号'),
    model: 'nty3-150v',
    focus: ['CH3'],
    body: t(
      <>
        <p>
          An axis number belongs to its channel, so <span className="ax ax-x">X3</span> doesn’t always mean the right spindle. On the
          NTY³ the third turret’s axes are X3, Y3 and Z3. On the JX-250W the optional left lower turret uses X3/Y3/Z3 too.
        </p>
        <p>When in doubt, read the axis list of the exact machine. Every model page in the lineup has one.</p>
      </>,
      <>
        <p>
          軸の番号は系統に属するため、<span className="ax ax-x">X3</span>が常にR側主軸を指すとは限りません。NTY³では3台目のタレットの軸がX3・Y3・Z3です。JX-250Wのオプションの下タレット（L側）もX3／Y3／Z3を使います。
        </p>
        <p>迷ったら、その機種の軸一覧を確認しましょう。機種一覧の各機種ページに載っています。</p>
      </>,
    ),
  },
];

export default function Basics() {
  const [STEPS] = useState(steps);
  const [n, setN] = useState(0);
  const [done, setDone] = useState<number[]>(() => getLessonDone());
  const [play, setPlay] = useState<number | null>(null);
  const [useAlt, setUseAlt] = useState(false);
  const step = STEPS[n];

  const src = useAlt && step.alt ? step.alt : step;
  const model = MODEL_BY_ID[src.model];
  const config = model.configs.find((c) => c.key === (src.config ?? model.configs[0].key)) ?? model.configs[0];
  const p = play !== null && step.play ? step.play[play] : null;
  const focus = p ? p.focus : src.focus;
  const motion = p ? p.motion : src.motion;

  const go = (k: number) => {
    if (!done.includes(n)) {
      markLesson(n);
      setDone((d) => [...d, n]);
    }
    setN(k);
    setPlay(null);
    setUseAlt(false);
  };

  return (
    <div className="wrap" style={{ paddingBottom: 72 }}>
      <div className="page-head">
        <h1>{t('How to read a layout', '構成図の読み方')}</h1>
        <p className="lead">{t('Nine short steps, with the same drawings and colors as the rest of the app.', '9つの短いステップで、このサイト共通の図の描き方と色の決まりを覚えます。')}</p>
      </div>
      <div className="lesson">
        <ol className="lesson-steps" aria-label={t('Steps', 'ステップ')}>
          {STEPS.map((s, i) => (
            <li key={s.title} className={done.includes(i) ? 'done' : ''}>
              <button aria-current={i === n ? 'step' : undefined} onClick={() => go(i)}>
                <span className="n">{done.includes(i) && i !== n ? <IconCheck /> : i + 1}</span>
                <span>{s.title}</span>
              </button>
            </li>
          ))}
        </ol>

        <div>
          <div className="progress" style={{ marginBottom: 20 }}>
            <span style={{ width: `${((n + 1) / STEPS.length) * 100}%` }} />
          </div>
          <div className="lesson-body">
            <div>
              <div className="card diagram-card">
                <MachineDiagram
                  key={`${n}-${useAlt}`}
                  spec={specFromConfig(config)}
                  title={{ name: model.name, sub: step.title }}
                  focus={focus ?? null}
                  motion={motion ?? null}
                />
                {step.play && (
                  <div className="legend">
                    {step.play.map((pl, i) => (
                      <button key={i} className="legend-chip" aria-pressed={play === i} onClick={() => setPlay(play === i ? null : i)}>
                        {t(<>Move {pl.label}</>, <>{pl.label}を動かす</>)}
                      </button>
                    ))}
                  </div>
                )}
                {step.alt && (
                  <div className="legend">
                    <button className="legend-chip" aria-pressed={useAlt} onClick={() => setUseAlt((a) => !a)}>
                      {useAlt ? t(`Back to ${MODEL_BY_ID[step.model].name}`, `${MODEL_BY_ID[step.model].name}に戻る`) : step.alt.label}
                    </button>
                  </div>
                )}
              </div>
            </div>
            <div className="lesson-text">
              <h2>{step.title}</h2>
              {step.body}
              {step.check && <QuickCheck key={n} {...step.check} />}
              <div className="lesson-nav">
                <button className="btn btn-secondary" disabled={n === 0} onClick={() => go(n - 1)}>
                  <IconPrev />
                  {t('Back', '戻る')}
                </button>
                {n < STEPS.length - 1 ? (
                  <button className="btn btn-primary" onClick={() => go(n + 1)}>
                    {t('Next step', '次へ')}
                    <IconNext />
                  </button>
                ) : (
                  <Link
                    to="/practice"
                    className="btn btn-primary"
                    onClick={() => {
                      markLesson(n);
                    }}
                  >
                    {t('Start practicing', '練習問題を始める')}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
