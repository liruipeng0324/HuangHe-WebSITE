# 通用移动端页脚 SiteFooter 最终独立 QA 复验报告

复验日期：2026-08-11  
复验范围：仅限共享 SiteFooter 的移动端默认态、渐进披露、ARIA、键盘/焦点、触控目标、横向溢出、二维码和 901px 桌面保护。复验入口为 /products/?scenario=overhead-transmission#product-system，并实际抽查 / 与 /about/。未修改任何业务代码；本文件是唯一写入物。

## 最终双结论

- **规格符合性：通过**
- **代码质量：通过**
- **Critical：0；Important：0；Minor：0**

此前报告中的“不通过 / 本地服务不可用”初验结论，已由本次真实浏览器、静态回归和生产构建证据完全替代，不再有效。

## 自动化与构建证据

- node --test frontend/src/components/site-footer-mobile.test.js frontend/src/components/footer-social-qr.test.js frontend/src/components/task3-static.test.js
  - **20/20 通过，0 失败**
  - 新增契约明确覆盖：移动端所有 aria-controls 目标在折叠态仍挂载。
- npm.cmd --prefix frontend run build
  - **通过**
  - Vite 8.1.4；291 个模块转换；498ms；无构建错误。
- 本地入口独立确认：GET http://127.0.0.1:8000/products/?scenario=overhead-transmission 返回 200。

## 浏览器复验

### 默认高度、比例与页面一致性

每个数据点均在默认折叠态分别测试 /、/about/、/products/?scenario=overhead-transmission#product-system；三条路由的同宽结果一致，document 与 footer 均无横向溢出。

| 视口 | 页脚高度 | 高度/视口比 | 结论 |
|---|---:|---:|---|
| 360 x 800 | 517px | 0.647 屏 | 远低于旧基线约 1277-1286px / 约 1.5 屏 |
| 393 x 852 | 498px | 0.585 屏 | 远低于旧基线约 1277-1286px / 约 1.5 屏 |
| 430 x 932 | 498px | 0.534 屏 | 远低于旧基线约 1277-1286px / 约 1.5 屏 |

默认态确认：

- 保留品牌区、电话、产品中心、联系我们和浏览全部栏目。
- 邮箱、地址、完整六组目录和二维码内容均折叠；移动端社媒只显示“扫码关注微信和抖音”披露按钮。
- 新闻中心不再形成单项组容器；联系组不重复“联系我们”。
- 版权为 12px，页面没有“隐私政策 / 网站地图”伪链接。

### ARIA、披露与键盘路径

- SiteFooter.vue 已由 v-show 保留导航总面板、五个目录面板和社媒面板。折叠态中，更多联系方式、浏览全部栏目、五个组按钮和社媒按钮的 8 个 aria-controls 目标均存在；aria-expanded 均为 false。
- 更多联系方式打开后邮箱与地址出现；在邮箱链接按 Escape 后关闭并将焦点回到“更多联系方式”。
- 浏览全部栏目打开后，“关于我们”展开 6 个子链接，均为单列 338px x 44px；切换“产品中心”后只剩产品组可见，验证了一次最多展开一组。
- 在组内链接按 Escape 后焦点回到该组按钮；在新闻链接按 Escape 后导航关闭并回到“浏览全部栏目”。
- 社媒披露打开后两张二维码均加载完成，尺寸均为 112px x 112px；在触发按钮按 Escape 后关闭并回到该按钮。
- 键盘 Tab 实测社媒触发按钮显示 2px solid outline 与焦点阴影，焦点可见。

### 触控、溢出与控制台

- 展开后的 17 个可交互目标中，最小高度为 44px；电话、邮箱、快捷链接、目录按钮、子链接和社媒按钮全部满足要求。
- 默认态与展开态的 document 和 footer 均满足 scrollWidth <= clientWidth。
- 浏览器控制台 error 日志为 0。

### 901px 桌面保护

- 901 x 800 实测 6 个 footer-link-group 全部可见，footer-links 计算为 6 列；移动社媒、移动浏览按钮和“更多联系方式”按钮隐藏，邮箱/地址与桌面社媒保留。
- 桌面微信/抖音二维码切换通过：抖音按钮激活后，二维码切换为 /cable-assets/social/douyin-qr.jpg，alt 为“抖音二维码”，图像完整加载，尺寸 112px x 112px，容器 visibility 为 visible、opacity 为 1、max-height 为 128px。
- 901px 下同样无横向溢出。

## 代码质量与范围判断

- 修复范围集中于披露面板的挂载策略和相应静态契约；无新依赖、路由、数据接口或业务逻辑变更。
- 状态仍由单一 openMobileFooterGroupKey 控制，互斥逻辑和回焦逻辑清晰。
- 旧工作区为 dirty；本结论仅以当前实现和上述可复验证据为准，不将整份 SiteFooter.vue 或 style.css 的 HEAD 差异归因于本轮。

## 缺陷清单

无 Critical、Important 或 Minor 级别发现；本轮验收通过。
