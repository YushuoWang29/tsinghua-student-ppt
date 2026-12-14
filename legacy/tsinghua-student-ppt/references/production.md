# 工具与交付

本 skill 的设计方法与工具解耦。可使用当前环境中能够产出可编辑 PPTX 并渲染的工具。包内提供 Node.js + PptxGenJS 的公开依赖实现，避免依赖特定 harness 的私有服务。

## 包内工具

在 skill 目录执行 `npm ci`。依赖锁定在 package-lock.json。需要 Node.js 18+ 和 Python 3.10+；渲染需要额外的 PowerPoint 或 LibreOffice。中文字体由操作系统提供。

`scripts/deck.mjs` 导出 `Deck` 和 `C`，提供文字、线、形状、图片、图表、表格等低层组件。它不替你选择叙事或版式。为当前内容写 `.mjs` 构建文件，导入绝对路径或相对路径的 helper。所有坐标以英寸计，字体以 pt 计。

```js
import { Deck, C } from '/path/to/skill/scripts/deck.mjs';
const d = new Deck({ title: '课程实验汇报', author: '汇报人', font: 'Microsoft YaHei' });
const s = d.blankSlide({ title: '误差主要来自边缘区域' });
d.text(s, '误差主要来自边缘区域', 0.55, 0.5, 10, 0.7, { size: 30, bold: true });
// 从已读材料添加真实图表、图片、关系图和必要注释。
d.notes(s, ['解释误差与采样位置的关系。'], ['实验记录的具体位置或链接']);
await d.save('/path/to/output/report.pptx');
```

方法签名和选项见 `scripts/deck.mjs`，使用前读取。`d.chart` 与 `d.table` 接受 PptxGenJS 原生选项，复杂图表查阅该库文档。保留构建源码与数据，便于后续改稿。

`blankSlide` 没有自动标题、边线或页脚，适合照片主导、跨区关系图、密集成果页等。旧 `slide` 方法保留供既有代码使用；它的默认页头不是本 skill 的默认构图。`theme` 可调整内容配色，官方品牌色另按规范处理。

`d.image` 接受 PNG/JPEG，默认等比完整显示。`fit:'crop'` 填满区域；`focusX/focusY`（0–1）控制余量从哪边裁去；`region:{left,top,width,height}` 指定原图的归一化局部。嵌入原图并使用 PowerPoint 原生裁切，不把裁好的缩略图当唯一原件。`mask` 提供可编辑透明遮罩，`highlight` 提供可编辑局部框。裁切要保留人物动作、工作物与关键关系，不能只剩人脸。

`d.save` 为图表补齐作者字体对应的东亚字体声明，保留原生图表与数据工作簿；实际字体仍须在渲染机器上存在。原生曲线选项包括 `lineDataSymbol:'none'` 与 `catAxisLabelFrequency:'12'`，不能假设无效选项会报错，必须看最终图表。

## 混合材料读取

```sh
python scripts/index_materials.py /path/to/materials --out /path/to/index
```

工具只读原材料，输出状态表、文本和图片联系表；PDF 需 PyMuPDF，图片索引需 Pillow，视频元数据/抽帧需 ffmpeg 或 ffprobe。可用 `--ffmpeg /path/to/ffmpeg --video-frames 6` 指定抽帧工具。DOCX/PPTX/XLSX 文本提取使用 Python 标准库，不重算公式。视频的语音、动作连续性与完整上下文须另行读取。无依赖或读取失败会明确标记 `unread`，不会伪装为已理解。

按 [材料流程](materials.md) 继续语义阅读。索引不自动替代查原页、识别人和事、核对数据、选择有用照片。扫描 PDF 没有可靠文字时，保留渲染图并明确 OCR 缺口。

## 调用页面实例

先看 [实例索引](patterns/index.md)，再读选中实例的预览与规格。`node scripts/build_patterns.mjs examples.pptx P04 P06` 可重建指定的可编辑实例。构建源码是布局起点，材料、文字与关系需要重写；没有合适实例时直接用低层组件组织页面。

## 渲染与检查

1. `python scripts/audit_pptx.py report.pptx --out audit.json`：读取保存后的 OOXML，检查文件结构、字体、数据图表、备注、图片和可疑占位文字。报告不是审美评分。
2. Windows PowerPoint：`python scripts/render.py report.pptx --out preview --backend powerpoint`。使用系统 PowerShell 调用 PowerPoint，脚本以只读方式打开文件，导出 PNG 和 PDF，只关闭自己打开的文稿，不退出用户的 PowerPoint。
3. LibreOffice：`python scripts/render.py report.pptx --out preview --backend libreoffice`。需要 `soffice` 和 PyMuPDF；使用独立用户配置目录。跨软件可能改变字体或效果，记录实际后端。
4. 打开每页 PNG，按 [验收标准](acceptance.md) 检查。原生 PPTX/PDF 的渲染比代码预览更能反映最终效果。修改后重新导出并看受影响页面。

结构检查发现越界时检查是否属于有意出血的背景，发现重叠时区分有意遮罩与误挡文字。最终判断以画面语义和实际阅读效果为准。

## 输出

默认交付 `.pptx` 与 `.pdf`，需要时提供逐页讲稿、构建源码与来源表。图片不使用机器上的临时路径作为外部链接，全部嵌入文稿。最终输出目录里只保留交付物。

## 能力边界

包内工具提供静态页与相邻分步页，不实现 Morph。校色和可编辑内容可移植，字体和渲染后端仍需在目标环境核验。DSH 的实际运行结果另行记录，不根据文件格式推定通过。
