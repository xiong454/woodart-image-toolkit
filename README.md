# WoodArt Image Toolkit

**[免费在线体验 · Open web studio](https://xiong454.github.io/woodart-image-toolkit/)**

网页版独有批量压缩与图片去白边。添加图片后打开“在线工具”，选择 WebP 或 JPG，设置质量或目标 KB，点击“导出 ZIP”。目标大小为尽力满足，浅色图片请先核对裁边效果。所有图片留在本机。

The web edition adds target-size JPEG/WebP compression and white or transparent border trimming. Images stay in your browser. The website lives in docs/index.html and is maintained separately from the offline build.

An offline batch image editor for print sellers and illustrators. Resize product photos, split artwork into panels, preview hanging rails and apply a watermark. Runs in your browser. No upload, server, account or package installation.

[Download WoodArt.html](https://github.com/xiong454/woodart-image-toolkit/releases/latest/download/WoodArt.html) · [中文使用说明](#中文使用说明)

![Three-panel print preview with light pine rails](docs/preview.jpg)

## Quick start

Open the downloaded HTML in Edge or Chrome, or clone this repository and open index.html. Select EN for English. Drop a JPG, PNG or WebP file to replace the built-in drawings. Settings affect the whole queue. Turn framing off for simple resizing or watermarking.

- **Size** — Fit only shrinks. Square padding preserves the full image. Center cropping trims edges. A zero side keeps the original long edge. Framing adds space after resizing.
- **Panels** — Choose 1–9 panels. Leave ratios empty for equal widths or enter 1:2:1 for a wide center. Auto detects full-height white or transparent gutters and removes them. Review each preview since blank artwork can resemble a gutter. Perspective and existing frames need manual preparation.
- **Watermark** — Use text or a logo. Auto compares brightness variance across corners and selects the quietest. Tile repeats a rotated stamp. Check readability and placement before saving.
- **Export** — Save a single composite or download a ZIP with numbered names. The optional panel PNGs contain resized artwork without frames or watermarks. Keep them private when sharing marked previews.

## 中文使用说明

下载 WoodArt.html 后双击，用 Edge 或 Chrome 打开。也可以下载源码，解压后打开 index.html。全部在浏览器本地运行，示例画由程序绘制。

1. 添加图片或拖入多张文件。首次导入自动替换示例，设置对整批生效。只需要缩图或水印时请关闭装裱。
2. 选择等比缩小、方图留白或居中裁切。长边填 0 保留原长边。装裱会在调整尺寸后额外增加边距。
3. 可选择 1 至 9 联。宽度比留空为等分，三联可填写 1:2:1。自动识别会移除通高的白色或透明间隔，画面自身的留白也可能被识别，请逐张核对。带旧框或透视的照片需要预处理。
4. 水印支持文字或图片，可自动选择纹理较少的角落，也可倾斜平铺。检查预览后保存当前图或导出 ZIP。勾选另存画芯会附带未加水印的 PNG，公开分享前请检查。
5. 最多 100 张，每张不超过 40 MiB。单张画布上限 3200 万像素、单边 16384 像素，ZIP 数据上限 384 MiB。大图请分批处理。浏览器重新编码会改变元数据，请保留原件。

## Development

Use Node.js 22 or newer. No dependencies.

~~~sh
node --test tests/core.test.js
node build.cjs
~~~

The build bundles local assets and the MIT notice into dist/WoodArt.html. The source entry point needs no build. Canvas limits are 32 MP and 16384 px per side. Each queue accepts 100 files up to 40 MiB each. The archive budget is 384 MiB. Keep originals because browser encoding can discard metadata.

Contributions are welcome. For a bug report, include the browser, image dimensions, settings and a synthetic reproduction. Avoid customer photos and private filenames. For geometry changes, add regression tests and verify both preview and downloaded results.

[MIT license](LICENSE)
