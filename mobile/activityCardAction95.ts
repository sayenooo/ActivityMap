import {activityCardFacts89} from './activityCardFacts89.ts';
import type {CardFactsInput89} from './activityCardFacts89.ts';

export type CardAction95={
  label:'Check registration'|'View details';
  tone:'available'|'neutral';
  hint:string;
};

/**
 * v95: presentation only. An open sign-up permits checking Details, not
 * automatic Join or a guarantee that the server has room for a user.
 */
export function activityCardAction95(activity:CardFactsInput89,now:number):CardAction95{
  const facts=activityCardFacts89(activity,now);
  if(facts.statusTone==='open'&&facts.statusLabel==='Registration open'){
    return {
      label:'Check registration',
      tone:'available',
      hint:'Opens activity details to review current participation and join separately.',
    };
  }
  return {
    label:'View details',
    tone:'neutral',
    hint:'Opens activity details. Registration is not guaranteed.',
  };
}
