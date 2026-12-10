# 个人陈述测试复现

本案例为九页、建议五分钟的虚构候选人竞选陈述。姓名、身份、岗位、经历及数字均为教学模拟，不代表清华大学真实组织安排。原始任务见 `brief.md`，事实来源为 `facts.json` 与 `artifacts/`。

## 构建

以下命令从仓库根目录执行。需要 Node.js 18+、Python 3.10+；Node 依赖安装在 skill 目录内，不安装全局包。

```powershell
npm --prefix skills/tsinghua-student-ppt ci
python skills/tsinghua-student-ppt/scripts/fetch_brand.py local/brand
node evals/personal/build.mjs
python evals/personal/verify_outputs.py
```

已有 `local/brand/tsinghua-emblem.jpg` 与来源记录时，可跳过品牌下载。品牌图片直接引用 `local/brand`，原始工作物直接引用 `evals/personal/artifacts`，构建过程不复制 assets 目录。官方标识不属于本仓库的 MIT 许可，不能据此宣称官方背书。

默认输出到 `local/eval-personal-v1`。也可指定输出目录；相对路径相对于调用时的工作目录：

```powershell
node evals/personal/build.mjs local/personal-custom
python evals/personal/verify_outputs.py local/personal-custom
```

构建生成 PPTX、几何记录、`speaker-notes.md` 与 `slide-plan.json`。主张、正文、流程及表格形态为可编辑文本和形状，反馈图为带数据工作簿的原生图表，原始工作物是嵌入图片。作者编写的叙述保留明确事实边界；构建会校验关键统计、候选人和回访时间，材料变化时提示先审阅叙述，避免静默沿用旧数字。

## 渲染与检查

Windows 下使用已安装的 PowerPoint 对实际 PPTX 导出 PDF 和逐页 PNG：

```powershell
python skills/tsinghua-student-ppt/scripts/render.py local/eval-personal-v1/许行舟_项目负责人竞选_教学模拟.pptx --out local/eval-personal-v1/preview --backend powerpoint
python evals/personal/verify_outputs.py --rendered
```

指定其他输出目录时，渲染文件、`--out` 和核验脚本的位置参数使用同一目录。若环境没有 PowerPoint，可按 skill 工具文档改用 `--backend libreoffice`，但需重新视觉检查字体与换行。

不带 `--rendered` 的核验只用 Python 标准库，检查 PPTX 结构、备注、模拟声明、数据与图表、可见动作和来源定位。`--rendered` 还要求已安装 PyMuPDF 与 Pillow，检查 PDF、生成总览及 PDF 抽查图片，并在输出目录有已人工验收的 PNG 哈希记录时比对。没有哈希记录时不会声称视觉验收已完成。

**脚本检查不能替代逐页视觉检查。** 打开 `preview/01.png` 至 `09.png`，确认没有裁切、遮挡或错误换行；检查第 4 页图表中文、17/21 自述口径和三项行动；核对第 8 页计划尚未实施。跨软件或更换字体后需要重新检查。

## 已完成的验证范围

原稿与两轮成片修订已在 Windows PowerPoint 渲染并完成逐页检查。移植公开入口后，默认输出和自定义输出均实际构建、通过结构与事实核验；使用最新共享 helper 重建、渲染，并再次目视检查第 4 页图表文字。公开验收见 [v1记录](../../docs/V1-RESULTS.md)，实际讲述备注在 PPTX 和 `speaker-notes.md` 中。没有动画、其他办公软件或实体投影的通过声明。
