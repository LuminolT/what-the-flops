# what-the-flops

**What the FLOPS?!**

English · [简体中文](README.zh-CN.md)

[Accelerator calculator](https://luminolt.cn/what-the-flops/) · [Inference cost calculator](https://luminolt.cn/what-the-flops/#cost)

Forget the marketing name. Show me what you can compute. Different metric, different identity.

An open, bilingual accelerator equivalence calculator with a deliberately unserious naming system. Compare theoretical specifications across vendors and generations, then invent a virtual SKU. RTX PRO 6000 vs. B300 on the FP4 figures used here? **That's a B40!**

## Run locally

Open `index.html` in a browser. No Node.js, package installation, network requests or server required. To regenerate the standalone HTML after changing the source or data:

```sh
python3 build.py
```

The repository root can also be served directly using GitHub Pages or another static host.

## Versioning

Use Conventional Commits and tag releases as `vMAJOR.MINOR.PATCH`. During 0.x development, bump the patch for fixes and the minor for new features. Set `version` in `data/accelerators.json` and run `python3 build.py` to update the standalone page.

## Features

- A catalog of 35 accelerator configurations from 9 vendors covering BF16, FP16, FP8, FP4, memory, bandwidth, interconnect and reported power.
- Fictional per-card aliases, multi-card equivalence, nearest matches, and custom tiers.
- Roofline estimates; searchable specifications, field-level sources and JSON export.
- English and Simplified Chinese, with live switching that keeps current selections. The calculator opens in English on the first visit and remembers your language and theme when browser storage is available.
- Responsive, touch-friendly layouts. The metric matrix and catalog reflow into readable cards on narrow screens.

## Inference pricing and profit

Select a model and tariff from the [mainland API price snapshot](data/model-prices.json), or enter a custom price in CNY per million tokens. Official links, tariff conditions and check dates are available in the price table.

Enter throughput for the whole cluster, or enter input per prefill node and output per decode node with their respective node counts and rental rates. For whole-cluster throughput, enter a total rental quote or multiply a per-node quote by the number of machines. The rental count applies to cost only. All quotes support hourly, daily and 30-day monthly periods. For a pure prefill compute measurement, assume cache hits add no compute overhead. The uncached share is `1 − token hit rate`, so total input is `compute throughput / (1 − token hit rate)`. For example, 400 uncached tokens/s at a 60% hit rate gives 1,000 input tokens/s: 400 uncached and 600 cached. Both streams are billed at their respective prices. At a 100% hit rate, enter the measured total or the measured streams instead. You can also split a known total by hit rate directly. TPS and TPM refer to busy-period throughput over the same time window.

Set the selling price as a percentage of the reference rates (80% for a 20% discount, 200% for double the price). Daily income sums each stream’s volume in millions of tokens at its resulting selling price. Rental covers all 24 hours. Gross profit deducts this rental; other expenses and separately billed cache writes or tools are outside the estimate. The break-even prices retain the effective price ratios for cached input, uncached input and output. Daily projections use the selected tariff throughout.

## How the roast works

The reference card's model number is an arbitrary linear scale. Multiply it by the per-card ratio for a chosen metric and round it based on the scale of the reference number. Prefixes and suffixes are retained. For example, with the per-card dense FP4 values:

```text
RTX PRO 6000 / B300 (FP4) = 1,876.5 / 13,500 = 0.139
300 × 0.139 = 41.7 → B40
```

The result is a fictional alias, not a real SKU, a product tier, or a claim of equal application performance. Power does not generate a performance alias. Multi-card ratios are calculated separately.

## Data conventions and limitations

- FP16 and BF16 use separate inputs. Tensor comparisons use dense TFLOPS when available. A star marks a reported peak whose sparsity is unknown. Strict mode excludes these estimates. FP4 formats may differ. Missing values never count as zero.
- `official`, `derived`, and `estimate` indicate source status. Strict mode excludes estimates.
- Memory capacity is in GB, bandwidth in TB/s, interconnect in GB/s, and board power in W. Reported link topology and direction can differ. Summing multi-card specs does not imply linear application scaling or single-card memory access.
- Roofline is an ideal upper bound: `min(peak TFLOPS, bandwidth TB/s × FLOP/byte)`. It does not predict tokens/s or account for kernel efficiency, interconnect or precision conversion.
- B300 uses nominal physical memory (288 GB); HGX documentation also lists 270 GB. RTX PRO 6000 refers to Server Edition, not PRO 6000D. The FP4 source identifies sparsity for this SKU. BF16 and FP8 dense conversions remain estimates.
- Open **Sources for this calculation** to inspect both per-card inputs, or select a number in the matrix or catalog. Each numeric field lists the source document, table or section, original value or derivation, evidence status, and review date. Conflicting or incompatible inputs can have a linked explanation under `withheld`. JSON export includes the same evidence. See the [catalog audit](docs/data-audit-2026-11-28.md) and the [S5000, BW1000 and M890 follow-up](docs/data-audit-2026-11-29.md).

## Source layout

```text
.
├── index.html             # Generated standalone web page
├── build.py               # Standard-library build and data validation
├── README.md
├── README.zh-CN.md
├── data/
│   ├── accelerators.json  # Specs, source URLs, field notes and status
│   └── model-prices.json  # Model tariffs, scopes and official pricing sources
└── src/
    ├── index.html         # HTML template
    ├── style.css          # Responsive UI and themes
    ├── i18n.js            # English/Chinese interface and metadata
    ├── app.js             # Accelerator calculator and catalog
    ├── cost.html          # Inference cost calculator controls
    ├── cost.js            # Throughput, rental and profit calculations
    ├── cost.css           # Cost calculator layout
    └── cost-i18n.js       # Bilingual cost calculator labels
```

## Roadmap

Normalize field-level evidence and measurement conventions, add reproducible GEMM / AllReduce / AllGather benchmarks, and maintain model-specific prefill and decode results separately from theoretical specs. Community contributions should include primary sources or reproducible measurements.

## 中文简介

What the FLOPS 是一个可离线使用的 AI 加速卡规格换算器。打开 `index.html`，点击右上角的「中文」，即可比较不同卡型的理论算力、显存和带宽，并查看每项数值的来源。[完整中文说明](README.zh-CN.md)
