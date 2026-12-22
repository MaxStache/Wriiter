/** The seven element types a screenplay is made of. */
export type ElementType =
  | 'scene_heading'
  | 'action'
  | 'character'
  | 'parenthetical'
  | 'dialogue'
  | 'transition'
  | 'shot';

export interface ScriptElement {
  id: string;
  type: ElementType;
  text: string;
  /**
   * On a character cue: this speech plays beside the one before it, printed
   * in two columns. Meaningless on any other element type.
   */
  dual?: boolean;
}

export interface Script {
  title: string;
  author: string;
  /** "Based on the novel by…", printed under the byline when set. */
  basedOn: string;
  /** Number scenes in the exported PDF — a shooting-script convention. */
  sceneNumbers: boolean;
  elements: ScriptElement[];
}

let counter = 0;

/** Element ids only need to be unique within a session — they are never persisted as identity. */
export function newId(): string {
  counter += 1;
  return `e${counter.toString(36)}${Date.now().toString(36)}`;
}

export function element(type: ElementType, text: string): ScriptElement {
  return { id: newId(), type, text };
}
