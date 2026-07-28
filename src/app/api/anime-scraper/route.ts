import { NextResponse } from 'next/server';

export interface ScraperSourceResult {
  source: string;
  link: string;
  type?: 'hls' | 'mp4' | 'iframe' | string;
  quality?: string;
}

export async function GET() {
  return NextResponse.json({ success: false, message: 'Scraping feature removed' }, { status: 404 });
}

