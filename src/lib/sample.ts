import { element } from './types';
import type { Script } from './types';

/** A scene to look at while the editor is being built. */
export const sampleScript: Script = {
  title: 'Harbor Motel',
  author: 'Max',
  basedOn: '',
  sceneNumbers: false,
  elements: [
    element('scene_heading', 'INT. HARBOR MOTEL - ROOM 12 - NIGHT'),
    element(
      'action',
      "Rain needles the window. ELENA VOSS (40s, coat still on) stands over an open suitcase she hasn't touched in an hour.",
    ),
    element('character', 'ELENA'),
    element('dialogue', "I'm not asking you to forgive it."),
    element(
      'action',
      "A long beat. DANNY (30s) doesn't look up from the phone he isn't using.",
    ),
    element('character', 'DANNY'),
    element('parenthetical', '(quietly)'),
    element('dialogue', 'Then what are you asking?'),
    element('character', 'ELENA'),
    element('dialogue', "Ten minutes. Then I'm gone and you can tell them whatever you need to."),
    element(
      'action',
      'Danny sets the phone face-down. Outside, a truck drags its headlights across the ceiling.',
    ),
    element('character', 'DANNY'),
    element('dialogue', 'They already know, Elena.'),
    element('action', 'She stops folding.'),
    element('transition', 'CUT TO:'),
    element('scene_heading', 'EXT. HARBOR MOTEL - PARKING LOT - CONTINUOUS'),
    element(
      'action',
      "Wet asphalt. A payphone nobody has used in a decade. Elena's headlights swing wide and keep going.",
    ),
    element('scene_heading', 'INT. ELENA\'S CAR - MOVING - NIGHT'),
    element(
      'action',
      'Wipers on their fastest setting and still losing. Elena drives the way people drive when they have decided something.',
    ),
    element('character', 'ELENA'),
    element('parenthetical', '(to herself)'),
    element('dialogue', 'Thirty miles. That is all it is.'),
    element(
      'action',
      'The phone on the passenger seat lights up. DANNY. She watches it ring itself out and does not touch it.',
    ),
    element('transition', 'CUT TO:'),
    element('scene_heading', 'INT. THE ANCHOR DINER - DAWN'),
    element(
      'action',
      'Fluorescent light with nothing to be ashamed of. MARGUERITE (60s, an apron she has owned longer than the building) looks up before the bell finishes.',
    ),
    element('character', 'MARGUERITE'),
    element('dialogue', 'Well. Look what the weather dragged in.'),
    element('character', 'ELENA'),
    element('dialogue', 'Coffee. Please.'),
    element(
      'action',
      'Marguerite pours without measuring and sets it down like a verdict.',
    ),
    element('character', 'MARGUERITE'),
    element(
      'dialogue',
      "You know, I have been standing behind this counter for thirty-one years, and in all that time I have learned exactly one thing worth repeating, which is that people do not come in here at five in the morning because they are hungry. They come in because the alternative is sitting somewhere quiet with a decision they have already made. You made yours somewhere around the county line, I would guess. The only question left is whether you are going to say it out loud to someone who is not me, and whether you are going to do it before the sun comes up or after, because after is always harder, and I have watched a great many people choose after.",
    ),
    element('action', 'Elena wraps both hands around the cup.'),
    element('character', 'ELENA'),
    element('dialogue', 'That is a lot of words before six.'),
    element('character', 'MARGUERITE'),
    element('dialogue', 'I have had thirty-one years to shorten it. It has not taken.'),
    element('transition', 'CUT TO:'),
    element('scene_heading', 'EXT. FERRY TERMINAL - DAY'),
    element(
      'action',
      'Gulls, diesel, a queue of cars breathing in the cold. Elena stands at the rail with a ticket she has not looked at since she bought it.',
    ),
    element('character', 'DANNY'),
    element(
      'dialogue',
      'I am not here to stop you.',
    ),
    element(
      'action',
      'She does not turn around. Behind them the 6:40 sounds its horn, patient and enormous.',
    ),
    element('character', 'ELENA'),
    element('dialogue', 'Then why are you here?'),
    element('character', 'DANNY'),
    element('parenthetical', '(after a moment)'),
    element('dialogue', 'So you would not have to do it alone.'),
    element('action', 'The ramp begins to lift.'),
    element('transition', 'FADE OUT.'),
  ],
};
