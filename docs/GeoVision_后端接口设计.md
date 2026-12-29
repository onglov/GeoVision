# GeoVision 后端接口设计

> 本文记录早期设计，部分功能仅为规划。当前实现见 [项目首页](../README.md)，部署步骤见 [运行与打包说明](运行与打包说明.md)。

## 一、文档说明

本文档用于规划 **GeoVision 立体几何可视化学习平台** 后端第一版接口。

当前 GeoVision 前端已经支持体素小方块建模、贯穿孔、非贯穿孔、挖掉长方体区域、题型模板库、手动编辑几何操作、表面积计算、表面积扫描讲解、本地保存、JSON 导入导出。

后端第一版目标是为前端提供数据持久化能力，包括用户注册登录、保存几何题目、查询题目列表、查看题目详情、编辑题目、删除题目、收藏题目、加入错题、保存学习记录。

---

## 二、接口基础约定

## 2.1 基础路径

```text
/api
```

例如：

```text
/api/auth/login
/api/problems
```

---

## 2.2 返回格式

后端统一返回格式建议：

```json
{
  "code": 200,
  "message": "success",
  "data": {}
}
```

错误示例：

```json
{
  "code": 400,
  "message": "参数错误",
  "data": null
}
```

---

## 2.3 常用状态码

| code | 含义 |
|---|---|
| 200 | 成功 |
| 400 | 参数错误 |
| 401 | 未登录或 Token 无效 |
| 403 | 无权限 |
| 404 | 数据不存在 |
| 500 | 服务器内部错误 |

---

## 2.4 登录认证

第一版建议使用 JWT。

请求头格式：

```http
Authorization: Bearer <token>
```

不需要登录的接口：

```text
POST /api/auth/register
POST /api/auth/login
GET  /api/problems/templates
```

需要登录的接口：

```text
POST   /api/problems
PUT    /api/problems/{id}
DELETE /api/problems/{id}
POST   /api/problems/{id}/favorite
POST   /api/records
```

---

## 三、认证接口

## 3.1 用户注册

### 接口地址

```http
POST /api/auth/register
```

### 请求参数

```json
{
  "username": "student001",
  "password": "123456",
  "nickname": "小明"
}
```

### 参数说明

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| username | string | 是 | 用户名 |
| password | string | 是 | 密码 |
| nickname | string | 否 | 昵称 |

### 返回示例

```json
{
  "code": 200,
  "message": "注册成功",
  "data": {
    "id": 1,
    "username": "student001",
    "nickname": "小明"
  }
}
```

---

## 3.2 用户登录

### 接口地址

```http
POST /api/auth/login
```

### 请求参数

```json
{
  "username": "student001",
  "password": "123456"
}
```

### 返回示例

```json
{
  "code": 200,
  "message": "登录成功",
  "data": {
    "token": "jwt-token-string",
    "user": {
      "id": 1,
      "username": "student001",
      "nickname": "小明",
      "role": "student"
    }
  }
}
```

---

## 3.3 获取当前用户信息

### 接口地址

```http
GET /api/auth/me
```

### 请求头

```http
Authorization: Bearer <token>
```

### 返回示例

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 1,
    "username": "student001",
    "nickname": "小明",
    "role": "student"
  }
}
```

---

## 四、几何题目接口

## 4.1 获取题目列表

### 接口地址

```http
GET /api/problems
```

### 查询参数

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| page | number | 否 | 页码，默认 1 |
| size | number | 否 | 每页数量，默认 10 |
| keyword | string | 否 | 标题关键词 |
| template | boolean | 否 | 是否查询系统模板 |
| mine | boolean | 否 | 是否只查询我的题目 |

### 请求示例

```http
GET /api/problems?page=1&size=10&keyword=贯穿孔
```

### 返回示例

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "records": [
      {
        "id": 1,
        "title": "5×5×5 三方向贯穿孔",
        "description": "观察三个方向贯穿孔对表面积的影响",
        "surfaceArea": 204,
        "removedCount": 25,
        "remainingCount": 100,
        "isTemplate": true,
        "visibility": "public",
        "createTime": "2026-06-16 10:00:00",
        "updateTime": "2026-06-16 10:00:00"
      }
    ],
    "total": 1,
    "page": 1,
    "size": 10
  }
}
```

---

## 4.2 获取题目详情

### 接口地址

```http
GET /api/problems/{id}
```

### 返回示例

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 1,
    "title": "5×5×5 三方向贯穿孔",
    "description": "观察三个方向贯穿孔对表面积的影响",
    "boxSize": {
      "x": 5,
      "y": 5,
      "z": 5
    },
    "operations": [
      {
        "id": "op-through-hole-001",
        "type": "through_hole",
        "label": "1×1×5 贯穿孔",
        "color": "#f97316",
        "enabled": true,
        "params": {
          "axis": "x",
          "crossSectionSize": [1, 1],
          "crossSectionStart": [2, 2]
        }
      }
    ],
    "surfaceArea": 204,
    "removedCount": 25,
    "remainingCount": 100,
    "isTemplate": true,
    "visibility": "public",
    "createTime": "2026-06-16 10:00:00",
    "updateTime": "2026-06-16 10:00:00"
  }
}
```

---

## 4.3 新建题目

### 接口地址

```http
POST /api/problems
```

### 请求头

```http
Authorization: Bearer <token>
```

### 请求参数

```json
{
  "title": "自定义贯穿孔练习",
  "description": "自己调整孔洞位置后保存的题目",
  "boxSize": {
    "x": 5,
    "y": 5,
    "z": 5
  },
  "operations": [
    {
      "id": "op-through-hole-001",
      "type": "through_hole",
      "label": "1×1×5 贯穿孔",
      "color": "#f97316",
      "enabled": true,
      "params": {
        "axis": "x",
        "crossSectionSize": [1, 1],
        "crossSectionStart": [2, 2]
      }
    }
  ],
  "surfaceArea": 204,
  "removedCount": 25,
  "remainingCount": 100,
  "visibility": "private"
}
```

### 返回示例

```json
{
  "code": 200,
  "message": "保存成功",
  "data": {
    "id": 10
  }
}
```

---

## 4.4 更新题目

### 接口地址

```http
PUT /api/problems/{id}
```

### 请求头

```http
Authorization: Bearer <token>
```

### 请求参数

```json
{
  "title": "修改后的题目名称",
  "description": "修改后的题目描述",
  "boxSize": {
    "x": 5,
    "y": 5,
    "z": 5
  },
  "operations": [],
  "surfaceArea": 150,
  "removedCount": 0,
  "remainingCount": 125,
  "visibility": "private"
}
```

### 返回示例

```json
{
  "code": 200,
  "message": "更新成功",
  "data": true
}
```

---

## 4.5 删除题目

### 接口地址

```http
DELETE /api/problems/{id}
```

### 请求头

```http
Authorization: Bearer <token>
```

### 返回示例

```json
{
  "code": 200,
  "message": "删除成功",
  "data": true
}
```

说明：删除题目建议使用逻辑删除，将 `deleted` 字段更新为 `1`。

---

## 4.6 获取系统模板

### 接口地址

```http
GET /api/problems/templates
```

### 说明

用于获取后端预置的系统模板。该接口可以不登录。

### 返回示例

```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 1,
      "title": "5×5×5 三方向贯穿孔",
      "description": "观察三个方向贯穿孔对表面积的影响",
      "boxSize": {
        "x": 5,
        "y": 5,
        "z": 5
      },
      "operations": [],
      "surfaceArea": 204
    }
  ]
}
```

---

## 五、收藏和错题接口

## 5.1 收藏题目

### 接口地址

```http
POST /api/problems/{id}/favorite
```

### 请求头

```http
Authorization: Bearer <token>
```

### 请求参数

```json
{
  "note": "这个题可以作为表面积扫描示例"
}
```

### 返回示例

```json
{
  "code": 200,
  "message": "收藏成功",
  "data": true
}
```

---

## 5.2 取消收藏

### 接口地址

```http
DELETE /api/problems/{id}/favorite
```

### 返回示例

```json
{
  "code": 200,
  "message": "取消收藏成功",
  "data": true
}
```

---

## 5.3 加入错题

### 接口地址

```http
POST /api/problems/{id}/wrong
```

### 请求头

```http
Authorization: Bearer <token>
```

### 请求参数

```json
{
  "note": "这个题容易把切层辅助面误算进表面积"
}
```

### 返回示例

```json
{
  "code": 200,
  "message": "已加入错题",
  "data": true
}
```

---

## 5.4 移除错题

### 接口地址

```http
DELETE /api/problems/{id}/wrong
```

### 返回示例

```json
{
  "code": 200,
  "message": "已移除错题",
  "data": true
}
```

---

## 5.5 获取我的收藏列表

### 接口地址

```http
GET /api/problems/favorites
```

### 请求头

```http
Authorization: Bearer <token>
```

### 返回示例

```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 1,
      "title": "5×5×5 三方向贯穿孔",
      "surfaceArea": 204,
      "note": "这个题可以作为表面积扫描示例"
    }
  ]
}
```

---

## 5.6 获取我的错题列表

### 接口地址

```http
GET /api/problems/wrongs
```

### 请求头

```http
Authorization: Bearer <token>
```

### 返回示例

```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 2,
      "title": "非贯穿孔表面积练习",
      "surfaceArea": 188,
      "note": "容易漏算孔洞内壁"
    }
  ]
}
```

---

## 六、学习记录接口

## 6.1 保存学习记录

### 接口地址

```http
POST /api/records
```

### 请求头

```http
Authorization: Bearer <token>
```

### 请求参数

```json
{
  "problemId": 1,
  "actionType": "scan",
  "durationSeconds": 120,
  "scanMode": "counted_only"
}
```

### 参数说明

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| problemId | number | 是 | 题目 ID |
| actionType | string | 是 | view/start/scan/finish |
| durationSeconds | number | 否 | 学习时长 |
| scanMode | string | 否 | quick_summary/counted_only/full_scan |

### 返回示例

```json
{
  "code": 200,
  "message": "记录成功",
  "data": true
}
```

---

## 6.2 查询学习记录

### 接口地址

```http
GET /api/records
```

### 请求头

```http
Authorization: Bearer <token>
```

### 查询参数

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| page | number | 否 | 页码 |
| size | number | 否 | 每页数量 |
| problemId | number | 否 | 题目 ID |

### 返回示例

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "records": [
      {
        "id": 1,
        "problemId": 1,
        "problemTitle": "5×5×5 三方向贯穿孔",
        "actionType": "scan",
        "durationSeconds": 120,
        "scanMode": "counted_only",
        "createTime": "2026-06-16 10:00:00"
      }
    ],
    "total": 1,
    "page": 1,
    "size": 10
  }
}
```

---

## 七、前后端数据对应关系

### 7.1 前端当前题目数据

```json
{
  "title": "5×5×5 三方向贯穿孔",
  "description": "观察三个方向贯穿孔对表面积的影响",
  "boxSize": {
    "x": 5,
    "y": 5,
    "z": 5
  },
  "operations": [],
  "surfaceArea": 204,
  "removedCount": 25,
  "remainingCount": 100
}
```

### 7.2 后端保存方式

| 前端字段 | 后端字段 | 说明 |
|---|---|---|
| title | title | 题目标题 |
| description | description | 题目描述 |
| boxSize | box_size_json | JSON 保存 |
| operations | operations_json | JSON 保存 |
| surfaceArea | surface_area | 表面积 |
| removedCount | removed_count | 实际挖掉小方块 |
| remainingCount | remaining_count | 剩余小方块 |

---

## 八、接口开发优先级

## 第一阶段：基础题目保存

1. 新建题目。
2. 查询题目列表。
3. 查询题目详情。
4. 更新题目。
5. 删除题目。

## 第二阶段：用户系统

1. 注册。
2. 登录。
3. JWT 鉴权。
4. 获取当前用户信息。

## 第三阶段：收藏与错题

1. 收藏题目。
2. 取消收藏。
3. 加入错题。
4. 移除错题。
5. 查询收藏和错题列表。

## 第四阶段：学习记录

1. 保存学习记录。
2. 查询学习记录。
3. 简单统计学习次数和学习时长。

---

## 九、后端模块划分建议

Spring Boot 后端建议按以下包结构划分：

```text
com.geovision
├─ common
│  ├─ Result.java
│  ├─ PageResult.java
│  └─ GlobalExceptionHandler.java
├─ config
│  ├─ MybatisPlusConfig.java
│  ├─ CorsConfig.java
│  └─ SecurityConfig.java
├─ auth
│  ├─ controller
│  ├─ service
│  ├─ dto
│  └─ vo
├─ user
│  ├─ controller
│  ├─ service
│  ├─ mapper
│  └─ entity
├─ problem
│  ├─ controller
│  ├─ service
│  ├─ mapper
│  ├─ entity
│  ├─ dto
│  └─ vo
├─ record
│  ├─ controller
│  ├─ service
│  ├─ mapper
│  └─ entity
└─ favorite
   ├─ controller
   ├─ service
   ├─ mapper
   └─ entity
```

---

## 十、第一版 DTO 建议

## ProblemSaveDTO

```java
public class ProblemSaveDTO {
    private String title;
    private String description;
    private Object boxSize;
    private Object operations;
    private Integer surfaceArea;
    private Integer removedCount;
    private Integer remainingCount;
    private String visibility;
}
```

实际开发时可以先使用 `String boxSizeJson`、`String operationsJson`，也可以用 Jackson 将 Object 转成 JSON 字符串保存。

---

## 十一、注意事项

1. 第一版不要在后端重新实现体素表面积计算，先保存前端计算结果。
2. 后端需要校验 title、boxSize、operations，防止空数据。
3. operations_json 可以保存完整前端结构。
4. 登录功能可以先简单实现，后续再加强安全。
5. 后续如接入小程序，可以新增 wx_user 表或在 user 表中加入 openid 字段。
6. 后续如接入 AI 识题，可以新增 ai_parse_task 表。
