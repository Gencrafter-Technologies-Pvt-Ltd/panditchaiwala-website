/**
 * Everything a non-developer may want to change lives in this file or in src/data/*.json.
 * There is no database and no backend: the site is plain files, rebuilt on every change.
 */
export const site = {
  name: 'Pandit Chai',
  tagline: 'Taste of Relaxation',
  description:
    'Pandit Chai serves hygienic, all-natural kulhad chai and a pocket-friendly cafe menu across India. Find a cafe near you or open your own Pandit Chai franchise.',
  // Used for canonical links and social cards. Set SITE_URL at build time.
  url: import.meta.env.SITE ?? 'https://panditchai8793.netlify.app',

  contact: {
    phone: '+917020300500',
    phoneDisplay: '+91 70 20 300 500',
    partyPhone: '+917007797662',
    partyPhoneDisplay: '70077 97662',
    whatsapp: '917020300500',
    email: 'info@panditchai.com',
    // franchise enquiries fall back to this address when no form service is configured
    franchiseEmail: 'info@panditchai.com',
    company: 'Positify SIP LLP',
    address: '#307, 3rd floor, Bafna Centrum business park, Near SD Kadam School, Palghar, Maharashtra 401404',
    city: 'Palghar',
    state: 'Maharashtra',
    pincode: '401404',
    lat: 19.6983,
    lng: 72.7711,
  },

  social: {
    instagram: 'https://www.instagram.com/panditchai_',
    facebook: 'https://www.facebook.com/profile.php?id=100087416853377',
    linkedin: 'https://in.linkedin.com/company/pandit-chai',
    youtube: '', // add the channel URL when there is one - the icon appears automatically
  },

  /**
   * Headline figures. A figure only counts up when `verified` is true; otherwise it is shown
   * as plain text. These are the numbers the brand states on its current site - flip
   * `verified` to true once the team has confirmed them.
   */
  stats: [
    { key: 'outlets', value: 220, suffix: '+', label: 'Outlets', note: 'Franchise network', verified: false },
    { key: 'cities', value: 85, suffix: '+', label: 'Cities', note: 'Across India', verified: false },
    { key: 'since', value: 2020, suffix: '', label: 'Founded', note: 'Palghar, Maharashtra', verified: false },
  ],

  /**
   * FRANCHISE FORM
   * Leave empty: the form opens a ready-written WhatsApp message and e-mail to the team.
   * Or paste a form-service endpoint (Formspree, Web3Forms, Getform ...). Enquiries are then
   * sent straight to the team's inbox and the page shows a thank-you. No database either way.
   */
  formEndpoint: '',
  // Web3Forms-style access key, only used when formEndpoint is set and the service needs one.
  formAccessKey: '',

  /**
   * OUTLET LIST
   * Default source is src/data/outlets.json. To let the team edit outlets without a developer:
   * keep them in a Google Sheet, File > Share > Publish to web > CSV, and paste that link here.
   * Columns: name,type,address,city,state,pincode,lat,lng,phone,hours,verified
   */
  outletsSheetCsvUrl: '',
} as const;

export type Site = typeof site;

export const waLink = (text = 'Hi Pandit Chai, I would like to know more.') =>
  `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(text)}`;
