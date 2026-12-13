import { ALL_DESTINATIONS, GALAXIES } from '../components/index.js';

const earth = GALAXIES[0].destinations.find(({ id }) => id === 'earth');

export const tourRoute = [
  earth,
  ...GALAXIES[0].destinations.filter((destination) => destination !== earth)
    .sort((a, b) => a.distFromEarthKm - b.distFromEarthKm),
  ...GALAXIES.slice(1).flatMap(({ destinations }) => destinations)
];

function destinationStop(id, land = false, title) {
  const destination = ALL_DESTINATIONS.find((entry) => entry.id === id);
  return { id, destinationId: id, galaxyId: destination.galaxyId, title: title ?? destination.name, land };
}

export const shortTourStops = [
  destinationStop('earth', true),
  { id: 'moon', destinationId: 'earth-satellite-1', galaxyId: 'milky_way', title: 'Moon', land: true },
  destinationStop('sun', true),
  destinationStop('asteroid_belt'),
  destinationStop('saturn'),
  destinationStop('neptune', true, 'Neptune · Simulated diamond rain'),
  destinationStop('kepler-16b', true, 'Kepler-16 b · Two suns'),
  destinationStop('crab-nebula'),
  destinationStop('m31_ocean', true, 'Mirach-IV · Fictional'),
  destinationStop('m104_ice', true, 'Cryo-Diamond World · Fictional'),
  destinationStop('m87-core'),
  // Keep the original checkpoint IDs for interrupted tours.
  { id: 'gw150914', title: 'Orbiting black holes · Simulation', waypoint: 'binary', seconds: 8 },
  { id: 'cluster', title: 'Galaxy cluster · Simulation', waypoint: 'cluster', seconds: 6 },
  { id: 'cosmic-web', title: 'Cosmic Web' }
];

export function populateShortTourItinerary(list) {
  for (const stop of shortTourStops) {
    const item = document.createElement('li');
    item.textContent = stop.title;
    list.appendChild(item);
  }
}

export function getTourRoute(startId) {
  const offset = tourRoute.findIndex(({ id }) => id === startId);
  if (offset <= 0) return tourRoute;
  const galaxyId = tourRoute[offset].galaxyId;
  const first = tourRoute.findIndex((destination) => destination.galaxyId === galaxyId);
  const end = first + GALAXIES.find((galaxy) => galaxy.id === galaxyId).destinations.length;
  return [
    ...tourRoute.slice(offset, end),
    ...tourRoute.slice(first, offset),
    ...tourRoute.slice(end),
    ...tourRoute.slice(0, first)
  ];
}
