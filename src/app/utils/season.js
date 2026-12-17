import AcUnitIcon from "@mui/icons-material/AcUnit";
import LocalFloristIcon from "@mui/icons-material/LocalFlorist";
import WbSunnyIcon from "@mui/icons-material/WbSunny";
import ParkIcon from "@mui/icons-material/Park";

export const SEASONS = ['winter', 'spring', 'summer', 'autumn'];

export const SEASON_META = {
    winter: { label: 'Winter', icon: AcUnitIcon },
    spring: { label: 'Spring', icon: LocalFloristIcon },
    summer: { label: 'Summer', icon: WbSunnyIcon },
    autumn: { label: 'Autumn', icon: ParkIcon },
};

// Time zones whose name alone tells us they are south of the equator.
const SOUTHERN_PREFIXES = ['Australia/', 'Antarctica/', 'America/Argentina/'];

// Southern-hemisphere zones outside those prefixes, including the legacy
// aliases some browsers still report (e.g. America/Buenos_Aires, NZ).
const SOUTHERN_ZONES = new Set([
    // Pacific
    'Pacific/Auckland', 'Pacific/Chatham', 'Pacific/Fiji', 'Pacific/Tongatapu', 'Pacific/Apia',
    'Pacific/Noumea', 'Pacific/Efate', 'Pacific/Port_Moresby', 'Pacific/Tahiti', 'Pacific/Rarotonga',
    'Pacific/Easter', 'Pacific/Norfolk', 'Pacific/Guadalcanal', 'Pacific/Bougainville', 'Pacific/Pago_Pago',
    'Pacific/Niue', 'Pacific/Fakaofo', 'Pacific/Funafuti', 'Pacific/Wallis', 'Pacific/Marquesas',
    'Pacific/Gambier', 'Pacific/Pitcairn', 'Pacific/Galapagos', 'NZ', 'NZ-CHAT',
    // South America
    'America/Santiago', 'America/Punta_Arenas', 'America/Sao_Paulo', 'America/Montevideo', 'America/Asuncion',
    'America/La_Paz', 'America/Lima', 'America/Buenos_Aires', 'America/Cordoba', 'America/Catamarca',
    'America/Jujuy', 'America/Mendoza', 'America/Rosario', 'America/Cuiaba', 'America/Campo_Grande',
    'America/Porto_Velho', 'America/Rio_Branco', 'America/Eirunepe', 'America/Manaus', 'America/Recife',
    'America/Fortaleza', 'America/Bahia', 'America/Maceio', 'America/Belem', 'America/Araguaina',
    'America/Noronha', 'America/Santarem', 'America/Guayaquil', 'Brazil/East', 'Brazil/West', 'Brazil/Acre',
    'Brazil/DeNoronha', 'Chile/Continental', 'Chile/EasterIsland',
    // Africa
    'Africa/Johannesburg', 'Africa/Maseru', 'Africa/Mbabane', 'Africa/Maputo', 'Africa/Harare',
    'Africa/Lusaka', 'Africa/Lubumbashi', 'Africa/Blantyre', 'Africa/Gaborone', 'Africa/Windhoek',
    'Africa/Luanda', 'Africa/Kinshasa', 'Africa/Brazzaville', 'Africa/Dar_es_Salaam', 'Africa/Nairobi',
    'Africa/Kigali', 'Africa/Bujumbura',
    // Indian Ocean
    'Indian/Antananarivo', 'Indian/Mauritius', 'Indian/Reunion', 'Indian/Comoro', 'Indian/Mayotte',
    'Indian/Kerguelen', 'Indian/Cocos', 'Indian/Christmas', 'Indian/Mahe', 'Indian/Chagos',
    // Asia
    'Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura', 'Asia/Dili',
    // Atlantic
    'Atlantic/St_Helena', 'Atlantic/South_Georgia', 'Atlantic/Stanley',
]);

const localTimeZone = () => {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch (_e) {
        return undefined;
    }
};

// Guesses the visitor's hemisphere from an IANA time zone. Unknown zones count as northern.
export const hemisphere = (timeZone = localTimeZone()) => {
    if (typeof timeZone !== 'string') return 'north';
    if (SOUTHERN_PREFIXES.some(prefix => timeZone.startsWith(prefix))) return 'south';
    return SOUTHERN_ZONES.has(timeZone) ? 'south' : 'north';
};

// Meteorological seasons: Dec-Feb, Mar-May, Jun-Aug and Sep-Nov. The south is two seasons ahead.
export const seasonFor = (date = new Date(), hemi = hemisphere()) => {
    const quarter = Math.floor(((date.getMonth() + 1) % 12) / 3);
    const shift = hemi === 'south' ? 2 : 0;
    return SEASONS[(quarter + shift) % SEASONS.length];
};
