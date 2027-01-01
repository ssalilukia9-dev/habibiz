/**
 * Canonical ISO 3166-1 list of all world countries & territories with
 * international E.164 phone dial codes and flag emojis.
 *
 * Single source of truth for buyer checkout, marketplace country filters,
 * seller shipping coverage, and phone country-code pickers.
 */

export interface WorldCountry {
  /** ISO 3166-1 alpha-2 code (uppercase), e.g. 'KE', 'UG', 'GB', 'US' */
  code: string;
  /** English country or territory name */
  name: string;
  /** International dialing prefix with leading '+', e.g. '+254' */
  dialCode: string;
  /** Regional-indicator flag emoji */
  flag: string;
}

export function isoToFlagEmoji(isoCode: string): string {
  const clean = (isoCode || '').trim().toUpperCase();
  if (clean.length !== 2 || !/^[A-Z]{2}$/.test(clean)) return '🌐';
  return String.fromCodePoint(
    127397 + clean.charCodeAt(0),
    127397 + clean.charCodeAt(1)
  );
}

const RAW_WORLD_COUNTRIES: ReadonlyArray<readonly [code: string, name: string, dialCode: string]> = [
  ['AF', 'Afghanistan', '+93'],
  ['AX', 'Åland Islands', '+358'],
  ['AL', 'Albania', '+355'],
  ['DZ', 'Algeria', '+213'],
  ['AS', 'American Samoa', '+1'],
  ['AD', 'Andorra', '+376'],
  ['AO', 'Angola', '+244'],
  ['AI', 'Anguilla', '+1'],
  ['AG', 'Antigua and Barbuda', '+1'],
  ['AR', 'Argentina', '+54'],
  ['AM', 'Armenia', '+374'],
  ['AW', 'Aruba', '+297'],
  ['AU', 'Australia', '+61'],
  ['AT', 'Austria', '+43'],
  ['AZ', 'Azerbaijan', '+994'],
  ['BS', 'Bahamas', '+1'],
  ['BH', 'Bahrain', '+973'],
  ['BD', 'Bangladesh', '+880'],
  ['BB', 'Barbados', '+1'],
  ['BY', 'Belarus', '+375'],
  ['BE', 'Belgium', '+32'],
  ['BZ', 'Belize', '+501'],
  ['BJ', 'Benin', '+229'],
  ['BM', 'Bermuda', '+1'],
  ['BT', 'Bhutan', '+975'],
  ['BO', 'Bolivia', '+591'],
  ['BA', 'Bosnia and Herzegovina', '+387'],
  ['BW', 'Botswana', '+267'],
  ['BR', 'Brazil', '+55'],
  ['IO', 'British Indian Ocean Territory', '+246'],
  ['VG', 'British Virgin Islands', '+1'],
  ['BN', 'Brunei', '+673'],
  ['BG', 'Bulgaria', '+359'],
  ['BF', 'Burkina Faso', '+226'],
  ['BI', 'Burundi', '+257'],
  ['CV', 'Cabo Verde', '+238'],
  ['KH', 'Cambodia', '+855'],
  ['CM', 'Cameroon', '+237'],
  ['CA', 'Canada', '+1'],
  ['BQ', 'Caribbean Netherlands', '+599'],
  ['KY', 'Cayman Islands', '+1'],
  ['CF', 'Central African Republic', '+236'],
  ['TD', 'Chad', '+235'],
  ['CL', 'Chile', '+56'],
  ['CN', 'China', '+86'],
  ['CX', 'Christmas Island', '+61'],
  ['CC', 'Cocos (Keeling) Islands', '+61'],
  ['CO', 'Colombia', '+57'],
  ['KM', 'Comoros', '+269'],
  ['CG', 'Congo (Republic)', '+242'],
  ['CD', 'Congo (DRC)', '+243'],
  ['CK', 'Cook Islands', '+682'],
  ['CR', 'Costa Rica', '+506'],
  ['CI', 'Côte d’Ivoire', '+225'],
  ['HR', 'Croatia', '+385'],
  ['CU', 'Cuba', '+53'],
  ['CW', 'Curaçao', '+599'],
  ['CY', 'Cyprus', '+357'],
  ['CZ', 'Czechia', '+420'],
  ['DK', 'Denmark', '+45'],
  ['DJ', 'Djibouti', '+253'],
  ['DM', 'Dominica', '+1'],
  ['DO', 'Dominican Republic', '+1'],
  ['EC', 'Ecuador', '+593'],
  ['EG', 'Egypt', '+20'],
  ['SV', 'El Salvador', '+503'],
  ['GQ', 'Equatorial Guinea', '+240'],
  ['ER', 'Eritrea', '+291'],
  ['EE', 'Estonia', '+372'],
  ['SZ', 'Eswatini', '+268'],
  ['ET', 'Ethiopia', '+251'],
  ['FK', 'Falkland Islands', '+500'],
  ['FO', 'Faroe Islands', '+298'],
  ['FJ', 'Fiji', '+679'],
  ['FI', 'Finland', '+358'],
  ['FR', 'France', '+33'],
  ['GF', 'French Guiana', '+594'],
  ['PF', 'French Polynesia', '+689'],
  ['GA', 'Gabon', '+241'],
  ['GM', 'Gambia', '+220'],
  ['GE', 'Georgia', '+995'],
  ['DE', 'Germany', '+49'],
  ['GH', 'Ghana', '+233'],
  ['GI', 'Gibraltar', '+350'],
  ['GR', 'Greece', '+30'],
  ['GL', 'Greenland', '+299'],
  ['GD', 'Grenada', '+1'],
  ['GP', 'Guadeloupe', '+590'],
  ['GU', 'Guam', '+1'],
  ['GT', 'Guatemala', '+502'],
  ['GG', 'Guernsey', '+44'],
  ['GN', 'Guinea', '+224'],
  ['GW', 'Guinea-Bissau', '+245'],
  ['GY', 'Guyana', '+592'],
  ['HT', 'Haiti', '+509'],
  ['HN', 'Honduras', '+504'],
  ['HK', 'Hong Kong', '+852'],
  ['HU', 'Hungary', '+36'],
  ['IS', 'Iceland', '+354'],
  ['IN', 'India', '+91'],
  ['ID', 'Indonesia', '+62'],
  ['IR', 'Iran', '+98'],
  ['IQ', 'Iraq', '+964'],
  ['IE', 'Ireland', '+353'],
  ['IM', 'Isle of Man', '+44'],
  ['IL', 'Israel', '+972'],
  ['IT', 'Italy', '+39'],
  ['JM', 'Jamaica', '+1'],
  ['JP', 'Japan', '+81'],
  ['JE', 'Jersey', '+44'],
  ['JO', 'Jordan', '+962'],
  ['KZ', 'Kazakhstan', '+7'],
  ['KE', 'Kenya', '+254'],
  ['KI', 'Kiribati', '+686'],
  ['XK', 'Kosovo', '+383'],
  ['KW', 'Kuwait', '+965'],
  ['KG', 'Kyrgyzstan', '+996'],
  ['LA', 'Laos', '+856'],
  ['LV', 'Latvia', '+371'],
  ['LB', 'Lebanon', '+961'],
  ['LS', 'Lesotho', '+266'],
  ['LR', 'Liberia', '+231'],
  ['LY', 'Libya', '+218'],
  ['LI', 'Liechtenstein', '+423'],
  ['LT', 'Lithuania', '+370'],
  ['LU', 'Luxembourg', '+352'],
  ['MO', 'Macao', '+853'],
  ['MG', 'Madagascar', '+261'],
  ['MW', 'Malawi', '+265'],
  ['MY', 'Malaysia', '+60'],
  ['MV', 'Maldives', '+960'],
  ['ML', 'Mali', '+223'],
  ['MT', 'Malta', '+356'],
  ['MH', 'Marshall Islands', '+692'],
  ['MQ', 'Martinique', '+596'],
  ['MR', 'Mauritania', '+222'],
  ['MU', 'Mauritius', '+230'],
  ['YT', 'Mayotte', '+262'],
  ['MX', 'Mexico', '+52'],
  ['FM', 'Micronesia', '+691'],
  ['MD', 'Moldova', '+373'],
  ['MC', 'Monaco', '+377'],
  ['MN', 'Mongolia', '+976'],
  ['ME', 'Montenegro', '+382'],
  ['MS', 'Montserrat', '+1'],
  ['MA', 'Morocco', '+212'],
  ['MZ', 'Mozambique', '+258'],
  ['MM', 'Myanmar', '+95'],
  ['NA', 'Namibia', '+264'],
  ['NR', 'Nauru', '+674'],
  ['NP', 'Nepal', '+977'],
  ['NL', 'Netherlands', '+31'],
  ['NC', 'New Caledonia', '+687'],
  ['NZ', 'New Zealand', '+64'],
  ['NI', 'Nicaragua', '+505'],
  ['NE', 'Niger', '+227'],
  ['NG', 'Nigeria', '+234'],
  ['NU', 'Niue', '+683'],
  ['NF', 'Norfolk Island', '+672'],
  ['KP', 'North Korea', '+850'],
  ['MK', 'North Macedonia', '+389'],
  ['MP', 'Northern Mariana Islands', '+1'],
  ['NO', 'Norway', '+47'],
  ['OM', 'Oman', '+968'],
  ['PK', 'Pakistan', '+92'],
  ['PW', 'Palau', '+680'],
  ['PS', 'Palestine', '+970'],
  ['PA', 'Panama', '+507'],
  ['PG', 'Papua New Guinea', '+675'],
  ['PY', 'Paraguay', '+595'],
  ['PE', 'Peru', '+51'],
  ['PH', 'Philippines', '+63'],
  ['PL', 'Poland', '+48'],
  ['PT', 'Portugal', '+351'],
  ['PR', 'Puerto Rico', '+1'],
  ['QA', 'Qatar', '+974'],
  ['RE', 'Réunion', '+262'],
  ['RO', 'Romania', '+40'],
  ['RU', 'Russia', '+7'],
  ['RW', 'Rwanda', '+250'],
  ['BL', 'Saint Barthélemy', '+590'],
  ['SH', 'Saint Helena', '+290'],
  ['KN', 'Saint Kitts and Nevis', '+1'],
  ['LC', 'Saint Lucia', '+1'],
  ['MF', 'Saint Martin', '+590'],
  ['PM', 'Saint Pierre and Miquelon', '+508'],
  ['VC', 'Saint Vincent and the Grenadines', '+1'],
  ['WS', 'Samoa', '+685'],
  ['SM', 'San Marino', '+378'],
  ['ST', 'São Tomé and Príncipe', '+239'],
  ['SA', 'Saudi Arabia', '+966'],
  ['SN', 'Senegal', '+221'],
  ['RS', 'Serbia', '+381'],
  ['SC', 'Seychelles', '+248'],
  ['SL', 'Sierra Leone', '+232'],
  ['SG', 'Singapore', '+65'],
  ['SX', 'Sint Maarten', '+1'],
  ['SK', 'Slovakia', '+421'],
  ['SI', 'Slovenia', '+386'],
  ['SB', 'Solomon Islands', '+677'],
  ['SO', 'Somalia', '+252'],
  ['ZA', 'South Africa', '+27'],
  ['KR', 'South Korea', '+82'],
  ['SS', 'South Sudan', '+211'],
  ['ES', 'Spain', '+34'],
  ['LK', 'Sri Lanka', '+94'],
  ['SD', 'Sudan', '+249'],
  ['SR', 'Suriname', '+597'],
  ['SE', 'Sweden', '+46'],
  ['CH', 'Switzerland', '+41'],
  ['SY', 'Syria', '+963'],
  ['TW', 'Taiwan', '+886'],
  ['TJ', 'Tajikistan', '+992'],
  ['TZ', 'Tanzania', '+255'],
  ['TH', 'Thailand', '+66'],
  ['TL', 'Timor-Leste', '+670'],
  ['TG', 'Togo', '+228'],
  ['TK', 'Tokelau', '+690'],
  ['TO', 'Tonga', '+676'],
  ['TT', 'Trinidad and Tobago', '+1'],
  ['TN', 'Tunisia', '+216'],
  ['TR', 'Turkey', '+90'],
  ['TM', 'Turkmenistan', '+993'],
  ['TC', 'Turks and Caicos Islands', '+1'],
  ['TV', 'Tuvalu', '+688'],
  ['UG', 'Uganda', '+256'],
  ['UA', 'Ukraine', '+380'],
  ['AE', 'United Arab Emirates', '+971'],
  ['GB', 'United Kingdom', '+44'],
  ['US', 'United States', '+1'],
  ['UY', 'Uruguay', '+598'],
  ['VI', 'U.S. Virgin Islands', '+1'],
  ['UZ', 'Uzbekistan', '+998'],
  ['VU', 'Vanuatu', '+678'],
  ['VA', 'Vatican City', '+39'],
  ['VE', 'Venezuela', '+58'],
  ['VN', 'Vietnam', '+84'],
  ['WF', 'Wallis and Futuna', '+681'],
  ['EH', 'Western Sahara', '+212'],
  ['YE', 'Yemen', '+967'],
  ['ZM', 'Zambia', '+260'],
  ['ZW', 'Zimbabwe', '+263'],
];

export const WORLD_COUNTRIES: readonly WorldCountry[] = RAW_WORLD_COUNTRIES.map(
  ([code, name, dialCode]) => ({
    code,
    name,
    dialCode,
    flag: isoToFlagEmoji(code),
  })
);

export const WORLD_COUNTRY_NAMES: readonly string[] = WORLD_COUNTRIES.map((c) => c.name);

export const SHIPPING_COUNTRIES_CATALOG: readonly string[] = ['Worldwide', ...WORLD_COUNTRY_NAMES];

export const DEFAULT_COUNTRY_ISO = 'AE';

const BY_ISO = new Map<string, WorldCountry>(
  WORLD_COUNTRIES.map((c) => [c.code.toUpperCase(), c])
);

const BY_NAME_LOWER = new Map<string, WorldCountry>(
  WORLD_COUNTRIES.map((c) => [c.name.toLowerCase(), c])
);

// Longest dial codes first for unambiguous prefix matching
const DIAL_CODES_DESC: readonly WorldCountry[] = [...WORLD_COUNTRIES].sort(
  (a, b) => b.dialCode.length - a.dialCode.length
);

export function getCountryByIso(iso?: string | null): WorldCountry | undefined {
  if (!iso) return undefined;
  return BY_ISO.get(iso.trim().toUpperCase());
}

export function getCountryByName(name?: string | null): WorldCountry | undefined {
  if (!name) return undefined;
  const clean = name.trim().toLowerCase();
  if (!clean) return undefined;
  const direct = BY_NAME_LOWER.get(clean);
  if (direct) return direct;
  // Common aliases
  if (clean === 'uae') return BY_ISO.get('AE');
  if (clean === 'uk' || clean === 'britain' || clean === 'great britain') return BY_ISO.get('GB');
  if (clean === 'usa' || clean === 'us' || clean === 'united states of america') return BY_ISO.get('US');
  if (clean === 'turkiye' || clean === 'türkiye') return BY_ISO.get('TR');
  if (clean === 'ivory coast') return BY_ISO.get('CI');
  if (clean === 'palestinian territories') return BY_ISO.get('PS');
  return undefined;
}

export function getDialCodeOptions(): readonly WorldCountry[] {
  return WORLD_COUNTRIES;
}

/**
 * Splits an existing phone string (e.g. '+254 712 345 678' or '0712345678')
 * into `{ isoCode, dialCode, localNumber }`.
 */
export function parseInternationalPhone(
  rawPhone?: string | null,
  fallbackIso: string = DEFAULT_COUNTRY_ISO
): { isoCode: string; dialCode: string; localNumber: string } {
  const fallback = getCountryByIso(fallbackIso) || BY_ISO.get('AE')!;
  const trimmed = (rawPhone || '').trim();
  if (!trimmed) {
    return { isoCode: fallback.code, dialCode: fallback.dialCode, localNumber: '' };
  }

  // Handle '00' international exit prefix by converting to '+'
  const normalized = trimmed.startsWith('00') ? `+${trimmed.slice(2)}` : trimmed;

  if (normalized.startsWith('+')) {
    const compact = `+${normalized.slice(1).replace(/[^\d]/g, '')}`;
    // First prefer fallback country if its dial code matches (handles shared codes like +1, +44, +7)
    if (compact.startsWith(fallback.dialCode)) {
      return {
        isoCode: fallback.code,
        dialCode: fallback.dialCode,
        localNumber: normalized.slice(fallback.dialCode.length).replace(/^\s+/, ''),
      };
    }
    const matched = DIAL_CODES_DESC.find((c) => compact.startsWith(c.dialCode));
    if (matched) {
      return {
        isoCode: matched.code,
        dialCode: matched.dialCode,
        localNumber: compact.slice(matched.dialCode.length),
      };
    }
  }

  return {
    isoCode: fallback.code,
    dialCode: fallback.dialCode,
    localNumber: trimmed,
  };
}

/**
 * Composes a clean international phone string (e.g. '+254 712345678')
 * stripping any duplicate dial code prefix or non-digit characters.
 */
export function composeInternationalPhone(dialCode: string, localNumber: string): string {
  const cleanDial = dialCode.startsWith('+') ? dialCode.trim() : `+${dialCode.replace(/[^\d]/g, '')}`;
  const trimmedLocal = (localNumber || '').trim();
  if (!trimmedLocal) return '';
  if (trimmedLocal.startsWith('+')) {
    return trimmedLocal;
  }
  const digits = trimmedLocal.replace(/[^\d]/g, '').replace(/^0+/, (m) => (m.length > 0 && cleanDial !== '+39' ? '' : m));
  if (!digits) return '';
  return `${cleanDial} ${digits}`;
}
