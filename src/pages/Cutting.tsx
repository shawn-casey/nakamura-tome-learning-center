import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { SceneBalance, SceneControls, SceneLR, SceneSuper, SceneUL, Timeline, useLoop, type MachineRow } from '../components/CutScene';
import { DRILL_MODES, SceneDrill, TurretViews, drillCaption, drillModeName, type DrillMode } from '../components/TurretLesson';
import QuickCheck from '../components/QuickCheck';
import { CUT_STEP_IDS, type CutStepId } from '../data/cutting';
import { IconCheck, IconNext, IconPrev } from '../components/icons';
import { t } from '../i18n';
import { getMarks, mark } from '../lib/storage';

// An illustrative bar part, machined on both ends. Times are examples, not quotes.
function jobRows(): { one: MachineRow; two: MachineRow; twoBal: MachineRow; three: MachineRow } {
  const op = (en: string, ja: string, s: number, kind: 'cut' | 'mill' | 'drill' | 'transfer' = 'cut') => ({ label: t(en, ja), s, kind });
  const front = [op('OD rough', '外径荒', 24), op('OD finish', '外径仕上', 10), op('Drill', '穴あけ', 12, 'drill'), op('Flats', '二面幅', 18, 'mill'), op('Cross hole', '横穴', 8, 'drill')];
  const back = [op('Face', '端面', 8), op('OD finish', '外径仕上', 10), op('Drill', '穴あけ', 10, 'drill'), op('Slot', '溝', 14, 'mill')];
  return {
    one: { title: t('1 turret (front, transfer, back in turn)', '1タレット（表→受け渡し→裏を順番に）'), lanes: [{ label: 'CH1', ops: [...front, op('Transfer', '受渡し', 6, 'transfer'), ...back] }] },
    two: { title: t('2 turrets, L/R at once', '2タレット・左右同時'), lanes: [{ label: t('CH1 · L', 'CH1・L側'), ops: front }, { label: t('CH2 · R', 'CH2・R側'), ops: back }], transfer: 6 },
    twoBal: {
      title: t('2 turrets, balanced', '2タレット・バランス調整後'),
      lanes: [
        { label: t('CH1 · L', 'CH1・L側'), ops: [front[0], front[1], front[2], front[4]] },
        { label: t('CH2 · R', 'CH2・R側'), ops: [...back, op('Flats', '二面幅', 18, 'mill')] },
      ],
      transfer: 6,
    },
    three: {
      title: t('3 turrets (two on the L part)', '3タレット（L側に2台）'),
      lanes: [
        { label: t('CH1 · L', 'CH1・L側'), ops: [front[0], front[1], front[4]] },
        { label: t('CH3 · L', 'CH3・L側'), ops: [front[2], front[3]] },
        { label: t('CH2 · R', 'CH2・R側'), ops: back },
      ],
      transfer: 6,
    },
  };
}

function Legend() {
  return (
    <div className="tl-legend">
      <span><i className="tl-cut" />{t('Turning', '旋削')}</span>
      <span><i className="tl-drill" />{t('Drilling', '穴あけ')}</span>
      <span><i className="tl-mill" />{t('Milling', 'ミーリング')}</span>
      <span><i className="tl-transfer" />{t('Part transfer', 'ワーク受け渡し')}</span>
      <span><i className="tl-wait" />{t('Waiting', '待ち')}</span>
    </div>
  );
}

function Say({ children }: { children: ReactNode }) {
  return (
    <div className="say">
      <h4>{t('Say it to a customer', 'お客様への一言')}</h4>
      <p>{children}</p>
    </div>
  );
}

function SceneCard({ seconds, render, extra }: { seconds: number; render: (t: number) => ReactNode; extra?: ReactNode }) {
  const loop = useLoop(seconds);
  return (
    <div className="card diagram-card">
      {render(loop.t)}
      <SceneControls {...loop}>{extra}</SceneControls>
    </div>
  );
}

function BalanceFigure() {
  const [two, setTwo] = useState(true);
  return (
    <SceneCard
      seconds={7}
      render={(tt) => <SceneBalance t={tt} two={two} />}
      extra={
        <div className="legend" style={{ margin: 0 }}>
          <button className="legend-chip" aria-pressed={!two} onClick={() => setTwo(false)}>{t('1 tool', '工具1本')}</button>
          <button className="legend-chip" aria-pressed={two} onClick={() => setTwo(true)}>{t('2 tools, balanced', '2本・バランスカット')}</button>
        </div>
      }
    />
  );
}

function SuperFigure() {
  const [partView, setPartView] = useState(false);
  return (
    <SceneCard
      seconds={8}
      render={(tt) => <SceneSuper t={tt} partView={partView} />}
      extra={
        <div className="legend" style={{ margin: 0 }}>
          <button className="legend-chip" aria-pressed={!partView} onClick={() => setPartView(false)}>{t('Machine view', '機械視点')}</button>
          <button className="legend-chip" aria-pressed={partView} onClick={() => setPartView(true)}>{t('Part view (R part)', 'ワーク視点（R側）')}</button>
        </div>
      }
    />
  );
}

function DrillFigure() {
  const [mode, setMode] = useState<DrillMode>('center');
  return (
    <SceneCard
      seconds={mode === 'face' ? 10 : 6}
      render={(tt) => (
        <>
          <SceneDrill t={tt} mode={mode} />
          <p className="cs-caption">{drillCaption(mode)}</p>
        </>
      )}
      extra={
        <div className="legend" style={{ margin: 0 }}>
          {DRILL_MODES.map((m) => (
            <button key={m} className="legend-chip" aria-pressed={mode === m} onClick={() => setMode(m)}>
              {drillModeName(m)}
            </button>
          ))}
        </div>
      }
    />
  );
}

function WaitFigure() {
  const [bal, setBal] = useState(false);
  const loop = useLoop(6);
  const rows = jobRows();
  return (
    <div className="card diagram-card">
      <Timeline rows={[bal ? rows.twoBal : rows.two]} playhead={loop.t} />
      <Legend />
      <SceneControls {...loop}>
        <div className="legend" style={{ margin: 0 }}>
          <button className="legend-chip" aria-pressed={!bal} onClick={() => setBal(false)}>{t('As programmed', '調整前')}</button>
          <button className="legend-chip" aria-pressed={bal} onClick={() => setBal(true)}>{t('Balanced', 'バランス調整後')}</button>
        </div>
      </SceneControls>
    </div>
  );
}

interface Step {
  id: CutStepId;
  title: string;
  figure: ReactNode;
  body: ReactNode;
  say: ReactNode;
  check?: { question: string; options: string[]; answer: number; explain: string };
}

function steps(): Step[] {
  const rows = jobRows();
  const list: Omit<Step, 'id'>[] = [
    {
      title: t('The turret and its tools', 'タレットと工具'),
      figure: <TurretViews />,
      body: t(
        <>
          <p>Most Nakamura turrets are a <strong>12-sided drum</strong> that turns about an axis parallel to Z. Tool holders bolt onto its faces. The face nearest the part is the <strong>cutting position</strong>; to change tools, the turret indexes another face into place.</p>
          <p>Every drawing on this site is a front view, so you see the drum from its side: a tall block with bands where the faces meet, the housing that indexes it beside it, and only the tool in the cutting position.</p>
          <p>Holders point two ways. <strong>Radial</strong> holders point the tool straight at the part. <strong>Axial</strong> holders lay it along Z, toward the end of the part. Either can carry a fixed tool, or a <strong>rotating tool</strong> that the turret drives while its station is in the cutting position.</p>
          <ul className="fact-list">
            <li>SC-100X² upper turret: 12 tool stations, 24 indexing positions, and 12 rotating-tool stations with individual rotation.<a href="https://www.methodsmachine.com/machines/sc-100x2/" target="_blank" rel="noreferrer">Methods</a></li>
          </ul>
        </>,
        <>
          <p>中村留のタレットの多くは、Z軸と平行な軸のまわりに回る<strong>12角形のドラム</strong>です。工具ホルダはドラムの各面にボルトで取り付けます。ワークにいちばん近い面が<strong>加工位置</strong>で、工具を替えるときはタレットが回って別の面を加工位置へ割り出します。</p>
          <p>このサイトの図はすべて正面図なので、ドラムを横から見ています。面の境目に帯が見える縦長のブロック、その横で割出しを行う本体、そして加工位置の工具だけを描いています。</p>
          <p>ホルダの向きは2通りです。<strong>ラジアル</strong>ホルダは工具をワークに向けてまっすぐ付け、<strong>アキシャル</strong>ホルダはZ方向、つまりワークの端面に向けて付けます。どちらも固定工具のほか、加工位置にある間だけタレットが駆動する<strong>回転工具</strong>を付けられます。</p>
          <ul className="fact-list">
            <li>SC-100X²の上タレット：工具ステーション12、割出し位置24、回転工具ステーション12（個別回転）。<a href="https://www.methodsmachine.com/machines/sc-100x2/" target="_blank" rel="noreferrer">Methods</a></li>
          </ul>
        </>,
      ),
      say: t('One turret holds the tools for turning, drilling and milling. To change tools it simply turns the next one into the cutting position.', '1つのタレットに旋削・穴あけ・ミーリングの工具を準備できます。次の工具を加工位置へ回すだけで切り替わります。'),
      check: {
        question: t('In the front-view drawings, why does the turret look like a tall block?', '正面図で、タレットが縦長のブロックに見えるのはなぜですか？'),
        options: [t('We see the 12-sided drum from its side', '12角ドラムを横から見ているから'), t('It is a different kind of turret', '別の種類のタレットだから'), t('The tools are stored inside it', '工具が中に収納されているから')],
        answer: 0,
        explain: t('The drum turns about an axis parallel to Z, so the front view shows its side, with its diameter running up and down in X.', 'ドラムはZ軸と平行な軸で回るため、正面図では側面が見え、直径がX方向（上下）に並びます。'),
      },
    },
    {
      title: t('How a turret drills', 'タレットでの穴あけ'),
      figure: <DrillFigure />,
      body: t(
        <>
          <p>Which holes a machine can make depends on what turns and which axes it has. Four cases cover most parts.</p>
          <p><strong>Center hole.</strong> A fixed drill in an axial holder is put on the centerline. The part turns and the drill feeds in Z. Any lathe can do this.</p>
          <p><strong>Cross hole.</strong> The spindle stops and the C-axis holds the part at the right angle. A rotating drill in a radial holder feeds in X, toward the center.</p>
          <p><strong>Holes on the face.</strong> X sets the radius of the hole circle, C turns the part to each hole, and a rotating axial drill feeds in Z.</p>
          <p><strong>Off-center holes and flats.</strong> A Y-axis moves the tool sideways, off the center. From the front this looks like a cross hole; the end view shows the difference.</p>
          <ul className="fact-list">
            <li>In non-rotating drilling the part turns instead of the drill, and the drill must be lined up with the centerline.<a href="https://www.sandvik.coromant.com/en-us/knowledge/drilling/non-rotating-drilling" target="_blank" rel="noreferrer">Sandvik Coromant</a></li>
            <li>Driven tools with a C-axis can drill on the center line; drilling off the center line needs a Y-axis.<a href="https://www.sandvik.coromant.com/en-us/knowledge/machine-tooling-solutions/machines/turning-centres" target="_blank" rel="noreferrer">Sandvik Coromant</a></li>
          </ul>
        </>,
        <>
          <p>どんな穴をあけられるかは、「何が回るか」と「どの軸があるか」で決まります。多くのワークは次の4つで説明できます。</p>
          <p><strong>中心の穴</strong>：アキシャルホルダの固定ドリルを中心線に合わせます。ワークが回転し、ドリルはZ方向に送られます。どの旋盤でもできます。</p>
          <p><strong>横穴</strong>：主軸を止め、C軸でワークを所定の角度に保持します。ラジアルホルダの回転ドリルが、中心に向かってX方向に送られます。</p>
          <p><strong>端面の穴</strong>：Xで穴のピッチ円の半径を合わせ、Cでワークを各穴の位置へ回し、アキシャルの回転ドリルをZ方向に送ります。</p>
          <p><strong>中心から外れた穴・二面幅</strong>：Y軸で工具を中心から横にずらします。正面からは横穴と同じに見え、違いは端面側から見ると分かります。</p>
          <ul className="fact-list">
            <li>ノンローテーティング（非回転）ドリル加工では、ドリルではなくワークが回転し、ドリルを中心線に正確に合わせる必要があります。<a href="https://www.sandvik.coromant.com/en-us/knowledge/drilling/non-rotating-drilling" target="_blank" rel="noreferrer">Sandvik Coromant</a></li>
            <li>回転工具とC軸があれば中心線上の穴をあけられ、中心から外れた穴にはY軸が必要です。<a href="https://www.sandvik.coromant.com/en-us/knowledge/machine-tooling-solutions/machines/turning-centres" target="_blank" rel="noreferrer">Sandvik Coromant</a></li>
          </ul>
        </>,
      ),
      say: t('If every hole points at the center, a C-axis and rotating tools are enough. Holes off the center and true flats need a Y-axis machine.', '穴がすべて中心を向いていれば、C軸と回転工具で十分です。中心から外れた穴や正確な二面幅には、Y軸付きの機械が必要です。'),
      check: {
        question: t('A part needs a cross hole that does not pass through its center. What must the machine have?', '中心を通らない横穴があるワークです。機械に必要なのは？'),
        options: [t('A Y-axis', 'Y軸'), t('A tailstock', 'テールストック'), t('A second spindle', '2つ目の主軸')],
        answer: 0,
        explain: t('Y moves the tool sideways, off the center. With only X and C, a radial drill always points at the center.', 'Y軸で工具を中心から横にずらします。XとCだけでは、ラジアルのドリルは常に中心を向きます。'),
      },
    },
    {
      title: t('More tools in the cut', '同時に削る工具を増やす'),
      figure: (
        <div className="card diagram-card">
          <Timeline rows={[rows.one, rows.two, rows.three]} />
          <Legend />
        </div>
      ),
      body: t(
        <>
          <p>Each turret runs its own program, at the same time as the others. So the cycle time is not the sum of all the work; it is the time of the <strong>longest lane</strong>.</p>
          <p>The same example part (front and back, with drilling and milling) takes 120 s on one turret, 78 s with two turrets working left and right, and 48 s with three. The times are an example, but the pattern is the point: every extra turret is another lane.</p>
          <ul className="fact-list">
            <li>NTY³-100V: cycle time cut by about 30% using left/right and upper/lower simultaneous cutting plus ChronoCut (results depend on the part).<a href="https://monoist.itmedia.co.jp/mn/articles/2404/15/news068.html" target="_blank" rel="noreferrer">MONOist</a></li>
            <li>SC-100X²: 41% faster than the SC-100, with two tools in the cut.<a href="https://directindustry.com/prod/nakamura-tome-precision-industry/product-34406-2508529.html" target="_blank" rel="noreferrer">Nakamura</a></li>
          </ul>
        </>,
        <>
          <p>タレットはそれぞれ自分のプログラムで、他のタレットと同時に動きます。そのためサイクルタイムは全作業の合計ではなく、<strong>いちばん長い列</strong>の時間で決まります。</p>
          <p>表裏を加工し、穴あけとミーリングもある同じワークの例では、1タレットで120秒、左右2タレットで78秒、3タレットで48秒です。時間は一例ですが、大切なのは「タレットが1台増えるごとに、同時に進む列が1本増える」ことです。</p>
          <ul className="fact-list">
            <li>NTY³-100V：左右同時加工・上下同時加工とクロノカットにより、サイクルタイムを約30%短縮（効果はワークにより異なる）。<a href="https://monoist.itmedia.co.jp/mn/articles/2404/15/news068.html" target="_blank" rel="noreferrer">MONOist</a></li>
            <li>SC-100X²：2本の工具で同時に削り、SC-100より41%高速。<a href="https://directindustry.com/prod/nakamura-tome-precision-industry/product-34406-2508529.html" target="_blank" rel="noreferrer">中村留</a></li>
          </ul>
        </>,
      ),
      say: t(
        'The more tools in the cut, the less time each part takes. Our machines put two or three turrets to work at the same time.',
        '同時に削る工具が多いほど、1個あたりの時間は短くなります。中村留の機械は、2つ、3つのタレットを同時に働かせます。',
      ),
      check: {
        question: t('Two turrets: CH1 has 60 s of work, CH2 has 40 s, then a 6 s part transfer. What is the cycle time?', '2タレット機で、CH1の作業が60秒、CH2が40秒、その後ワーク受け渡しが6秒。サイクルタイムは？'),
        options: [t('66 s', '66秒'), t('106 s', '106秒'), t('46 s', '46秒')],
        answer: 0,
        explain: t('The longest lane (60 s) sets the cycle, plus the transfer: 66 s. CH2 waits 20 s.', 'いちばん長い列（60秒）に受け渡しを足して66秒。CH2は20秒待ちます。'),
      },
    },
    {
      title: t('Left and right at once', '左右同時加工'),
      figure: <SceneCard seconds={6} render={(tt) => <SceneLR t={tt} />} />,
      body: t(
        <>
          <p>The upper turret works on the part in the <strong>L-spindle</strong> while the lower turret works on the part in the <strong>R-spindle</strong>. Two different parts, two sides of the job, one cycle.</p>
          <p>When both finish, the R-spindle takes the next part's front side over, and the finished part comes out. This is the everyday mode on WT, WY, NTY³ and NT-Flex machines.</p>
        </>,
        <>
          <p>上タレットが<strong>L側主軸</strong>のワークを、下タレットが<strong>R側主軸</strong>のワークを同時に加工します。2つのワークの表と裏を、1サイクルで進めます。</p>
          <p>両方が終わると、R側主軸が次のワークを受け取り、完成品が排出されます。WT・WY・NTY³・NT-Flexの基本となる加工方法です。</p>
        </>,
      ),
      say: t('While the front of one part is cut, the back of the previous part is finished. A complete part comes out every cycle.', '1個目の裏側を仕上げている間に、次のワークの表側を加工します。毎サイクル、完成品が1個出てきます。'),
      check: {
        question: t('In left/right simultaneous cutting, what is cut at the same time?', '左右同時加工で、同時に加工しているのはどれですか？'),
        options: [t('Two parts, one in each spindle', '左右の主軸にある2つのワーク'), t('The same diameter from above and below', '同じ径を上下から'), t('Two features of one part', '1つのワークの2か所')],
        answer: 0,
        explain: t('Each spindle holds its own part, and each turret works on one of them.', '左右の主軸がそれぞれワークをつかみ、タレットが1つずつ受け持ちます。'),
      },
    },
    {
      title: t('Upper and lower on one part', '上下同時加工'),
      figure: <SceneCard seconds={6} render={(tt) => <SceneUL t={tt} />} />,
      body: t(
        <>
          <p>Two turrets work on the <strong>same part</strong>, on different features: here the upper turret turns the outside while the lower turret drills the center.</p>
          <p>It shortens the longest side of the job. On a three-turret NTY³, two turrets can share the L part while the third finishes the R part.</p>
        </>,
        <>
          <p>2つのタレットが<strong>同じワーク</strong>の別の部分を加工します。この例では、上タレットが外径を削り、下タレットがセンター穴をあけています。</p>
          <p>作業量の多い側の時間を短くできます。3タレットのNTY³なら、2台でL側のワークを分担し、3台目がR側を仕上げます。</p>
        </>,
      ),
      say: t('Two tools on the same part at once, so the heavy side of the job is no longer the bottleneck.', '同じワークを2本の工具で同時に加工するので、作業の多い側がネックになりません。'),
      check: {
        question: t('Why put two turrets on the same part?', '同じワークに2つのタレットを使う目的は？'),
        options: [t('To shorten the side with the most work', '作業の多い側の時間を短くするため'), t('To hold the part more firmly', 'ワークを強くつかむため'), t('To avoid a part transfer', '受け渡しをなくすため')],
        answer: 0,
        explain: t('The cycle follows the longest lane, so splitting its work between two turrets shortens it.', 'サイクルはいちばん長い列で決まるため、その作業を2台で分ければ短くなります。'),
      },
    },
    {
      title: t('Balanced cut', 'バランスカット'),
      figure: <BalanceFigure />,
      body: t(
        <>
          <p>Upper and lower tools cut the <strong>same diameter</strong> from opposite sides, also called pinch turning. Each tool takes half the work, so the feed per tool can double and the pass takes about half the time.</p>
          <p>The two cutting forces push against each other, so a long, thin part is not pushed out of line. That is why balanced cutting helps most on shafts.</p>
        </>,
        <>
          <p>上下の工具が反対側から<strong>同じ径</strong>を削ります（ピンチ加工とも呼ばれます）。工具1本あたりの仕事が半分になるため送りを2倍にでき、1パスの時間がほぼ半分になります。</p>
          <p>2つの切削力が打ち消し合うため、細長いワークでも押されてたわみにくくなります。シャフト加工で特に効果があります。</p>
        </>,
      ),
      say: t('Two tools pinch the shaft from both sides: twice the feed, and the forces cancel, so long parts stay straight.', '2本の工具でシャフトを両側から挟んで削るので、送りは2倍、切削力は打ち消し合い、長いワークもまっすぐ削れます。'),
      check: {
        question: t('What does a balanced cut do for a long, thin shaft?', '細長いシャフトに対して、バランスカットの効果は？'),
        options: [t('The two forces cancel, so it deflects less', '2つの力が打ち消し合い、たわみが減る'), t('It removes the need for a tailstock in every case', 'どんな場合もテールストックが不要になる'), t('It lets one tool cut two parts', '1本の工具で2つのワークを削れる')],
        answer: 0,
        explain: t('Opposite tools push in opposite directions, so the part is not pushed out of line.', '反対側の工具が逆向きに押すため、ワークが逃げません。'),
      },
    },
    {
      title: t('Superimposed cutting', '重畳加工'),
      figure: <SuperFigure />,
      body: t(
        <>
          <p>On the <strong>SC-100X²</strong>, one upper turret carries a tool for each spindle. The turret's own motion (X1, Z1) cuts the L part. The R-spindle moves on <strong>X2</strong> and <strong>Z2</strong>: it follows the turret's motion and adds the path its own part needs. The control adds the two motions together, which is what "superimposed" means.</p>
          <p>Switch to the <strong>part view</strong>: seen from the R part, tool B simply runs along it as if it were the only tool. That is why Nakamura calls it "2 tools in cut", and why its superimposed cycle can be programmed like a single-turret job. The NT-Flex+ uses the R-spindle X axis the same way to have three tools cutting at once.</p>
        </>,
        <>
          <p><strong>SC-100X²</strong>では、1つの上タレットに、左右それぞれの主軸用の工具を付けます。タレット自身の動き（X1・Z1）でL側のワークを削り、R側主軸は<strong>X2</strong>・<strong>Z2</strong>で動きます。タレットの動きに追従しながら、自分のワークに必要な経路を加えます。NCが2つの動きを足し合わせる、これが「重畳」です。</p>
          <p><strong>ワーク視点</strong>に切り替えると、R側のワークから見た工具Bは、ただワークに沿って進んでいるだけです。中村留が「2 Tools in Cut」と呼び、重畳サイクルを1タレットと同じ感覚でプログラムできるのはこのためです。NT-Flex+も、R側主軸のX軸を同じように使い、3本の工具で同時に加工できます。</p>
        </>,
      ),
      say: t('One turret, two tools, two parts: the right spindle follows the turret, so both tools cut at the same time.', '1つのタレットに2本の工具で、2つのワークを同時に。R側主軸がタレットに追従するので、両方の工具が同時に削れます。'),
      check: {
        question: t('In superimposed cutting on the SC-100X², what does the R-spindle do?', 'SC-100X²の重畳加工で、R側主軸は何をしていますか？'),
        options: [
          t("It follows the turret's motion and adds its own part's path", 'タレットの動きに追従し、自分のワークの経路を加える'),
          t('It stays still while the turret cuts both parts', '止まったまま、タレットが両方を削る'),
          t('It hands its part to the L-spindle', 'ワークをL側主軸に渡す'),
        ],
        answer: 0,
        explain: t('Its motion is the turret motion plus its own path, added together by the control.', 'R側主軸の動き＝タレットの動き＋自分の経路。NCがこの2つを足し合わせます。'),
      },
    },
    {
      title: t('Wait points and time balance', '待ち合わせとタイムバランス'),
      figure: <WaitFigure />,
      body: t(
        <>
          <p>Each turret has its own program. Where they must meet, for a part transfer or before two tools work near each other, both programs carry the same <strong>wait code</strong>. The first turret to arrive stops until the other gets there.</p>
          <p>Waiting is lost time. Moving work from the busy lane to the quiet one (here, the flats go to the R side) shortens the cycle from 78 s to 66 s with the same tools. The NTY³-100V is built for this: its left/right time balance can be adjusted, and 72 tool stations can hold tools for two or three different parts.</p>
        </>,
        <>
          <p>タレットはそれぞれ自分のプログラムで動きます。ワークの受け渡しや、工具同士が近づく前など、合わせる必要がある所には、両方のプログラムに同じ<strong>待ち合わせコード</strong>を入れます。先に着いたタレットは、もう一方が来るまで止まって待ちます。</p>
          <p>待ち時間はロスです。忙しい列から空いている列へ作業を移すと（この例では二面幅をR側へ）、同じ工具のままサイクルが78秒から66秒になります。NTY³-100Vはこの調整を前提にした機械で、左右のタイムバランスを調整でき、72ステーションにワーク2〜3個分の工具を準備できます。</p>
        </>,
      ),
      say: t('We balance the work between the turrets so neither one sits waiting. Same tools, shorter cycle.', 'タレット同士の作業を配分し、どちらも待たないようにします。工具はそのままで、サイクルが短くなります。'),
      check: {
        question: t('CH1 finishes at 72 s, CH2 at 42 s. What happens to CH2?', 'CH1は72秒、CH2は42秒で作業が終わります。CH2はどうなりますか？'),
        options: [t('It waits 30 s at the wait code', '待ち合わせコードで30秒待つ'), t('It starts the next part right away', 'すぐ次のワークを始める'), t('It speeds CH1 up', 'CH1を速くする')],
        answer: 0,
        explain: t('It stops at the shared wait code until CH1 arrives. Moving work to CH2 removes that wait.', 'CH1が来るまで、共通の待ち合わせコードで止まります。作業をCH2へ移せば、この待ちが減ります。'),
      },
    },
    {
      title: t('Which machine does what', '機種と加工方法'),
      figure: (
        <div className="card" style={{ overflowX: 'auto' }}>
          <table className="mode-table">
            <thead>
              <tr>
                <th>{t('Mode', '加工方法')}</th>
                <th>{t('What it needs', '必要な構成')}</th>
                <th>{t('Where you find it', '主な機種')}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{t('Left/right at once', '左右同時加工')}</td>
                <td>{t('Two spindles, a turret for each', '2スピンドル＋各主軸用のタレット')}</td>
                <td>WT, WY, NTY³, NT-Flex, TW-30, JX-250 (W)</td>
              </tr>
              <tr>
                <td>{t('Upper/lower on one part', '上下同時加工')}</td>
                <td>{t('Upper and lower turrets that reach the same spindle', '同じ主軸に届く上下のタレット')}</td>
                <td>{t('WY, NTY³, and two-turret machines whose turrets reach the same spindle', 'WY、NTY³、および上下のタレットが同じ主軸に届く2タレット機')}</td>
              </tr>
              <tr>
                <td>{t('Balanced cut', 'バランスカット')}</td>
                <td>{t('Two tools on the same diameter, opposite sides', '同じ径を反対側から削る2本の工具')}</td>
                <td>{t('Two- and three-turret machines', '2タレット機・3タレット機')}</td>
              </tr>
              <tr>
                <td>{t('Superimposed', '重畳加工')}</td>
                <td>{t('A spindle that moves in X and Z and follows a turret', 'X・Zに動き、タレットに追従できる主軸')}</td>
                <td>SC-100X² (X2/Z2), NT-Flex+</td>
              </tr>
            </tbody>
          </table>
        </div>
      ),
      body: t(
        <>
          <p>Most shops know turning centers with one turret. The questions that find a Nakamura fit are about the job: how much work is on each side of the part, how long and thin it is, and how many parts a year.</p>
          <p>Next: what the software adds, and how to match a real part to a machine.</p>
        </>,
        <>
          <p>多くの工場は1タレットのターニングセンターに慣れています。中村留が合うかどうかは、ワークの表裏それぞれの作業量、細長さ、年間の数量といった「仕事」についての質問で見えてきます。</p>
          <p>次は、ソフトウェアで何が加わるか、そして実際のワークに合う機種の探し方です。</p>
        </>,
      ),
      say: t('Tell me how much work is on each end of the part and how many you make a year, and I can tell you how many turrets pay off.', 'ワークの両端の作業量と年間の数量を教えていただければ、何タレットが効果的かをご提案できます。'),
    },
  ];
  return list.map((s, i) => ({ ...s, id: CUT_STEP_IDS[i] }));
}

export default function Cutting() {
  const [STEPS] = useState(steps);
  const [n, setN] = useState(0);
  const [marks, setMarks] = useState(() => getMarks());
  const done = (i: number) => Boolean(marks[`cut:${STEPS[i].id}`]);
  const finish = (i: number) => {
    mark(`cut:${STEPS[i].id}`);
    setMarks(getMarks());
  };
  const go = (k: number) => {
    if (k > n) finish(n);
    setN(k);
    window.scrollTo({ top: 0 });
  };
  const step = STEPS[n];

  return (
    <div className="wrap" style={{ paddingBottom: 72 }}>
      <div className="page-head">
        <h1>{t('Cutting with several tools at once', '複数の工具で同時に削る')}</h1>
        <p className="lead">
          {t(
            'How a turret holds and drives its tools, then what makes Nakamura machines fast: turrets that cut at the same time, balanced cuts, and superimposed cutting. Nine short steps with clean drawings you can pause and scrub.',
            'タレットが工具をどう保持し、どう回すか。そして中村留の機械が速い理由：同時に削るタレット、バランスカット、重畳加工。一時停止やコマ送りができる図で、9つの短いステップにまとめました。',
          )}
        </p>
      </div>
      <div className="lesson">
        <ol className="lesson-steps" aria-label={t('Steps', 'ステップ')}>
          {STEPS.map((s, i) => (
            <li key={s.title} className={done(i) ? 'done' : ''}>
              <button aria-current={i === n ? 'step' : undefined} onClick={() => go(i)}>
                <span className="n">{done(i) && i !== n ? <IconCheck /> : i + 1}</span>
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
            <div key={n}>{step.figure}</div>
            <div className="lesson-text">
              <h2>{step.title}</h2>
              {step.body}
              <Say>{step.say}</Say>
              {step.check && <QuickCheck key={n} {...step.check} onSolved={() => finish(n)} />}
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
                  <Link to="/software" className="btn btn-primary" onClick={() => finish(n)}>
                    {t('On to software', 'ソフトウェアへ')}
                    <IconNext />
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
