# 清华学生 PPT Skill

面向清华大学学生的专业展示、社会实践等工作汇报、个人陈述答辩 skill。

**结论先被看见，关系能够看懂，细节有证据可查。** 从原始材料建立论证，为内容重新构图，生成可编辑 PPTX，并检查实际渲染效果。清华主题来自核验过的视觉识别与扎实的表达方法。

An open-source agent skill for evidence-rich Tsinghua student presentations. Three narrative routes, editable PPTX helpers, and rendered evaluation examples.

## v1 的范围

| 类型 | 核心问题 | v1 验证题 |
| --- | --- | --- |
| 专业展示：讲理 | 问题是什么、方法为何有效、结论到哪里 | 异常回波下的距离估计，可复算数值实验 |
| 工作汇报：讲事 | 做了什么、发现什么、留下什么价值 | “工序之间”制造企业技改与岗位变化社会实践，教学模拟 |
| 个人陈述：讲人 | 本人贡献如何证明岗位匹配 | 许行舟项目负责人竞选，教学模拟 |

v1 在 Codex 工作环境中开发和自验。社会实践、个人陈述采用独立新上下文前向测试，输入仅为 skill、新题目和原始材料，未提供具体参考 PPT。专业展示由开发者完成，开发者此前读过案例，因此不声称认知上的完全盲测。

**DSH 尚未实测，dsh-market 尚未提交。** 用户将接手 DSH 测试；文件结构可移植不等于已验证运行效果。实际环境、修订和验收范围见 [v1 验收记录](docs/V1-RESULTS.md)。

## 下载与安装

下载 [Releases](https://github.com/YushuoWang29/tsinghua-student-ppt/releases) 中的 skill ZIP，解压得到 `tsinghua-student-ppt/`。目录中应直接包含 `SKILL.md`，不要再多套一层同名目录。

在 Codex 中可将该目录放入当前项目的 `.agents/skills/`，或自己的用户技能目录。也可以对 agent 明确指定解压目录中的 `SKILL.md`。

从仓库安装时，复制的技能目录是 `skills/tsinghua-student-ppt/`。

设计方法本身不要求特定渲染库。若使用包内制作工具，在技能目录执行：

```sh
npm ci --ignore-scripts
```

需要 **Node.js 18+、Python 3.10+**。Windows 可用已安装的 PowerPoint 通过系统 PowerShell 渲染；其他系统可使用 LibreOffice + PyMuPDF。字体由本机提供。v1 已验证的具体组合见验收记录。

## 使用

向 agent 提供材料目录、答辩类型、听众与时长，例如：

```text
请使用 $tsinghua-student-ppt。
材料在 ./materials，制作一份6分钟的社会实践答辩PPT。
请讲清选题、现场调研如何改变我们的认识、发现与成果、队员成长和后续工作。
先读取材料，再安排逐页任务，生成可编辑PPTX和PDF，并逐页渲染检查。
```

材料可以是报告、访谈、数据表、照片、代码、工作记录和评价标准。已有完整信息时直接制作；影响论证的关键信息缺失时再补充。事实、计划与示意分别表达。

## 方法与工具

- [SKILL.md](skills/tsinghua-student-ppt/SKILL.md)：入口与三类路线。
- [设计方法](skills/tsinghua-student-ppt/references/design.md)：观点、关系、密度、证据和观看顺序。
- [工作汇报路线](skills/tsinghua-student-ppt/references/work-report.md)：含社会实践的选题、实地认识、成果和育人逻辑。
- [工具与交付](skills/tsinghua-student-ppt/references/production.md)：公开依赖、渲染与结构检查。
- [设计依据](docs/DESIGN-BASIS.md)：教学材料与案例怎样转化为方法。

包内 helper 提供可编辑文字、图表、表格、关系图和图片组件；agent 仍需根据内容选择叙事与构图。主要数据图带内嵌工作簿，照片与原始扫描件使用嵌入图像。v1 提供静态页与分步页，不实现 Morph。

## 样例与复现

[样例入口](examples/README.md) 提供三套完整成片及预览。它们是可检查的测试产物，不是下次制作时必须套用的模板。实际生成只使用 `evals/` 中的新题目和原始材料。

```sh
npm ci --prefix skills/tsinghua-student-ppt --ignore-scripts
python tests/check.py
python skills/tsinghua-student-ppt/scripts/fetch_brand.py local/brand
python evals/professional/simulate.py
node evals/professional/build.mjs
```

`tests/check.py` 检查引用可达性、原生对象、图表数值、图片比例、反向线条和无效 OOXML；它不评价审美。GitHub Actions 只运行这类跨平台结构检查。成片仍需在实际办公软件中渲染并逐页检查。

## 贡献

欢迎提供真实任务、可分发素材、同题输入输出与具体页面反馈。修改规则应说明改善了什么行为，附实际输出，保留事实口径和素材出处。详见 [贡献指南](CONTRIBUTING.md) 与 [路线图](docs/ROADMAP.md)。

## 清华识别与许可

官方屏幕紫色为 **#660874（RGB 102、8、116）**，来源是 [清华官方色彩规范](https://vi.tsinghua.edu.cn/gk/xxbz/scgf.htm)。标识用法依据 [官方校徽规范](https://vi.tsinghua.edu.cn/gk/xxbz/xh.htm)。官方模板用于理解设计元素，原始模板与教学案例不随本仓库分发。

原创代码、文档与模拟测试材料采用 [MIT License](LICENSE)。官方标识、第三方字体及其他素材保留各自权利，详见 [素材说明](docs/ASSETS.md)。本项目是社区项目，非清华大学官方产品。
