import type { Metadata } from 'next';
import '@fontsource/noto-sans-tc/400.css';
import './globals.css';
import './strategy-board.css';
import './journey-refresh.css';
import './wealth-guild.css';
export const metadata:Metadata={title:'財富旅團｜Life Studio',description:'透過選擇，體驗不同的財務人生'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="zh-Hant"><body>{children}</body></html>;}
