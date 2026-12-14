# 清华学生答辩 PPT

[DSH 插件 v1.0.0](https://github.com/YushuoWang29/tsinghua-student-ppt/releases/download/dsh-v1.0.0/dsh-tsinghua-student-ppt-1.0.0.tgz) · [Codex 技能 ZIP](https://github.com/YushuoWang29/tsinghua-student-ppt/releases/download/dsh-v1.0.0/tsinghua-student-ppt-v1.0.0.zip) · [制作说明](skills/tsinghua-student-ppt/references/production.md) · [参与贡献](CONTRIBUTING.md)

社区项目，面向中文现场汇报。将调研记录、访谈、照片、论文和已有发言稿整理为讲稿、上屏内容与可编辑的 PowerPoint。优先支持社会实践、班团述职和工作总结，也有课程及科研展示版式。个人陈述暂未单独开发。项目与学校官方发布渠道无隶属关系。

## 安装

### DeepSeek Harness

在 DSH 的插件安装入口粘贴下方发行包地址。安装后重新载入插件，在新会话中点名 `tsinghua-student-ppt`。社区目录合并条目并同步后，也可以在 dsh-market 搜索 `YushuoWang29/tsinghua-student-ppt`。

```text
https://github.com/YushuoWang29/tsinghua-student-ppt/releases/download/dsh-v1.0.0/dsh-tsinghua-student-ppt-1.0.0.tgz
```

使用独立 Web 版 CLI 时可运行下方命令。桌面端请使用桌面端的插件管理入口，Web 配置与桌面配置相互独立。

```sh
dsh plugin --profile web add https://github.com/YushuoWang29/tsinghua-student-ppt/releases/download/dsh-v1.0.0/dsh-tsinghua-student-ppt-1.0.0.tgz
```

插件以 bundled 方式注册一项可以由用户或模型调用的技能。插件加载时只读取随包说明，不运行制片程序、不上传材料、无需安装脚本。若项目内另有同名旧技能，DSH 可能优先加载项目版本。

### Codex

从上方下载 ZIP，将解压所得 `tsinghua-student-ppt` 整个目录放在项目的 `.agents/skills/` 中。也可直接复制仓库中的 [技能目录](skills/tsinghua-student-ppt/)。在新会话中用 `$tsinghua-student-ppt` 调用。

## 使用示例

> 请用 tsinghua-student-ppt，根据当前目录的调研报告、推送和照片，准备一场 5 分钟社会实践答辩。听众是没去过当地的师生，请把讲稿放入备注，交付可编辑 PPTX 和预览。材料之间有冲突的地方另列出来。

只需要讲稿或上屏文案时可直接说明。已有讲稿时会保留原稿与顺序。文件留在用户工作区，原始案例、标志和实践照片均不包含在安装包内。处理私人材料前，请核对所用智能体的模型与数据设置。

## 功能与环境

- [讲稿与投影](skills/tsinghua-student-ppt/references/work-story.md)将口头讲解与屏幕信息分开。全稿从 5 套[配色](skills/tsinghua-student-ppt/references/colors.md)选定一套。
- 每页使用库中一种完整静态构图。40 套设计包含用途、适用条件、区别、详述与共 893 个位置锚点。材料不足以成立时说明缺口。
- 检索版式、生成计划和结构核验需要 Python 3.11+。若使用随包 JavaScript 工具，准备 Node.js 18+，在技能副本内运行 `npm ci --ignore-scripts`。预览用 PowerPoint 或 LibreOffice。没有对应软件时须说明未渲染。字体、Office 软件与学校标志需另行准备。
- 本插件向智能体提供指令与工具，演示文稿由智能体结合用户材料制作。结构检查无法代替实际投影、试讲和人工判断。

## 版本与开发

`dsh-v1.0.0` 为 DSH 插件系列的首个版本。原有 `v1.0.0` 和 `v1.1.0` 属于早期技能系列。[历史代码](legacy/)、早期示例和旧版测评保留作回归参考，均不装入插件。当前行为以 [SKILL.md](skills/tsinghua-student-ppt/SKILL.md) 为准。代码与本项目撰写的说明按 [MIT](LICENSE) 发布。
