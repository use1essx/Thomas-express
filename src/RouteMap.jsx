import { ArrowUpRight, MapPin } from 'lucide-react';
import { flows, locations } from '../shared/catalog.js';
import { useLanguage } from './Language.jsx';

const project = ({ lat, lng }) => [
  60 + ((lng - 114.07) / 0.18) * 590,
  340 - ((lat - 22.25) / 0.16) * 300,
];

export default function RouteMap({ shipment, compact = false }) {
  const { t: label, placeName } = useLanguage();
  const origin = shipment?.origin ?? locations[0];
  const destination = shipment?.destination ?? locations[1];
  const [x1, y1] = project(origin),
    [x2, y2] = project(destination);
  const midX = (x1 + x2) / 2,
    midY = Math.min(y1, y2) - 45;
  const progress = shipment
    ? flows[shipment.mode].indexOf(shipment.status) / (flows[shipment.mode].length - 1)
    : 0.45;
  const t = progress,
    px = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * midX + t ** 2 * x2,
    py = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * midY + t ** 2 * y2;
  return (
    <div className={`route-map ${compact ? 'compact-map' : ''}`}>
      <div className="map-label">
        <span className="live-dot" /> {label('HONG KONG')}{' '}
        <span className="map-label-divider">/</span> {label('LOCAL NETWORK')}
      </div>
      <svg
        viewBox="0 0 720 380"
        role="img"
        aria-label={label('Schematic route from {origin} to {destination}', {
          origin: placeName(origin),
          destination: placeName(destination),
        })}
      >
        <defs>
          <pattern id="map-grid" width="34" height="34" patternUnits="userSpaceOnUse">
            <path d="M34 0H0V34" fill="none" stroke="#d8ded8" strokeWidth="0.5" />
          </pattern>
          <filter id="map-shadow">
            <feDropShadow dx="0" dy="3" stdDeviation="5" floodColor="#243b32" floodOpacity="0.13" />
          </filter>
        </defs>
        <rect width="720" height="380" fill="#e4ece9" />
        <path
          d="M0 0H720V188L666 201 633 184 600 212 564 199 523 233 480 223 438 256 394 246 352 272 307 264 266 243 212 254 165 224 111 238 70 206 0 220Z"
          fill="#f2f3ec"
        />
        <path
          d="M126 380L168 345 223 335 260 303 302 311 337 294 377 310 418 289 465 307 509 293 560 313 607 308 656 333 720 329V380Z"
          fill="#f2f3ec"
        />
        <path
          d="M25 82L186 108 265 82 348 121 470 82 602 107 720 64M65 170L169 144 278 179 366 156 470 192 580 149 694 170M165 0L186 108 169 144 165 224M348 0V121L366 156 352 272M602 0V107L580 149 564 199M223 335L269 353 377 329 465 353 607 335"
          fill="none"
          stroke="#dce1d5"
          strokeWidth="8"
          strokeLinejoin="round"
        />
        <path
          d="M25 82L186 108 265 82 348 121 470 82 602 107 720 64M65 170L169 144 278 179 366 156 470 192 580 149 694 170M165 0L186 108 169 144 165 224M348 0V121L366 156 352 272M602 0V107L580 149 564 199"
          fill="none"
          stroke="#fff"
          strokeWidth="3"
        />
        <rect width="720" height="380" fill="url(#map-grid)" opacity="0.7" />
        <text
          className="map-district"
          x="340"
          y="284"
          textAnchor="middle"
          fill="#7c9990"
          fontSize="11"
          letterSpacing="4"
        >
          {label('VICTORIA HARBOUR')}
        </text>
        {locations.map((l) => {
          const [x, y] = project(l);
          return (
            <g key={l.id}>
              <circle cx={x} cy={y} r="3" fill="#a3afa3" />
              <text
                className="map-district"
                x={x}
                y={y + 21}
                textAnchor="middle"
                fill="#718075"
                fontSize="11"
              >
                {placeName(l).toUpperCase()}
              </text>
            </g>
          );
        })}
        <path
          d={`M${x1} ${y1} Q${midX} ${midY} ${x2} ${y2}`}
          fill="none"
          stroke="#fff"
          strokeWidth="7"
        />
        <path
          d={`M${x1} ${y1} Q${midX} ${midY} ${x2} ${y2}`}
          fill="none"
          stroke="#e4633e"
          strokeWidth="3"
          strokeDasharray="7 5"
        />
        <circle cx={x1} cy={y1} r="7" fill="#fff" stroke="#283e35" strokeWidth="3" />
        <circle cx={x2} cy={y2} r="8" fill="#e4633e" stroke="#fff" strokeWidth="3" />
        <g filter="url(#map-shadow)">
          <circle cx={px} cy={py} r="16" fill="#263c32" stroke="#fff" strokeWidth="3" />
          <path d={`M${px - 5} ${py}h10m-4 -4 4 4-4 4`} stroke="#fff" fill="none" strokeWidth="2" />
        </g>
        <g transform="translate(675, 42)">
          <path d="M0 13V-4m-4 5 4-5 4 5" stroke="#68796c" fill="none" strokeWidth="1.5" />
          <text y="-11" textAnchor="middle" fill="#68796c" fontSize="9">
            {label('N')}
          </text>
        </g>
      </svg>
      <div className="map-route-tag">
        <MapPin size={15} />
        <span>
          {placeName(origin)} <ArrowUpRight size={13} /> {placeName(destination)}
        </span>
      </div>
      <span className="map-disclaimer">{label('Illustrative route · not live GPS')}</span>
    </div>
  );
}
