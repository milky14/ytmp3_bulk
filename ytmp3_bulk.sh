#!/bin/bash
yt-dlp --flat-playlist --user-agent "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36" --print webpage_url "$1" > links.txt
node download.js "$2"
