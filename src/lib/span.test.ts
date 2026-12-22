import { describe, expect, it } from 'vitest';
import { coveredRanges, isCollapsed, orderSpan, spanElements, spanToText } from './span';
import { element } from './types';

const elements = [
  element('scene_heading', 'INT. ROOM - NIGHT'),
  element('action', 'She stops folding.'),
  element('character', 'ELENA'),
  element('dialogue', 'They already know.'),
];
const [heading, action, cue, dialogue] = elements;

function span(a: string, ao: number, f: string, fo: number) {
  return { anchorId: a, anchorOffset: ao, focusId: f, focusOffset: fo };
}

describe('orderSpan', () => {
  it('leaves a forwards selection alone', () => {
    expect(orderSpan(elements, span(action.id, 2, dialogue.id, 5))).toEqual({
      startId: action.id,
      startOffset: 2,
      endId: dialogue.id,
      endOffset: 5,
    });
  });

  it('flips a selection dragged upwards', () => {
    expect(orderSpan(elements, span(dialogue.id, 5, action.id, 2))).toEqual({
      startId: action.id,
      startOffset: 2,
      endId: dialogue.id,
      endOffset: 5,
    });
  });

  it('flips a backwards selection inside one element', () => {
    expect(orderSpan(elements, span(action.id, 9, action.id, 3))?.startOffset).toBe(3);
  });

  it('returns nothing for elements that are gone', () => {
    expect(orderSpan(elements, span('missing', 0, action.id, 1))).toBeNull();
  });
});

describe('coveredRanges', () => {
  it('trims the ends and takes the middle whole', () => {
    const range = orderSpan(elements, span(heading.id, 5, dialogue.id, 4))!;
    expect(coveredRanges(elements, range)).toEqual([
      { id: heading.id, start: 5, end: heading.text.length },
      { id: action.id, start: 0, end: action.text.length },
      { id: cue.id, start: 0, end: cue.text.length },
      { id: dialogue.id, start: 0, end: 4 },
    ]);
  });

  it('handles a selection inside a single element', () => {
    const range = orderSpan(elements, span(action.id, 4, action.id, 9))!;
    expect(coveredRanges(elements, range)).toEqual([{ id: action.id, start: 4, end: 9 }]);
  });

  it('knows when nothing is selected', () => {
    const range = orderSpan(elements, span(action.id, 3, action.id, 3))!;
    expect(isCollapsed(range)).toBe(true);
  });
});

describe('copying a span', () => {
  it('keeps each element its own type', () => {
    const range = orderSpan(elements, span(cue.id, 0, dialogue.id, dialogue.text.length))!;
    expect(spanElements(elements, range).map((el) => [el.type, el.text])).toEqual([
      ['character', 'ELENA'],
      ['dialogue', 'They already know.'],
    ]);
  });

  it('gives copied elements fresh ids', () => {
    const range = orderSpan(elements, span(cue.id, 0, cue.id, 5))!;
    expect(spanElements(elements, range)[0].id).not.toBe(cue.id);
  });

  it('writes text a screenplay reader would recognise', () => {
    const range = orderSpan(elements, span(action.id, 0, dialogue.id, dialogue.text.length))!;
    // Blank line before the cue, none between the cue and its dialogue.
    expect(spanToText(elements, range)).toBe(
      'She stops folding.\n\nELENA\nThey already know.',
    );
  });

  it('copies a partial selection verbatim', () => {
    const range = orderSpan(elements, span(action.id, 4, action.id, 9))!;
    expect(spanToText(elements, range)).toBe('stops');
  });
});
