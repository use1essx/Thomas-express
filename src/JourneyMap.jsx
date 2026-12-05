import { ExternalLink } from 'lucide-react';
import { locations } from '../shared/catalog.js';
import { useLanguage } from './Language.jsx';
import { localizePlace } from './i18n.js';

function districtQuery(district) {
  return `${localizePlace(district, 'en-HK')}, Hong Kong`;
}

export default function JourneyMap({ origin, destination }) {
  const { t, locale, placeName } = useLanguage();
  const start = locations.find((district) => district.id === origin?.id);
  const end = locations.find((district) => district.id === destination?.id);
  if (!start || !end) {
    return (
      <p className="journey-map-note">
        {t('District information is unavailable for this parcel.')}
      </p>
    );
  }

  const from = districtQuery(start);
  const to = districtQuery(end);
  const sameDistrict = start.id === end.id;
  // Leave room for both ends of a cross-harbour route on a narrow phone map.
  const districtSpan = Math.max(Math.abs(start.lng - end.lng), Math.abs(start.lat - end.lat));
  const routeZoom = districtSpan > 0.08 ? '11' : '12';
  const embed = new URL('https://www.google.com/maps');
  embed.search = new URLSearchParams({
    output: 'embed',
    hl: locale === 'zh-HK' ? 'zh-HK' : 'en',
    ...(sameDistrict ? { q: to, z: '15' } : { saddr: from, daddr: to, dirflg: 'd', z: routeZoom }),
  });

  const fullMap = new URL(
    sameDistrict ? 'https://www.google.com/maps/search/' : 'https://www.google.com/maps/dir/',
  );
  fullMap.search = new URLSearchParams({
    api: '1',
    ...(sameDistrict ? { query: to } : { origin: from, destination: to, travelmode: 'driving' }),
  });

  const title = sameDistrict
    ? t('Google Maps district map of {district}', { district: placeName(destination) })
    : t('Google Maps driving route from {origin} to {destination}', {
        origin: placeName(origin),
        destination: placeName(destination),
      });

  return (
    <>
      <iframe
        className="journey-map"
        title={title}
        src={embed.href}
        loading="lazy"
        referrerPolicy="no-referrer"
        allowFullScreen
      />
      <div className="journey-map-caption">
        <p>
          {t(
            sameDistrict
              ? 'Both stops are in the same district.'
              : 'Suggested drive between districts. Track parcel progress in the timeline.',
          )}
        </p>
        <a className="button outline" href={fullMap.href} target="_blank" rel="noopener noreferrer">
          {t('Open in Google Maps')} <ExternalLink size={16} aria-hidden="true" />
        </a>
      </div>
    </>
  );
}
