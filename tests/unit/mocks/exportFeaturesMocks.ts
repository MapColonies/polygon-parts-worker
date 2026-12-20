import { faker } from '@faker-js/faker';
import type { Polygon } from 'geojson';
import { CORE_VALIDATIONS, RoiFeature, RoiFeatureCollection, RoiProperties } from '@map-colonies/raster-shared';
import { FindPolygonPartsResponse } from '../../../src/common/interfaces';

const createPolygon = (): Polygon => {
  const minX = faker.location.longitude({ min: -179, max: 178 });
  const minY = faker.location.latitude({ min: -89, max: 88 });
  const size = faker.number.float({ min: 0.001, max: 1 });
  return {
    type: 'Polygon',
    coordinates: [
      [
        [minX, minY],
        [minX + size, minY],
        [minX + size, minY + size],
        [minX, minY + size],
        [minX, minY],
      ],
    ],
  };
};

type RoiFeatureWithId = RoiFeature & { id: string };

interface RoiFeatureOverrides extends Partial<Omit<RoiFeatureWithId, 'properties'>> {
  properties?: Partial<RoiProperties>;
}

const createRoiFeature = (overrides: RoiFeatureOverrides = {}): RoiFeatureWithId => {
  const { properties, ...featureOverrides } = overrides;
  return {
    type: 'Feature',
    id: faker.string.uuid(),
    geometry: createPolygon(),
    ...featureOverrides,
    properties: {
      maxResolutionDeg: faker.number.float({ min: CORE_VALIDATIONS.resolutionDeg.min, max: CORE_VALIDATIONS.resolutionDeg.max }),
      minResolutionDeg: CORE_VALIDATIONS.resolutionDeg.max,
      ...properties,
    },
  };
};

const createRoi = (overrides: Partial<RoiFeatureCollection> = {}): RoiFeatureCollection => ({
  type: 'FeatureCollection',
  features: [createRoiFeature()],
  ...overrides,
});

const createFindResponse = (requestFeatureId: string | string[], resolutionDegree: number): FindPolygonPartsResponse =>
  ({
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: createPolygon(),
        properties: {
          id: faker.string.uuid(),
          requestFeatureId,
          resolutionDegree,
          resolutionMeter: faker.number.float({ min: 0.01, max: 80000 }),
        },
      },
    ],
  }) as unknown as FindPolygonPartsResponse;

export { createRoiFeature, createRoi, createFindResponse };
