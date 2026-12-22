import type { ElementType } from './types';
import type { ActionId } from './keymap';

/**
 * The guided first scene.
 *
 * Nobody types anything: each step writes its line into the script and the
 * card beside it says what that line is and why it looks the way it does. The
 * scene is deliberately tiny — two people, a kettle, three locations — because
 * the subject is the format, not the story.
 *
 * Bodies carry a little inline markup, read by TutorialCoach:
 *
 *   `INT.`   a literal piece of screenplay, set in the script face
 *   [Tab]    a key to press, drawn as a key cap
 *   *why*    the idea the step turns on
 */
export interface TutorialStep {
  /** The line this step writes. Null on the opening and closing cards. */
  element: { type: ElementType; text: string } | null;
  title: string;
  body: string;
  /** How you would reach this element yourself, shown as keys under the text. */
  keys?: { combo: string[]; what: string; action?: ActionId };
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    element: null,
    title: 'Let’s write a scene',
    body: 'Tap through and *Wriiter writes it for you*, one line at a time, naming each piece as it appears. Nothing here touches your own scripts.',
    keys: { combo: ['→'], what: 'next' },
  },
  {
    element: { type: 'scene_heading', text: 'INT. KITCHEN - NIGHT' },
    title: 'What a scene is',
    body: 'A scene is one unbroken run of action in *one place, at one time*. The moment either of those changes, you start a new scene. A screenplay is just a stack of them, and each one opens with a line like this.',
  },
  {
    element: null,
    title: 'Reading the heading',
    body: 'Three pieces on one line: `INT.` says we are indoors, `KITCHEN` is where, `NIGHT` is when — separated by dashes, always in capitals. It tells a crew what they have to build and when to shoot it.',
    keys: { combo: ['⌘', '1'], action: 'type1', what: 'scene heading' },
  },
  {
    element: { type: 'action', text: 'Maya stands over a kettle that refuses to boil.' },
    title: 'Action',
    body: 'What we would see and hear, in the *present tense*. Only what a camera could catch — never what someone is thinking.',
    keys: { combo: ['⌘', '2'], action: 'type2', what: 'action' },
  },
  {
    element: { type: 'character', text: 'MAYA' },
    title: 'Character cue',
    body: 'Whoever speaks next, in capitals, sitting above their line. Type a name once and Wriiter finishes it for you every time after.',
    keys: { combo: ['⌘', '3'], action: 'type3', what: 'character' },
  },
  {
    element: {
      type: 'dialogue',
      text: 'A watched pot. That is the whole problem with me.',
    },
    title: 'Dialogue',
    body: 'What they actually say, in a narrow column under their name. That column is why *one page runs about one minute* on screen.',
    keys: { combo: ['⌘', '5'], action: 'type5', what: 'dialogue' },
  },
  {
    element: { type: 'character', text: 'SAM (O.S.)' },
    title: 'Extension',
    body: '`(O.S.)` is *off screen* — Sam is nearby but out of shot. `(V.O.)` is *voice over*, a voice from outside the scene. Type `(` after a name and Wriiter offers both.',
    keys: { combo: ['('], what: 'offers V.O., O.S., CONT’D' },
  },
  {
    element: { type: 'dialogue', text: 'Then stop watching it.' },
    title: 'Back to dialogue',
    body: 'After a cue, [Enter] always gives you dialogue. That is the whole rhythm of a scene: *name, line, name, line*.',
    keys: { combo: ['Enter'], what: 'cue → dialogue' },
  },
  {
    element: { type: 'character', text: 'MAYA' },
    title: 'And back to Maya',
    body: 'A fresh cue each time someone speaks, even if we were just with them a moment ago.',
    keys: { combo: ['Enter'], what: 'dialogue → cue' },
  },
  {
    element: { type: 'parenthetical', text: '(not moving)' },
    title: 'Parenthetical',
    body: '*How* a line is said, tucked between the cue and the line. Use these sparingly — the words should mostly carry themselves.',
    keys: { combo: ['Tab'], what: 'from a finished cue' },
  },
  {
    element: { type: 'dialogue', text: 'I am conducting an experiment.' },
    title: 'The line itself',
    body: 'A parenthetical only colours the line directly beneath it. Everything after is ordinary dialogue again.',
  },
  {
    element: { type: 'scene_heading', text: 'EXT. BACK GARDEN - CONTINUOUS' },
    title: 'EXT. — outdoors',
    body: 'A new place is a new scene, so it needs a new heading. `EXT.` means outdoors; `CONTINUOUS` means we carry straight on from the moment we just left. Its rarer cousin `EST.` is an *establishing* shot — the outside of a place, shown before we go in.',
    keys: { combo: ['e'], what: 'offers EXT., EST.' },
  },
  {
    element: {
      type: 'action',
      text: 'Steam escapes a window. Nothing else in the garden moves.',
    },
    title: 'Setting the place',
    body: 'A line or two is usually enough. *Too much action* is the most common thing a first script has.',
  },
  {
    element: { type: 'scene_heading', text: 'INT./EXT. MAYA’S CAR - LATER' },
    title: 'INT./EXT. — both at once',
    body: '`INT./EXT.` is for a scene that is inside and outside at once: a car, a window, a doorway. Some writers shorten it to `I/E.` — the same thing. `LATER` tells us time has passed.',
    keys: { combo: ['i'], what: 'offers INT., INT./EXT., I/E.' },
  },
  {
    element: {
      type: 'action',
      text: 'Maya drives. Through the windscreen her street slides past.',
    },
    title: 'One more action',
    body: 'Notice you have never set a margin or picked a font. *The element decides how a line looks*, and Wriiter holds the page to industry measurements.',
  },
  {
    element: { type: 'transition', text: 'CUT TO:' },
    title: 'Transition',
    body: 'How we reach the next scene, flush to the right margin. Modern scripts need very few — *a new heading already implies a cut*.',
    keys: { combo: ['⌘', '6'], action: 'type6', what: 'transition' },
  },
  {
    element: null,
    title: 'That’s a screenplay',
    body: 'Seven element types, and [Tab] cycles the five you use every day. Keep this scene to poke at, or throw it away.',
    keys: { combo: ['⌘', '/'], action: 'shortcuts', what: 'every shortcut, any time' },
  },
];

/** Steps that actually write a line, used for the "n of m" counter. */
export const TUTORIAL_LINES = TUTORIAL_STEPS.filter((step) => step.element !== null).length;
