# 通用移动端底层导航独立 QA 审查报告

审查日期：2026-08-11  
审查范围：仅审查 `frontend/src/components/SiteHeader.vue`、`frontend/src/style.css`、`frontend/src/components/site-header-submenu.test.js` 中与共享移动端 `SiteHeader` 抽屉直接相关的实现与 hunk；不修改被审查的源文件（仅按要求写入本报告）。

## 双结论

- **规格符合性：通过**
- **代码质量：通过**
- **Critical：0；Important：0；Minor：0**

## 规格符合性核对

| 验收项 | 结论 | 当前实现与证据 |
|---|---|---|
| 首开所有子菜单折叠 | 通过 | `SiteHeader.vue:80-83` 在菜单由关闭转为打开时将 `openMobileMenuKey` 置空；390px、360px 实测 6 个子菜单均不可见且全部折叠按钮为 `aria-expanded=false`。 |
| 单开手风琴及 ARIA 状态 | 通过 | `SiteHeader.vue:85-87` 保留互斥切换；`SiteHeader.vue:247-255` 保留独立的移动端按钮、`aria-expanded` 与 `aria-controls`。390px 实测从“关于我们”切至“产品中心”后仅后者展开。 |
| Escape、回焦、焦点陷阱、滚动锁 | 通过 | `SiteHeader.vue:89-121` 的关闭、回焦、Escape 和焦点陷阱逻辑未被本 hunk 改动；390px 实测 Escape 后抽屉关闭、焦点回到 `.menu-button`、`body.style.overflow` 由 `hidden` 恢复为空。 |
| 隐藏简介、图片、场景图标 | 通过 | `style.css:6467-6471` 位于 `@media (max-width: 900px)` 内。390px / 430px 实测 `intro`、`image` 和产品场景图标均为 `display:none`。 |
| 两列紧凑链接与触控尺寸 | 通过 | `style.css:6473-6486` 使用 `repeat(2, minmax(0, 1fr))`、`min-width:0`、`min-height:44px`、`white-space:normal`。390px 实测列宽 `162px + 162px`、六个关于我们链接均为 44px；430px 产品链接为两列 `182px + 182px`，最小高度 44px。 |
| 顶级行、无横向溢出 | 通过 | `style.css:6401-6403` 使顶级链接最小高度为 52px。360px、390px、430px 真实浏览器中 `scrollWidth <= clientWidth`；抽屉内也无横向溢出。 |
| 桌面端 >=901px 保持桌面导航 | 通过 | 新导航规则只在 `style.css:6308` 的 `max-width:900px` 内。901px 实测媒体查询不匹配、菜单按钮为 `display:none`、主导航为 `flex/row`，子菜单简介/图片/场景图标仍分别为 `flex`、`block`、`grid`。 |
| 无新依赖、无路由/数据接口变更 | 通过 | 审查 diff 的导航实现只改动 `toggleMenu()`、移动端 CSS 和 Node 契约测试；未见包清单、路由或数据接口改动。 |

## 292 行 CSS 差异的归因与质量判断

`git diff --numstat -- frontend/src/style.css` 显示当前工作树在该文件为 `258` 行新增、`34` 行删除；但工作树在本任务开始前已是 dirty，审查包不能证明其中页脚/social 等大段 hunk 的时间归属。因此这些非 `SiteHeader`/移动导航选择器的 hunk 标记为**无法从当前 diff 归因**，不纳入本任务缺陷、范围越界或质量结论。

可归因的移动导航 CSS 是 `style.css:6467-6486`：它只在既有最终 `@media (max-width: 900px)` 层增加三项装饰隐藏规则和链接网格规则。当前样式表中确有早先的移动端导航规则（如 `style.css:716-738` 及 `style.css:6377-6465`）；本 hunk 采用相同/更明确的选择器并置于后面的权威移动层，故级联结果确定。390px 和 430px 的计算样式已实际证明其覆盖生效；901px 媒体查询不匹配。未发现由本 hunk 新增的重复冲突、桌面泄漏或不必要运行时复杂度。

`padding: 10px 0 !important`（`style.css:6483`）是为覆盖既有 `style.css:6138-6140` 的 `!important` 填充规则；在受限的最小改动中有明确必要性，未构成质量问题。

## Edge Escape 回焦差异

实现报告所述外部 Edge 自动化“Escape 后焦点落在 body”不能归因为本次改动：审查 diff 仅修改 `SiteHeader.vue:80-83`，未触碰 `closeMenu()` 的 `requestAnimationFrame(() => menuButtonRef.value?.focus())`（`SiteHeader.vue:89-95`）或 `handleMenuKeydown()`（`SiteHeader.vue:115-121`）。本轮内置浏览器在 390px 的同一路径实测焦点确实回到菜单按钮。因此该差异属于自动化环境待复核项，而不是本次回归或阻塞性缺陷。

## 自动化与浏览器验证

- `node --test frontend/src/components/site-header-submenu.test.js frontend/src/components/mobile-site-redesign.test.js`：**28/28 通过，0 失败**。
- `npm.cmd --prefix frontend run build`：**通过**；Vite 8.1.4 转换 289 个模块，构建耗时 1.23s。
- `git diff --check -- frontend/src/components/SiteHeader.vue frontend/src/style.css frontend/src/components/site-header-submenu.test.js`：**通过**（仅有 CRLF 工作树提示，无 whitespace error）。
- 真机式浏览器验证：360px `/`、390px `/about/`、430px `/products/`、901px `/about/`；验证了首开折叠、单开、ARIA、44px 触控目标、隐藏装饰、滚动锁、Escape 回焦、无横向溢出和桌面分支。
- 控制台：上述验证会话中 `error` 级日志为 **0**。
- 机械化界面检测仅报告了当前整份 `style.css` 中既有/无法归因的警告，未命中本次移动导航 hunk；不作为本任务发现。

## 代码质量专项健康度（仅限本 hunk）

| 维度 | 评分 | 依据 |
|---|---:|---|
| 可访问性 | 4/4 | 保留语义按钮、ARIA 状态、焦点陷阱、Escape 与回焦，并有真实键盘路径验证。 |
| 性能 | 4/4 | 无新增依赖、无新增监听/循环；只添加受媒体查询限制的 CSS 与一次状态置空。 |
| 响应式 | 4/4 | 360/390/430/901px 计算样式与交互验证通过，无横向溢出。 |
| 主题/桌面隔离 | 4/4 | 未改色彩/token；新规则仅在 `max-width:900px` 生效，901px 实测桌面样式保留。 |
| 实现完整性 | 4/4 | Vue 状态变更、CSS 契约与运行时结果一致；无新依赖。 |
| **总计** | **20/20** | **专项范围内无已验证缺陷。** |

## 缺陷清单

无 Critical、Important 或 Minor 级别发现；因此无修复建议。
