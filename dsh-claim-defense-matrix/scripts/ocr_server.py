#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
dsh-claim-defense-matrix v2 — 本地 OCR 服务（仅监听回环地址，纯标准库 HTTP + 懒加载 PaddleOCR）

用法：
    pip install paddleocr pillow
    python scripts/ocr_server.py                # 默认 127.0.0.1:8866，中文模型
    python scripts/ocr_server.py --port 8866 --lang ch

接口：
    GET  /health -> {"ok": true, "service": "claim-defense-ocr", "ready": true/false, ...}
    POST /ocr    body {"image": "data:image/jpeg;base64,..."}（或纯 base64）
                 -> {"ok": true, "lines": [{"text": "...", "score": 0.98, "box": [[x,y],...]}], "text": "..."}

说明：
    * PaddleOCR 首次调用会自动下载模型，因此 /health 不强制加载模型（ready 表示库是否已加载，lazy=true 表示首次 /ocr 才初始化）。
    * 兼容 PaddleOCR 2.x（ocr.ocr(img, cls=True)）与 3.x（ocr.predict(img) 的 OCRResult 输出）。
    * 服务不可用时，插件端会回退到 PDF 文字层并在界面提示启动本脚本。
"""
import argparse
import base64
import io
import json
import os
import sys
import threading
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

MAX_BODY = 24 * 1024 * 1024
_engine_lock = threading.Lock()
_engine = None
_engine_error = ""
_engine_loaded = False


def load_engine(lang):
    """懒加载 PaddleOCR；线程安全。"""
    global _engine, _engine_error, _engine_loaded
    if _engine_loaded:
        return _engine
    with _engine_lock:
        if _engine_loaded:
            return _engine
        try:
            from paddleocr import PaddleOCR  # type: ignore
            attempts = [
                dict(use_angle_cls=True, lang=lang, show_log=False),
                dict(use_textline_orientation=True, lang=lang),
                dict(lang=lang),
            ]
            last = None
            for kwargs in attempts:
                try:
                    _engine = PaddleOCR(**kwargs)
                    _engine_error = ""
                    break
                except TypeError as exc:  # 版本参数差异
                    last = exc
                except Exception as exc:  # noqa: BLE001
                    last = exc
                    break
            if _engine is None and last is not None:
                _engine_error = str(last)
        except Exception as exc:  # noqa: BLE001
            _engine_error = "无法导入 PaddleOCR：%s" % exc
        _engine_loaded = True
        return _engine


def _decode_image(image):
    from PIL import Image  # type: ignore
    if image.startswith("data:"):
        image = image.split(",", 1)[1] if "," in image else ""
    raw = base64.b64decode(image)
    img = Image.open(io.BytesIO(raw))
    if img.mode not in ("RGB", "L"):
        img = img.convert("RGB")
    return img


def _norm_box(box):
    """把 box 规范成 [[x,y],[x,y],[x,y],[x,y]]（四点坐标，number）。"""
    try:
        if box is None:
            return []
        # 2.x: [[x,y],[x,y],[x,y],[x,y]] ; 3.x: ndarray 形状 (4,2) 或 (n,4,2)
        arr = box.tolist() if hasattr(box, "tolist") else box
        if len(arr) == 4 and all(isinstance(p, (list, tuple)) and len(p) == 2 for p in arr):
            return [[float(p[0]), float(p[1])] for p in arr]
        if len(arr) == 2 and all(isinstance(p, (list, tuple)) for p in arr):  # [[x0,y0],[x1,y1]]
            (x0, y0), (x1, y1) = arr
            return [[float(x0), float(y0)], [float(x1), float(y0)], [float(x1), float(y1)], [float(x0), float(y1)]]
        if len(arr) == 4 and all(isinstance(v, (int, float)) for v in arr):  # [x0,y0,x1,y1]
            x0, y0, x1, y1 = arr
            return [[float(x0), float(y0)], [float(x1), float(y0)], [float(x1), float(y1)], [float(x0), float(y1)]]
    except Exception:  # noqa: BLE001
        pass
    return []


def _parse_result(result):
    """把 PaddleOCR 2.x / 3.x 结果统一成 lines 列表。"""
    lines = []
    if result is None:
        return lines
    # 统一成“单张图片的结果列表”
    if isinstance(result, dict):
        texts = result.get("rec_texts") or result.get("rec_txts") or []
        scores = result.get("rec_scores") or result.get("rec_scores") or []
        polys = result.get("rec_polys") or result.get("dt_polys") or result.get("rec_boxes") or []
        for i, text in enumerate(texts):
            score = float(scores[i]) if i < len(scores) else 0.0
            box = _norm_box(polys[i]) if i < len(polys) else []
            lines.append({"text": str(text), "score": round(score, 4), "box": box})
        return lines
    if hasattr(result, "json"):
        try:
            j = result.json
            if isinstance(j, dict) and "res" in j:
                j = j["res"]
            if isinstance(j, dict):
                return _parse_result(j)
        except Exception:  # noqa: BLE001
            pass
    if isinstance(result, (list, tuple)):
        for page in result:
            if page is None:
                continue
            # 3.x 的 OCRResult 对象
            if not isinstance(page, (list, tuple)) and not isinstance(page, dict):
                texts = getattr(page, "rec_texts", None)
                if texts is None:
                    page = _parse_result(page)
                    lines.extend(page)
                    continue
                scores = getattr(page, "rec_scores", []) or []
                polys = getattr(page, "rec_polys", None)
                if polys is None:
                    polys = getattr(page, "dt_polys", None) or []
                for i, text in enumerate(texts):
                    score = float(scores[i]) if i < len(scores) else 0.0
                    box = _norm_box(polys[i]) if i < len(polys) else []
                    lines.append({"text": str(text), "score": round(score, 4), "box": box})
                continue
            if isinstance(page, dict):
                lines.extend(_parse_result(page))
                continue
            # 2.x: 每页是 [[box, (text, score)], ...]
            for item in page:
                if not isinstance(item, (list, tuple)) or len(item) < 2:
                    continue
                box, rec = item[0], item[1]
                if isinstance(rec, (list, tuple)) and len(rec) >= 1:
                    text = str(rec[0])
                    score = float(rec[1]) if len(rec) > 1 else 0.0
                else:
                    text, score = str(rec), 0.0
                lines.append({"text": text, "score": round(score, 4), "box": _norm_box(box)})
    return lines


def run_ocr(image_b64, lang):
    engine = load_engine(lang)
    if engine is None:
        raise RuntimeError(_engine_error or "PaddleOCR 未就绪")
    img = _decode_image(image_b64)
    try:
        import numpy as np  # type: ignore
        arr = np.array(img)
    except Exception:  # noqa: BLE001
        arr = img
    result = None
    if hasattr(engine, "predict"):
        try:
            result = engine.predict(arr)
        except Exception:  # noqa: BLE001
            result = None
    if result is None:
        result = engine.ocr(arr, cls=True)
    lines = _parse_result(result)
    lines = [ln for ln in lines if ln.get("text", "").strip()]
    return lines


class Handler(BaseHTTPRequestHandler):
    server_version = "ClaimDefenseOCR/2.0"
    lang = "ch"

    def log_message(self, fmt, *args):  # noqa: A003
        sys.stderr.write("[ocr] " + (fmt % args) + "\n")

    def _send(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        try:
            self.wfile.write(body)
        except BrokenPipeError:
            pass

    def do_GET(self):  # noqa: N802
        if self.path.rstrip("/") in ("/health", ""):
            self._send(200, {
                "ok": True, "service": "claim-defense-ocr", "engine": "paddleocr", "lang": self.lang,
                "ready": _engine is not None, "lazy": True, "error": _engine_error,
            })
            return
        self._send(404, {"ok": False, "error": "未知路径，请使用 GET /health 或 POST /ocr"})

    def do_POST(self):  # noqa: N802
        if self.path.rstrip("/") != "/ocr":
            self._send(404, {"ok": False, "error": "未知路径，请使用 POST /ocr"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0") or "0")
        except ValueError:
            length = 0
        if length <= 0 or length > MAX_BODY:
            self._send(413 if length > MAX_BODY else 400, {"ok": False, "error": "请求体为空或过大（上限 24MB）"})
            return
        try:
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
            image = payload.get("image", "")
            if not isinstance(image, str) or len(image) < 64:
                self._send(400, {"ok": False, "error": "缺少 image（base64 或 dataURL）"})
                return
            lines = run_ocr(image, self.lang)
            self._send(200, {
                "ok": True, "count": len(lines), "lines": lines,
                "text": "\n".join(ln["text"] for ln in lines),
                "engine": "paddleocr", "lang": self.lang,
            })
        except Exception as exc:  # noqa: BLE001
            traceback.print_exc()
            self._send(500, {"ok": False, "error": "%s: %s" % (type(exc).__name__, exc)})


def main():
    parser = argparse.ArgumentParser(description="请求权—抗辩矩阵本地 OCR 服务（PaddleOCR）")
    parser.add_argument("--host", default="127.0.0.1", help="监听地址，默认仅回环 127.0.0.1")
    parser.add_argument("--port", type=int, default=int(os.environ.get("CLAIM_DEFENSE_OCR_PORT", "8866")))
    parser.add_argument("--lang", default="ch", help="PaddleOCR 语言模型，默认 ch")
    parser.add_argument("--preload", action="store_true", help="启动时预加载模型（默认懒加载）")
    args = parser.parse_args()
    if args.host not in ("127.0.0.1", "localhost", "::1"):
        print("[warn] 建议仅监听回环地址；当前 host=%s" % args.host, file=sys.stderr)
    Handler.lang = args.lang
    if args.preload:
        load_engine(args.lang)
    httpd = ThreadingHTTPServer((args.host, args.port), Handler)
    print("claim-defense OCR server listening on http://%s:%d  (lang=%s, lazy=%s)" % (args.host, args.port, args.lang, not args.preload))
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nbye")
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
