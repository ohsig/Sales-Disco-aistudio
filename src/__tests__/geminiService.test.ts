import { describe, it, expect } from 'vitest';
import * as geminiService from '../../services/geminiService';

describe('Gemini Service Module', () => {
  describe('Module Exports', () => {
    it('exports createSimulationChat function', () => {
      expect(geminiService.createSimulationChat).toBeDefined();
      expect(typeof geminiService.createSimulationChat).toBe('function');
    });

    it('exports connectToLiveSession function', () => {
      expect(geminiService.connectToLiveSession).toBeDefined();
      expect(typeof geminiService.connectToLiveSession).toBe('function');
    });

    it('exports sendMessageToAgent function', () => {
      expect(geminiService.sendMessageToAgent).toBeDefined();
      expect(typeof geminiService.sendMessageToAgent).toBe('function');
    });

    it('exports generateFeedback function', () => {
      expect(geminiService.generateFeedback).toBeDefined();
      expect(typeof geminiService.generateFeedback).toBe('function');
    });

    it('exports decode function', () => {
      expect(geminiService.decode).toBeDefined();
      expect(typeof geminiService.decode).toBe('function');
    });

    it('exports encode function', () => {
      expect(geminiService.encode).toBeDefined();
      expect(typeof geminiService.encode).toBe('function');
    });

    it('exports decodeAudioData function', () => {
      expect(geminiService.decodeAudioData).toBeDefined();
      expect(typeof geminiService.decodeAudioData).toBe('function');
    });

    it('exports createBlob function', () => {
      expect(geminiService.createBlob).toBeDefined();
      expect(typeof geminiService.createBlob).toBe('function');
    });
  });

  describe('Audio Utility Functions', () => {
    it('encode correctly converts Uint8Array to base64', () => {
      const testBytes = new Uint8Array([72, 101, 108, 108, 111]); // "Hello"
      const result = geminiService.encode(testBytes);
      expect(result).toBe('SGVsbG8=');
    });

    it('decode correctly converts base64 to Uint8Array', () => {
      const base64 = 'SGVsbG8='; // "Hello"
      const result = geminiService.decode(base64);
      expect(result).toBeInstanceOf(Uint8Array);
      expect(Array.from(result)).toEqual([72, 101, 108, 108, 111]);
    });

    it('encode and decode are inverse operations', () => {
      const original = new Uint8Array([1, 2, 3, 4, 5, 255, 0, 128]);
      const encoded = geminiService.encode(original);
      const decoded = geminiService.decode(encoded);
      expect(Array.from(decoded)).toEqual(Array.from(original));
    });

    it('createBlob returns object with data and mimeType', () => {
      const testData = new Float32Array([0.5, -0.5, 0.25, -0.25]);
      const blob = geminiService.createBlob(testData);
      expect(blob).toHaveProperty('data');
      expect(blob).toHaveProperty('mimeType');
      expect(blob.mimeType).toBe('audio/pcm;rate=16000');
      expect(typeof blob.data).toBe('string');
    });
  });
});
