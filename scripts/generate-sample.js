import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { writeFileSync } from 'fs';

async function generateSampleRecord() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  // Page 1: Progress Note
  let page = doc.addPage([612, 792]);
  let y = 740;

  page.drawText('VETERANS HEALTH ADMINISTRATION', {
    x: 50, y, size: 14, font: bold, color: rgb(0, 0, 0),
  });
  y -= 18;
  page.drawText('Progress Note — Mental Health', {
    x: 50, y, size: 12, font: bold, color: rgb(0.2, 0.2, 0.5),
  });
  y -= 25;

  const lines = [
    'Patient: [REDACTED]    DOB: [REDACTED]    SSN: [REDACTED]',
    'Date of Visit: 2024-08-15    Provider: Dr. Sarah Mitchell, PsyD',
    'Location: VA Medical Center, Mental Health Clinic',
    '',
    'CHIEF COMPLAINT:',
    'Veteran presents for follow-up evaluation of PTSD symptoms. Reports ongoing',
    'nightmares, hypervigilance, and difficulty in social situations.',
    '',
    'HISTORY OF PRESENT ILLNESS:',
    'This is a 38-year-old male veteran with a history of two combat deployments to',
    'Afghanistan (2009-2010, 2012-2013). He was first diagnosed with PTSD (ICD-10:',
    'F43.10) in March 2015 following an intake evaluation at this facility. The veteran',
    'reports that his symptoms began during his second deployment after his vehicle was',
    'struck by an IED, resulting in the death of two fellow service members.',
    '',
    'The veteran describes recurrent, involuntary, and intrusive distressing memories',
    'of the IED incident occurring 3-4 times per week. He reports recurrent distressing',
    'dreams approximately 4-5 nights per week, often waking in a cold sweat. He',
    'experiences dissociative reactions (flashbacks) when exposed to loud unexpected',
    'noises or when driving past debris on the roadway. He reports intense psychological',
    'distress and marked physiological reactions (rapid heartbeat, sweating) when',
    'exposed to cues resembling the traumatic event.',
    '',
    'AVOIDANCE SYMPTOMS:',
    'The veteran actively avoids discussing the traumatic event and becomes visibly',
    'distressed when asked about details. He avoids driving on highways and avoids',
    'crowded public spaces. He has not attended any social gatherings in over a year.',
    '',
    'NEGATIVE ALTERATIONS IN COGNITION AND MOOD:',
    'Reports persistent and exaggerated negative beliefs about himself, stating "I',
    'should have seen the IED" and "I don\'t deserve to have survived." He describes',
    'persistent negative emotional state, predominantly feelings of guilt and anger.',
    'He reports markedly diminished interest in activities he previously enjoyed,',
    'including fishing and woodworking. He describes feelings of detachment and',
    'estrangement from his wife and children. Reports persistent inability to',
    'experience positive emotions, stating "I can\'t remember the last time I felt happy."',
  ];

  for (const line of lines) {
    if (y < 60) {
      page = doc.addPage([612, 792]);
      y = 740;
    }
    page.drawText(line, {
      x: 50, y, size: 9, font: line === line.toUpperCase() && line.includes(':') ? bold : font,
      color: rgb(0, 0, 0),
    });
    y -= 13;
  }

  // Page 2: Continuation
  page = doc.addPage([612, 792]);
  y = 740;

  const page2Lines = [
    'ALTERATIONS IN AROUSAL AND REACTIVITY:',
    'Veteran reports irritable behavior and frequent angry outbursts, particularly',
    'directed at family members. His wife reports he has punched walls on two occasions',
    'in the past month. He demonstrates hypervigilance, constantly scanning his',
    'environment and sitting with his back to walls in public. He reports an exaggerated',
    'startle response to unexpected loud noises. Reports significant problems with',
    'concentration, unable to read more than a few pages at a time. Reports chronic',
    'sleep disturbance, averaging 3-4 hours of fragmented sleep per night.',
    '',
    'ADDITIONAL SYMPTOMS:',
    'Depressed mood present most days. Anxiety is persistent and interferes with daily',
    'activities. Reports chronic sleep impairment. Mild memory loss noted — forgets',
    'appointments and names of acquaintances. Disturbances of motivation and mood are',
    'significant. Reports difficulty in establishing and maintaining effective work and',
    'social relationships — has been fired from two jobs in the past year due to',
    'conflicts with coworkers. Reports difficulty adapting to stressful circumstances.',
    'Denies current suicidal ideation, but reports passive thoughts of death.',
    'Denies homicidal ideation. Denies hallucinations or delusions.',
    '',
    'COMORBID DIAGNOSES:',
    'Major Depressive Disorder, recurrent, moderate (F33.1)',
    'Generalized Anxiety Disorder (F41.1)',
    'It is not possible to differentiate which symptoms are attributable to each',
    'diagnosis as there is significant overlap between the conditions.',
    '',
    'STRESSOR INFORMATION:',
    'Primary stressor is related to the veteran\'s fear of hostile military activity.',
    'The veteran was a vehicle gunner during convoy operations in Helmand Province,',
    'Afghanistan. On March 15, 2012, his vehicle was struck by an IED. Two members',
    'of his team were killed in the blast. The veteran sustained a mild TBI and',
    'shrapnel injuries. He continued to serve in combat operations for an additional',
    '6 months following this incident.',
    '',
    'MENTAL STATUS EXAMINATION:',
    'Appearance: Casually dressed, adequate hygiene',
    'Behavior: Hypervigilant, restless, poor eye contact',
    'Speech: Normal rate, monotone',
    'Mood: "Angry and tired"',
    'Affect: Constricted, congruent with mood',
    'Thought Process: Linear, goal-directed',
    'Thought Content: No SI/HI, no delusions',
    'Cognition: Oriented x4, mild concentration difficulties',
    'Insight/Judgment: Fair/Fair',
    '',
    'OCCUPATIONAL AND SOCIAL IMPAIRMENT:',
    'The veteran demonstrates occupational and social impairment with deficiencies in',
    'most areas, including work, family relations, judgment, thinking, and mood. He has',
    'been unable to maintain steady employment. His marriage is significantly strained.',
    'He has withdrawn from all friendships. His ability to perform routine daily',
    'activities is impaired by hypervigilance and sleep deprivation.',
    '',
    'PLAN:',
    'Continue Cognitive Processing Therapy, weekly sessions',
    'Continue Sertraline 150mg daily',
    'Continue Prazosin 5mg at bedtime for nightmares',
    'Follow-up in 4 weeks',
    '',
    'Electronically signed by: Dr. Sarah Mitchell, PsyD',
    'Date: 08/15/2024',
  ];

  for (const line of page2Lines) {
    if (y < 60) {
      page = doc.addPage([612, 792]);
      y = 740;
    }
    page.drawText(line, {
      x: 50, y, size: 9, font: line === line.toUpperCase() && line.includes(':') ? bold : font,
      color: rgb(0, 0, 0),
    });
    y -= 13;
  }

  const bytes = await doc.save();
  writeFileSync('public/sample-ptsd-record.pdf', bytes);
  console.log('Created: public/sample-ptsd-record.pdf');
}

generateSampleRecord().catch(console.error);
