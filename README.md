<h1 align="center">GeoVision</h1>

<p align="center"><strong>立体几何可视化学习平台</strong><br>
旋转模型、剖开孔洞，逐面看懂表面积的变化。</p>

<p align="center">
  <a href="https://onglov.github.io/GeoVision/"><strong>▶ 在线体验 GeoVision</strong></a>
  &nbsp; · &nbsp; <a href="docs/使用说明.md">使用指南</a>
  &nbsp; · &nbsp; <a href="frontend/src/core/geometry">几何算法源码</a>
  &nbsp; · &nbsp; <a href="docs/运行与打包说明.md">运行与打包</a>
</p>

<p align="center"><code>Vue 3</code> <code>TypeScript</code> <code>Three.js</code> <code>Vite</code> <code>Capacitor</code></p>

[![点击在线体验：三方向贯穿孔的三维模型、题库和分步讲解](docs/images/model.png)](https://onglov.github.io/GeoVision/)

## 挖掉 25 个小方块，表面积为什么反而增加了？

一个 5×5×5 的实心正方体，表面积是 150。沿三个方向打通相交的孔后，外表面少了 12 个单位面，孔内却露出了 66 个新面。最终表面积为 **150 − 12 + 66 = 204**。

[打开在线演示](https://onglov.github.io/GeoVision/)，无需注册或安装。选择 **「5×5×5 三方向贯穿孔」**，点击「开始学习」，跟着「下一步」观察每次开孔。切换到「编辑模式」，勾选「显示表面积贡献」，用「重点扫描」查看哪些面被计入。

| 操作 | 本步实际移除 | 剩余方块 | 表面积 |
| :--- | ---: | ---: | ---: |
| 初始正方体 | 0 | 125 | 150 |
| 沿 X 轴打通 1×1 的孔 | 5 | 120 | 168 |
| 沿 Y 轴打通 2×1 的孔 | 8 | 112 | 184 |
| 沿 Z 轴打通 3×1 的孔 | 12 | 100 | **204** |

第二个孔经过 10 个位置，其中 2 个已被挖空，因此只移除 8 个方块。试着停用第三个孔，看看表面积是否回到 184。

| 编辑孔洞与操作顺序 | 查看每个面的面积贡献 |
| :---: | :---: |
| [![编辑器中的三个贯穿孔及操作列表](docs/images/editor.png)](docs/images/editor.png) | [![黄色高亮显示计入表面积的面](docs/images/explode.png)](docs/images/explode.png) |

## 从几何操作到逐面讲解

**1. 用体素表示模型。** 每个单位小方块对应一个整数坐标。[操作转换](frontend/src/core/operations/operationToVoxels.ts)将贯穿孔、盲孔和长方体切除映射为坐标集合。[操作执行器](frontend/src/core/geometry/applyOperation.ts)按顺序移除方块，分别记录请求数、实际移除数和跳过数，让交叉孔的计算过程可追溯。

**2. 把计算过程变成可回放的步骤。** [表面积算法](frontend/src/core/geometry/surfaceArea.ts)检查每个保留方块的六个相邻位置。[扫描记录](frontend/src/core/geometry/surfaceScanTrace.ts)保留坐标、方向、计数原因和累计值。重点扫描只展示计入面积的面，精讲扫描也解释相邻方块之间的面为何不计入。

**3. 分开处理几何状态与显示位置。** [分层筛选](frontend/src/core/geometry/layerSlice.ts)和[爆炸布局](frontend/src/core/geometry/explodeLayout.ts)帮助观察内部结构。[Three.js 渲染层](frontend/src/renderer/three)负责呈现模型，表面积仍按原始网格计算，拉开方块产生的显示间隙不会增加面积。

> **计算口径**　与空体素相邻的面都会计入，包括完全封闭的空腔内壁。如果题目只要求与外界连通的表面，需要另做连通性判断。

## 运行方式

- **网页演示**　内置 [10 道示例题和一个空白模型](frontend/src/core/templates/problemTemplates.ts)。收藏、错题和最近学习记录保存在当前浏览器中，题目可通过 JSON 导入导出。
- **Android**　[Capacitor 工程](frontend/android)复用网页构建产物。签名和打包步骤见[运行与打包说明](docs/运行与打包说明.md)。
- **可选本机题库**　[Spring Boot 后端](backend)使用 JDK 21、MyBatis-Plus 和 MySQL 提供题目增删改查。在线演示不依赖该服务。后端未实现用户鉴权，仅用于本机开发。

## 本地开发与验证

使用 Node.js 24、npm 和支持 WebGL 2 的浏览器。在仓库根目录执行以下命令，然后打开终端显示的地址。

```sh
cd frontend
npm ci
npm run dev
```

在 `frontend` 目录运行 `npm test` 执行 [12 项几何测试](frontend/tests/geometry.test.mjs)，覆盖三轴交叉去重、盲孔、切角和上面的 204 示例。运行 `npm run build` 检查 TypeScript 类型并生成静态网页。

[持续集成](.github/workflows/ci.yml)在推送和拉取请求时检查前端测试、生产构建及后端应用启动。[网页部署](.github/workflows/pages.yml)从 main 分支手动触发，仅发布静态网页。

[完整功能清单](docs/当前功能清单.md) · [几何建模算法](docs/几何建模算法.md) · [数据库初始化](database/init.sql)
