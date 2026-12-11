# v1.1 完整样例

三份共 30 页，包含可编辑 PPTX、PowerPoint 实际导出的 PDF、原生备注和结构审计。下方总览只用于浏览，细节以 PDF/PPTX 为准。

| 任务 | 成片 | 原始输入 |
| --- | --- | --- |
| 专业展示：把温度稳在目标附近，10 页 | [PPTX](professional/deck.pptx) · [PDF](professional/deck.pdf) · [备注](professional/speaker-notes.md) | [brief](../evals/v1.1/professional/brief.md) · [计算](../evals/v1.1/professional/simulate.py) · [分镜](../evals/v1.1/professional/storyboard.md) |
| 社会实践：工位里的学问，11 页 | [PPTX](social-practice/deck.pptx) · [PDF](social-practice/deck.pdf) · [备注](social-practice/speaker-notes.md) | [brief](../evals/v1.1/social-practice/brief.md) · [事实](../evals/v1.1/social-practice/facts.json) · [分镜](../evals/v1.1/social-practice/storyboard.md) |
| 个人陈述：从第一张照片开始，9 页 | [PPTX](personal/deck.pptx) · [PDF](personal/deck.pdf) · [备注](personal/speaker-notes.md) | [brief](../evals/v1.1/personal/brief.md) · [事实](../evals/v1.1/personal/facts.json) · [分镜](../evals/v1.1/personal/storyboard.md) |

社会实践和个人陈述中的人物、活动、访谈与数据均为原创模拟。专业数据来自确定性数值模型，没有硬件测量。情境图为 AI 生成，不是到访证明或虚构人物肖像。材料目录中的 6 秒视频为静态情境图封装，只用于检查抽帧索引，没有访谈音轨。

## 专业展示

![专业展示 10 页总览](professional/overview.jpg)

## 社会实践

![社会实践 11 页总览](social-practice/overview.jpg)

## 个人陈述

![个人陈述 9 页总览](personal/overview.jpg)

## 复现

```sh
npm ci --prefix skills/tsinghua-student-ppt --ignore-scripts
python skills/tsinghua-student-ppt/scripts/fetch_brand.py local/brand
python evals/v1.1/professional/simulate.py
node evals/v1.1/build_decks.mjs
```

[构建源码](../evals/v1.1/build_decks.mjs) 输出到 `local/v1.1/<类型>/`。输入材料已提供，重新生成工作物需安装 PyMuPDF、python-docx 并执行 `python evals/v1.1/prepare.py`。

```sh
python skills/tsinghua-student-ppt/scripts/render.py <文件.pptx> --out <预览目录> --backend powerpoint
python skills/tsinghua-student-ppt/scripts/audit_pptx.py <文件.pptx> --out <审计.json>
```

实际渲染后逐页检查，完成修订再运行 `python scripts/assemble_release.py` 收集交付物和生成发布包（需 Pillow）。材料用途及阅读范围见 [材料记录](../evals/v1.1/README.md)。

三稿是开发者制作、经独立审阅的测试产物，不是任意模型效果保证。验收范围见 [v1.1 记录](../docs/V1.1-RESULTS.md)。旧版成片可从 [v1.0.0](https://github.com/YushuoWang29/tsinghua-student-ppt/tree/v1.0.0/examples) 查阅，其视觉通过结论已撤回。
