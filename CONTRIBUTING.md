# 参与贡献

### 报告问题

请说明使用的 DSH 或 Codex 版本、操作系统、是否安装同名项目技能以及复现步骤。可附自行制作且可公开的最小例子。先清除姓名、联系方式、未公开数据和原始档案路径。

### 修改技能

两种宿主共用 `skills/tsinghua-student-ppt/SKILL.md`。入口的 name 和 description 使用单行。调整版式需同步说明、约束和测试，给出材料条件和视觉核验记录，复核后更新 `scripts/assemble_release.py` 中的指纹。原始案例、私有文案、未获授权的标志与照片留在仓库外。说明、版式和配色不包含创建者姓名及本地路径。

### 提交前验证

```sh
npm test
npm ci --prefix skills/tsinghua-student-ppt --ignore-scripts
python -m unittest discover -s tests -p "check*.py"
python scripts/assemble_release.py
python scripts/verify_package.py dist/tsinghua-student-ppt-v1.0.0.zip
npm pack --pack-destination dist --ignore-scripts
python scripts/check_plugin.py dist/dsh-tsinghua-student-ppt-1.0.0.tgz dist/tsinghua-student-ppt-v1.0.0.zip
```

请将程序测试、DSH 安装与技能发现、成片视觉核验分别记录。修改讲稿和构图时，附一组公开材料的试作，说明你实际看过的页面。
