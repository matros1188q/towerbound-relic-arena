#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p base/speech_tokenizer asr-small asr-medium output/audio
# Standard GitHub ubuntu-latest includes Python 3.12; fail visibly rather than install arbitrary runtime.
PYTHON=$(command -v python3.12 || true)
if [[ -z "$PYTHON" ]]; then PYTHON=$(find /opt/hostedtoolcache/Python -maxdepth 4 -type f -path '*/3.12.*/x64/bin/python3.12' -print | sort -V | tail -1); fi
[[ -n "$PYTHON" && -x "$PYTHON" ]]
"$PYTHON" -m venv .venv
.venv/bin/pip install --disable-pip-version-check torch==2.8.0+cpu torchaudio==2.8.0+cpu --index-url https://download.pytorch.org/whl/cpu
.venv/bin/pip install --disable-pip-version-check --no-deps qwen-tts==0.1.1
.venv/bin/pip install --disable-pip-version-check transformers==4.57.3 accelerate==1.12.0 einops==0.8.2 sox==1.5.0 numpy==2.4.0 scipy==1.17.0 soundfile==0.14.0 librosa==0.11.0 onnxruntime==1.24.4 faster-whisper==1.2.1
# No remote model code; only official revision and safetensors weights.
BASE_REV=5d83992436eae1d760afd27aff78a71d676296fc
ASR_REV=536b0662742c02347bc0e980a01041f333bce120
fetch() { local url="$1" dst="$2"; curl -fLsS --retry 2 --max-time 600 "$url" -o "$dst.partial"; mv "$dst.partial" "$dst"; }
for f in config.json generation_config.json merges.txt preprocessor_config.json tokenizer_config.json vocab.json speech_tokenizer/config.json speech_tokenizer/configuration.json speech_tokenizer/preprocessor_config.json model.safetensors speech_tokenizer/model.safetensors; do
 fetch "https://huggingface.co/Qwen/Qwen3-TTS-12Hz-0.6B-Base/resolve/$BASE_REV/$f?download=true" "base/$f"
done
for f in config.json model.bin tokenizer.json vocabulary.txt; do
 fetch "https://huggingface.co/Systran/faster-whisper-small/resolve/$ASR_REV/$f?download=true" "asr-small/$f"
done
MED_REV=08e178d48790749d25932bbc082711ddcfdfbc4f
for f in config.json model.bin tokenizer.json vocabulary.txt; do
 fetch "https://huggingface.co/Systran/faster-whisper-medium/resolve/$MED_REV/$f?download=true" "asr-medium/$f"
done
printf '%s\n' \
 '180b3b10eb1c9f1b4db7806d5475bae3071c0243c299d49926bab1da3b6946f6  base/model.safetensors' \
 '836b7b357f5ea43e889936a3709af68dfe3751881acefe4ecf0dbd30ba571258  base/speech_tokenizer/model.safetensors' \
 '3e305921506d8872816023e4c273e75d2419fb89b24da97b4fe7bce14170d671  asr-small/model.bin' \
 '9b45e1009dcc4ab601eff815b61d80e60ce3fd8c74c1a14f4a282258286b51ae  asr-medium/model.bin' | sha256sum -c -
# Verify raw bytes against the exact pinned official commit; SHA256 measured after no-filter Git blob verification.
printf '%s\n' \
 'b55496ac7940a7ae47d2c01eab40edfd8701feec1229d9cce3b40014383fb828  asr-small/config.json' \
 'fb7b63191e9bb045082c79fd742a3106a12c99513ab30df4a0d47fa6cb6fd0ab  asr-small/tokenizer.json' \
 '34ce3fe1c5041027b3f8d42912270993f986dbc4bb34cf27f951e34a1e453913  asr-small/vocabulary.txt' | sha256sum -c -
test "$(git hash-object asr-medium/config.json)" = '242aa06a480a7b5509375c645097e87af5136774'
test "$(git hash-object asr-medium/tokenizer.json)" = '7818adb6de9fa3064d3ff81226fdd675be1f6344'
test "$(git hash-object asr-medium/vocabulary.txt)" = 'c9074644d9d1205686f16d411564729461324b75'
command -v ffmpeg; command -v ffprobe
.venv/bin/python -c 'import torch,qwen_tts,faster_whisper; print(torch.__version__)'
