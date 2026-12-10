# 社会实践答辩可复现构建

`build.mjs` 依据本目录的教学模拟素材，生成11页、建议6分钟的清华主题社会实践答辩。没有参考PPT。

## 依赖与素材

- Node.js 18+、Python 3.10+，以及指定skill的现有依赖。
- 原始材料固定读取本目录的 `facts.json` 和 `artifacts/`。
- 官方校徽读取 `local/brand/tsinghua-emblem.jpg`，来源记录保留在 `local/brand/sources.json`。没有素材时，先按skill的 `fetch_brand.py` 说明获取。
- 实际渲染需要PowerPoint或LibreOffice。以下命令使用Windows PowerPoint。

## 从仓库根目录构建

```powershell
node evals/social-practice/build.mjs
python evals/social-practice/finalize.py
python skills/tsinghua-student-ppt/scripts/audit_pptx.py local/eval-social-v1/工序之间_社会实践答辩.pptx --out local/eval-social-v1/audit.json
python skills/tsinghua-student-ppt/scripts/render.py local/eval-social-v1/工序之间_社会实践答辩.pptx --out local/eval-social-v1/preview --backend powerpoint
```

默认输出目录为 `local/eval-social-v1`，与执行命令时的当前目录无关。构建生成PPTX、几何记录、事实副本、页面计划和逐页讲者备注。视觉验收记录由实际检查后另外填写，不自动宣称通过。

## 指定输出目录

```powershell
node evals/social-practice/build.mjs --out local/my-social-practice
python evals/social-practice/finalize.py --out local/my-social-practice
```

相对输出路径以命令当前目录为基准，也可传绝对路径。后续audit与render命令改用同一输出路径。

`finalize.py` 在内嵌Excel图表工作表的绘图区之外写入来源说明，重复运行不会产生重复行。图表东亚字体由共享helper的 `Deck.save` 处理。原始素材、共享skill和官方品牌文件均不由这些脚本改写。

## 内容边界

所有支队活动、接待单位、访谈、数据、反馈和工作物均为教学模拟。封面AI场景插图不是到访证据。企业试用与效果尚未验证，稿件不声称行业代表性、企业采纳或效率提升。
