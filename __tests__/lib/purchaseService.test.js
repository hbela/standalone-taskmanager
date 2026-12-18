/* global jest, describe, expect, it, beforeEach */
// Runs the real react-native-iap code and only fakes its native part, so a
// renamed function or changed request format in the library fails these tests.
const mockNative = {
  initConnection: jest.fn(),
  fetchProducts: jest.fn(),
  requestPurchase: jest.fn(),
};
jest.mock('react-native-nitro-modules', () => ({
  NitroModules: { createHybridObject: () => mockNative },
}));

import { Platform } from 'react-native';
import { ErrorCode } from 'react-native-iap';
import { IAP_AVAILABLE, IAP_PRODUCT_IDS } from '@/constants/iap';
import { fetchProducts, purchaseProduct } from '@/lib/iap/purchaseService';

describe('purchaseService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.replaceProperty(Platform, 'OS', 'android');
  });

  it('finds the installed purchase library', () => {
    expect(IAP_AVAILABLE).toBe(true);
  });

  it('asks the store for the three one-time products', async () => {
    mockNative.fetchProducts.mockResolvedValue([]);
    await expect(fetchProducts()).resolves.toEqual([]);
    expect(mockNative.fetchProducts).toHaveBeenCalledWith([...IAP_PRODUCT_IDS], 'inapp');
  });

  it('requests the chosen product on Android', async () => {
    await purchaseProduct('coffee_medium');
    expect(mockNative.requestPurchase).toHaveBeenCalledWith({
      android: { skus: ['coffee_medium'] },
    });
  });

  it('requests the chosen product on iOS', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    await purchaseProduct('coffee_medium');
    expect(mockNative.requestPurchase).toHaveBeenCalledWith({
      ios: { sku: 'coffee_medium' },
    });
  });

  it('still has the cancel code used by usePurchase', () => {
    expect(ErrorCode.UserCancelled).toBe('user-cancelled');
  });
});
