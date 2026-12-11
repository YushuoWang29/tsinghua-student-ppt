# 清华学生 PPT Skill

面向清华大学学生的专业展示、社会实践与组织工作汇报、个人陈述答辩。读取材料，形成讲述主线，调用有预览和精确布局的页面设计，再共同完成页面文字、视觉内容与口播备注，交付可编辑 PPTX。

**v1.1.0**：新增 8 个可调用页面实例、混合材料流程与读取工具、文本写作示例、自由画布与原生图片裁切，以及三类共 30 页的新成片。没有图片张数、版式数量或留白比例配额；静态页为默认。原 v1.0 的视觉通过结论已在[历史记录](docs/V1-RESULTS.md)撤回。

An open-source agent skill for evidence-rich Tsinghua student presentations, with visual page examples, mixed-material workflows and editable PPTX tools.

## 下载与安装

下载 [v1.1.0 Release](https://github.com/YushuoWang29/tsinghua-student-ppt/releases/tag/v1.1.0) 的 `tsinghua-student-ppt-v1.1.0.zip`，解压后目录应直接包含 `SKILL.md`。

在 Codex 中，把目录放到项目的 `.agents/skills/` 或用户技能目录；也可直接向 agent 指定 `SKILL.md` 的路径。从仓库安装时复制 `skills/tsinghua-student-ppt/`。使用包内制作工具时，在该目录执行：

```sh
npm ci --ignore-scripts
```

需要 Node.js 18+、Python 3.10+。实际渲染需要 PowerPoint 或 LibreOffice；中文字体由本机提供。材料读取的可选依赖为 PyMuPDF、Pillow、ffmpeg/ffprobe，见[工具说明](skills/tsinghua-student-ppt/references/production.md)。

**DSH 是优先适配目标，目前尚未实际验证；dsh-market 尚未提交。** 本版在 Codex / Windows PowerPoint 环境开发和检查。技能主体、源码和依赖均可独立安装，但这不等于 DSH 运行效果已经通过。具体范围见[v1.1 验收记录](docs/V1.1-RESULTS.md)。

## 使用

```text
请使用 $tsinghua-student-ppt。
材料在 ./materials，做一份 6 分钟的社会实践答辩 PPT。
里面有调研报告、照片、访谈和成果材料。请先理解材料，组织讲述逻辑，
制作可编辑 PPTX 和 PDF，保留逐页口播备注，并检查实际渲染。
```

可以提供报告、论文、照片、视频、简历、班级荣誉、实验记录和已有讲稿，也可以附自己的结构想法。资料足够就直接推进；缺少会改变方向的关键信息时再补充。先形成讲述骨架与逐页任务，页面和口播共同发展，完整逐字稿按需收尾。

| 路线 | 讲述重点 | 本版完整样例 |
| --- | --- | --- |
| 专业展示：讲理 | 问题、机制、结果与边界 | 把温度稳在目标附近，10 页，可复算数值实验 |
| 工作汇报：讲事 | 行动、调研发现、成果与人的变化 | 工位里的学问，11 页，模拟社会实践 |
| 个人陈述：讲人 | 本人经历、贡献与评选要求 | 从第一张照片开始，9 页，模拟奖学金答辩 |

## 方法与页面库

- [SKILL.md](skills/tsinghua-student-ppt/SKILL.md)：执行入口。
- [材料处理](skills/tsinghua-student-ppt/references/materials.md)：事实索引与视觉对象索引，按内容选择读取方式。
- [讲述与写作](skills/tsinghua-student-ppt/references/writing.md)：标题、正文、图注、原话和口播的分工，以及原创示例。
- [8 个页面设计](skills/tsinghua-student-ppt/references/patterns/index.md)：预览、输入条件、构图坐标、文本职责和调整方法；包含可编辑实例 PPTX。
- [设计依据](docs/DESIGN-BASIS.md)：教学与案例的提炼方式和学习范围。
- [三套完整成片](examples/README.md)：PPTX、PDF、总览、备注、原始材料与构建源码。

页面实例为原创教学演示。实际任务中先看相关预览，再根据材料采用、调整或重组。主要文字、表格、关系图和数据图可编辑，原始照片与文档页面保持图像。图片裁切保留嵌入的原图，不把一整页输出成不可编辑图片。

## 复现与验证

```sh
npm ci --prefix skills/tsinghua-student-ppt --ignore-scripts
python tests/check.py
python tests/check_v11.py
python skills/tsinghua-student-ppt/scripts/fetch_brand.py local/brand
python evals/v1.1/professional/simulate.py
node evals/v1.1/build_decks.mjs
```

输入文件已随仓库提供。重新生成 DOCX/PDF 工作物需 PyMuPDF 与 python-docx，再运行 `python evals/v1.1/prepare.py`。测试覆盖文件结构、图表数据、可编辑裁切、原图保留、材料索引与数值一致性；审美仍靠打开实际成片检查。

本版三稿由已读参考案例的开发者制作，并交一个独立上下文审阅，不称为盲测生成。不做 A/B、同题多版本或强制双候选；验收不以平均分代替逐页问题记录。

## 贡献与许可

欢迎提交具体页面反馈、真实材料任务、可公开的页面设计和 DSH 运行记录，见[贡献指南](CONTRIBUTING.md)与[路线图](docs/ROADMAP.md)。私人教学案例和官方模板原件不随包分发。

清华官方屏幕紫色采用 **#660874**，来源为[官方色彩规范](https://vi.tsinghua.edu.cn/gk/xxbz/scgf.htm)；校徽使用依据[官方校徽规范](https://vi.tsinghua.edu.cn/gk/xxbz/xh.htm)。官方模板提供设计元素，页面按内容重新组织。

原创代码、文档和模拟材料采用 [MIT License](LICENSE)。官方标识、字体等保留原权利；AI 情境图及提示词另有[素材记录](docs/ASSETS.md)。本项目是社区项目，非清华大学官方产品。
