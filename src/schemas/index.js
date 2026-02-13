import ptsd from './ptsd.json';
import back from './back.json';
import tinnitus from './tinnitus.json';

export const schemas = {
  ptsd,
  back,
  tinnitus,
};

export const schemaList = [
  { id: 'ptsd', title: 'PTSD', description: 'Post Traumatic Stress Disorder' },
  { id: 'back', title: 'Back (Thoracolumbar Spine)', description: 'Musculoskeletal — Spine Conditions' },
  { id: 'tinnitus', title: 'Tinnitus / Hearing Loss', description: 'Ear Conditions including Tinnitus' },
];

export function getSchema(id) {
  return schemas[id] || null;
}
