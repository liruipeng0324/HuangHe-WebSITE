# 通用移动端导航收尾验收报告

状态：`DONE_WITH_CONCERNS`

## 改动范围

- `frontend/src/components/SiteHeader.vue`
  - 主菜单从关闭转为打开时，统一将 `openMobileMenuKey` 清空；所有路由的移动端抽屉首开均不再自动展开当前页对应的子菜单。
  - 移除了无调用方的 `defaultMobileMenuKey()`；保留既有单开手风琴、关闭、键盘、焦点陷阱和滚动锁定逻辑。
- `frontend/src/style.css`
  - 仅在最终的 `@media (max-width: 900px)` 导航层隐藏 `.nav-submenu-intro`、`.nav-submenu-image`、`.nav-submenu-scenario-icon`。
  - 子链接改为两列紧凑网格；链接最小高度为 `44px`，允许长标签换行。`padding` 使用 `!important`，用于覆盖既有通用导航规则中的 `!important`，不影响桌面层。
- `frontend/src/components/site-header-submenu.test.js`
  - 新增契约测试，覆盖首开折叠、移动端装饰隐藏、两列布局、44px 触控高度与可换行标签。

未修改页面内部导航、页面内容、数据、路由、后端或桌面结构/视觉。

## TDD 证据

### RED

命令：

```powershell
node --test frontend/src/components/site-header-submenu.test.js
```

结果：7 个测试中 6 个通过、1 个失败。失败断言期望 `toggleMenu()` 在打开时把 `openMobileMenuKey` 设为 `''`；实际代码仍调用 `defaultMobileMenuKey()`，符合预期 RED。

### GREEN

命令：

```powershell
node --test frontend/src/components/site-header-submenu.test.js frontend/src/components/mobile-site-redesign.test.js
```

结果：28/28 通过，0 失败，耗时约 90ms。

## 构建证据

命令：

```powershell
npm.cmd --prefix frontend run build
```

结果：Vite 8.1.4 成功构建；289 个模块转换完成，退出码 0，最新一次耗时 1.27s。

## 真实浏览器验收

入口：`http://localhost:8000/about/`，并检查共享头部在 `/`、`/about/`、`/products/` 的一致性。

- 360px `/about/`、390px `/about/`、390px `/`、430px `/about/`、430px `/products/`：均为 7 个顶级行和询盘入口；6 个子菜单均折叠、可见子菜单数为 0、所有移动端展开按钮的 `aria-expanded` 均为 `false`；抽屉打开时滚动锁定生效，页面无横向溢出。
- 390px 展开“关于我们”：可见子菜单数为 1；两列实际宽度为 `162px + 162px`；首行两个链接同一行；所有链接最小实测高度为 44px；`white-space` 为 `normal`；简介和图片均隐藏；页面无横向溢出。
- 390px 从“关于我们”切换至“产品中心”：前者 `aria-expanded=false` 且隐藏，后者 `aria-expanded=true`；始终只有 1 个子菜单可见，产品场景图标隐藏。
- Escape：抽屉关闭、主菜单按钮 `aria-expanded=false`、滚动锁定恢复；控制台错误为 0。
- 901px `/about/`：移动媒体查询不匹配，菜单按钮不显示、桌面导航为 flex；子菜单简介为 flex、图片为 block、场景图标为 grid，未被移动端规则隐藏；页面无横向溢出。

## 差异与范围检查

```powershell
git diff --check -- frontend/src/components/SiteHeader.vue frontend/src/style.css frontend/src/components/site-header-submenu.test.js
git diff --name-only -- frontend/src/components/SiteHeader.vue frontend/src/style.css frontend/src/components/site-header-submenu.test.js
```

`git diff --check` 无错误；本任务源代码差异仅落在上述三个授权文件。工作区另有其他代理/用户的既有未提交改动，未回退或覆盖。

## 风险与后续建议

- 外部 Edge 自动化中，Escape 后的焦点最终落在 `body`；内置浏览器此前同一路径验证为正确回到菜单按钮。现有 `closeMenu()` 的 `requestAnimationFrame(() => menuButtonRef.value?.focus())` 逻辑并非本任务改动，且计划禁止改动关闭/焦点函数，因此未扩大范围修复。建议在前台人工浏览器中再确认一次 Escape 回焦；此项是唯一未完全一致的浏览器环境风险。
