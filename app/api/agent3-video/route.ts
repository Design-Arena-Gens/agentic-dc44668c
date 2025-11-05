import { NextResponse } from 'next/server';
import { writeFile, readFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

export async function POST(request: Request) {
  try {
    const { voiceover, images, duration } = await request.json();

    // Create output directories
    const publicDir = path.join(process.cwd(), 'public');
    const mediaDir = path.join(publicDir, 'media');
    const videosDir = path.join(publicDir, 'videos');

    if (!existsSync(videosDir)) {
      await mkdir(videosDir, { recursive: true });
    }

    // Calculate timing for each image based on script duration
    const imageDuration = duration / images.length;

    // Create video metadata for client-side rendering
    const videoMetadata = {
      images: images.map((img: string, index: number) => ({
        src: img,
        startTime: index * imageDuration,
        duration: imageDuration,
      })),
      voiceover,
      totalDuration: duration,
      backgroundMusic: '/media/background-music.mp3',
    };

    // Save video metadata
    const metadataPath = path.join(videosDir, 'video-metadata.json');
    await writeFile(metadataPath, JSON.stringify(videoMetadata, null, 2));

    // Create a simple HTML5 video preview
    const videoHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { margin: 0; background: #000; display: flex; justify-content: center; align-items: center; height: 100vh; }
    #video-container { position: relative; width: 1920px; height: 1080px; max-width: 100%; max-height: 100vh; }
    #current-image { width: 100%; height: 100%; object-fit: cover; position: absolute; top: 0; left: 0; transition: opacity 0.5s; }
    #controls { position: absolute; bottom: 20px; left: 50%; transform: translateX(-50%); z-index: 10; }
    button { padding: 10px 20px; font-size: 16px; cursor: pointer; }
  </style>
</head>
<body>
  <div id="video-container">
    <img id="current-image" src="${images[0]}" />
    <audio id="voiceover" src="${voiceover}"></audio>
    <audio id="background-music" src="/media/background-music.mp3" loop volume="0.3"></audio>
    <div id="controls">
      <button onclick="playVideo()">Play</button>
      <button onclick="pauseVideo()">Pause</button>
      <span id="time" style="color: white; margin-left: 20px;">0:00 / ${formatTime(duration)}</span>
    </div>
  </div>
  <script>
    const metadata = ${JSON.stringify(videoMetadata)};
    const imageEl = document.getElementById('current-image');
    const voiceoverEl = document.getElementById('voiceover');
    const musicEl = document.getElementById('background-music');
    const timeEl = document.getElementById('time');
    let currentImageIndex = 0;
    let animationId = null;

    function playVideo() {
      voiceoverEl.play();
      musicEl.play();
      musicEl.volume = 0.3;
      animate();
    }

    function pauseVideo() {
      voiceoverEl.pause();
      musicEl.pause();
      if (animationId) cancelAnimationFrame(animationId);
    }

    function animate() {
      const currentTime = voiceoverEl.currentTime;
      const newIndex = Math.floor(currentTime / ${imageDuration});

      if (newIndex !== currentImageIndex && newIndex < metadata.images.length) {
        currentImageIndex = newIndex;
        imageEl.style.opacity = '0';
        setTimeout(() => {
          imageEl.src = metadata.images[currentImageIndex].src;
          imageEl.style.opacity = '1';
        }, 250);
      }

      timeEl.textContent = formatTime(currentTime) + ' / ' + formatTime(${duration});

      if (currentTime < ${duration}) {
        animationId = requestAnimationFrame(animate);
      }
    }

    function formatTime(seconds) {
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return mins + ':' + (secs < 10 ? '0' : '') + secs;
    }
  </script>
</body>
</html>
    `;

    const videoPath = path.join(videosDir, 'preview.html');
    await writeFile(videoPath, videoHtml);

    // Create placeholder background music
    if (!existsSync(path.join(mediaDir, 'background-music.mp3'))) {
      // In production, you would generate or fetch actual music
      // For now, create an empty placeholder
      await writeFile(path.join(mediaDir, 'background-music.mp3'), '');
    }

    return NextResponse.json({
      videoUrl: '/videos/preview.html',
      videoPath: path.join(videosDir, 'preview.html'),
      metadata: videoMetadata,
    });
  } catch (error: any) {
    console.error('Agent 3 error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
