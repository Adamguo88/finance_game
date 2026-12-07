import {defineConfig} from 'vitest/config';
export default defineConfig({test:{include:['scripts/measure-domain.ts'],maxWorkers:1,testTimeout:120000}});
