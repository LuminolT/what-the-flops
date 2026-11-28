# S5000、BW1000 与 M890 规格复核 · 2026-11-29

[English](data-audit-2026-11-29.md) · [上一轮全库核验](data-audit-2026-11-28.zh-CN.md)

## 摩尔线程 MTT S5000

**FP8 以单卡 1,000 TFLOPS 恢复为估计值。** 11 月 28 日的核验将 FP8 留空，因为摩尔线程年报只给出单卡稠密 AI 算力，未指明精度。2 月 12 日快科技报道明确将这一数值归为单卡 FP8，v0.1.0 所引汇编的型号专页也明确标注「FP8 稠密」。严格模式排除此项。招股书的加速卡对比表另列 S5000 的 **FP32 算力为 32 TFLOPS**。[摩尔线程年报摘要](https://static.cninfo.com.cn/finalpage/2026-04-27/1225197443.PDF) · [快科技原文](https://news.mydrivers.com/1/1103/1103881.htm) · [S5000 规格速览](https://mirrorfrog.com/blog/mtt-s5000-domestic-training-gpu/) · [摩尔线程招股书](https://static.cninfo.com.cn/finalpage/2025-11-28/1224831699.PDF)

**BF16 和 FP16 的稠密峰值继续留空。** v0.1.0 所引资料将 BF16/FP16 合列为 400 TFLOPS，声称依据产品彩页，但未提供可回查的厂商原表。另一份 PH100 训练记录采用运行方提供的单卡 500 TFLOPS 作为 BF16 利用率分母，实测对象是训练吞吐。两份记录不足以确定两种精度各自的稠密峰值。Kiwoom 的 FP8 图也把 S5000 的数值标注为摩根士丹利估算，未说明稀疏条件。[原始型号条目](https://mirrorfrog.com/docs/cards/others/moore-threads-mtt-s5000/) · [PH100 训练记录 Hardware Context](https://raw.githubusercontent.com/open-infra-skills/infra-skills/main/skills/accelerators/optimize-musa-training/references/s5000-case-study.md) · [Kiwoom 报告第 19 页](https://invest.kiwoom.com/inv/resource/202608/UploadFile_20260820133947000493.pdf#page=19)

## 海光 BW1000

来源记录了两种配置，显存均为 64 GB HBM2e，单卡的**算力精度和显存带宽**各有区别。现有资料无法用板卡料号确定两条记录之间的关系，计算器分别展示。两个 480 TFLOPS 值的稀疏条件都未公开，参与稠密算力比较时均标为估计，严格模式排除。

| 配置 | 来源所列单卡算力 | 显存带宽与功耗 | 依据 |
| --- | --- | --- | --- |
| 模力方舟／高能所设施报告 | FP16 480 TFLOPS。模力方舟的 BF16 栏留空。 | 1.6 TB/s，典型功耗约 300 W | [模力方舟 §2](https://www.moark.com/docs/compute/clusters_gpu/hygon_gpu) · [高能所 HEPiX 报告第 10 页](https://indico.cern.ch/event/1598655/contributions/7028377/attachments/3259850/5820311/IHEP%20%28China%29%20Facility%20Evolution%20Plans.pdf#page=10) |
| X7950H0 所配 BW1000 64G OAM | 单卡单芯片 BF16 480 TFLOPS，中标规格未给出 FP16。 | 1.8 TB/s，中标规格未给出单卡功耗。 | [高能所中标公告第 1 项](https://www.ccgp.gov.cn/cggg/zygg/zbgg/202602/t20260204_26148974.htm) · [BW1000 实验平台表 2](https://arxiv.org/html/2609.06680v1#S6.T2) |

中标资料还给出 TF32/FP32/FP64 分别为 240/60/30 TFLOPS；模力方舟也列出 FP32/FP64 分别为 60/30 TFLOPS。中标资料另列出任意两张 OAM 卡之间的带宽为 440 GB/s，据此无法确定一张卡全部端口的合计带宽。开发者单独测试了边长 12,288 的普通方阵 GEMM，测得 **FP16 439.18 TFLOPS**。这一结果为算力量级提供了旁证；480 TFLOPS 的标称规格仍缺稀疏条件说明。[高能所中标公告](https://www.ccgp.gov.cn/cggg/zygg/zbgg/202602/t20260204_26148974.htm) · [开发者 GEMM 测试](https://forum.sourcefind.cn/thread/819d481e-dc2b-11f1-bddc-0242ac150003)

## 平头哥真武 M890

阿里云把 **144 GB 板卡标为 M890P**（GP9A），**96 GB 板卡标为 M890L**（GP9AS）。真武版本表列出的 M890 **片间互联带宽为 800 GB/s**，服务公告也确认了八卡节点的卡间速率。《M890 架构简介》确认该系列单卡的双向聚合带宽来自 8 个 ICN 端口，每端口 100 GB/s。M890L 的方向说明沿用这一系列口径。[阿里云实例规格](https://help.aliyun.com/zh/document_detail/3181606.html) · [真武 PPU 版本表](https://www.aliyun.com/ppu) · [M890 规格单页](https://thead-marketing-public.oss-cn-hangzhou.aliyuncs.com/1784383481261/be3e07e25506b4eeec10d0d865275ad1.pdf#page=1) · [《M890 架构简介》第 9 页及第 7 节](https://developer.t-head.cn/docs_center/doc_detail/index.html?projectId=48&chapterId=768)

对 **39 个计算单元、每单元 8 条张量流水线、1.3 GHz** 的 M890P 配置，估计的单卡稠密峰值为 **BF16 415.3、FP16 415.3、FP8 830.7、FP4 1,661.3 TFLOPS**。原厂 GEMM 文章的 Roofline 直接给出 FP8 峰值。每条流水线每周期可执行 512 个 BF16 或 2,048 个 FP4 乘加，单卡吞吐按 `39 × 8 × 每周期乘加数 × 2 FLOP/乘加 × 1.3 GHz` 换算。架构简介第 4 节给出 FP16 与 BF16 相同的张量运算速率。FP4 数值适用于稠密矩阵乘加指令；W4A16 算子耗时和端到端吞吐还取决于反量化、访存和同步开销。[《M890 架构简介》第 12 页第 4 节](https://developer.t-head.cn/docs_center/doc_detail/index.html?projectId=48&chapterId=768) · [FP4 与 BF16 指令吞吐第 5.3 节](https://developer.t-head.cn/blogDetail?bizType=BLOG&id=35) · [M890 上的指令实现](https://developer.t-head.cn/blogDetail?bizType=BLOG&id=50) · [FP8 分块 GEMM 第 2–3 节](https://developer.t-head.cn/blogDetail?bizType=BLOG&id=52)

对同文 BF16 基线，将矩阵乘法运算量除以实测时长和算力利用率（TFU），独立反算得 `2 × 7488 × 5120² ÷ (1108.7 × 10⁻⁶ × 0.8526) ≈ 415.3 × 10¹² FLOP/s`。原厂描述的是 M890 配置；独立测试在具名的 ZW-M890P 上记录了相同的计算单元数和时钟。四种精度对 P 版的归属均基于这一匹配。M890L 缺少同等的板型证据，四项精度峰值均留空。[原厂 TFU 定义](https://developer.t-head.cn/blogDetail?bizType=BLOG&id=36) · [测试设备型号](https://gitcode.com/xxy20183691/BM/blob/9221f6624d7c3525bb8cd31fd1c7f50967accf01/BW/test_peak/results/dram_card4_final_20260929/README.md) · [ZW-M890P 设备属性](https://gitcode.com/xxy20183691/BM/blob/9221f6624d7c3525bb8cd31fd1c7f50967accf01/BW/test_peak/results/dram_card4_final_20260929/dram_read_card4_full_raw.csv)

WAIC 参会者记录了 144 GB 配置的现场口述值，功耗为 **400 W**，FP16 为 360 TFLOPS。功耗定义待核实，严格模式排除 400 W。独立测试在 M890P 上测得 FP16 MMA 为 369.066 TFLOPS、MXFP4 GEMM 为 836.667 TFLOPS，两项均按实测记录，不参与理论峰值换算。原厂 Roofline 的 2.6624 TB/s 指片内互联单向读取，两款板卡的 HBM 理论带宽仍待确认。[WAIC 现场记录，M890 表与表下注释](https://arthurzhou.ai/waic-h1/site/) · [FP16 实测日志](https://gitcode.com/xxy20183691/BM/blob/9221f6624d7c3525bb8cd31fd1c7f50967accf01/tensorcore_peak/results/fp16/result.log) · [MXFP4 实测日志](https://gitcode.com/xxy20183691/BM/blob/9221f6624d7c3525bb8cd31fd1c7f50967accf01/tensorcore_peak/results/mxfp4/result.log)
