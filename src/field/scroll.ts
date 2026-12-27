/** Maps scroll position to the stage number: 0 name, 1 figure, 2 sequence, 3 plate, 4 rest. */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Field, FormName } from './field';

interface Change { form: Exclude<FormName, 'name'>; start: string; end: string }

// Each change starts as the next form's box comes into view and ends once it's in place.
const wide: Change[] = [
  { form: 'figure', start: 'top 96%', end: 'top 14%' },
  { form: 'sequence', start: 'top 112%', end: 'center 58%' },
  { form: 'plate', start: 'top 104%', end: 'center 56%' },
  { form: 'rest', start: 'top 125%', end: 'bottom 100%' },
];
const narrow: Change[] = [
  { form: 'figure', start: 'top 92%', end: 'top 18%' },
  { form: 'sequence', start: 'top 115%', end: 'center 60%' },
  { form: 'plate', start: 'top 110%', end: 'center 60%' },
  { form: 'rest', start: 'top 125%', end: 'bottom 100%' },
];

export function connectScroll(field: Field): void {
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add({ narrow: '(max-width: 860px)', wide: '(min-width: 861px)' }, (context) => {
    const changes = context.conditions?.narrow ? narrow : wide;
    const triggers: ScrollTrigger[] = [];
    // The changes never overlap, so the stage is the sum of their progress. That makes it a
    // function of scroll position alone, whichever direction the visitor came from.
    const update = () => { field.targetStage = triggers.reduce((sum, t) => sum + t.progress, 0); };
    for (const { form, start, end } of changes) {
      triggers.push(ScrollTrigger.create({
        trigger: `[data-form="${form}"]`, start, end, onUpdate: update, onRefresh: update,
      }));
    }
    update();
  });
  ScrollTrigger.addEventListener('refreshInit', () => field.resize());
  field.stage = field.targetStage;
}
