# 工具与交付

本 skill 的设计方法与工具解耦。可使用当前环境中能够产出可编辑 PPTX 并渲染的工具。包内提供 Node.js + PptxGenJS 的公开依赖实现，避免依赖特定 harness 的私有服务。

## 包内工具

在 skill 目录执行 `npm ci`。依赖锁定在 package-lock.json。需要 Node.js 18+ 和 Python 3.10+；渲染需要额外的 PowerPoint 或 LibreOffice。中文字体由操作系统提供。

`scripts/deck.mjs` 导出 `Deck` 和 `C`，提供文字、线、形状、图片、图表、表格等低层组件。它不替你选择叙事或版式。为当前内容写 `.mjs` 构建文件，导入绝对路径或相对路径的 helper。所有坐标以英寸计，字体以 pt 计。

```js
import { Deck, C } from '/path/to/skill/scripts/deck.mjs';
const d = new Deck({ title: '课程实验汇报', author: '汇报人', font: 'Microsoft YaHei' });
const s = d.slide('误差主要来自边缘区域', { section: '结果', source: '本次实验记录' });
d.text(s, '为图表和具体证据安排画面', 0.55, 1.4, 7, 0.5, { size: 24 });
// 按设计稿添加真实图表、图片、关系图和注释。
d.notes(s, ['解释误差与采样位置的关系。'], ['实验记录的具体位置或链接']);
await d.save('/path/to/output/report.pptx');
```

方法签名和选项见 `scripts/deck.mjs`，使用前读取。`d.chart` 与 `d.table` 接受 PptxGenJS 原生选项，复杂图表查阅该库文档。保留构建源码与数据，便于后续改稿。

`d.image` 接受 PNG/JPEG，默认按比例完整显示；`fit:'crop'` 填满指定区域。其他格式先转为兼容图片或使用原生对象。`d.save` 为图表补齐与作者字体一致的东亚字体声明，保留原生图表与数据工作簿；实际字体仍须在渲染机器上存在。

## 渲染与检查

1. `python scripts/audit_pptx.py report.pptx --out audit.json`：读取保存后的 OOXML，检查文件结构、字体、数据图表、备注、图片和可疑占位文字。报告不是审美评分。
2. Windows PowerPoint：`python scripts/render.py report.pptx --out preview --backend powerpoint`。使用系统 PowerShell 调用 PowerPoint，脚本以只读方式打开文件，导出 PNG 和 PDF，只关闭自己打开的文稿，不退出用户的 PowerPoint。
3. LibreOffice：`python scripts/render.py report.pptx --out preview --backend libreoffice`。需要 `soffice` 和 PyMuPDF；使用独立用户配置目录。跨软件可能改变字体或效果，记录实际后端。
4. 打开每页 PNG，按 [验收标准](acceptance.md) 检查。原生 PPTX/PDF 的渲染比代码预览更能反映最终效果。修改后重新导出并看受影响页面。

结构检查发现越界时检查是否属于有意出血的背景，发现重叠时区分有意遮罩与误挡文字。最终判断以画面语义和实际阅读效果为准。

## 输出

默认交付 `.pptx` 与 `.pdf`，需要时提供逐页讲稿、构建源码与来源表。图片不使用机器上的临时路径作为外部链接，全部嵌入文稿。最终输出目录里只保留交付物。

## 能力边界

包内工具提供静态页与相邻分步页，不实现 Morph，也不保证任意软件的动画播放效果。校色和可编辑内容可移植，字体和渲染后端仍需在目标环境核验。v1 的 DSH 实际运行结果另行记录，不根据文件格式推定通过。
