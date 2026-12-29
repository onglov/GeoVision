# GeoVision · 立体几何可视化学习平台

**一个正方体打通三个相交的孔，表面积为什么会从 150 变成 204？**

GeoVision 把立体几何题拆成可以旋转、逐层查看和逐面计数的小方块。学生可以先猜答案，再改变孔洞位置，观察哪些外表面消失、哪些内壁露了出来。

![三方向贯穿孔的模型与分步讲解](docs/images/model.png)

## 试一道题

1. 在学习模式中找到「5×5×5 三方向贯穿孔」，点击「开始学习」。
2. 按「下一步」观察三个方向的开孔。三个孔分别新增移除 5、8、12 个方块，交叉位置只移除一次。
3. 切换到编辑模式，打开「显示表面积贡献」，用「重点扫描」观察孔壁。还可以停用一个孔，比较结果。

![编辑模式的表面积贡献着色](docs/images/explode.png)

<details>
<summary>查看编辑器和操作列表</summary>

![编辑器中可单独启用、复制和调整操作](docs/images/editor.png)

</details>

## 本地运行

使用 Node.js 24 和 npm。在仓库根目录执行以下命令，打开终端显示的地址。

```sh
cd frontend
npm ci
npm run dev
```

默认模式无需账号或后端。收藏、错题和学习记录保存在当前浏览器中，换设备前可导出题目 JSON。使用支持 WebGL 2 的浏览器。

## 实现要点

| 模块 | 实现 |
| --- | --- |
| [几何建模](frontend/src/core/operations) | 将贯穿孔、盲孔与长方体切除转换为体素坐标，按顺序应用并记录交叠情况 |
| [表面积计算](frontend/src/core/geometry) | 遍历保留方块的六个邻面，累加越界或邻块已移除的面。封闭空腔内壁也会计入 |
| [三维交互](frontend/src/renderer) | Vue 3、TypeScript 与 Three.js 实现旋转、缩放、分层和爆炸视图 |
| [题目模板](frontend/src/core/templates) | 10 道示例题和一个空白模型，支持本地收藏与错题复习 |
| [可选题库](backend) | Spring Boot、MyBatis-Plus 和 MySQL 提供本机题目增删改查 |
| [安卓工程](frontend/android) | Capacitor 将同一份网页资源打包到安卓应用 |

## 验证与扩展

在 `frontend` 下运行 `npm test` 验证几何算法，运行 `npm run build` 检查类型并生成静态页面。后端使用 JDK 21，当前测试验证应用上下文启动。后续可补充数据库集成测试和移动端交互回归测试。

[使用说明](docs/使用说明.md) · [当前功能](docs/当前功能清单.md) · [几何算法](docs/几何建模算法.md) · [运行、打包与发布](docs/运行与打包说明.md)
