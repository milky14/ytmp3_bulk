const fs = require('fs');
const path = require('path');
const { YtDlp } = require('ytdlp-nodejs');

// ==================== CONFIGURATION ====================
var OUTPUT_DIR = path.join(__dirname, 'downloads'); //default download path
const LINKS_FILE = path.join(__dirname, 'links.txt');
// =======================================================

process.argv.forEach(function (val, index, array) {
  if (index == 2) {
    if (val != "")
        OUTPUT_DIR = val;
    else 
        console.log("\nWARNING: Didn't specify a downloads path; using default");
    }
});

if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR);
}

function readLinksFromFile() {
    if (!fs.existsSync(LINKS_FILE)) {
        console.error(`❌ Error: The file "${LINKS_FILE}" was not found.`);
        process.exit(1);
    }
    const content = fs.readFileSync(LINKS_FILE, 'utf-8');
    return content
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(line => line.length > 0 && line.startsWith('http'));
}

// Funkcja generująca losowy czas oczekiwania między filmami
function getRandomDelay(minSeconds, maxSeconds) {
    return Math.floor(Math.random() * (maxSeconds - minSeconds + 1) + minSeconds) * 1000;
}

async function runLocalBulkDownload() {
    const youtubeUrls = readLinksFromFile();

    if (youtubeUrls.length === 0) {
        console.log('WARNING: No valid YouTube URLs found in links.txt.');
        process.exit(0); // Zamykamy skrypt, jeśli plik jest pusty
    }

    const ytdlp = new YtDlp();

    console.log("Checking for local media engines...");
    
    try {
        const check = await ytdlp.checkInstallationAsync({ ffmpeg: true }).catch(() => false);
        if (!check) {
            console.log("   -> Pre-requisites missing. Automatically downloading FFmpeg utilities...");
            await ytdlp.downloadFFmpeg();
            console.log("   -> FFmpeg ready!");
        }
    } catch (e) {
        console.log("   -> Initializing local media binaries sequence...");
        await ytdlp.downloadFFmpeg().catch(() => {});
    }

    console.log(`\nStarting local bulk download for ${youtubeUrls.length} videos...\n`);

    for (let i = 0; i < youtubeUrls.length; i++) {
        const url = youtubeUrls[i];
        const indexDisplay = `[${i + 1}/${youtubeUrls.length}]`;

        console.log(`${indexDisplay} Fetching info & converting: ${url}`);

        try {
            await ytdlp.downloadAsync(url, {
                format: {
                    filter: 'audioonly',
                    type: 'mp3'
                },
                output: path.join(OUTPUT_DIR, '%(title)s.%(ext)s'),
                args: [
                    '--no-playlist',
                    '--userAgent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                ],
                onProgress: (progress) => {
                    if (progress && progress.percentage_str) {
                        process.stdout.write(`   -> Progress: ${progress.percentage_str}\r`);
                    }
                }
            });

            console.log(`\n   SUCCESS! Saved track directly to downloads directory.`);

        } catch (error) {
            console.error(`\n   ERROR: Local engine error processing this video: ${error.message}\n`);
        }

        // Czekamy tylko, jeśli w kolejce są jeszcze jakieś filmy
        if (i < youtubeUrls.length - 1) {
            const delayTime = getRandomDelay(4, 10); 
            console.log(`   Waiting ${delayTime / 1000} seconds before next download to protect your IP...\n`);
            await new Promise(resolve => setTimeout(resolve, delayTime));
        }
    }

    console.log('\nLocal bulk download queue completely finished!');
    
    // WYMUSZENIE ZAMKNIĘCIA PROCESU
    // Ta linijka zabije wszelkie wiszące procesy w tle i elegancko wróci do czystej konsoli bash
    process.exit(0);
}

runLocalBulkDownload();