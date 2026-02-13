import { PDFDocument } from 'pdf-lib';

/**
 * Field mapping: our schema field IDs → VA PTSD Review PDF field names.
 *
 * The VA form has 157 fields with names like:
 *   PUBLICDBQPSYCHPTSDREVIEW_170_NAMEOFPATIENTVETERAN
 *   RG_Section_1_1_YesNo  (radio group)
 *   PUBLICDBQPSYCHPTSDREVIEW_120_DEPRESSEDMOOD  (checkbox)
 *
 * This mapping connects our structured analysis output to those exact fields.
 */

// ── Text field mappings: schemaFieldId → PDF field name ──
const TEXT_FIELD_MAP = {
  // Patient info
  patient_name: 'PUBLICDBQPSYCHPTSDREVIEW_170_NAMEOFPATIENTVETERAN',
  exam_date: 'PUBLICDBQPSYCHPTSDREVIEW_172_DATEOFEXAMINATION',

  // Diagnosis 1
  diagnosis_1_icd: 'PUBLICDBQPSYCHPTSDREVIEW_15_ICDCODE',
  diagnosis_1_name: 'PUBLICDBQPSYCHPTSDREVIEW_16_2AMENTALDISORDERSDIAGNOSIS1',
  diagnosis_1_comments: 'PUBLICDBQPSYCHPTSDREVIEW_167_COMMENTSIFANY',

  // Diagnosis 2
  diagnosis_2_name: 'PUBLICDBQPSYCHPTSDREVIEW_19_MENTALDISORDERSDIAGNOSIS2',
  diagnosis_2_icd: 'PUBLICDBQPSYCHPTSDREVIEW_17_ICDCODE',
  diagnosis_2_comments: 'PUBLICDBQPSYCHPTSDREVIEW_168_COMMENTSIFANY',

  // Diagnosis 3
  diagnosis_3_name: 'PUBLICDBQPSYCHPTSDREVIEW_22_MENTALDISORDERSDIAGNOSIS3',
  diagnosis_3_icd: 'PUBLICDBQPSYCHPTSDREVIEW_20_ICDCODE',
  diagnosis_3_comments: 'PUBLICDBQPSYCHPTSDREVIEW_169_COMMENTSIFANY',

  // Additional diagnoses
  additional_diagnoses: 'PUBLICDBQPSYCHPTSDREVIEW_28_IFADDITIONALDIAGNOSESDESCRIBEUSINGABOVEFORMAT',

  // Medical diagnosis
  medical_diagnosis: 'PUBLICDBQPSYCHPTSDREVIEW_29_2BMEDICALDIAGNOSESRELEVANTTOTHEUNDERSTANDINGORMANA',
  medical_diagnosis_icd: 'PUBLICDBQPSYCHPTSDREVIEW_30_ICDCODE',
  medical_diagnosis_comments: 'PUBLICDBQPSYCHPTSDREVIEW_31_COMMENTSIFANY',

  // Differentiation
  differentiation_no_reason: 'PUBLICDBQPSYCHPTSDREVIEW_37_IFNOPROVIDEREASON',
  differentiation_yes_list: 'PUBLICDBQPSYCHPTSDREVIEW_38_IFYESLISTWHICHSYMPTOMSAREATTRIBUTABLETOEACHDIAGNOS',
  behavioral_change_due_to_tbi_comments: 'PUBLICDBQPSYCHPTSDREVIEW_42_COMMENTSIFANY',
  differentiate_tbi_no_reason: 'PUBLICDBQPSYCHPTSDREVIEW_46_IFNOPROVIDEREASON',
  differentiate_tbi_yes_list: 'PUBLICDBQPSYCHPTSDREVIEW_47_IFYESLISTWHICHSYMPTOMSAREATTRIBUTABLETOTBIANDWHICH',

  // Impairment differentiation
  differentiate_impairment_no_reason: 'PUBLICDBQPSYCHPTSDREVIEW_58_IFNOPROVIDEREASON',
  differentiate_impairment_yes_list: 'PUBLICDBQPSYCHPTSDREVIEW_59_IFYESLISTWHICHOCCUPATIONALANDSOCIALIMPAIRMENTISATT',
  differentiate_impairment_tbi_no_reason: 'PUBLICDBQPSYCHPTSDREVIEW_63_IFNOPROVIDEREASON',
  differentiate_impairment_tbi_yes_list: 'PUBLICDBQPSYCHPTSDREVIEW_64_IFYESLISTWHICHIMPAIRMENTISATTRIBUTABLETOTBIANDWHIC',

  // Section II — Clinical Findings
  evidence_list: 'PUBLICDBQPSYCHPTSDREVIEW_78_PLEASEIDENTIFYTHEEVIDENCEREVIEWEDEGSERVICETREATMEN',
  social_marital_family_history: 'PUBLICDBQPSYCHPTSDREVIEW_79_2ARELEVANTSOCIALMARITALFAMILYHISTORY',
  occupational_educational_history: 'PUBLICDBQPSYCHPTSDREVIEW_80_2BRELEVANTOCCUPATIONALANDEDUCATIONALHISTORY',
  mental_health_history: 'PUBLICDBQPSYCHPTSDREVIEW_81_2CRELEVANTMENTALHEALTHHISTORYTOINCLUDEPRESCRIBEDME',
  legal_behavioral_history: 'PUBLICDBQPSYCHPTSDREVIEW_82_2DRELEVANTLEGALANDBEHAVIORALHISTORY',
  substance_abuse_history: 'PUBLICDBQPSYCHPTSDREVIEW_83_2ERELEVANTSUBSTANCEABUSEHISTORY',
  other_history: 'PUBLICDBQPSYCHPTSDREVIEW_84_2FOTHERIFANY',

  // Behavioral observations and other
  behavioral_observations_text: 'PUBLICDBQPSYCHPTSDREVIEW_151_BEHAVIORALOBSERVATIONS',
  other_symptoms_description: 'PUBLICDBQPSYCHPTSDREVIEW_154_IFYESDESCRIBE',
  competency_no_explanation: 'PUBLICDBQPSYCHPTSDREVIEW_165_IFNOSPECIFYEACHINJURYORDISEASERESULTINGININCOMPETE',
  remarks: 'PUBLICDBQPSYCHPTSDREVIEW_166_REMARKSINCLUDINGANYTESTINGRESULTSIFANY',

  // Examiner info
  examiner_signature: 'PUBLICDBQPSYCHPTSDREVIEW_185_3AEXAMINERSSIGNATURE',
  examiner_name: 'PUBLICDBQPSYCHPTSDREVIEW_186_3BEXAMINERSPRINTEDNAMEANDTITLEEGMDDODDSDMDPHDPSYDN',
  examiner_specialty: 'PUBLICDBQPSYCHPTSDREVIEW_187_3CEXAMINERSAREAOFPRACTICESPECIALTYEGCARDIOLOGYORTH',
  date_signed: 'PUBLICDBQPSYCHPTSDREVIEW_188_3DDATESIGNED',
  examiner_phone: 'PUBLICDBQPSYCHPTSDREVIEW_189_3EEXAMINERSPHONEFAXNUMBERS',
  npi_number: 'PUBLICDBQPSYCHPTSDREVIEW_190_3FNATIONALPROVIDERIDENTIFIERNPINUMBER',
  medical_license: 'PUBLICDBQPSYCHPTSDREVIEW_191_3GMEDICALLICENSENUMBERANDSTATE',
  examiner_address: 'PUBLICDBQPSYCHPTSDREVIEW_192_3HEXAMINERSADDRESS',
};

// ── Radio group mappings: schemaFieldId → { pdfFieldName, optionMap } ──
// The optionMap translates our schema option text to the PDF's actual radio option values.
// These values were discovered by calling field.getOptions() on the VA PDF.
const RADIO_FIELD_MAP = {
  has_diagnosis: {
    pdfField: 'RG_Section_1_1_YesNo',
    optionMap: { 'Yes': 'Yes', 'No': 'No' },
  },
  differentiation_possible: {
    pdfField: 'RG_1_3A_YesNo',
    optionMap: { 'Yes': 'Yes', 'No': 'No' },
  },
  has_tbi_diagnosis: {
    pdfField: 'RG_1_3B_YesNoNot',
    optionMap: { 'Yes': 'Yes', 'No': 'No', 'Not applicable': 'Not applicable' },
  },
  behavioral_change_due_to_tbi: {
    pdfField: 'RG_1_3C_YesNoNot',
    optionMap: { 'Yes': 'Yes', 'No': 'No' },
  },
  differentiate_tbi_symptoms: {
    pdfField: 'RG_1_3D_YesNoNot',
    optionMap: { 'Yes': 'Yes', 'No': 'No', 'Not applicable': 'Not applicable' },
  },
  occupational_impairment_level: {
    pdfField: 'RG_1_4A_Impairment',
    // Schema option text → exact PDF option text (discovered via field.getOptions())
    optionMap: {
      'No mental disorder diagnosis':
        'No mental disorder diagnosis',
      'A mental condition has been formally diagnosed, but symptoms are not severe enough to interfere with occupational and social functioning or to require continuous medication':
        'A mental condition has been formally diagnosed, but symptoms are not severe enough either to interfere with occupational and social functioning or to require continuous medication',
      'Occupational and social impairment due to mild or transient symptoms which decrease work efficiency and ability to perform occupational tasks only during periods of significant stress, or symptoms controlled by continuous medication':
        'Occupational and social impairment due to mild or transient symptoms which decrease work efficiency and ability to perform occupational tasks only during periods of significant stress, or symptoms controlled by medication',
      'Occupational and social impairment with occasional decrease in work efficiency and intermittent periods of inability to perform occupational tasks, although generally functioning satisfactorily':
        'Occupational and social impairment with occasional decrease in work efficiency and intermittent periods of inability to perform occupational tasks, although generally functioning satisfactorily, with normal routine behavior, self-care and conversation',
      'Occupational and social impairment with reduced reliability and productivity':
        'Occupational and social impairment with reduced reliability and productivity',
      'Occupational and social impairment with deficiencies in most areas, such as work, school, family relations, judgment, thinking, and/or mood':
        'Occupational and social impairment with deficiencies in most areas, such as work, school, family relations, judgment, thinking and/or mood',
      'Total occupational and social impairment':
        'Total occupational and social impairment',
    },
  },
  differentiate_impairment: {
    pdfField: 'RG_1_4B_YesNoNot',
    optionMap: { 'Yes': 'Yes', 'No': 'No', 'Not applicable': 'Not applicable' },
  },
  evidence_reviewed: {
    pdfField: 'RG_Evidence_reviewed',
    // Our schema uses Yes/No, but the PDF uses "Records reviewed" / "No records were reviewed"
    optionMap: { 'Yes': 'Records reviewed', 'No': 'No records were reviewed' },
  },
  other_symptoms_findings: {
    pdfField: 'RG_2_6_YesNo',
    optionMap: { 'Yes': 'Yes', 'No': 'No' },
  },
  competency_determination: {
    pdfField: 'RG_2_7_YesNo',
    optionMap: { 'Yes': 'Yes', 'No': 'No' },
  },
};

// ── Checkbox mappings ──
// Maps schema checklist option text → PDF checkbox field name.
// The VA PDF has individual checkboxes for each symptom/criterion.

const CHECKBOX_MAP = {
  // Criterion A: Stressor
  'Directly experiencing the traumatic event(s)':
    'PUBLICDBQPSYCHPTSDREVIEW_85_DIRECTLYEXPERIENCINGTHETRAUMATICEVENTS',
  'Witnessing, in person, the traumatic event(s) as they occurred to others':
    'PUBLICDBQPSYCHPTSDREVIEW_86_WITNESSINGINPERSONTHETRAUMATICEVENTSASTHEYOCCURRED',
  'Learning that the traumatic event(s) occurred to a close family member or close friend':
    'PUBLICDBQPSYCHPTSDREVIEW_87_LEARNINGTHATTHETRAUMATICEVENTSOCCURREDTOACLOSEFAMI',
  'No Criterion A met':
    'PUBLICDBQPSYCHPTSDREVIEW_88_NOCRITERIONINTHISSECTIONMET',

  // Criterion B: Intrusion
  'Recurrent, involuntary, and intrusive distressing memories of the traumatic event(s)':
    'PUBLICDBQPSYCHPTSDREVIEW_89_RECURRENTINVOLUNTARYANDINTRUSIVEDISTRESSINGMEMORIE',
  'Recurrent distressing dreams in which the content and/or affect of the dream are related to the traumatic event(s)':
    'PUBLICDBQPSYCHPTSDREVIEW_90_RECURRENTDISTRESSINGDREAMSINWHICHTHECONTENTANDORAF',
  'Dissociative reactions (e.g., flashbacks) in which the individual feels or acts as if the traumatic event(s) were recurring':
    'PUBLICDBQPSYCHPTSDREVIEW_91_DISSOCIATIVEREACTIONSEGFLASHBACKSINWHICHTHEINDIVID',
  'Intense or prolonged psychological distress at exposure to internal or external cues that symbolize or resemble an aspect of the traumatic event(s)':
    'PUBLICDBQPSYCHPTSDREVIEW_92_INTENSEORPROLONGEDPSYCHOLOGICALDISTRESSATEXPOSURET',
  'Marked physiological reactions to internal or external cues that symbolize or resemble an aspect of the traumatic event(s)':
    'PUBLICDBQPSYCHPTSDREVIEW_93_MARKEDPHYSIOLOGICALREACTIONSTOINTERNALOREXTERNALCU',
  'No Criterion B met':
    'PUBLICDBQPSYCHPTSDREVIEW_94_NOCRITERIONINTHISSECTIONMET',

  // Criterion C: Avoidance
  'Avoidance of or efforts to avoid distressing memories, thoughts, or feelings about or closely associated with the traumatic event(s)':
    'PUBLICDBQPSYCHPTSDREVIEW_95_AVOIDANCEOFOREFFORTSTOAVOIDDISTRESSINGMEMORIESTHOU',
  'Avoidance of or efforts to avoid external reminders (people, places, conversations, activities, objects, situations) that arouse distressing memories, thoughts, or feelings about or closely associated with the traumatic event(s)':
    'PUBLICDBQPSYCHPTSDREVIEW_96_AVOIDANCEOFOREFFORTSTOAVOIDEXTERNALREMINDERSPEOPLE',
  'No Criterion C met':
    'PUBLICDBQPSYCHPTSDREVIEW_97_NOCRITERIONINTHISSECTIONMET',

  // Criterion D: Cognition and Mood
  'Inability to remember an important aspect of the traumatic event(s)':
    'PUBLICDBQPSYCHPTSDREVIEW_98_INABILITYTOREMEMBERANIMPORTANTASPECTOFTHETRAUMATIC',
  'Persistent and exaggerated negative beliefs or expectations about oneself, others, or the world':
    'PUBLICDBQPSYCHPTSDREVIEW_99_PERSISTENTANDEXAGGERATEDNEGATIVEBELIEFSOREXPECTATI',
  'Persistent, distorted cognitions about the cause or consequences of the traumatic event(s) that lead the individual to blame himself/herself or others':
    'PUBLICDBQPSYCHPTSDREVIEW_100_PERSISTENTDISTORTEDCOGNITIONSABOUTTHECAUSEORCONSEQ',
  'Persistent negative emotional state (e.g., fear, horror, anger, guilt, or shame)':
    'PUBLICDBQPSYCHPTSDREVIEW_101_PERSISTENTNEGATIVEEMOTIONALSTATEEGFEARHORRORANGERG',
  'Markedly diminished interest or participation in significant activities':
    'PUBLICDBQPSYCHPTSDREVIEW_102_MARKEDLYDIMINISHEDINTERESTORPARTICIPATIONINSIGNIFI',
  'Feelings of detachment or estrangement from others':
    'PUBLICDBQPSYCHPTSDREVIEW_103_FEELINGSOFDETACHMENTORESTRANGEMENTFROMOTHERS',
  'Persistent inability to experience positive emotions (e.g., inability to experience happiness, satisfaction, or loving feelings)':
    'PUBLICDBQPSYCHPTSDREVIEW_104_PERSISTENTINABILITYTOEXPERIENCEPOSITIVEEMOTIONSEGI',
  'No Criterion D met':
    'PUBLICDBQPSYCHPTSDREVIEW_105_NOCRITERIONINTHISSECTIONMET',

  // Criterion E: Arousal
  'Irritable behavior and angry outbursts (with little or no provocation) typically expressed as verbal or physical aggression toward people or objects':
    'PUBLICDBQPSYCHPTSDREVIEW_106_IRRITABLEBEHAVIORANDANGRYOUTBURSTSWITHLITTLEORNOPR',
  'Reckless or self-destructive behavior':
    'PUBLICDBQPSYCHPTSDREVIEW_107_RECKLESSORSELFDESTRUCTIVEBEHAVIOR',
  'Hypervigilance':
    'PUBLICDBQPSYCHPTSDREVIEW_108_HYPERVIGILANCE',
  'Exaggerated startle response':
    'PUBLICDBQPSYCHPTSDREVIEW_109_EXAGGERATEDSTARTLERESPONSE',
  'Problems with concentration':
    'PUBLICDBQPSYCHPTSDREVIEW_110_PROBLEMSWITHCONCENTRATION',
  'Sleep disturbance (e.g., difficulty falling or staying asleep or restless sleep)':
    'PUBLICDBQPSYCHPTSDREVIEW_111_SLEEPDISTURBANCEEGDIFFICULTYFALLINGORSTAYINGASLEEP',
  'No Criterion E met':
    'PUBLICDBQPSYCHPTSDREVIEW_112_NOCRITERIONINTHISSECTIONMET',

  // Criterion F: Duration
  'Duration of the disturbance (Criteria B, C, D, and E) is more than 1 month':
    'PUBLICDBQPSYCHPTSDREVIEW_113_DURATIONOFTHEDISTURBANCECRITERIABCDANDEISMORETHAN1',
  // Criterion F "does not meet" maps to 114
  'Veteran does not meet full criteria for PTSD':
    'PUBLICDBQPSYCHPTSDREVIEW_114_VETERANDOESNOTMEETFULLCRITERIAFORPTSD',

  // Criterion G: Functional significance
  'The PTSD symptoms described above cause clinically significant distress or impairment in social, occupational, or other important areas of functioning':
    'PUBLICDBQPSYCHPTSDREVIEW_115_THEPTSDSYMPTOMSDESCRIBEDABOVECAUSECLINICALLYSIGNIF',
  'The PTSD symptoms described above do not cause clinically significant distress or impairment':
    'PUBLICDBQPSYCHPTSDREVIEW_116_THEPTSDSYMPTOMSDESCRIBEDABOVEDONOTCAUSECLINICALLYS',
  // 117 is another "does not meet" checkbox for criterion G
  // 'Veteran does not meet full criteria for PTSD' — already mapped above to 114 for criterion F;
  // for criterion G we handle it specially in fillChecklist

  // Criterion H: Exclusion
  'The disturbance is not attributable to the physiological effects of a substance or another medical condition':
    'PUBLICDBQPSYCHPTSDREVIEW_118_THEDISTURBANCEISNOTATTRIBUTABLETOTHEPHYSIOLOGICALE',
  'No criterion in this section met':
    'PUBLICDBQPSYCHPTSDREVIEW_119_NOCRITERIONINTHISSECTIONMET',

  // Symptoms (Section II behavioral symptoms checkboxes)
  'Depressed mood':
    'PUBLICDBQPSYCHPTSDREVIEW_120_DEPRESSEDMOOD',
  'Anxiety':
    'PUBLICDBQPSYCHPTSDREVIEW_121_ANXIETY',
  'Suspiciousness':
    'PUBLICDBQPSYCHPTSDREVIEW_122_SUSPICIOUSNESS',
  'Panic attacks that occur weekly or less often':
    'PUBLICDBQPSYCHPTSDREVIEW_123_PANICATTACKSTHATOCCURWEEKLYORLESSOFTEN',
  'Panic attacks more than once a week':
    'PUBLICDBQPSYCHPTSDREVIEW_124_PANICATTACKSMORETHANONCEAWEEK',
  'Near-continuous panic or depression affecting the ability to function independently, appropriately and effectively':
    'PUBLICDBQPSYCHPTSDREVIEW_125_NEARCONTINUOUSPANICORDEPRESSIONAFFECTINGTHEABILITY',
  'Chronic sleep impairment':
    'PUBLICDBQPSYCHPTSDREVIEW_126_CHRONICSLEEPIMPAIRMENT',
  'Mild memory loss, such as forgetting names, directions, or recent events':
    'PUBLICDBQPSYCHPTSDREVIEW_127_MILDMEMORYLOSSSUCHASFORGETTINGNAMESDIRECTIONSORREC',
  'Impairment of short and long term memory, for example retention of only highly learned material':
    'PUBLICDBQPSYCHPTSDREVIEW_128_IMPAIRMENTOFSHORTANDLONGTERMMEMORYFOREXAMPLERETENT',
  'Memory loss for names of close relatives, own occupation, or own name':
    'PUBLICDBQPSYCHPTSDREVIEW_129_MEMORYLOSSFORNAMESOFCLOSERELATIVESOWNOCCUPATIONORO',
  'Flattened affect':
    'PUBLICDBQPSYCHPTSDREVIEW_130_FLATTENEDAFFECT',
  'Circumstantial, circumlocutory, or stereotyped speech':
    'PUBLICDBQPSYCHPTSDREVIEW_131_CIRCUMSTANTIALCIRCUMLOCUTORYORSTEREOTYPEDSPEECH',
  'Speech intermittently illogical, obscure, or irrelevant':
    'PUBLICDBQPSYCHPTSDREVIEW_132_SPEECHINTERMITTENTLYILLOGICALOBSCUREORIRRELEVANT',
  'Difficulty in understanding complex commands':
    'PUBLICDBQPSYCHPTSDREVIEW_133_DIFFICULTYINUNDERSTANDINGCOMPLEXCOMMANDS',
  'Impaired judgment':
    'PUBLICDBQPSYCHPTSDREVIEW_134_IMPAIREDJUDGMENT',
  'Impaired abstract thinking':
    'PUBLICDBQPSYCHPTSDREVIEW_135_IMPAIREDABSTRACTTHINKING',
  'Gross impairment in thought processes or communication':
    'PUBLICDBQPSYCHPTSDREVIEW_136_GROSSIMPAIRMENTINTHOUGHTPROCESSESORCOMMUNICATION',
  'Disturbances of motivation and mood':
    'PUBLICDBQPSYCHPTSDREVIEW_137_DISTURBANCESOFMOTIVATIONANDMOOD',
  'Difficulty in establishing and maintaining effective work and social relationships':
    'PUBLICDBQPSYCHPTSDREVIEW_138_DIFFICULTYINESTABLISHINGANDMAINTAININGEFFECTIVEWOR',
  'Difficulty in adapting to stressful circumstances, including work or a worklike setting':
    'PUBLICDBQPSYCHPTSDREVIEW_139_DIFFICULTYADAPTINGTOSTRESSFULCIRCUMSTANCESINCLUDIN',
  'Inability to establish and maintain effective relationships':
    'PUBLICDBQPSYCHPTSDREVIEW_140_INABILITYTOESTABLISHANDMAINTAINEFFECTIVERELATIONSH',
  'Suicidal ideation':
    'PUBLICDBQPSYCHPTSDREVIEW_141_SUICIDALIDEATION',
  'Obsessional rituals which interfere with routine activities':
    'PUBLICDBQPSYCHPTSDREVIEW_142_OBSESSIONALRITUALSWHICHINTERFEREWITHROUTINEACTIVIT',
  'Impaired impulse control, such as unprovoked irritability with periods of violence':
    'PUBLICDBQPSYCHPTSDREVIEW_143_IMPAIREDIMPULSECONTROLSUCHASUNPROVOKEDIRRITABILITY',
  'Spatial disorientation':
    'PUBLICDBQPSYCHPTSDREVIEW_144_SPATIALDISORIENTATION',
  'Persistent delusions or hallucinations':
    'PUBLICDBQPSYCHPTSDREVIEW_145_PERSISTENTDELUSIONSORHALLUCINATIONS',
  'Grossly inappropriate behavior':
    'PUBLICDBQPSYCHPTSDREVIEW_146_GROSSLYINAPPROPRIATEBEHAVIOR',
  'Persistent danger of hurting self or others':
    'PUBLICDBQPSYCHPTSDREVIEW_147_PERSISTENTDANGEROFHURTINGSELFOROTHERS',
  'Neglect of personal appearance and hygiene':
    'PUBLICDBQPSYCHPTSDREVIEW_148_NEGLECTOFPERSONALAPPEARANCEANDHYGIENE',
  'Intermittent inability to perform activities of daily living, including maintenance of minimal personal hygiene':
    'PUBLICDBQPSYCHPTSDREVIEW_149_INTERMITTENTINABILITYTOPERFORMACTIVITIESOFDAILYLIV',
  'Disorientation to time or place':
    'PUBLICDBQPSYCHPTSDREVIEW_150_DISORIENTATIONTOTIMEORPLACE',
};

/**
 * Load the VA PTSD Review DBQ template PDF and fill its fields with AI-extracted data.
 *
 * @param {Object} params
 * @param {Uint8Array|ArrayBuffer} params.templateBytes - The raw bytes of the VA PTSD PDF template
 * @param {Object} params.filledFields - The AI analysis output: { fieldId: { value, confidence, sources } }
 * @returns {Promise<Uint8Array>} - The filled PDF as bytes
 */
export async function fillPtsdTemplate({ templateBytes, filledFields }) {
  const doc = await PDFDocument.load(templateBytes, { ignoreEncryption: true });
  const form = doc.getForm();

  // Fill text fields
  for (const [fieldId, pdfFieldName] of Object.entries(TEXT_FIELD_MAP)) {
    const data = filledFields[fieldId];
    if (!data || data.value === null || data.value === undefined) continue;

    try {
      const field = form.getTextField(pdfFieldName);
      field.setText(String(data.value));
    } catch (e) {
      console.warn(`Could not fill text field "${pdfFieldName}" for "${fieldId}":`, e.message);
    }
  }

  // Fill radio groups
  for (const [fieldId, mapping] of Object.entries(RADIO_FIELD_MAP)) {
    const data = filledFields[fieldId];
    if (!data || data.value === null || data.value === undefined) continue;

    const optionValue = mapping.optionMap[data.value];
    if (!optionValue) {
      // Try fuzzy matching — the AI might return a slightly different string
      const match = fuzzyMatchOption(data.value, mapping.optionMap);
      if (!match) {
        console.warn(`No radio option match for "${fieldId}" = "${data.value}"`);
        continue;
      }
      try {
        const field = form.getRadioGroup(mapping.pdfField);
        field.select(match);
      } catch (e) {
        console.warn(`Could not fill radio "${mapping.pdfField}" for "${fieldId}":`, e.message);
      }
      continue;
    }

    try {
      const field = form.getRadioGroup(mapping.pdfField);
      field.select(optionValue);
    } catch (e) {
      console.warn(`Could not fill radio "${mapping.pdfField}" for "${fieldId}":`, e.message);
    }
  }

  // Fill checkboxes from checklist fields
  const checklistFieldIds = [
    'criterion_a_stressor',
    'criterion_b_intrusion',
    'criterion_c_avoidance',
    'criterion_d_cognition_mood',
    'criterion_e_arousal',
    'criterion_f_duration',
    'criterion_g_distress',
    'criterion_h_exclusion',
    'behavioral_symptoms',
  ];

  for (const fieldId of checklistFieldIds) {
    const data = filledFields[fieldId];
    if (!data || !Array.isArray(data.value)) continue;

    for (const selectedOption of data.value) {
      const pdfCheckboxName = CHECKBOX_MAP[selectedOption];
      if (!pdfCheckboxName) {
        // Try fuzzy match
        const fuzzyKey = fuzzyMatchCheckbox(selectedOption);
        if (fuzzyKey) {
          try {
            const cb = form.getCheckBox(CHECKBOX_MAP[fuzzyKey]);
            cb.check();
          } catch (e) {
            console.warn(`Could not check fuzzy-matched checkbox for "${selectedOption}":`, e.message);
          }
        } else {
          console.warn(`No checkbox mapping for: "${selectedOption}"`);
        }
        continue;
      }

      try {
        const cb = form.getCheckBox(pdfCheckboxName);
        cb.check();
      } catch (e) {
        console.warn(`Could not check "${pdfCheckboxName}" for option "${selectedOption}":`, e.message);
      }
    }
  }

  // Don't flatten — keep the form fillable so the physician can edit
  return await doc.save();
}

/**
 * Fuzzy match a value against the option map keys.
 * Returns the mapped PDF value if a close match is found, null otherwise.
 */
function fuzzyMatchOption(value, optionMap) {
  const normalized = value.toLowerCase().trim();
  for (const [optionText, pdfValue] of Object.entries(optionMap)) {
    if (optionText.toLowerCase().trim() === normalized) return pdfValue;
    // Check if the value starts with the first significant words
    if (normalized.startsWith(optionText.toLowerCase().substring(0, 40))) return pdfValue;
    if (optionText.toLowerCase().startsWith(normalized.substring(0, 40))) return pdfValue;
  }
  return null;
}

/**
 * Fuzzy match a selected checkbox option text against CHECKBOX_MAP keys.
 * Returns the matched key from CHECKBOX_MAP, or null.
 */
function fuzzyMatchCheckbox(selectedOption) {
  const normalized = selectedOption.toLowerCase().trim();
  for (const key of Object.keys(CHECKBOX_MAP)) {
    const keyNorm = key.toLowerCase().trim();
    if (keyNorm === normalized) return key;
    // Partial match: first 50 chars
    if (normalized.substring(0, 50) === keyNorm.substring(0, 50)) return key;
    if (keyNorm.startsWith(normalized.substring(0, 50))) return key;
    if (normalized.startsWith(keyNorm.substring(0, 50))) return key;
  }
  return null;
}
