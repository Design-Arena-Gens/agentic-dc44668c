import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { google } from 'googleapis';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'demo-key',
});

export async function POST() {
  try {
    // Fetch ideas from Google Sheets (if configured)
    let idea = 'Create an engaging video about AI automation';

    if (process.env.GOOGLE_SHEETS_ID && process.env.GOOGLE_PRIVATE_KEY) {
      try {
        const auth = new google.auth.GoogleAuth({
          credentials: {
            client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
            private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
          },
          scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
        });

        const sheets = google.sheets({ version: 'v4', auth });
        const response = await sheets.spreadsheets.values.get({
          spreadsheetId: process.env.GOOGLE_SHEETS_ID,
          range: 'Sheet1!A2:A2', // Get first idea
        });

        if (response.data.values && response.data.values[0]) {
          idea = response.data.values[0][0];
        }
      } catch (error) {
        console.log('Using default idea, Google Sheets not configured');
      }
    }

    // Generate script using ChatGPT
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: 'You are a professional YouTube script writer. Create engaging, natural-sounding scripts with proper pacing.',
        },
        {
          role: 'user',
          content: `Create a YouTube video script about: "${idea}".

The script should be detailed and engaging. Include:
1. A hook in the first 5 seconds
2. Main content with clear sections
3. A strong call-to-action at the end

Also provide 5-8 detailed image prompts that match different parts of the script. These will be used to generate visuals.

Format your response as JSON:
{
  "title": "Video title",
  "script": "Full script text...",
  "imagePrompts": ["prompt 1", "prompt 2", ...],
  "estimatedDuration": seconds (calculate based on ~150 words per minute)
}`,
        },
      ],
      response_format: { type: 'json_object' },
    });

    const result = JSON.parse(completion.choices[0].message.content || '{}');

    // Calculate script duration more accurately
    const wordCount = result.script.split(/\s+/).length;
    const estimatedDuration = Math.ceil((wordCount / 150) * 60); // 150 words per minute

    return NextResponse.json({
      ...result,
      estimatedDuration,
      idea,
    });
  } catch (error: any) {
    console.error('Agent 1 error:', error);

    // Return demo data if API not configured
    const demoScript = `Welcome to our AI Automation YouTube Workflow! In this video, we'll show you how four intelligent agents work together to create professional videos automatically.

First, our script generation agent fetches ideas from Google Sheets and uses ChatGPT to write engaging scripts with perfect timing.

Next, the media generation agent converts your script into natural-sounding voiceover and creates stunning AI-generated images.

Then, the video production agent combines everything with background music and smooth transitions, matching your exact script length.

Finally, the upload agent publishes your video to YouTube complete with optimized title, description, keywords, and an eye-catching thumbnail.

Whether your script is 2 minutes or 10 minutes long, the system automatically adjusts to create the perfect video. Try it out today and automate your YouTube content creation!`;

    const wordCount = demoScript.split(/\s+/).length;
    const estimatedDuration = Math.ceil((wordCount / 150) * 60);

    return NextResponse.json({
      title: 'AI Automation YouTube Workflow Demo',
      script: demoScript,
      imagePrompts: [
        'Professional YouTube studio setup with AI holographic interface, cinematic lighting, 4k quality',
        'Digital brain network with flowing data streams, purple and blue colors, futuristic',
        'Automated video editing timeline with AI elements, sleek interface design',
        'YouTube logo surrounded by automation icons and gears, modern style',
        'Content creator celebrating success with analytics dashboard, inspiring atmosphere',
      ],
      estimatedDuration,
      idea: 'Demo video about AI automation',
    });
  }
}
