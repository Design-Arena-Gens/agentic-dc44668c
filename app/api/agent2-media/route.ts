import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import Replicate from 'replicate';
import axios from 'axios';

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN || '',
});

export async function POST(request: Request) {
  try {
    const { script, imagePrompts, duration } = await request.json();

    // Create output directories
    const publicDir = path.join(process.cwd(), 'public');
    const mediaDir = path.join(publicDir, 'media');

    if (!existsSync(mediaDir)) {
      await mkdir(mediaDir, { recursive: true });
    }

    // Generate voiceover using ElevenLabs or fallback
    let voiceoverUrl = '/media/voiceover.mp3';

    if (process.env.ELEVENLABS_API_KEY) {
      try {
        const elevenLabsResponse = await axios.post(
          'https://api.elevenlabs.io/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM',
          {
            text: script,
            model_id: 'eleven_monolingual_v1',
            voice_settings: {
              stability: 0.5,
              similarity_boost: 0.75,
            },
          },
          {
            headers: {
              'xi-api-key': process.env.ELEVENLABS_API_KEY,
              'Content-Type': 'application/json',
            },
            responseType: 'arraybuffer',
          }
        );

        await writeFile(
          path.join(mediaDir, 'voiceover.mp3'),
          Buffer.from(elevenLabsResponse.data)
        );
      } catch (error) {
        console.log('ElevenLabs not configured, using text placeholder');
      }
    }

    // Generate images using Replicate
    const images = [];

    for (let i = 0; i < imagePrompts.length; i++) {
      try {
        if (process.env.REPLICATE_API_TOKEN) {
          const output = await replicate.run(
            'stability-ai/sdxl:39ed52f2a78e934b3ba6e2a89f5b1c712de7dfea535525255b1aa35c5565e08b',
            {
              input: {
                prompt: imagePrompts[i],
                negative_prompt: 'ugly, blurry, low quality',
                width: 1920,
                height: 1080,
              },
            }
          ) as string[];

          if (output && output[0]) {
            // Download and save image
            const imageResponse = await axios.get(output[0], {
              responseType: 'arraybuffer',
            });

            const imagePath = `image_${i}.png`;
            await writeFile(
              path.join(mediaDir, imagePath),
              Buffer.from(imageResponse.data)
            );

            images.push(`/media/${imagePath}`);
          }
        } else {
          // Create placeholder image with text
          images.push(await createPlaceholderImage(i, imagePrompts[i], mediaDir));
        }
      } catch (error) {
        console.error(`Error generating image ${i}:`, error);
        images.push(await createPlaceholderImage(i, imagePrompts[i], mediaDir));
      }
    }

    return NextResponse.json({
      voiceover: voiceoverUrl,
      images,
      duration,
    });
  } catch (error: any) {
    console.error('Agent 2 error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

async function createPlaceholderImage(
  index: number,
  prompt: string,
  mediaDir: string
): Promise<string> {
  // Create a simple SVG placeholder
  const colors = ['#667eea', '#764ba2', '#f093fb', '#4facfe', '#43e97b'];
  const color = colors[index % colors.length];

  const svg = `
    <svg width="1920" height="1080" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="grad${index}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:${color};stop-opacity:1" />
          <stop offset="100%" style="stop-color:${shadeColor(color, -30)};stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="1920" height="1080" fill="url(#grad${index})"/>
      <text x="50%" y="50%" font-family="Arial" font-size="48" fill="white" text-anchor="middle" dominant-baseline="middle">
        Scene ${index + 1}
      </text>
      <text x="50%" y="55%" font-family="Arial" font-size="24" fill="white" text-anchor="middle" dominant-baseline="middle" opacity="0.8">
        ${prompt.substring(0, 60)}...
      </text>
    </svg>
  `;

  const imagePath = `image_${index}.svg`;
  await writeFile(path.join(mediaDir, imagePath), svg);

  return `/media/${imagePath}`;
}

function shadeColor(color: string, percent: number): string {
  const num = parseInt(color.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) + amt;
  const G = (num >> 8 & 0x00FF) + amt;
  const B = (num & 0x0000FF) + amt;
  return '#' + (
    0x1000000 +
    (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
    (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
    (B < 255 ? (B < 1 ? 0 : B) : 255)
  ).toString(16).slice(1);
}
