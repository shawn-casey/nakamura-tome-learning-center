import { t } from '../../i18n';

export interface ModeInfo {
  id: 'pick' | 'type' | 'build' | 'hunt';
  title: string;
  blurb: string;
  icon: string; // model id used for the card illustration
}

/** Read at render time, so the titles follow the language switch. */
export const modes = (): ModeInfo[] => [
  {
    id: 'pick',
    title: t('Name the machine', '機種を選ぶ'),
    blurb: t('See a layout, then select every machine that can have it.', '構成図を見て、その構成に該当する機種をすべて選びます（オプションを含む）。'),
    icon: 'wt-100v',
  },
  {
    id: 'type',
    title: t('Name from memory', '機種名を答える'),
    blurb: t(
      'See a layout, then type every machine that has it. Close spellings count.',
      '構成図を見て、該当する機種名をすべて入力します。多少の表記ゆれは正解として扱います。',
    ),
    icon: 'nty3-150v',
  },
  {
    id: 'build',
    title: t('Build the layout', '構成を組み立てる'),
    blurb: t('Get a model name, then build its layout from turrets, axes and spindles.', '機種名を見て、タレット・軸・主軸を選び、その構成を組み立てます。'),
    icon: 'jx-200',
  },
  {
    id: 'hunt',
    title: t('Feature questions', '特徴クイズ'),
    blurb: t(
      'Which one has X3, which turret swivels on B1, which takes parts catcher T.',
      'X3があるのはどれ？ B1軸で旋回するタレットは？ パーツキャッチャTを付けられるのは？',
    ),
    icon: 'ntj-100',
  },
];
