import path from 'path';
import { RoiFeatureCollection } from '@map-colonies/raster-shared';
import { v4 as uuidv4 } from 'uuid';
import { degreesPerPixelToZoomLevel, zoomLevelToResolutionMeter } from '@map-colonies/mc-utils';
import { FindPolygonPartsResponse, ExportPolygonPartsResponse } from '../common/interfaces';

export const calculateResMeterFromDegree = (resolutionDegree: number): number => {
  const zoomLevel = degreesPerPixelToZoomLevel(resolutionDegree);
  const resMeter = zoomLevelToResolutionMeter(zoomLevel) as number;
  return resMeter;
};

export const addFeatureIds = (roi: RoiFeatureCollection): RoiFeatureCollection => {
  roi.features.forEach((feature) => {
    feature.id = uuidv4();
  });
  return roi;
};

export const manipulateFeatures = (findFeaturesResponse: FindPolygonPartsResponse, roi: RoiFeatureCollection): ExportPolygonPartsResponse => {
  const featureIdToMaxResolution = new Map(roi.features.map((feature) => [feature.id, feature.properties.maxResolutionDeg]));

  const updatedFeatures = findFeaturesResponse.features.map((feature) => {
    const { requestFeatureId, ...restProperties } = feature.properties; // Extract & omit requestFeatureId
    const featureResolution = feature.properties.resolutionDegree;

    const requestFeatureIds = Array.isArray(requestFeatureId) ? requestFeatureId : [requestFeatureId];
    if (requestFeatureIds.length === 0) {
      throw new Error(`Polygon part: ${feature.properties.id} has no requestFeatureId`);
    }

    const maxResolutions = requestFeatureIds.map((id) => {
      const maxResolution = featureIdToMaxResolution.get(id);
      if (maxResolution === undefined) {
        throw new Error(`Feature: ${id} doesnt have set maxResolutionDegree`);
      }
      return maxResolution;
    });

    const maxResolution = Math.min(...maxResolutions);

    const resolutionDegree = Math.max(featureResolution, maxResolution);
    const resolutionMeter = calculateResMeterFromDegree(resolutionDegree);

    return {
      ...feature,
      properties: {
        ...restProperties,
        resolutionDegree: resolutionDegree,
        resolutionMeter: resolutionMeter,
      },
    };
  });

  return { ...findFeaturesResponse, features: updatedFeatures };
};

export const buildUrl = (baseUrl: string, relativePath: string): string => {
  const url = new URL(baseUrl);
  url.pathname = path.posix.join(url.pathname, relativePath);
  return url.href;
};
