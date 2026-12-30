import type { CleanTableApi } from '../core/types';

declare global {
  interface Window {
    __cleanTableApi?: CleanTableApi;
  }
}

export {};
