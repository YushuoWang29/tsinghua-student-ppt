# v1 完整样例

三份共31页。每份均有可编辑 PPTX、PowerPoint 实际导出的 PDF、逐页讲述备注和结构审计。预览图只用于快速浏览，阅读细节请打开 PDF。

| 任务 | 文件 | 原始输入与构建 |
| --- | --- | --- |
| 专业展示：异常回波下的距离估计，11页 | [PPTX](professional/deck.pptx) · [PDF](professional/deck.pdf) · [备注](professional/speaker-notes.md) | [brief](../evals/professional/brief.md) · [模拟程序](../evals/professional/simulate.py) · [构建](../evals/professional/build.mjs) |
| 社会实践：工序之间，11页 | [PPTX](social-practice/deck.pptx) · [PDF](social-practice/deck.pdf) · [备注](social-practice/speaker-notes.md) | [brief](../evals/social-practice/brief.md) · [事实材料](../evals/social-practice/facts.json) · [构建](../evals/social-practice/build.mjs) |
| 个人陈述：许行舟竞选，9页 | [PPTX](personal/deck.pptx) · [PDF](personal/deck.pdf) · [备注](personal/speaker-notes.md) | [brief](../evals/personal/brief.md) · [事实材料](../evals/personal/facts.json) · [构建](../evals/personal/build.mjs) |

专业展示是可复算的数值实验，不是硬件测量。社会实践和个人陈述的单位、人物、事迹、数字均为教学模拟。社会实践封面插图由 AI 生成，不作为现场证据。三份作品均不代表清华大学官方背书。

## 专业展示

![专业展示11页总览](professional/overview.jpg)

## 社会实践

![社会实践11页总览](social-practice/overview.jpg)

## 个人陈述

![个人陈述9页总览](personal/overview.jpg)

## 复现

在仓库根目录运行，先安装 Node.js 与 Python：

```sh
npm ci --prefix skills/tsinghua-student-ppt --ignore-scripts
python skills/tsinghua-student-ppt/scripts/fetch_brand.py local/brand
python evals/professional/simulate.py
node evals/professional/build.mjs
node evals/social-practice/build.mjs
python evals/social-practice/finalize.py
node evals/personal/build.mjs
```

原始模拟工作物已随仓库提供。需要重新生成时，安装 PyMuPDF 后运行 `python evals/make_source_artifacts.py --font <中文字体文件>`。复现不需要原始教学 PPT 或案例截图。

构建输出默认为 `local/eval-professional-v1/`、`local/eval-social-v1/`、`local/eval-personal-v1/`。将实际文件传给渲染工具：

```sh
python skills/tsinghua-student-ppt/scripts/render.py <文件.pptx> --out <预览目录> --backend powerpoint
python skills/tsinghua-student-ppt/scripts/audit_pptx.py <文件.pptx> --out <审计.json>
```

在完成逐页视觉检查后，可安装 Pillow 并运行 `python scripts/assemble_release.py`，重新生成公开预览与发布包。

验收依据与限制见 [v1 记录](../docs/V1-RESULTS.md)。这些是测试输出，不是下次任务必须复用的模板。
