#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p design/speech_tokenizer asr-small output/audio output/qa
PYTHON=$(command -v python3.12 || true)
if [[ -z "$PYTHON" ]]; then PYTHON=$(find /opt/hostedtoolcache/Python -maxdepth 4 -type f -path '*/3.12.*/x64/bin/python3.12' -print | sort -V | tail -1); fi
[[ -n "$PYTHON" && -x "$PYTHON" ]]
"$PYTHON" -m venv .venv
.venv/bin/pip install --disable-pip-version-check torch==2.8.0+cpu torchaudio==2.8.0+cpu --index-url https://download.pytorch.org/whl/cpu
.venv/bin/pip install --disable-pip-version-check --no-deps qwen-tts==0.1.1
.venv/bin/pip install --disable-pip-version-check transformers==4.57.3 accelerate==1.12.0 einops==0.8.2 sox==1.5.0 numpy==2.4.0 scipy==1.17.0 soundfile==0.14.0 librosa==0.11.0 onnxruntime==1.24.4 faster-whisper==1.2.1
SOURCE='https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign/resolve/5ecdb67327fd37bb2e042aab12ff7391903235d3'
ASR='https://huggingface.co/Systran/faster-whisper-small/resolve/536b0662742c02347bc0e980a01041f333bce120'
fetch(){ local url="$1" dst="$2";curl -fLsS --retry 2 --max-time 600 "$url?download=true" -o "$dst.partial";mv "$dst.partial" "$dst"; }
export -f fetch;export SOURCE ASR
printf '%s\n' config.json generation_config.json merges.txt preprocessor_config.json tokenizer_config.json vocab.json speech_tokenizer/config.json speech_tokenizer/configuration.json speech_tokenizer/preprocessor_config.json model.safetensors speech_tokenizer/model.safetensors | xargs -P 4 -I % bash -c 'fetch "$SOURCE/$1" "design/$1"' _ %
printf '%s\n' config.json model.bin tokenizer.json vocabulary.txt | xargs -P 3 -I % bash -c 'fetch "$ASR/$1" "asr-small/$1"' _ %
printf '%s\n' '391e8db219f292c515297cdceeb43e4eae67cdde35fa57e79a6a8a532fca0522  design/model.safetensors' '836b7b357f5ea43e889936a3709af68dfe3751881acefe4ecf0dbd30ba571258  design/speech_tokenizer/model.safetensors' '3e305921506d8872816023e4c273e75d2419fb89b24da97b4fe7bce14170d671  asr-small/model.bin' | sha256sum -c -
while read -r sha file;do [[ $(git hash-object "$file") == "$sha" ]] || { echo "Bad git blob $file";exit 1; };done <<'LINES'
2c2c027c574a85c0d5a5d48e3cfed1a8a051ff9d design/config.json
1872b16d4535564abf2db5d6debe6cddd82b7f2e design/generation_config.json
20024bfe7c83998e9aeaf98a0cd6a2ce6306c2f0 design/merges.txt
0525dd953bb9241912f7147666f0d535165d5d4f design/preprocessor_config.json
06cc8dc4c5ec8a1929086b71b98c313020d9268b design/speech_tokenizer/config.json
ab58e2eaf53cd14a1a2a7527d9261ceea93a24cd design/speech_tokenizer/configuration.json
ba40914f4f49ab98a8ca545d4892ef7291a39592 design/speech_tokenizer/preprocessor_config.json
6ff9fd60cc623bb54bbd603cbd418c97a11528d7 design/tokenizer_config.json
4783fe10ac3adce15ac8f358ef5462739852c569 design/vocab.json
e5047537059bd8f182d9ca64c470201585015187 asr-small/config.json
7818adb6de9fa3064d3ff81226fdd675be1f6344 asr-small/tokenizer.json
c9074644d9d1205686f16d411564729461324b75 asr-small/vocabulary.txt
LINES
command -v ffmpeg;command -v ffprobe
.venv/bin/python -c 'import torch,qwen_tts,faster_whisper; print(torch.__version__)'
