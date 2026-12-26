#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
python3 -m venv .venv
.venv/bin/pip install --disable-pip-version-check faster-whisper==1.2.1 numpy
mkdir -p asr-small
REV=536b0662742c02347bc0e980a01041f333bce120
for f in config.json vocabulary.txt tokenizer.json model.bin; do curl -fsSL --retry 3 --max-time 480 "https://huggingface.co/Systran/faster-whisper-small/resolve/$REV/$f?download=true" -o "asr-small/$f" & done
wait
printf '%s\n' '3e305921506d8872816023e4c273e75d2419fb89b24da97b4fe7bce14170d671  asr-small/model.bin' 'b55496ac7940a7ae47d2c01eab40edfd8701feec1229d9cce3b40014383fb828  asr-small/config.json' 'fb7b63191e9bb045082c79fd742a3106a12c99513ab30df4a0d47fa6cb6fd0ab  asr-small/tokenizer.json' '34ce3fe1c5041027b3f8d42912270993f986dbc4bb34cf27f951e34a1e453913  asr-small/vocabulary.txt' | sha256sum -c -
