# 你算什么东西？ · what-the-flops

[English README](README.md)

一个跨厂商、跨代、跨卡型的 AI 加速卡规格比较器。首版 v0.1.0 为可离线运行的静态 Demo，规格数据仅供参考。

## 使用

直接打开 `index.html`，无需 Node.js、依赖安装、服务器或网络请求。也可将 repo 根目录部署至 GitHub Pages。修改数据或前端后，运行 `python3 build.py` 重新生成单文件 HTML。

```text
.
├── index.html            # 生成的可独立运行网页
├── build.py              # Python 标准库构建 + 数据校验
├── data/accelerators.json # 卡型字段、来源、口径、备注
└── src/
    ├── index.html        # 页面模板
    ├── style.css         # 响应式、明暗主题
    ├── i18n.js           # 中英文文案和规格备注
    └── app.js            # 折算、筛选、Roofline、来源、导出
```

## 版本管理

提交遵循 Conventional Commits，发布标签使用 `v主版本.次版本.修订号`。在 0.x 阶段，修复问题递增修订号，新增功能递增次版本号。发布时更新 `data/accelerators.json` 的 `version`，再运行 `python3 build.py` 同步单文件页面。

## 功能

- 中英文实时切换：卡型、梗名、数据来源说明及全部交互文案，切换不重置当前对比。
- 手机端选卡、指标和复制按钮适配触控；规格库与指标矩阵在窄屏上重排为卡片。
- 语言默认跟随浏览器，主题和语言偏好在浏览器支持 localStorage 时保存。
- 旧版规格与数据来源保持不变；此版本没有重新核验硬件参数。

自动生成玩梗用的虚拟型号。以右侧参考卡的型号数字为线性刻度：`virtual_number = reference_number * A_per_card / B_per_card`，保留型号前缀和后缀。按参考数字量级取整（例如 B300 按十位；极小比例自适应），并显示未取整数值和真实比值。命名规则保存在每张卡的 `nickname_scale` 字段。无数字刻度时退化为普通倍率；功耗或未知数据不生成性能梗名。

例如使用本 Demo 原有的 FP4 数据，RTX PRO 6000 / B300 = 2000 / 13500 ≈ 0.148，`300 × 0.148 ≈ 44.44`，取整得到 **B40**。BF16 则得到 B70。数字只是虚拟刻度，与真实 SKU、架构、性能分档无关。原有数据源未重新核验。默认单卡命名，多卡总规格另行计算；支持复制文案和点击矩阵中的梗名切换指标。

## 比较口径

- 默认按矩阵 Dense TFLOPS 比较相同精度，而不是把 sparse、dense 或 TOPS 混用；FP4 的 NVFP4、MXFP4 格式不同，不能视为等价数值行为。
- 多卡比值为 `A_per_card * A_count / (B_per_card * B_count)`；各卡的理论规格线性相加不代表端到端性能线性扩展。
- 显存容量用 GB，显存带宽用 TB/s，互联用 GB/s，功耗用 W。互联方向、拓扑和功耗测量定义并不完全一致，需复核。
- Roofline 用 `min(peak_TFLOPS, memory_TBps * arithmetic_intensity_FLOP_per_byte)`。不考虑通信、框架、实际 kernel 效率和运行时开销。
- 数据来源状态分为 `official`、`derived`、`estimate`；后者表示第三方或口径未核实。缺失和不支持均暂以 null/字段缺失表达，不参与折算。严格模式过滤 estimate。
- B40 可作为用户自定义档位或自动取整的虚拟卡型名，不代表已核实的实际产品；B300/7.5 不强制等于 RTX PRO 6000。
- B300 物理标称容量 288 GB，另有 HGX 厂商规格表列 270 GB，需区分口径。RTX PRO 6000 为 Server Edition，不是 6000D。服务器版稀疏/稠密换算暂按同架构公开资料估计，待官方明确确认。
- 国内部分型号缺少公开的原始规格，Demo 使用可追溯第三方资料或留空，不作无依据填充。

## 后续计划

1. 将 `accelerators.json` 拆为每厂商独立文件，字段级 schema + CI 校验，区分 unsupported 与 unknown；统一物理 / 可用显存、互联单向/双向/拓扑。
2. 添加同一代/厂商的参照档位与自定义归一化规则；支持多卡、多节点配置与参数链接分享。
3. 维护独立的 `benchmarks` 数据集：GEMM、AllReduce、AllGather、prefill、decode；记录模型、batch、输入输出长度、精度、框架、kernel、并行度与版本。不得用理论规格冒充实测。
4. 增加实测 workload profile、价格、能耗与 TCO（可选），支持可复现的 PR 数据审核。

## 数据说明

每个数值包含 `value`、`status`、`sources`、`note`。来源 URL 收在 JSON 的 `sources` 中，界面可查看。资料核对日期 2026-11-28。欢迎基于厂商原始材料和可复现实测提交修订；不承诺数据完整性和采购适用性。
