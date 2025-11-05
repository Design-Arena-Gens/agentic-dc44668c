# AI YouTube Automation Workflow

An intelligent 4-agent system that automatically creates YouTube videos from scripts with dynamic length matching.

## Features

### Agent 1: Script Generation
- Fetches video ideas from Google Sheets
- Uses ChatGPT to generate engaging scripts
- Creates detailed image prompts for visual content
- Calculates video duration based on script length

### Agent 2: Media Creation
- Converts script to natural voiceover using ElevenLabs
- Generates AI images using Stable Diffusion (Replicate)
- Animates images for dynamic visuals

### Agent 3: Video Production
- Combines voiceover and animated images
- Adds background music
- Creates high-quality video matching exact script duration
- Supports any video length (2 min, 5 min, 10 min, etc.)

### Agent 4: YouTube Upload
- Generates SEO-optimized title and description
- Creates relevant keywords/tags
- Designs eye-catching thumbnail
- Schedules video upload to YouTube

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env.local` file with your API keys:
```env
OPENAI_API_KEY=your_openai_key
GOOGLE_SHEETS_ID=your_sheet_id
GOOGLE_SERVICE_ACCOUNT_EMAIL=your_email
GOOGLE_PRIVATE_KEY=your_private_key
ELEVENLABS_API_KEY=your_elevenlabs_key
REPLICATE_API_TOKEN=your_replicate_token
YOUTUBE_CLIENT_ID=your_youtube_client_id
YOUTUBE_CLIENT_SECRET=your_youtube_client_secret
YOUTUBE_REFRESH_TOKEN=your_refresh_token
```

3. Run development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000)

## How It Works

1. **Idea Generation**: Fetch video concepts from Google Sheets
2. **Script Writing**: AI generates complete script with timing
3. **Voice Synthesis**: Convert text to natural speech
4. **Image Generation**: Create visuals matching script segments
5. **Video Assembly**: Combine all elements with perfect timing
6. **YouTube Publishing**: Upload with optimized metadata

## Video Length Matching

The system automatically adjusts video length based on your script:
- 5-minute script → 5-minute video
- 10-minute script → 10-minute video
- Any custom length supported

Duration is calculated at ~150 words per minute for natural pacing.

## Demo Mode

The app works without API keys in demo mode, showing:
- Sample script generation
- Placeholder images
- Video preview functionality
- Complete workflow demonstration

## Deployment

Deploy to Vercel:
```bash
vercel deploy --prod
```

## Tech Stack

- Next.js 14
- OpenAI GPT-4
- ElevenLabs (Voice)
- Replicate/Stable Diffusion (Images)
- Google APIs (Sheets & YouTube)
- TypeScript
- Tailwind CSS

## License

MIT
