# Homepage Scroll Snap Threshold Design

## Goal

缩小首页内容屏的吸附触发范围，避免用户在屏幕中段滚动结束时被强制拉到距离较远的屏幕；Hero 区和移动端行为保持不变。

## Root Cause

`frontend/src/App.vue` 在每次滚动停止 180ms 后调用 `findNearestHomepageScreen`。当前函数只按屏幕顶部到视口顶部的绝对距离选最近项，没有最大距离判断，因此任何滚动位置都会触发吸附。

## Approved Design

为 `findNearestHomepageScreen` 增加可选的 `maxDistance` 参数。首页滚动控制器按当前视口高度计算吸附阈值：

```text
threshold = clamp(innerHeight * 0.18, 72px, 160px)
```

只有最近内容屏的顶部距离视口顶部不超过该阈值时才吸附；超出阈值返回 `null` 并保留用户当前位置。Hero 判断、桌面断点、移动端禁用逻辑、单个 scroll 监听和 180ms 防抖保持不变。

## Verification

- 单元测试覆盖：阈值内选择最近屏、阈值外返回 null、阈值上下限、Hero/移动端现有规则。
- 前端全量测试与生产构建通过。
- 真实浏览器在 1440px、1280px、1100px、901px 复核：屏幕边界约 72–160px 内吸附，中段滚动不吸附；Hero 不吸附。
