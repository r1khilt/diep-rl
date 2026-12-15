# Run only on the temporary CPU worker for a PyTorch training job.
set -eu
cd /var/tmp/work
case "$(uname -m)" in
  x86_64) arch=x86_64 ;;
  aarch64) arch=aarch64 ;;
  *) exit 2 ;;
esac
pkg="uv-$arch-unknown-linux-gnu"
base=https://github.com/astral-sh/uv/releases/download/0.9.18
curl -fsSL --max-time 25 --retry 1 "$base/$pkg.tar.gz.sha256" -o uv.sha256
curl -fsSL --max-time 45 --retry 1 "$base/$pkg.tar.gz" -o "$pkg.tar.gz"
sha256sum -c uv.sha256
tar xzf "$pkg.tar.gz" "$pkg/uv"
mv "$pkg/uv" uv
./uv venv --python 3.12 .env
./uv pip install --python .env/bin/python --only-binary :all: --no-cache --index https://download.pytorch.org/whl/cpu 'torch==2.8.0+cpu' 'numpy==2.2.6'
.env/bin/python -c 'import torch,numpy;print(torch.__version__,numpy.__version__)'
