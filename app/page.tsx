'use client';

import { useState } from 'react';
import { Play, FileText, Image, Video, Upload, CheckCircle, Loader2, Settings } from 'lucide-react';

export default function Home() {
  const [status, setStatus] = useState<string>('');
  const [progress, setProgress] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [youtubeLink, setYoutubeLink] = useState<string>('');
  const [configMode, setConfigMode] = useState(false);

  const addLog = (message: string) => {
    setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${message}`]);
  };

  const startWorkflow = async () => {
    setIsProcessing(true);
    setLogs([]);
    setVideoUrl('');
    setYoutubeLink('');
    setProgress(0);

    try {
      // Agent 1: Fetch ideas and generate script
      setStatus('Agent 1: Fetching ideas from Google Sheets...');
      addLog('Starting Agent 1: Script Generation');
      setProgress(10);

      const scriptResponse = await fetch('/api/agent1-script', {
        method: 'POST',
      });

      if (!scriptResponse.ok) throw new Error('Script generation failed');
      const scriptData = await scriptResponse.json();
      addLog(`Generated script: ${scriptData.script.substring(0, 100)}...`);
      addLog(`Script length: ${scriptData.estimatedDuration} seconds`);
      setProgress(25);

      // Agent 2: Generate voiceover and images
      setStatus('Agent 2: Creating voiceover and generating images...');
      addLog('Starting Agent 2: Media Generation');
      setProgress(30);

      const mediaResponse = await fetch('/api/agent2-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          script: scriptData.script,
          imagePrompts: scriptData.imagePrompts,
          duration: scriptData.estimatedDuration
        }),
      });

      if (!mediaResponse.ok) throw new Error('Media generation failed');
      const mediaData = await mediaResponse.json();
      addLog(`Generated ${mediaData.images.length} images`);
      addLog('Voiceover created successfully');
      setProgress(55);

      // Agent 3: Combine media and create video
      setStatus('Agent 3: Combining media and creating final video...');
      addLog('Starting Agent 3: Video Production');
      setProgress(60);

      const videoResponse = await fetch('/api/agent3-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          voiceover: mediaData.voiceover,
          images: mediaData.images,
          duration: scriptData.estimatedDuration
        }),
      });

      if (!videoResponse.ok) throw new Error('Video creation failed');
      const videoData = await videoResponse.json();
      addLog('Video created successfully');
      setVideoUrl(videoData.videoUrl);
      setProgress(80);

      // Agent 4: Upload to YouTube
      setStatus('Agent 4: Uploading to YouTube...');
      addLog('Starting Agent 4: YouTube Upload');
      setProgress(85);

      const uploadResponse = await fetch('/api/agent4-upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoPath: videoData.videoPath,
          script: scriptData.script,
          title: scriptData.title
        }),
      });

      if (!uploadResponse.ok) throw new Error('YouTube upload failed');
      const uploadData = await uploadResponse.json();
      addLog(`Video uploaded to YouTube: ${uploadData.youtubeUrl}`);
      setYoutubeLink(uploadData.youtubeUrl);
      setProgress(100);

      setStatus('Workflow completed successfully!');
      addLog('All agents completed successfully');
    } catch (error: any) {
      setStatus(`Error: ${error.message}`);
      addLog(`ERROR: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  if (configMode) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 p-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-8">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Configuration</h1>
              <button
                onClick={() => setConfigMode(false)}
                className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
              >
                Back
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold mb-4 text-gray-700 dark:text-gray-200">API Configuration</h2>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Set up your environment variables in the <code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">.env.local</code> file:
                </p>

                <div className="space-y-4 text-sm">
                  <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded">
                    <h3 className="font-semibold mb-2">1. OpenAI API</h3>
                    <p className="text-gray-600 dark:text-gray-400">For script generation</p>
                    <code className="block mt-2 text-xs">OPENAI_API_KEY=sk-...</code>
                  </div>

                  <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded">
                    <h3 className="font-semibold mb-2">2. Google Sheets API</h3>
                    <p className="text-gray-600 dark:text-gray-400">For fetching video ideas</p>
                    <code className="block mt-2 text-xs">
                      GOOGLE_SHEETS_ID=...<br/>
                      GOOGLE_SERVICE_ACCOUNT_EMAIL=...<br/>
                      GOOGLE_PRIVATE_KEY=...
                    </code>
                  </div>

                  <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded">
                    <h3 className="font-semibold mb-2">3. ElevenLabs API</h3>
                    <p className="text-gray-600 dark:text-gray-400">For voiceover generation</p>
                    <code className="block mt-2 text-xs">ELEVENLABS_API_KEY=...</code>
                  </div>

                  <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded">
                    <h3 className="font-semibold mb-2">4. Replicate API</h3>
                    <p className="text-gray-600 dark:text-gray-400">For AI image generation</p>
                    <code className="block mt-2 text-xs">REPLICATE_API_TOKEN=...</code>
                  </div>

                  <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded">
                    <h3 className="font-semibold mb-2">5. YouTube API</h3>
                    <p className="text-gray-600 dark:text-gray-400">For video upload</p>
                    <code className="block mt-2 text-xs">
                      YOUTUBE_CLIENT_ID=...<br/>
                      YOUTUBE_CLIENT_SECRET=...<br/>
                      YOUTUBE_REFRESH_TOKEN=...
                    </code>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-800 dark:text-white mb-4">
            AI YouTube Automation
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300">
            Automated video creation workflow with 4 intelligent agents
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
              <FileText className="w-8 h-8 text-blue-500 mr-3" />
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white">Agent 1</h3>
            </div>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Fetch ideas from Google Sheets and generate script with image prompts
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
              <Image className="w-8 h-8 text-green-500 mr-3" />
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white">Agent 2</h3>
            </div>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Convert script to voiceover and generate animated images
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
              <Video className="w-8 h-8 text-purple-500 mr-3" />
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white">Agent 3</h3>
            </div>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Combine media and produce high-quality video with music
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
              <Upload className="w-8 h-8 text-red-500 mr-3" />
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white">Agent 4</h3>
            </div>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Upload to YouTube with title, description, and thumbnail
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-8 mb-8">
          <div className="flex justify-center gap-4 mb-8">
            <button
              onClick={startWorkflow}
              disabled={isProcessing}
              className={`flex items-center px-8 py-4 rounded-lg text-white font-semibold text-lg transition-all ${
                isProcessing
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700'
              }`}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-6 h-6 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Play className="w-6 h-6 mr-2" />
                  Start Workflow
                </>
              )}
            </button>

            <button
              onClick={() => setConfigMode(true)}
              className="flex items-center px-6 py-4 rounded-lg bg-gray-600 text-white font-semibold hover:bg-gray-700"
            >
              <Settings className="w-6 h-6 mr-2" />
              Configure
            </button>
          </div>

          {status && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-lg font-semibold text-gray-800 dark:text-white">{status}</p>
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">{progress}%</span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                <div
                  className="bg-gradient-to-r from-purple-600 to-blue-600 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {logs.length > 0 && (
            <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 mb-6">
              <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-white">Activity Log</h3>
              <div className="space-y-1 max-h-64 overflow-y-auto font-mono text-sm">
                {logs.map((log, index) => (
                  <div key={index} className="text-gray-700 dark:text-gray-300">
                    {log}
                  </div>
                ))}
              </div>
            </div>
          )}

          {videoUrl && (
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-6 mb-6">
              <div className="flex items-center mb-3">
                <CheckCircle className="w-6 h-6 text-green-600 mr-2" />
                <h3 className="text-lg font-semibold text-green-800 dark:text-green-200">Video Created!</h3>
              </div>
              <video controls className="w-full rounded-lg">
                <source src={videoUrl} type="video/mp4" />
              </video>
            </div>
          )}

          {youtubeLink && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
              <div className="flex items-center mb-3">
                <CheckCircle className="w-6 h-6 text-red-600 mr-2" />
                <h3 className="text-lg font-semibold text-red-800 dark:text-red-200">Published to YouTube!</h3>
              </div>
              <a
                href={youtubeLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 dark:text-blue-400 hover:underline text-lg"
              >
                {youtubeLink}
              </a>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white">How It Works</h2>
          <ol className="space-y-3 text-gray-700 dark:text-gray-300">
            <li className="flex items-start">
              <span className="font-bold text-blue-600 mr-2">1.</span>
              <span>Agent 1 fetches video ideas from your Google Sheet and uses ChatGPT to generate a detailed script and image prompts</span>
            </li>
            <li className="flex items-start">
              <span className="font-bold text-green-600 mr-2">2.</span>
              <span>Agent 2 converts the script into natural voiceover using AI and generates stunning images that are then animated</span>
            </li>
            <li className="flex items-start">
              <span className="font-bold text-purple-600 mr-2">3.</span>
              <span>Agent 3 intelligently combines voiceover and animated images with background music to create a complete video matching your script length</span>
            </li>
            <li className="flex items-start">
              <span className="font-bold text-red-600 mr-2">4.</span>
              <span>Agent 4 schedules the video on YouTube with auto-generated title, description, keywords, and creates an eye-catching thumbnail</span>
            </li>
          </ol>
        </div>
      </div>
    </main>
  );
}
