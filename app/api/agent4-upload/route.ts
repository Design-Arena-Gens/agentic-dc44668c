import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import OpenAI from 'openai';
import { writeFile, mkdir, readFile } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'demo-key',
});

export async function POST(request: Request) {
  try {
    const { videoPath, script, title } = await request.json();

    // Generate SEO-optimized metadata using ChatGPT
    let metadata = {
      title: title || 'AI Generated Video',
      description: 'Created with AI automation',
      tags: ['AI', 'automation', 'video'],
    };

    if (process.env.OPENAI_API_KEY) {
      try {
        const completion = await openai.chat.completions.create({
          model: 'gpt-4o',
          messages: [
            {
              role: 'system',
              content: 'You are a YouTube SEO expert. Generate optimized titles, descriptions, and tags.',
            },
            {
              role: 'user',
              content: `Based on this video script, generate:
1. An engaging YouTube title (max 70 characters)
2. A comprehensive description (200-300 words)
3. 10-15 relevant tags

Script: "${script.substring(0, 500)}..."

Format as JSON:
{
  "title": "...",
  "description": "...",
  "tags": ["tag1", "tag2", ...]
}`,
            },
          ],
          response_format: { type: 'json_object' },
        });

        metadata = JSON.parse(completion.choices[0].message.content || '{}');
      } catch (error) {
        console.log('Using default metadata');
      }
    }

    // Generate thumbnail
    const thumbnailUrl = await generateThumbnail(title, metadata.title);

    // Upload to YouTube (if configured)
    let youtubeUrl = 'https://youtube.com/watch?v=DEMO_VIDEO_ID';

    if (
      process.env.YOUTUBE_CLIENT_ID &&
      process.env.YOUTUBE_CLIENT_SECRET &&
      process.env.YOUTUBE_REFRESH_TOKEN
    ) {
      try {
        const oauth2Client = new google.auth.OAuth2(
          process.env.YOUTUBE_CLIENT_ID,
          process.env.YOUTUBE_CLIENT_SECRET,
          'http://localhost:3000/oauth2callback'
        );

        oauth2Client.setCredentials({
          refresh_token: process.env.YOUTUBE_REFRESH_TOKEN,
        });

        const youtube = google.youtube({
          version: 'v3',
          auth: oauth2Client,
        });

        // Note: Actual video upload would require the video file in a proper format
        // This is a simplified version showing the structure

        const videoMetadata = {
          snippet: {
            title: metadata.title,
            description: metadata.description,
            tags: metadata.tags,
            categoryId: '22', // People & Blogs
          },
          status: {
            privacyStatus: 'private', // Start as private for safety
            publishAt: new Date(Date.now() + 3600000).toISOString(), // Schedule 1 hour from now
          },
        };

        // In production, you would upload the actual video file here
        // const response = await youtube.videos.insert({...});
        // youtubeUrl = `https://youtube.com/watch?v=${response.data.id}`;

        console.log('YouTube upload configured but using demo mode');
      } catch (error) {
        console.error('YouTube upload error:', error);
      }
    }

    return NextResponse.json({
      youtubeUrl,
      metadata,
      thumbnailUrl,
    });
  } catch (error: any) {
    console.error('Agent 4 error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

async function generateThumbnail(
  originalTitle: string,
  seoTitle: string
): Promise<string> {
  const publicDir = path.join(process.cwd(), 'public');
  const thumbnailsDir = path.join(publicDir, 'thumbnails');

  if (!existsSync(thumbnailsDir)) {
    await mkdir(thumbnailsDir, { recursive: true });
  }

  // Create eye-catching SVG thumbnail
  const svg = `
    <svg width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
        </linearGradient>
        <filter id="shadow">
          <feDropShadow dx="0" dy="4" stdDeviation="8" flood-opacity="0.5"/>
        </filter>
      </defs>

      <!-- Background -->
      <rect width="1280" height="720" fill="url(#bgGrad)"/>

      <!-- Overlay pattern -->
      <circle cx="200" cy="150" r="100" fill="white" opacity="0.1"/>
      <circle cx="1100" cy="550" r="120" fill="white" opacity="0.1"/>

      <!-- Title text -->
      <rect x="80" y="300" width="1120" height="200" fill="white" opacity="0.95" rx="20" filter="url(#shadow)"/>

      <text x="640" y="380" font-family="Arial Black, sans-serif" font-size="56" font-weight="bold" fill="#2d3748" text-anchor="middle" dominant-baseline="middle">
        ${escapeXml(seoTitle.substring(0, 40))}
      </text>

      ${seoTitle.length > 40 ? `
      <text x="640" y="450" font-family="Arial Black, sans-serif" font-size="48" font-weight="bold" fill="#4a5568" text-anchor="middle" dominant-baseline="middle">
        ${escapeXml(seoTitle.substring(40, 70))}
      </text>
      ` : ''}

      <!-- AI Badge -->
      <rect x="1080" y="30" width="160" height="60" fill="#f56565" rx="30"/>
      <text x="1160" y="65" font-family="Arial" font-size="28" font-weight="bold" fill="white" text-anchor="middle">
        AI Made
      </text>
    </svg>
  `;

  const thumbnailPath = path.join(thumbnailsDir, 'thumbnail.svg');
  await writeFile(thumbnailPath, svg);

  return '/thumbnails/thumbnail.svg';
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
