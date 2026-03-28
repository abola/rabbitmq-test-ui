import { describe, it, expect } from 'vitest';
import apiClient from '../client';

describe('apiClient', () => {
  it('should have correct baseURL', () => {
    expect(apiClient.defaults.baseURL).toBe('/api/v1');
  });

  it('should have correct timeout', () => {
    expect(apiClient.defaults.timeout).toBe(15000);
  });

  it('should have JSON content type', () => {
    expect(apiClient.defaults.headers['Content-Type']).toBe('application/json');
  });
});
