import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'.',testMatch:'measure-browser.spec.ts',workers:1,timeout:180000,use:{baseURL:process.env.PLAYWRIGHT_BASE_URL??'http://127.0.0.1:3121',viewport:{width:1440,height:900},launchOptions:{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH??'/usr/bin/chromium'}},reporter:'list'});
