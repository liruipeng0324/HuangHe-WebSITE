# 10KV 产品电压修改回滚标注

- 修改文件：`frontend/src/data/siteContent.js`
- 修改范围：产品 `10kv-power-cable` 的卡片电压与详情参数说明
- 修改前：`6/10kV`
- 修改后：`8.7/15kV`

如需回滚，将该产品的 `voltage` 恢复为 `6/10kV`，并将 `specification` 中的额定电压恢复为 `6/10kV`；同时回退对应测试断言。
