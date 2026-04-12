/**
 * @fileoverview Recommended actions generator.
 * Returns structured action objects for HIGH and MEDIUM risk levels.
 * No API calls.
 */

/**
 * @typedef {Object} RecommendedAction
 * @property {string}      id
 * @property {string}      title
 * @property {string}      description
 * @property {string|null} link
 * @property {string|null} phone
 * @property {string}      attachInstruction
 * @property {boolean}     isEmergency
 * @property {'primary'|'secondary'} buttonVariant
 */

/**
 * @param {'HIGH'|'MEDIUM'|'LOW'} riskLevel
 * @param {boolean} tier0Triggered
 * @param {{ interactionArc: number, humanAuthenticity: number, reciprocityIndex: number, identityStability: number }} dimensions
 * @param {string} platform
 * @returns {RecommendedAction[]}
 */
export function generateRecommendedActions(riskLevel, tier0Triggered, dimensions, platform = 'the platform') {
  const actions = [];

  if (riskLevel === 'HIGH' || tier0Triggered) {
    actions.push(acce(platform));
    actions.push(esafety(platform));
    actions.push(platformReport(platform));
    actions.push(kidsHelpline());
    // Emergency always last, visually distinct
    actions.push(emergency());
    return actions;
  }

  if (riskLevel === 'MEDIUM') {
    // Check if two or more dimensions score above 70 — if so, include ACCCE with a note
    const elevatedDimensions = Object.values(dimensions).filter(v => (typeof v === 'object' ? v?.score ?? 0 : v) > 70);
    if (elevatedDimensions.length >= 2) {
      actions.push(acceElevated());
    }
    actions.push(platformReport(platform));
    actions.push(trustedAdult());
    actions.push(kidsHelpline());
    actions.push(emergency());
    return actions;
  }

  // LOW
  actions.push(platformReport(platform));
  actions.push(kidsHelpline());
  actions.push(emergency());
  return actions;
}

/* ── Action builders ─────────────────────────────────────────────────── */

function acce(platform) {
  return {
    id: 'accce',
    title: 'Report to the ACCCE',
    description:
      'The ACCCE (Australian Centre to Counter Child Exploitation) is led by the Australian Federal Police ' +
      'and handles reports of online child sexual exploitation, including grooming and inappropriate contact.',
    link: 'https://www.accce.gov.au/report',
    phone: null,
    attachInstruction:
      'When submitting, attach this report as supporting documentation. ' +
      'Include the conversation transcript and account details from the report.',
    isEmergency: false,
    buttonVariant: 'primary',
  };
}

function acceElevated() {
  return {
    id: 'accce-elevated',
    title: 'Consider reporting to the ACCCE',
    description:
      'The ACCCE (Australian Centre to Counter Child Exploitation) is led by the Australian Federal Police ' +
      'and handles reports of online child sexual exploitation, including grooming and inappropriate contact. ' +
      'Given the pattern detected across multiple dimensions of this conversation, it may be worth reporting ' +
      'even at this risk level.',
    link: 'https://www.accce.gov.au/report',
    phone: null,
    attachInstruction:
      'When submitting, attach this report as supporting documentation.',
    isEmergency: false,
    buttonVariant: 'secondary',
  };
}

function esafety() {
  return {
    id: 'esafety',
    title: 'Report to the eSafety Commissioner',
    description:
      'The eSafety Commissioner can investigate cyberbullying of children and has powers to act against ' +
      'harmful online content and accounts.',
    link: 'https://www.esafety.gov.au/report',
    phone: null,
    attachInstruction:
      'Select the cyberbullying of a child category. Attach this report as supporting documentation.',
    isEmergency: false,
    buttonVariant: 'primary',
  };
}

function platformReport(platform) {
  return {
    id: 'platform',
    title: `Report the account on ${platform}`,
    description:
      `Report the account directly on ${platform}. Platforms have legal obligations under the Online Safety Act ` +
      `to respond to reports of this nature.`,
    link: null,
    phone: null,
    attachInstruction:
      'Use the in-app reporting function. Block the account after reporting.',
    isEmergency: false,
    buttonVariant: 'secondary',
  };
}

function kidsHelpline() {
  return {
    id: 'kids-helpline',
    title: 'Contact Kids Helpline',
    description:
      'Kids Helpline is a free, confidential, 24/7 counselling service for ages 5 to 25. ' +
      'You do not have to deal with this alone.',
    link: 'https://kidshelpline.com.au/get-help/webchat-counselling',
    phone: '1800 55 1800',
    attachInstruction:
      'Seraph can prepare a summary document for you to share with your counsellor so you do not have ' +
      'to explain everything from the beginning.',
    isEmergency: false,
    buttonVariant: 'secondary',
  };
}

function trustedAdult() {
  return {
    id: 'trusted-adult',
    title: 'Speak with a trusted adult',
    description:
      'It can help to talk to a parent, guardian, teacher, or other trusted adult about what happened. ' +
      'You can share the Kids Helpline counsellor document Seraph has prepared to help start that conversation.',
    link: null,
    phone: null,
    attachInstruction: '',
    isEmergency: false,
    buttonVariant: 'secondary',
  };
}

function emergency() {
  return {
    id: 'emergency',
    title: 'Emergency — call 000',
    description: 'If you are in immediate danger, call 000 now.',
    link: null,
    phone: '000',
    attachInstruction: '',
    isEmergency: true,
    buttonVariant: 'primary',
  };
}
