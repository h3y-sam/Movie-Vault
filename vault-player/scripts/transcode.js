import fs from 'fs';
import path from 'path';

/**
 * VaultPlayer FFmpeg Transcoder Helper Utility
 * Usage: node scripts/transcode.js <inputFile.mp4> <outputDir>
 */

function generateFFmpegCommand(inputFile: string, outputDir: string): string {
  const absoluteInput = path.resolve(inputFile);
  const absoluteOutput = path.resolve(outputDir);

  if (!fs.existsSync(absoluteOutput)) {
    fs.mkdirSync(absoluteOutput, { recursive: true });
  }

  // FFmpeg multi-bitrate HLS encoding command (1080p, 720p, 480p)
  return `ffmpeg -i "${absoluteInput}" \
  -filter_complex "[0:v]split=3[v1],[v2],[v3]; \
  [v1]scale=w=1920:h=1080[v1out]; \
  [v2]scale=w=1280:h=720[v2out]; \
  [v3]scale=w=854:h=480[v3out]" \
  -map "[v1out]" -c:v:0 libx264 -b:v:0 5000k -maxrate:v:0 5350k -bufsize:v:0 7500k \
  -map "[v2out]" -c:v:1 libx264 -b:v:1 2800k -maxrate:v:1 2996k -bufsize:v:1 4200k \
  -map "[v3out]" -c:v:2 libx264 -b:v:2 1400k -maxrate:v:2 1498k -bufsize:v:2 2100k \
  -map a:0 -c:a:0 aac -b:a:0 192k -ac 2 \
  -map a:0 -c:a:1 aac -b:a:1 128k -ac 2 \
  -map a:0 -c:a:2 aac -b:a:2 96k -ac 2 \
  -f hls \
  -hls_time 10 \
  -hls_playlist_type vod \
  -hls_flags independent_segments \
  -hls_segment_filename "${absoluteOutput}/segment_%v_%03d.ts" \
  -master_pl_name master.m3u8 \
  -var_stream_map "v:0,a:0 v:1,a:1 v:2,a:2" "${absoluteOutput}/stream_%v.m3u8"`;
}

const args = process.argv.slice(2);
if (args.length < 2) {
  console.log('--- VaultPlayer HLS Transcoder CLI Utility ---');
  console.log('Usage: node scripts/transcode.js <inputFile.mp4> <outputDir>');
  console.log('Example: node scripts/transcode.js mymovie.mp4 ./public/streams/550');
} else {
  const cmd = generateFFmpegCommand(args[0], args[1]);
  console.log('\n✅ Executing FFmpeg Transcoding Command:\n');
  console.log(cmd);
}
