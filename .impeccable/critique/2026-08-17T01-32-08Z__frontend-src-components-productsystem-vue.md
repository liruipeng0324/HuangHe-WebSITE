---
target: mobile ProductSystem component
total_score: 28
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
timestamp: 2026-08-17T01-32-08Z
slug: frontend-src-components-productsystem-vue
---
# 移动端产品系列组件审查

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3/4 | 当前系列有选中态，但卡片选择与下方当前系列标题形成重复反馈。 |
| 2 | Match System / Real World | 3/4 | 产品系列名称符合电缆业务，但 `CURRENT SERIES` 等英文标签增加理解成本。 |
| 3 | User Control and Freedom | 3/4 | 整卡可点击、分类切换直接；没有明显的返回或重置入口需求。 |
| 4 | Consistency and Standards | 3/4 | 6 张卡片结构一致，但选中卡的箭头和边框权重明显过高。 |
| 5 | Error Prevention | 4/4 | 选择类操作没有破坏性，整卡按钮也降低了误触风险。 |
| 6 | Recognition Rather Than Recall | 3/4 | 编号、名称、说明均可见，但用户不一定立即知道卡片会更新下方目录。 |
| 7 | Flexibility and Efficiency of Use | 2/4 | 3×2 已提高效率，但 6 个选项同时出现，缺少更明确的当前上下文。 |
| 8 | Aesthetic and Minimalist Design | 2/4 | 111px 卡片中标题两行、说明、编号和 28px 箭头同时竞争空间。 |
| 9 | Error Recovery | 3/4 | 静态分类选择没有明显错误路径；空数据或切换失败状态未在此组件中表达。 |
| 10 | Help and Documentation | 2/4 | 没有短提示说明点击分类会切换产品目录。 |
| **Total** |  | **28/40** | **Good：基础结构可靠，仍需做一轮层级和视觉减法。** |

## Design Specificity Verdict

这组组件已经使用了电缆产品名称、工程场景和蓝色工程视觉，具备行业识别度；但 3×2 圆角卡片、圆形箭头和高亮边框本身仍然偏通用电商筛选器，换成任意工业产品也成立。下一步应把“工程目录选择器”的秩序感做出来：名称优先、说明辅助、选中态克制、当前系列反馈集中在一个位置。

自动检测 `ProductSystem.vue` 返回 0 条确定性问题。浏览器实测没有横向溢出，6 张卡片全部可见，分类切换正常；检测器没有捕捉到本次主要问题，因为问题集中在信息密度、层级和选中态重量。

## Overall Impression

结构已经解决了“占用空间过大”，但当前视觉仍是“内容都塞进卡片”的紧凑，而不是“信息经过取舍后的紧凑”。最大机会是把卡片从小型信息面板收敛为轻量的产品系列选择器。

## What's Working

1. 393×852 下 6 个系列完整显示为 3×2，列表宽 346px、无横向溢出。
2. 每张卡片约 111×81px，整卡按钮尺寸足够，且使用 `aria-pressed` 表达选择状态。
3. 后端提供的系列名称和说明被复用，没有额外制造业务内容；切换后目录标题能够同步更新。

## Priority Issues

### [P1] 卡片内部信息竞争

**Why it matters**：在 111px 宽度内，标题两行约 34px 高，说明、编号和 28px 箭头共同争夺注意力，用户第一眼难以判断真正的主信息。

**Fix**：名称作为唯一主信息；说明改为单行省略或移到下方当前系列区域；箭头缩小到 18–20px，使用轻量 chevron，选中态再强调箭头即可。

**Suggested command**：`$impeccable distill` 或 `$impeccable layout`

### [P1] 选择器与产品目录的上下文断开

**Why it matters**：产品系列卡片后紧接 `PRODUCT CENTER` 和 `CURRENT SERIES` 两个层级，用户要在多个标题之间建立关系；删除标题栏后，卡片自身又缺少“这是系列选择”的短上下文。

**Fix**：不要恢复完整的 `PRODUCT SERIES` 横条；把上下文并入一个紧凑标题，例如 `PRODUCT CENTER / PRODUCT SERIES`，并将当前系列名称只保留在目录标题处。

**Suggested command**：`$impeccable clarify` 或 `$impeccable layout`

### [P2] 选中态过重

**Why it matters**：当前选中卡片使用更明显的蓝色边框和实心箭头，在浅色背景上像一个强警示块，会压过产品目录标题。

**Fix**：改为浅蓝底 + 2px 品牌色边线或底部指示条；非选中卡片只保留低对比边框；选中态同时保留文字/ARIA 状态，不依赖颜色单独传达。

**Suggested command**：`$impeccable quieter` 或 `$impeccable polish`

### [P2] 小字号和英文标签偏多

**Why it matters**：`PRODUCT CENTER`、`CURRENT SERIES`、编号、说明同时出现，制造了多个视觉起点；9–10px 辅助文字在手机上可读性边缘化。

**Fix**：每个区域只保留一个英文 kicker；中文系列名使用 12–13px，说明保持单行 10px 以上并降低对比度；减少编号的视觉权重。

**Suggested command**：`$impeccable typeset`

## Persona Red Flags

### Jordan：第一次访问的用户

看到 6 张卡片和箭头，但没有立即说明“点击后会切换下方产品”；`CURRENT SERIES` 也偏后台/目录术语。建议用一条短中文提示或合并标题解释动作。

### Casey：分心中的移动端用户

整卡点击区域足够大，3×2 也适合快速扫选；但每张卡的信息都相似，箭头位置和两行标题会增加单手快速确认的时间。应让系列名成为唯一醒目元素。

### Sam：辅助技术用户

按钮和 `aria-pressed` 是正确基础；但当前视觉焦点样式、选中状态的非颜色表达和缩小后的辅助文字仍需以键盘/VoiceOver 实测确认，不能只依赖蓝色边框。

## Minor Observations

- 当前列表实测高度 168px；去掉说明或统一单行后，还可以进一步降低到约 130–140px。
- 选中卡片和下方 `CURRENT SERIES` 都表达当前系列，建议只保留一个强反馈、一个弱回显。
- 圆形箭头在 3 列布局中占据较大比例，适合换成更轻的文字箭头或细线 chevron。

## Questions to Consider

- 六个系列中，用户是否真的需要同时看到“系列说明”，还是只需要快速选名称？
- `PRODUCT CENTER` 是否可以同时承担“产品系列选择”的上下文，避免再增加一个标题栏？
- 品牌希望选中态更像“工程系统状态”还是更像“营销型高亮”？当前更接近后者。
