# 逐页讲述备注

从交付 PPTX 的原生备注读取。时长为建议分配，未经真人演练。

## 第 1 页

讲述
建议讲述 20 秒。
先提出实验问题：相同目标的多次测距中，如果少数读数明显偏大，怎样估计距离更合适。
本汇报展示计算实验，机制图是示意，不对应某款硬件。

来源与口径
evals/professional/results.json
evals/professional/simulate.py
1

## 第 2 页

讲述
建议讲述 40 秒。
先指向前七次正常波动，再指出最后两次偏大的读数。
这里使用固定样例解释机制，不把这个例子当成算法性能的统计证明。

来源与口径
evals/professional/results.json
evals/professional/simulate.py
2

## 第 3 页

讲述
建议讲述 45 秒。
均值利用了所有观测，但极端值会直接影响它。中位数依赖排序位置，截尾均值在这里删去两端各两项。
三种方法都是已有的基础估计策略，本实验比较适用条件，不声称提出新算法。

来源与口径
evals/professional/results.json
evals/professional/simulate.py
3

## 第 4 页

讲述
建议讲述 40 秒。
强调每个方法收到相同的九个数，避免输入差异造成假优势。
每一档5000组，场景间复用随机数，不能把这些场景说成45000组完全独立采样。
所有异常是向远处偏移的模型，真实传感器可能还有多种误差。

来源与口径
evals/professional/results.json
evals/professional/simulate.py
4

## 第 5 页

讲述
建议讲述 45 秒。
先沿横轴看异常概率，纵轴是统一单位的RMSE。
10%这一档中位数较均值误差小，但到高异常比例时优势明显变化。
所有图表是原生可编辑图表，内嵌数值来自同一结果文件。

来源与口径
evals/professional/results.json
evals/professional/simulate.py
5

## 第 6 页

讲述
建议讲述 25 秒。
本页把无异常条件单独放大，避免只展示对中位数有利的结果。
这是所设高斯噪声条件下的模拟比较，图上的微小差异不应被描述为任何硬件的固定精度。

来源与口径
evals/professional/results.json
evals/professional/simulate.py
6

## 第 7 页

讲述
建议讲述 45 秒。
解释为什么RMSE为4.85厘米，而95%分位仅为2.97厘米：分位数与平方误差关注的部分不同。
1.78%是5000组里89组超过5厘米，仍然需要针对失败情况设计处理机制。

来源与口径
evals/professional/results.json
evals/professional/simulate.py
7

## 第 8 页

讲述
建议讲述 40 秒。
先读上面的排序，再看下面五次异常的情况，核心是中间位置是否仍在正常观测中。
这张图解释当前正向远距异常模型的失效机制。并非任意噪声下五次异常都必然产生相同数值误差。

来源与口径
evals/professional/results.json
evals/professional/simulate.py
8

## 第 9 页

讲述
建议讲述 35 秒。
将异常鲁棒性与校准问题分开。每个数同时加5厘米，三种估计也同时移动5厘米。
这里检验的是估计器的平移性质，不能把它包装为一个新的实验发现。

来源与口径
evals/professional/results.json
evals/professional/simulate.py
9

## 第 10 页

讲述
建议讲述 50 秒。
后续计划必须对应当前结论的条件。三行分别对应运动、相关性和误差类型。
在取得硬件记录之前，本报告不能给出实际传感器精度、实时性或部署建议。

来源与口径
evals/professional/results.json
evals/professional/simulate.py
10

## 第 11 页

讲述
建议讲述 35 秒。
用三条对照收束最初问题：不存在脱离错误模型的万能估计方法。
已经完成的是计算实验与边界分析，下一步才是使用真实数据检验假设。

来源与口径
evals/professional/results.json
evals/professional/simulate.py
11
