export interface ModeInfo {
  id: 'pick' | 'type' | 'build' | 'hunt';
  title: string;
  blurb: string;
  icon: string; // model id used for the card illustration
}

export const MODES: ModeInfo[] = [
  { id: 'pick', title: 'Name the machine', blurb: 'See a layout, then select every machine that can have it.', icon: 'wt-100v' },
  { id: 'type', title: 'Name from memory', blurb: 'See a layout, then type every machine that has it. Close spellings count.', icon: 'nty3-150v' },
  { id: 'build', title: 'Build the layout', blurb: 'Get a model name, then build its layout from turrets, axes and spindles.', icon: 'jx-200' },
  { id: 'hunt', title: 'Feature questions', blurb: 'Which one has X3, which turret swivels on B1, which takes parts catcher T.', icon: 'ntj-100' },
];
