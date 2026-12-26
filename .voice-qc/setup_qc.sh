#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p model
python -m venv .venv
.venv/bin/pip install -q --disable-pip-version-check torch==2.8.0+cpu --index-url https://download.pytorch.org/whl/cpu &
P=$!
(
BASE=https://huggingface.co/facebook/wav2vec2-lv-60-espeak-cv-ft/resolve/ae45363bf3413b374fecd9dc8bc1df0e24c3b7f4
for f in config.json vocab.json preprocessor_config.json tokenizer_config.json special_tokens_map.json pytorch_model.bin; do curl -fsSL --retry 2 --max-time 240 "$BASE/$f" -o "model/$f" & done
curl -fsSL --retry 2 --max-time 240 'https://huggingface.co/egnch/tiny-voca-ru/resolve/406538817cc365e55b6571c12b81ca74e4cb878c/onnx/omograph.onnx' -o model/omograph.onnx &
wait
printf '%s\n' '3173bde9e9ce490fa0f989e413c42f25bc1820c020adc1e6b9b87025b3cfcc5e  model/pytorch_model.bin' '420bb1c83a5c3b5de01692fc7f73be333c6ffb181c30fe32b42294ebaa205b7d  model/omograph.onnx' | sha256sum -c -
) &
M=$!
wait "$P"
.venv/bin/pip install -q --disable-pip-version-check transformers==4.57.3 tiny-voca-ru==0.2.3 onnxruntime numpy scipy faster-whisper==1.2.1 soundfile
wait "$M"
if [[ "${1:-}" == asr ]]; then
 for item in small medium; do
  mkdir -p "asr-$item"
  if [[ "$item" == small ]];then rev=536b0662742c02347bc0e980a01041f333bce120;sha=3e305921506d8872816023e4c273e75d2419fb89b24da97b4fe7bce14170d671;else rev=08e178d48790749d25932bbc082711ddcfdfbc4f;sha=9b45e1009dcc4ab601eff815b61d80e60ce3fd8c74c1a14f4a282258286b51ae;fi
  for f in config.json vocabulary.txt tokenizer.json model.bin; do curl -fsSL --retry 2 --max-time 480 "https://huggingface.co/Systran/faster-whisper-$item/resolve/$rev/$f?download=true" -o "asr-$item/$f" & done
  wait
  printf '%s  asr-%s/model.bin\n' "$sha" "$item" | sha256sum -c -
  if [[ "$item" == small ]];then
    printf '%s\n' 'b55496ac7940a7ae47d2c01eab40edfd8701feec1229d9cce3b40014383fb828  asr-small/config.json' 'fb7b63191e9bb045082c79fd742a3106a12c99513ab30df4a0d47fa6cb6fd0ab  asr-small/tokenizer.json' '34ce3fe1c5041027b3f8d42912270993f986dbc4bb34cf27f951e34a1e453913  asr-small/vocabulary.txt' | sha256sum -c -
  else
    test "$(git hash-object asr-medium/config.json)" = '242aa06a480a7b5509375c645097e87af5136774'
    test "$(git hash-object asr-medium/tokenizer.json)" = '7818adb6de9fa3064d3ff81226fdd675be1f6344'
    test "$(git hash-object asr-medium/vocabulary.txt)" = 'c9074644d9d1205686f16d411564729461324b75'
  fi
 done
fi
echo 'QA dependencies ready'
