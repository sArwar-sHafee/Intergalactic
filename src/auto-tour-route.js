import { GALAXIES } from '../components/index.js';

const earth = GALAXIES[0].destinations.find(({ id }) => id === 'earth');

export const tourRoute = [
  earth,
  ...GALAXIES[0].destinations.filter((destination) => destination !== earth)
    .sort((a, b) => a.distFromEarthKm - b.distFromEarthKm),
  ...GALAXIES.slice(1).flatMap(({ destinations }) => destinations)
];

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
