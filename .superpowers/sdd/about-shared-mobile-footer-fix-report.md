# 通用移动页脚 `aria-controls` 修复报告

日期：2026-08-11  
状态：完成

## 范围

仅处理移动页脚折叠控件的 ARIA IDREF 完整性。折叠前，完整导航、各导航分组和移动社交二维码面板由 `v-if` 移除，导致相应按钮的 `aria-controls` 指向不存在的 DOM 节点。

本次将以下受控容器改为 `v-show`：

- `#footer-mobile-navigation`
- `#footer-mobile-group-${group.key}`
- `#footer-social-mobile-panel`

`v-show` 在折叠时仅隐藏节点，不将其从 DOM 卸载，因此三个 `aria-controls` 目标始终可解析。

没有改动 `aria-expanded`、Escape 关闭、关闭后的焦点回归、导航分组单开状态机、样式、路由或数据。

## TDD 证据

1. 先在 `site-footer-mobile.test.js` 加入静态契约：三个 `aria-controls` 目标必须使用 `v-show`，且目标开标签不得使用 `v-if`。
2. RED：执行 `node --test frontend/src/components/site-footer-mobile.test.js`，共 6 项，4 通过、2 失败。失败明确显示完整导航和分组面板仍使用 `v-if`，符合待修复缺陷。
3. 最小实现：仅将上述三个目标容器的 `v-if` 替换为 `v-show`。
4. 原有二维码测试仍固定断言 `v-if="mobileSocialOpen"`，与 DOM 保留要求冲突；经主代理明确授权后，仅将这一个实现绑定断言更新为移动二维码 disclosure 的 `aria-expanded`、`aria-controls`、面板 `v-show` 和无对应面板 `v-if` 契约。原有无 tab 语义断言保持不变。

## 验证结果

- `node --test frontend/src/components/site-footer-mobile.test.js frontend/src/components/footer-social-qr.test.js frontend/src/components/task3-static.test.js`
  - 退出码 0；20/20 通过，0 失败。
- `npm.cmd --prefix frontend run build`
  - 退出码 0；Vite 8.1.4 成功构建，291 个模块完成转换。
- `git diff --check -- frontend/src/components/SiteFooter.vue frontend/src/components/site-footer-mobile.test.js frontend/src/components/footer-social-qr.test.js .superpowers/sdd/about-shared-mobile-footer-fix-report.md`
  - 退出码 0；未发现空白错误。Git 仅提示现有 `SiteFooter.vue` 的 LF/CRLF 工作副本转换。

## 变更文件

- `frontend/src/components/SiteFooter.vue`
- `frontend/src/components/site-footer-mobile.test.js`
- `frontend/src/components/footer-social-qr.test.js`（主代理的额外最小授权）
- `.superpowers/sdd/about-shared-mobile-footer-fix-report.md`

## 风险说明

- 按委托未执行浏览器长循环。静态契约、回归测试和生产构建均已验证；未额外进行辅助技术实机验收。
- 当前工作树原本已包含其他代理的未提交变更；本次未回退、覆盖或修改授权范围外的文件。
