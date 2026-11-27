import { useState } from 'react';
import { Link } from 'react-router-dom';
import MachineDiagram, { specFromConfig } from '../components/MachineDiagram';
import QuickCheck, { type QuickCheckProps } from '../components/QuickCheck';
import { IconCheck, IconNext, IconPrev } from '../components/icons';
import { MODEL_BY_ID } from '../data/models';
import { getLessonDone, markLesson } from '../lib/storage';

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

const STEPS: Step[] = [
  {
    title: 'It’s a front view',
    model: 'wt-100v',
    focus: ['spindles'],
    body: (
      <>
        <p>
          Every drawing looks at the machine from the front. The left spindle (L) is the main
          spindle. Most machines also have an opposed right spindle (R) that takes the part for back-side work.
        </p>
        <p>The dash-dot line through both chucks is the spindle centerline. Everything cuts toward that line.</p>
      </>
    ),
    check: {
      question: 'Which spindle is the main spindle?',
      options: ['Left (L)', 'Right (R)'],
      answer: 0,
      explain: 'The left spindle does the first operation. The right spindle picks the part up for the back side.',
    },
  },
  {
    title: 'Turrets are channels',
    model: 'nty3-150v',
    focus: ['units'],
    body: (
      <>
        <p>
          A turret is drawn as the tall turret head with its tool stations, a short neck, and the housing box. The tool at the
          end of the head points at the centerline.
        </p>
        <p>
          Each unit runs on its own control channel: <strong>CH1</strong>, <strong>CH2</strong>, <strong>CH3</strong>. On the
          three-turret NTY³, CH1 and CH2 are on top and CH3 is underneath. On tool-spindle (ATC) machines the tool spindle is CH1.
        </p>
      </>
    ),
    check: {
      question: 'How many channels does this machine have?',
      options: ['2', '3', '4'],
      answer: 1,
      explain: 'CH1 and CH2 on top, CH3 below. Three turrets, three channels.',
    },
  },
  {
    title: 'X, Z and Y',
    model: 'wy-150v',
    focus: ['CH1'],
    motion: 'CH1.X',
    play: [
      { label: <span className="ax ax-x">X1</span>, focus: ['CH1.X'], motion: 'CH1.X' },
      { label: <span className="ax ax-z">Z1</span>, focus: ['CH1.Z'], motion: 'CH1.Z' },
      { label: <span className="ax ax-y">Y1</span>, focus: ['CH1.Y'], motion: 'CH1.Y' },
    ],
    body: (
      <>
        <p>
          {X} moves the tool toward or away from the centerline, so it sets the diameter. {Z} moves along the centerline. {Y} moves the
          tool off-center, at right angles to both, so a turret can mill flats, slots and off-center holes.
        </p>
        <p>
          The colors stay the same everywhere in this app: {X} red, {Y} green, {Z} blue, and orange for <span className="ax ax-b">B</span>{' '}
          (rotation). The number after the letter is the channel: X1 belongs to CH1.
        </p>
      </>
    ),
  },
  {
    title: 'Star or cross',
    model: 'wt-100v',
    focus: ['CH1', 'CH2'],
    body: (
      <>
        <p>
          A three-arrow <strong>star</strong> next to a turret means it has {X}, {Y} and {Z}. A <strong>cross</strong> means {X} and{' '}
          {Z} only.
        </p>
        <p>Here the upper turret has the star and the lower turret has the cross. That is the WT layout: Y on the top turret only.</p>
      </>
    ),
    check: {
      question: 'Which turret on this machine has a Y-axis?',
      options: ['Upper (CH1)', 'Lower (CH2)', 'Both'],
      answer: 0,
      explain: 'WT = Y on the Top turret. A WY machine would have the star on both turrets.',
    },
  },
  {
    title: 'Which side',
    model: 'wy-150v',
    focus: ['CH1', 'CH2'],
    alt: { label: 'Compare with the WT-100V', model: 'wt-100v', focus: ['CH1', 'CH2'] },
    body: (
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
      </>
    ),
    check: {
      question: 'On the WY-150V, which spindle does the lower turret work on?',
      options: ['Left (L)', 'Right (R)'],
      answer: 0,
      explain: 'Lower turret on the left, upper turret on the right. It is the opposite of a WT.',
    },
  },
  {
    title: 'B1: the swivel',
    model: 'jx-200',
    focus: ['CH1.B1'],
    motion: 'B1',
    alt: { label: 'Show the NTJ-100 instead', model: 'ntj-100', focus: ['CH1.B1'], motion: 'B1' },
    body: (
      <>
        <p>
          <span className="ax ax-b">B1</span> is a rotary axis, always at the top middle. On the tool-spindle machines (JX, MX, RX,
          NTRX) the tool spindle swivels on B1, so one tool can cut at any angle.
        </p>
        <p>On the NTJ-100 and Super NTJ the whole upper turret swivels instead. Those are the only turrets with B1.</p>
      </>
    ),
    check: {
      question: 'On the NTJ-100, what swivels on B1?',
      options: ['A tool spindle', 'The upper turret', 'The right spindle'],
      answer: 1,
      explain: 'NTJ = the turret that tilts. There is no ATC tool spindle on the NTJ.',
    },
  },
  {
    title: 'B2: the right spindle travels',
    model: 'wy-150v',
    focus: ['B2'],
    motion: 'B2',
    body: (
      <>
        <p>
          The right spindle slides along Z to meet the left spindle and take the part. The General Catalog calls this travel{' '}
          <span className="ax ax-z">B2</span> (“B2-axis slide travel”).
        </p>
        <p>Other sheets name the same movement differently: “B” on some spec sheets and on the SC sub spindle, and “RZ” on the TW-30.</p>
      </>
    ),
  },
  {
    title: 'X3: the right spindle moves in X',
    model: 'jx-50',
    focus: ['X3'],
    motion: 'X3',
    body: (
      <>
        <p>
          On three machines the right spindle can also move in X: <strong>JX-50</strong>, <strong>SC-100X²</strong> and{' '}
          <strong>NT-Flex+</strong>. That axis is <span className="ax ax-x">X3</span>.
        </p>
        <p>
          It lets the right spindle line up with a tool on its own while another tool keeps cutting on the left. Nakamura calls that
          superimposed machining.
        </p>
      </>
    ),
    check: {
      question: 'Which of these has X3 on the right spindle?',
      options: ['WY-150V', 'JX-50', 'NTJ-100'],
      answer: 1,
      explain: 'JX-50, SC-100X² and NT-Flex+ are the three X3 machines.',
    },
  },
  {
    title: 'Numbers follow channels',
    model: 'nty3-150v',
    focus: ['CH3'],
    body: (
      <>
        <p>
          An axis number belongs to its channel, so <span className="ax ax-x">X3</span> doesn’t always mean the right spindle. On the
          NTY³ the third turret’s axes are X3, Y3 and Z3. On the JX-250W the optional left lower turret uses X3/Y3/Z3 too.
        </p>
        <p>When in doubt, read the axis list of the exact machine. Every model page in the lineup has one.</p>
      </>
    ),
  },
];

export default function Basics() {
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
        <h1>How to read a layout</h1>
        <p className="lead">Nine short steps, with the same drawings and colors as the rest of the app.</p>
      </div>
      <div className="lesson">
        <ol className="lesson-steps" aria-label="Steps">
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
                        Move {pl.label}
                      </button>
                    ))}
                  </div>
                )}
                {step.alt && (
                  <div className="legend">
                    <button className="legend-chip" aria-pressed={useAlt} onClick={() => setUseAlt((a) => !a)}>
                      {useAlt ? `Back to ${MODEL_BY_ID[step.model].name}` : step.alt.label}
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
                  Back
                </button>
                {n < STEPS.length - 1 ? (
                  <button className="btn btn-primary" onClick={() => go(n + 1)}>
                    Next step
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
                    Start practicing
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
