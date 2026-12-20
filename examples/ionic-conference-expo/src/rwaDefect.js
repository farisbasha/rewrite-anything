// Planted defects for the proof (examples/ionic-conference-expo/defects.json, fixed in
// packs/ionic-to-expo/proof/PREREG.md). build.sh writes rwaDefectId.js with the id of RWA_DEFECT; the faithful build writes
// an empty id and every check below is false. Each id is used once, in the component that draws the thing it changes.
import { RWA_DEFECT_ID } from './rwaDefectId';

export const defect = (name) => RWA_DEFECT_ID === name;
