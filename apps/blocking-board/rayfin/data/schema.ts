import { AppMarker } from './AppMarker.js';
import { BlockingRecord } from './BlockingRecord.js';
import { Person } from './Person.js';
import { Swatch } from './Swatch.js';
import { SweaterPlan } from './SweaterPlan.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  Swatch: Swatch;
  SweaterPlan: SweaterPlan;
  BlockingRecord: BlockingRecord;
};

export const schema = [Person, AppMarker, Swatch, SweaterPlan, BlockingRecord];
