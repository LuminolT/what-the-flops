# 加速卡规格核验记录 · 2026-11-28

[English](data-audit-2026-11-28.md)

计算器按具体板型记录单卡规格。矩阵吞吐采用对应精度的稠密理论峰值，卡间带宽注明方向和拓扑。逐项原值、换算和来源见[规格数据](../data/accelerators.json)，页面可从卡型详情查看。

与 v0.1.0 相比，目录从 23 种配置增至 34 种。可计算规格由 100 项增至 152 项，新增 66 项、撤下 14 项，并修正了 13 个既有字段的数值。现有 116 项取自厂商或原作者的公开规格，21 项由一手资料推导，15 项标为估计。MLU690 仍是待补规格的型号。

## NVIDIA

B200 的 180 GB 显存和 7.7 TB/s 带宽已用 HGX B200 规格书核实，并补入最高可配置 TDP 1,000 W。A100 80 GB SXM 和 L40S 也已换用匹配板型的厂商规格，补入的板卡功耗分别为 400 W 和 350 W。[B200 规格书，第 8 页](https://dam-cdn.nvd.orangelogic.com/AssetLink/y441155802qub41q118b2852i557jem5.pdf#page=8) · [A100 规格](https://www.nvidia.com/en-us/data-center/a100/) · [L40S 规格](https://www.nvidia.com/en-us/data-center/l40s/)

新增 L4 和 Vera Rubin Superchip 上的单个 Rubin GPU。Rubin 的 NVFP4 采用 Superchip 的稠密训练峰值，**70 PFLOPS ÷ 2 = 35,000 TFLOPS/卡**。L4 的 BF16 和 FP8 按规格表稀疏脚注折半，分别为 121 和 242.5 TFLOPS。[Vera Rubin 规格书，第 8 页](https://dam-cdn.nvd.orangelogic.com/AssetLink/56p68o47y6f1yucpubl0ump1c0aif422.pdf#page=8) · [L4 规格](https://www.nvidia.com/en-us/data-center/l4/)

RTX PRO 6000 Server Edition 的产品线表在 AI TOPS 列给出 3,753，脚注明确采用 FP4 稀疏峰值和 Boost 时钟。按架构白皮书的稀疏与稠密吞吐比 2∶1 换算，**3,753 ÷ 2 = 1,876.5 TFLOPS**。对照 B300 的 13,500 TFLOPS，单卡比值变为 **0.139×**，虚拟型号仍为 B40。服务器版网页另列 FP4 4 PFLOPS，其 BF16、FP8 缺少稀疏性说明，这两个字段保留估计状态。[NVIDIA 产品线表，HP 托管](https://valuehub.hp.com/static/nvidia/docs/linecard-2026.pdf) · [RTX PRO Blackwell 白皮书，附录 A](https://www.nvidia.cn/content/dam/en-zz/Solutions/design-visualization/quadro-product-literature/NVIDIA-RTX-Blackwell-PRO-GPU-Architecture-v1.0.pdf#page=45) · [Server Edition 规格](https://www.nvidia.com/en-us/data-center/rtx-pro-6000-blackwell-server-edition/)

B300 显存按 HGX 参考架构表 1 的 **288 GB** 计算。该字段同时记录单卡规格书的 **270 GB**，两份资料均未解释差额。[HGX 参考架构，表 1](https://docs.nvidia.com/enterprise-reference-architectures/hgx-ai-factory/latest/components.html#nvidia-hgx-b300-baseboard) · [B300 规格书，第 5 页](https://dam-cdn.nvd.orangelogic.com/AssetLink/1k0p832eq8r5ca0u5383ie5o4tp3bst1.pdf#page=5)

## AMD Instinct

MI300X 和 MI325X 单卡手册都给出 BF16 **1,307.4 TFLOPS**、FP8 **2,614.9 TFLOPS**。本次采用单卡表的精度，替换了由八卡平台取整值反推的 MI300X 数据。新增的单卡双向互联值 **896 GB/s** 对应八卡底板上通往七个对端的 Infinity Fabric 聚合带宽。MI300X 的最大板卡功耗为 750 W。[MI300X 手册，第 1 页](https://www.amd.com/content/dam/amd/en/documents/instinct-tech-docs/data-sheets/amd-instinct-mi300x-data-sheet.pdf#page=1) · [MI325X 手册，第 1 页](https://www.amd.com/content/dam/amd/en/documents/instinct-tech-docs/product-briefs/instinct-mi325x-datasheet.pdf#page=1) · [CDNA 4 白皮书，MI350-007](https://www.amd.com/content/dam/amd/en/documents/instinct-tech-docs/white-papers/amd-cdna-4-architecture-whitepaper.pdf)

新增 MI350P、MI355X、MI450X、MI455X。MI450X 和 MI455X 的手册均将 OCP FP8 与 OCP MXFP8 分列，普通 OCP FP8 的稠密值为 **20,133 TFLOPS**。两款的单卡 HBM4 容量分别为 288 GB 和 432 GB。[MI350P 规格](https://www.amd.com/en/products/accelerators/instinct/mi350/mi350p.html) · [MI355X 规格](https://www.amd.com/en/products/accelerators/instinct/mi350/mi355x.html) · [MI450X 手册，第 1 页](https://www.amd.com/content/dam/amd/en/documents/products/accelerators/instinct/amd-instinct-mi450x-brochure.pdf#page=1) · [MI455X 手册，第 1 页](https://www.amd.com/content/dam/amd/en/documents/products/accelerators/instinct/amd-instinct-mi455x_brochure.pdf#page=1)

MI350X 和 MI355X 的型号手册写明每卡有 7 条 144 GB/s 的 scale-up 链路，CDNA 4 白皮书 MI350-007 则按每条 153.6 GB/s 给出每卡 1,075.2 GB/s。目前缺少能解释这组差异的配置条件，两款的卡间互联字段留空。[MI350X 手册，第 1 页](https://www.amd.com/content/dam/amd/en/documents/instinct-tech-docs/product-briefs/amd-instinct-mi350x-gpu-brochure.pdf#page=1) · [MI355X 手册，第 1 页](https://www.amd.com/content/dam/amd/en/documents/instinct-tech-docs/product-briefs/amd-instinct-mi355x-gpu-brochure.pdf#page=1) · [CDNA 4 白皮书，MI350-007](https://www.amd.com/content/dam/amd/en/documents/instinct-tech-docs/white-papers/amd-cdna-4-architecture-whitepaper.pdf)

## Intel Gaudi 3

HL-325L OAM 的 BF16 和 FP8 均采用矩阵乘法引擎（MME）的峰值 **1,678 TFLOPS**。在 HLB-325 八卡底板上，每卡 24 个 200 GbE 端口中有 21 个连接同板的七个对端，另有 3 个用于 scale-out。因此单卡板内双向聚合带宽为 **21 × 200 Gb/s × 2 ÷ 8 = 1,050 GB/s**。[Intel Gaudi 3 白皮书，第 11 页表 5](https://cdrdv2-public.intel.com/817486/gaudi-3-ai-accelerator-white-paper.pdf#page=11) · [第 6 页表 3](https://cdrdv2-public.intel.com/817486/gaudi-3-ai-accelerator-white-paper.pdf#page=6)

## 国产加速卡

**华为昇腾。** 950DT 旧记录的 BF16、FP8、FP4 包含向量引擎的吞吐。按白皮书表 3-1 的 36 Cube 配置，单芯片矩阵峰值分别为 **486、973、1,946 TFLOPS**。同表新增 32 Cube 的 950PR。910B 的记录限定为 Atlas 300I A2 的 64 GB 推理板，显存带宽为 1.6 TB/s，最大功耗为 350 W。910C 的 752 BF16 TFLOPS 由作者论文初稿的每裸片 376 TFLOPS 乘二得到。修订版删去了绝对峰值，计算器将这条推算列为估计。[昇腾 950 白皮书，表 3-1](https://public-download.obs.cn-east-2.myhuaweicloud.com/ascend/%E6%98%87%E8%85%BE950%20NPU%E6%9E%B6%E6%9E%84%E7%99%BD%E7%9A%AE%E4%B9%A6.pdf#page=13) · [Atlas 300I A2 规格](https://e.huawei.com/cn/products/computing/ascend/atlas-300i-a2) · [CloudMatrix384 初稿，表 8](https://arxiv.org/html/2506.12708v1) · [修订版，§3.3.1 与表 8](https://arxiv.org/html/2506.12708v2)

**摩尔线程与沐曦。** MTT S4000 的规格表将 FP16/BF16 张量吞吐列为 100 TFLOPS。S5000 年报所述的 1,000 TFLOPS 稠密 AI 算力缺少精度说明，BF16 和 FP8 留空。沐曦 C600 的最大功耗按 OAM 2.0 模组订正为 1,000 W。C550 产品页在八卡全互连拓扑下给出 896 GB/s，单卡范围和方向待确认。[MTT S4000 规格](https://docs.mthreads.com/s4000/s4000-doc-online/product_specifications/) · [摩尔线程 2025 年报摘要](https://mt-website-prod.mthreads.com/uploaded/investor/%E6%91%A9%E5%B0%94%E7%BA%BF%E7%A8%8B2025%E5%B9%B4%E5%B9%B4%E5%BA%A6%E6%8A%A5%E5%91%8A%E6%91%98%E8%A6%81.pdf) · [沐曦 C600 规格](https://www.metax-tech.com/prod.html?cid=107&id=68) · [沐曦 C550 规格](https://www.metax-tech.com/prod.html?cid=107&id=35)

**海光与寒武纪。** BW1000 的 64 GB、1.6 TB/s 和约 300 W 典型功耗来自云服务商，标记为估计。深算三号和 MLU590 的显存、带宽与功耗保留研报中的具体行列。该报告合并了 FP/BF16，也未交代互联带宽的方向和单卡范围，相应字段留空。MLU690 仍缺对应板型的厂商规格。[模力方舟 BW1000 规格](https://www.moark.com/docs/compute/clusters_gpu/hygon_gpu) · [国信证券报告，§3.1 芯片对照表](https://pdf.dfcfw.com/pdf/H3_AP202512311811805636_1.pdf?1767172369000.pdf=)

**平头哥。** 阿里云的逐卡版本表将真武 M890 分为 96 GB 和 144 GB 两种配置，计算器可分别选择。新增 V900，记录 216 GB 显存和 1,200 GB/s 片间互联。阿里云尚未说明该互联值的方向，服务可用性标为「尽请期待」。[阿里云真武 PPU 版本表](https://www.aliyun.com/ppu)
