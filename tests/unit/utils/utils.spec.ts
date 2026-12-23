import { faker } from '@faker-js/faker';
import { RoiFeatureCollection } from '@map-colonies/raster-shared';
import { addFeatureIds, calculateResMeterFromDegree, manipulateFeatures } from '../../../src/utils/utils';
import { exportJobResponseMock } from '../mocks/jobsMocks';
import { createFindResponse, createRoi, createRoiFeature } from '../mocks/exportFeaturesMocks';

describe('utils', () => {
  describe('addFeatureIds', () => {
    it('should add unique IDs to all features', () => {
      const roi: RoiFeatureCollection = exportJobResponseMock.parameters.exportInputParams.roi;
      const result = addFeatureIds(roi);
      expect(result.features[0].id).toBeDefined();
    });
  });

  describe('manipulateFeatures', () => {
    it('should use the ROI max resolution when the part resolution is better', () => {
      const finerRoiFeature = createRoiFeature({ properties: { maxResolutionDeg: 0.0001 } });
      const coarserRoiFeature = createRoiFeature({ properties: { maxResolutionDeg: 0.001 } });
      const roi = createRoi({ features: [finerRoiFeature, coarserRoiFeature] });
      const findResponse = createFindResponse(coarserRoiFeature.id, 0.00001);

      const result = manipulateFeatures(findResponse, roi);

      expect(result.features[0].properties.resolutionDegree).toBe(coarserRoiFeature.properties.maxResolutionDeg);
      expect(result.features[0].properties.resolutionMeter).toBe(calculateResMeterFromDegree(coarserRoiFeature.properties.maxResolutionDeg));
      expect(result.features[0].properties).not.toHaveProperty('requestFeatureId');
    });

    it('should keep the part resolution when it is worse', () => {
      const roiFeature = createRoiFeature({ properties: { maxResolutionDeg: 0.0001 } });
      const roi = createRoi({ features: [roiFeature] });
      const partResolutionDeg = 0.01;
      const findResponse = createFindResponse(roiFeature.id, partResolutionDeg);

      const result = manipulateFeatures(findResponse, roi);

      expect(result.features[0].properties.resolutionDegree).toBe(partResolutionDeg);
    });

    it('should use the best ROI max resolution when the part has several ROI ids', () => {
      const finerRoiFeature = createRoiFeature({ properties: { maxResolutionDeg: 0.0001 } });
      const coarserRoiFeature = createRoiFeature({ properties: { maxResolutionDeg: 0.001 } });
      const roi = createRoi({ features: [finerRoiFeature, coarserRoiFeature] });
      const findResponse = createFindResponse(faker.helpers.shuffle([coarserRoiFeature.id, finerRoiFeature.id]), 0.00001);

      const result = manipulateFeatures(findResponse, roi);

      expect(result.features[0].properties.resolutionDegree).toBe(finerRoiFeature.properties.maxResolutionDeg);
      expect(result.features[0].properties.resolutionMeter).toBe(calculateResMeterFromDegree(finerRoiFeature.properties.maxResolutionDeg));
      expect(result.features[0].properties).not.toHaveProperty('requestFeatureId');
    });

    it('should throw when the ROI id is unknown', () => {
      const roi = createRoi({ features: [createRoiFeature({ properties: { maxResolutionDeg: 0.0001 } })] });
      const unknownId = faker.string.uuid();
      const findResponse = createFindResponse(unknownId, 0.00001);

      expect(() => manipulateFeatures(findResponse, roi)).toThrow(unknownId);
    });

    it('should throw when one of the ROI ids is unknown', () => {
      const roiFeature = createRoiFeature({ properties: { maxResolutionDeg: 0.0001 } });
      const roi = createRoi({ features: [roiFeature] });
      const unknownId = faker.string.uuid();
      const findResponse = createFindResponse(faker.helpers.shuffle([roiFeature.id, unknownId]), 0.00001);

      expect(() => manipulateFeatures(findResponse, roi)).toThrow(unknownId);
    });

    it('should throw when the ROI ids list is empty', () => {
      const roi = createRoi();
      const findResponse = createFindResponse([], 0.00001);

      expect(() => manipulateFeatures(findResponse, roi)).toThrow(/has no requestFeatureId/);
    });
  });
});
